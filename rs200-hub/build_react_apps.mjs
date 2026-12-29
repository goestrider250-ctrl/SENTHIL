import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

export const ROOT = path.resolve('E:\\SLA\\FULL STACK');
export const BUILDS_ROOT = path.join(ROOT, 'rs200-hub', 'builds');
const FAVICONS_DIR = path.join(ROOT, 'rs200-hub', 'favicons');

const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', '.next', '__pycache__',
  'venv', '.venv', 'rs200-hub', 'React - Copy', 'backend', 'backend-node'
]);

export function slugifyRel(rel) {
  return rel
    .replace(/\\/g, '/')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

export function discoverReactApps(root = ROOT) {
  const found = [];
  function walk(dir) {
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    const pkgPath = path.join(dir, 'package.json');
    const srcApp = path.join(dir, 'src', 'App.jsx');
    const srcAppTsx = path.join(dir, 'src', 'App.tsx');
    if (fs.existsSync(pkgPath) && (fs.existsSync(srcApp) || fs.existsSync(srcAppTsx))) {
      try {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
        const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
        if (deps.react && deps.vite) {
          const rel = path.relative(root, dir).replace(/\\/g, '/');
          found.push({ rel, dir, slug: slugifyRel(rel), name: pkg.name || path.basename(dir) });
        }
      } catch {}
      // Do not recurse into sub-apps inside a React project
      return;
    }
    for (const ent of entries) {
      if (!ent.isDirectory()) continue;
      if (SKIP_DIRS.has(ent.name)) continue;
      walk(path.join(dir, ent.name));
    }
  }
  walk(root);
  found.sort((a, b) => a.rel.localeCompare(b.rel));
  return found;
}

function chooseFaviconFile(rel) {
  const lower = rel.toLowerCase();
  if (lower.includes('police360')) return 'police360.svg';
  if (lower.includes('diwali')) return 'diwali.svg';
  if (lower.startsWith('backend/')) return 'backend.svg';
  return 'react.svg';
}

function applyFaviconAndTitle(outDir, rel) {
  const favName = chooseFaviconFile(rel);
  const srcFav = path.join(FAVICONS_DIR, favName);
  if (fs.existsSync(srcFav)) {
    fs.copyFileSync(srcFav, path.join(outDir, 'favicon.svg'));
  }
  const idx = path.join(outDir, 'index.html');
  if (!fs.existsSync(idx)) return;
  let html = fs.readFileSync(idx, 'utf8');
  // Ensure favicon link points relative ./favicon.svg
  if (/<link[^>]*rel=["']icon["'][^>]*>/i.test(html)) {
    html = html.replace(/<link[^>]*rel=["']icon["'][^>]*>/i, `<link rel="icon" type="image/svg+xml" href="./favicon.svg" />`);
  } else {
    html = html.replace(/<head[^>]*>/i, (m) => `${m}\n  <link rel="icon" type="image/svg+xml" href="./favicon.svg" />`);
  }
  // Improve generic titles
  const niceTitle = path.basename(rel).replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  html = html.replace(/<title>(.*?)<\/title>/i, (_, old) => {
    const clean = old.trim().toLowerCase();
    if (!clean || ['vite + react', 'my-app', 'frontend', 'usestate', 'run', 'array', 'object', 'create', 'new', 'time', 'timer'].includes(clean)) {
      return `<title>${niceTitle} • RS200 Garage</title>`;
    }
    return `<title>${old}</title>`;
  });
  fs.writeFileSync(idx, html, 'utf8');
}

export async function buildSingleReactApp(relOrDir) {
  const appDir = path.isAbsolute(relOrDir) ? relOrDir : path.join(ROOT, relOrDir);
  const rel = path.relative(ROOT, appDir).replace(/\\/g, '/');
  const slug = slugifyRel(rel);
  const outDir = path.join(BUILDS_ROOT, slug);
  const viteEntry = path.join(appDir, 'node_modules', 'vite', 'dist', 'node', 'index.js');

  if (!fs.existsSync(viteEntry)) {
    return { slug, rel, ok: false, reason: 'node_modules/vite not installed (run npm install in folder)' };
  }

  try {
    const vite = await import(pathToFileURL(viteEntry).href);
    const plugins = [];

    // HashRouter + broken index.css shim (never modifies original source files)
    plugins.push({
      name: 'rs200-smart-shim',
      enforce: 'pre',
      transform(code, id) {
        if (id.includes('node_modules')) return null;
        const norm = id.replace(/\\/g, '/');
        if (norm.endsWith('register-login/src/index.css') && code.includes('import ')) {
          const appCss = path.join(path.dirname(id), 'App.css');
          return { code: fs.existsSync(appCss) ? fs.readFileSync(appCss, 'utf8') : 'body{margin:0;}', map: null };
        }
        if (/\.(jsx|tsx|js|ts)$/.test(id) && code.includes('BrowserRouter')) {
          return { code: code.replace(/\bBrowserRouter\b/g, 'HashRouter'), map: null };
        }
        return null;
      },
    });

    const reactPluginEntry = path.join(appDir, 'node_modules', '@vitejs', 'plugin-react', 'dist', 'index.js');
    if (fs.existsSync(reactPluginEntry)) {
      const reactMod = await import(pathToFileURL(reactPluginEntry).href);
      plugins.push((reactMod.default || reactMod)());
    }

    const cfgPath = path.join(appDir, 'vite.config.js');
    if (fs.existsSync(cfgPath)) {
      const cfgText = fs.readFileSync(cfgPath, 'utf8');
      if (cfgText.includes('@tailwindcss/vite')) {
        const twMjs = path.join(appDir, 'node_modules', '@tailwindcss', 'vite', 'dist', 'index.mjs');
        const twJs = path.join(appDir, 'node_modules', '@tailwindcss', 'vite', 'dist', 'index.js');
        const foundTw = fs.existsSync(twMjs) ? twMjs : (fs.existsSync(twJs) ? twJs : null);
        if (foundTw) {
          const twMod = await import(pathToFileURL(foundTw).href);
          plugins.push((twMod.default || twMod)());
        }
      }
    }

    fs.mkdirSync(outDir, { recursive: true });
    await vite.build({
      root: appDir,
      configFile: false,
      base: './',
      logLevel: 'error',
      plugins,
      build: { outDir, emptyOutDir: true },
    });
    applyFaviconAndTitle(outDir, rel);
    return { slug, rel, ok: true, outDir };
  } catch (err) {
    return { slug, rel, ok: false, reason: String(err.message || err).slice(0, 200) };
  }
}

// Run as CLI script
const isMain = process.argv[1] && path.resolve(process.argv[1]).toLowerCase() === path.resolve(fileURLToPath(import.meta.url)).toLowerCase();
if (isMain) {
  fs.mkdirSync(BUILDS_ROOT, { recursive: true });
  const onlyMissing = process.argv.includes('--missing');
  const apps = discoverReactApps();
  console.log(`Discovered ${apps.length} React projects across E:\\SLA\\FULL STACK`);
  const results = [];
  for (const app of apps) {
    const outIdx = path.join(BUILDS_ROOT, app.slug, 'index.html');
    if (onlyMissing && fs.existsSync(outIdx)) {
      applyFaviconAndTitle(path.join(BUILDS_ROOT, app.slug), app.rel);
      results.push({ slug: app.slug, rel: app.rel, ok: true, skipped: true });
      continue;
    }
    const r = await buildSingleReactApp(app.dir);
    results.push(r);
    console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${r.rel} -> ${r.slug}${r.ok ? '' : ' :: ' + r.reason}`);
  }
  const okCount = results.filter((r) => r.ok).length;
  console.log(`\nDONE: ${okCount}/${results.length} React apps ready with custom favicons.`);
  fs.writeFileSync(path.join(BUILDS_ROOT, 'manifest.json'), JSON.stringify(results, null, 2));
}
