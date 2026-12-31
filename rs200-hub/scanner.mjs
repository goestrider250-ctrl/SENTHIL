import fs from 'node:fs';
import path from 'node:path';

export const ROOT = path.resolve('E:\\SLA\\FULL STACK');
export const HUB_DIR = path.join(ROOT, 'rs200-hub');
export const BUILDS_ROOT = path.join(HUB_DIR, 'builds');
export const CUSTOM_FILE = path.join(HUB_DIR, 'custom-projects.json');
export const TASKS_JS_FILE = path.join(HUB_DIR, 'tasks-data.js');

const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', '.next', '__pycache__',
  'venv', '.venv', 'rs200-hub', 'React - Copy'
]);

const SKIP_HUB_HTML = new Set([
  'index.html', // root hub index
  'FRONTEND/index.html',
  'FRONTEND/HTML/index.html',
  'FRONTEND/CSS/index.html',
  'FRONTEND/BootsStrap/index.html',
  'FRONTEND/Tailwindcss/index.html',
  'FRONTEND/JavaScript/index.html',
  'FRONTEND/React/index.html',
].map((s) => s.toLowerCase()));

export function slugifyRel(rel) {
  return rel
    .replace(/\\/g, '/')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function readText(abs) {
  try { return fs.readFileSync(abs, 'utf8'); } catch { return ''; }
}

function toUrlPath(rel) {
  return rel.replace(/\\/g, '/').split('/').map(encodeURIComponent).join('/');
}

function extractTitle(html, fallback) {
  const h = html.match(/<h[123][^>]*>([\s\S]*?)<\/h[123]>/i);
  if (h) {
    const clean = h[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (clean && clean.length >= 2 && clean.length <= 58) return clean;
  }
  const t = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (t) {
    const clean = t[1].replace(/\s+/g, ' ').trim();
    if (clean && !['document', 'vite + react', 'my-app', 'react app'].includes(clean.toLowerCase())) return clean;
  }
  return fallback;
}

function niceName(raw) {
  return raw
    .replace(/\.(html|htm|js|jsx|sql|txt)$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function inlineLocalScripts(html, htmlDir) {
  const sources = [];
  const inlined = html.replace(/<script([^>]*)src=["']([^"']+)["']([^>]*)>\s*<\/script>/gi, (full, a1, src, a2) => {
    if (/^https?:\/\//i.test(src) || /^\/\//.test(src)) return full;
    const jsPath = path.resolve(htmlDir, src.split('?')[0]);
    if (fs.existsSync(jsPath) && fs.statSync(jsPath).isFile()) {
      const code = readText(jsPath);
      sources.push({ name: path.basename(jsPath), lang: 'javascript', code });
      return `<script>\n${code}\n</script>`;
    }
    return full;
  });
  return { inlined, sources };
}

function findLinkedCssSources(html, htmlDir) {
  const out = [];
  const re = /<link[^>]*href=["']([^"']+\.css)["'][^>]*>/gi;
  let m;
  while ((m = re.exec(html))) {
    const href = m[1];
    if (/^https?:\/\//i.test(href) || /^\/\//.test(href)) continue;
    const cssPath = path.resolve(htmlDir, href.split('?')[0]);
    if (fs.existsSync(cssPath) && fs.statSync(cssPath).isFile() && path.basename(cssPath).toLowerCase() !== 'index.css') {
      out.push({ name: path.basename(cssPath), lang: 'css', code: readText(cssPath) });
    }
  }
  return out;
}

function detectFavicon(task) {
  const lower = `${task.title} ${task.relPath || ''}`.toLowerCase();
  if (lower.includes('police360')) return 'police360';
  if (lower.includes('diwali')) return 'diwali';
  if (task.module === 'be-js') return 'javascript';
  if (task.module === 'be-react') return 'react';
  return task.module || task.track || 'rs200';
}

function isReactDir(dir) {
  const pkgPath = path.join(dir, 'package.json');
  if (!fs.existsSync(pkgPath)) return false;
  if (!fs.existsSync(path.join(dir, 'src', 'App.jsx')) && !fs.existsSync(path.join(dir, 'src', 'App.tsx'))) return false;
  try {
    const pkg = JSON.parse(readText(pkgPath));
    const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
    return Boolean(deps.react);
  } catch {
    return false;
  }
}

function buildReactTitle(rel, appCode, fallbackDir) {
  if (/police360-localstorage/i.test(rel)) return 'Police360 Command Center (LocalStorage)';
  if (/2\/Task-1\/police360$/i.test(rel)) return 'Police360 (Node / Python API Edition)';
  if (/POLICE360-NEW\/frontend/i.test(rel)) return 'POLICE360-NEW Live Dashboard';
  if (/diwali-celebration/i.test(rel)) return 'Diwali Celebration React App';
  const h = appCode.match(/<h[12][^>]*>([^<{]{3,42})<\/h[12]>/i);
  if (h && !/vite/i.test(h[1])) return h[1].replace(/\s+/g, ' ').trim();
  const base = niceName(fallbackDir);
  if (/settimeout/i.test(rel)) return 'useEffect & setTimeout Cleanup';
  if (/day-?12.*task-?1/i.test(rel)) return 'Counter Effect (with [count])';
  if (/day-?12.*task-?2/i.test(rel)) return 'Counter Effect (Every Render)';
  if (/day-?12.*task-?3/i.test(rel)) return 'Show / Hide Timer (Cleanup)';
  if (/day-?12.*task-?5/i.test(rel)) return 'Counter Component Architecture';
  return base;
}

function deriveDayLabel(rel) {
  const parts = rel.split('/');
  const day = parts.find((p) => /^day[\s_-]*\d+$/i.test(p));
  const task = parts.find((p) => /^task[\s_-]*\d+$/i.test(p));
  if (day && task) return `${niceName(day)} · ${task.replace(/task[\s_-]*/i, 'T')}`;
  if (day) return niceName(day);
  if (parts.some((p) => /weekend/i.test(p))) return 'Weekend';
  if (parts.some((p) => /example/i.test(p))) return niceName(parts.find((p) => /^no\d+$/i.test(p)) || 'Example');
  if (parts.some((p) => /police/i.test(p))) return 'Full App';
  return niceName(parts[parts.length - 2] || parts[0] || 'Task');
}

function classifyTrackModule(rel) {
  const norm = rel.replace(/\\/g, '/');
  const lower = norm.toLowerCase();

  if (lower.startsWith('backend/java script/')) return { track: 'backend', module: 'be-js' };
  if (lower.startsWith('backend/react/')) return { track: 'backend', module: 'be-react' };
  if (lower.startsWith('backend/')) {
    if (lower.includes('react')) return { track: 'backend', module: 'be-react' };
    return { track: 'backend', module: 'be-js' };
  }

  if (lower.startsWith('frontend/basic/')) return { track: 'frontend', module: 'html' };
  if (lower.startsWith('frontend/html/')) return { track: 'frontend', module: 'html' };
  if (lower.startsWith('frontend/css/')) return { track: 'frontend', module: 'css' };
  if (lower.startsWith('frontend/bootstrap/') || lower.startsWith('frontend/bootsstrap/')) return { track: 'frontend', module: 'bootstrap' };
  if (lower.startsWith('frontend/tailwindcss/')) return { track: 'frontend', module: 'tailwind' };
  if (lower.startsWith('frontend/javascript/')) return { track: 'frontend', module: 'javascript' };
  if (lower.startsWith('frontend/react/')) return { track: 'frontend', module: 'react' };
  if (lower.startsWith('frontend/sql/')) return { track: 'frontend', module: 'sql' };
  if (lower.startsWith('frontend/weekend/') || lower.startsWith('frontend/example/')) {
    return { track: 'frontend', module: 'weekend' };
  }
  if (lower.startsWith('frontend/')) return { track: 'frontend', module: 'weekend' };

  // Any top-level project folder (2/, POLICE/, PROJECTS/, or brand-new user projects!)
  return { track: 'projects', module: 'projects' };
}

function loadCustomProjects() {
  if (!fs.existsSync(CUSTOM_FILE)) return [];
  try {
    const arr = JSON.parse(readText(CUSTOM_FILE));
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function scanAllTasks(root = ROOT) {
  const tasks = [];
  const seenRel = new Set();

  function walk(dir) {
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    entries.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

    // Detect React project directory first (and do not descend into its src/)
    if (dir !== root && isReactDir(dir)) {
      const rel = path.relative(root, dir).replace(/\\/g, '/');
      if (seenRel.has(rel.toLowerCase())) return;
      seenRel.add(rel.toLowerCase());

      const slug = slugifyRel(rel);
      const { track, module } = classifyTrackModule(rel);
      const appFile = fs.existsSync(path.join(dir, 'src', 'App.jsx'))
        ? path.join(dir, 'src', 'App.jsx')
        : path.join(dir, 'src', 'App.tsx');
      const appCode = readText(appFile);
      const buildIdx = path.join(BUILDS_ROOT, slug, 'index.html');
      const distIdx = path.join(dir, 'dist', 'index.html');
      const isEmpty = !appCode.trim();
      const built = fs.existsSync(buildIdx) || fs.existsSync(distIdx);
      const url = fs.existsSync(buildIdx)
        ? toUrlPath(`rs200-hub/builds/${slug}/index.html`)
        : (fs.existsSync(distIdx) ? toUrlPath(`${rel}/dist/index.html`) : null);

      const sources = [{ name: path.basename(appFile), lang: 'jsx', code: appCode || '// Empty starter file' }];
      // Collect extra top-level component files in src/ (up to 4)
      try {
        const srcDir = path.join(dir, 'src');
        for (const sub of ['Timer.jsx', 'Timeout.jsx', 'Counter.jsx']) {
          const fp = path.join(srcDir, sub);
          if (fs.existsSync(fp)) sources.push({ name: sub, lang: 'jsx', code: readText(fp) });
        }
      } catch {}

      const task = {
        id: `react-${slug}`,
        slug,
        track,
        module,
        day: deriveDayLabel(rel),
        title: buildReactTitle(rel, appCode, path.basename(dir)),
        desc: built
          ? `Live pre-built React app inside ${rel}`
          : (isEmpty ? `Empty starter component (${rel})` : `New React project detected — click ⚡ Build & Run Now!`),
        type: 'react-build',
        built: !isEmpty && built,
        emptyStarter: isEmpty,
        needsBuild: !isEmpty && !built,
        relPath: rel,
        url,
        sources,
        badge: track === 'projects' ? 'Full App' : (appCode.includes('react-router') ? 'Router' : (appCode.includes('useEffect') ? 'useEffect' : (appCode.includes('useState') ? 'useState' : 'React'))),
        addedAt: Math.round(fs.statSync(dir).mtimeMs),
      };
      task.favicon = detectFavicon(task);
      tasks.push(task);
      return;
    }

    // Detect Express / Node / Python standalone backend folder
    const serverJs = path.join(dir, 'server.js');
    if (dir !== root && fs.existsSync(serverJs) && /backend|police/i.test(dir) && !/backend-node/i.test(dir)) {
      const rel = path.relative(root, dir).replace(/\\/g, '/');
      if (!seenRel.has(rel.toLowerCase())) {
        seenRel.add(rel.toLowerCase());
        const sources = [{ name: 'server.js', lang: 'javascript', code: readText(serverJs) }];
        const dbJs = path.join(dir, 'config', 'db.js');
        const apiJs = path.join(dir, 'routes', 'api.js');
        if (fs.existsSync(dbJs)) sources.push({ name: 'db.js', lang: 'javascript', code: readText(dbJs) });
        if (fs.existsSync(apiJs)) sources.push({ name: 'api.js', lang: 'javascript', code: readText(apiJs) });
        const { track, module } = classifyTrackModule(rel);
        const task = {
          id: `api-${slugifyRel(rel)}`,
          track,
          module,
          day: 'Backend API',
          title: `${niceName(path.basename(path.dirname(dir)))} Express API`,
          desc: `Node.js / Express backend server source (${rel}).`,
          type: 'text',
          relPath: rel,
          sources,
          badge: 'Express',
          addedAt: Math.round(fs.statSync(serverJs).mtimeMs),
        };
        task.favicon = detectFavicon(task);
        tasks.push(task);
      }
    }

    for (const ent of entries) {
      const full = path.join(dir, ent.name);
      const rel = path.relative(root, full).replace(/\\/g, '/');
      const lowerRel = rel.toLowerCase();

      if (ent.isDirectory()) {
        if (SKIP_DIRS.has(ent.name)) continue;
        // Skip assets folder containing static media/scripts linked from parent html
        if (ent.name.toLowerCase() === 'assets') {
          const parentHtml = path.join(dir, 'index.html');
          if (fs.existsSync(parentHtml)) continue;
        }
        walk(full);
        continue;
      }

      if (dir === root) continue;
      if (SKIP_HUB_HTML.has(lowerRel)) continue;
      if (seenRel.has(lowerRel)) continue;

      const ext = path.extname(ent.name).toLowerCase();
      const { track, module } = classifyTrackModule(rel);
      const stat = fs.statSync(full);

      if (ext === '.html' || ext === '.htm') {
        seenRel.add(lowerRel);
        const rawHtml = readText(full);
        const { inlined, sources: jsSources } = inlineLocalScripts(rawHtml, dir);
        const cssSources = findLinkedCssSources(rawHtml, dir);
        const hasJs = jsSources.length > 0 || /<script\b(?![^>]*src=)/i.test(rawHtml);
        const isBasicNote = lowerRel.startsWith('frontend/basic/');
        const isJsTrack = module === 'javascript' || module === 'be-js' || (module === 'weekend' && hasJs);

        const task = {
          id: `file-${slugifyRel(rel)}`,
          track,
          module,
          day: deriveDayLabel(rel),
          title: extractTitle(rawHtml, niceName(path.basename(ent.name))),
          desc: isBasicNote
            ? `Core web fundamentals notes (${ent.name}).`
            : (isJsTrack ? `Live JS execution & captured console telemetry (${rel}).` : `Live rendered page (${rel}).`),
          type: isBasicNote ? 'text' : (isJsTrack ? 'js-sandbox' : 'iframe'),
          preferTab: (module === 'be-js' || (module === 'javascript' && /console\./.test(inlined) && !/getElementById|querySelector/.test(inlined))) ? 'console' : 'preview',
          relPath: rel,
          url: toUrlPath(rel),
          inlineHtml: isJsTrack ? inlined : undefined,
          sources: [
            { name: ent.name, lang: isBasicNote ? 'text' : 'html', code: rawHtml },
            ...jsSources,
            ...cssSources,
          ],
          badge: isBasicNote ? 'Notes' : (module === 'be-js' ? 'JS Console' : (isJsTrack ? (/(getElementById|querySelector)/.test(inlined) ? 'DOM App' : 'Console') : niceName(module))),
          addedAt: Math.round(stat.mtimeMs),
        };
        task.favicon = detectFavicon(task);
        tasks.push(task);
      } else if (ext === '.sql') {
        seenRel.add(lowerRel);
        const code = readText(full);
        const task = {
          id: `sql-${slugifyRel(rel)}`,
          track: 'frontend',
          module: 'sql',
          day: deriveDayLabel(rel),
          title: niceName(ent.name),
          desc: `Interactive SQL schema builder & query runner (${rel}).`,
          type: 'sql',
          relPath: rel,
          sql: code,
          sources: [{ name: ent.name, lang: 'sql', code }],
          badge: /FOREIGN\s+KEY/i.test(code) ? 'PK / FK' : (/CREATE\s+TABLE/i.test(code) ? 'DDL' : 'SELECT'),
          addedAt: Math.round(stat.mtimeMs),
        };
        task.favicon = 'sql';
        tasks.push(task);
      } else if (ext === '.txt' && lowerRel.startsWith('frontend/basic/')) {
        seenRel.add(lowerRel);
        const code = readText(full);
        tasks.push({
          id: `txt-${slugifyRel(rel)}`,
          track: 'frontend',
          module: 'html',
          day: deriveDayLabel(rel),
          title: niceName(ent.name),
          desc: `Notes & reference (${rel}).`,
          type: 'text',
          relPath: rel,
          sources: [{ name: ent.name, lang: 'text', code }],
          badge: 'Notes',
          favicon: 'html',
          addedAt: Math.round(stat.mtimeMs),
        });
      } else if (
        ext === '.js' &&
        !lowerRel.includes('/assets/') &&
        !lowerRel.includes('/backend-node/') &&
        !lowerRel.includes('/police360-new/backend/') &&
        !/^(vite|eslint|postcss|tailwind)\.config\.js$/i.test(ent.name)
      ) {
        // Skip JS helper files that are already loaded by an HTML file in the same folder
        const hasSiblingHtml = fs.readdirSync(dir).some((fn) => /\.html?$/i.test(fn) && readText(path.join(dir, fn)).includes(ent.name));
        if (hasSiblingHtml) continue;
        seenRel.add(lowerRel);
        const code = readText(full);
        const isNodeCli = /readline|process\.stdin/.test(code);
        const isCommonJs = /\brequire\s*\(|\bmodule\.exports\b/.test(code);
        tasks.push({
          id: `${isNodeCli ? 'node' : 'jsfile'}-${slugifyRel(rel)}`,
          track,
          module: module === 'projects' ? 'be-js' : module,
          day: deriveDayLabel(rel),
          title: isNodeCli ? `${niceName(ent.name)} (Node CLI → Live)` : niceName(ent.name),
          desc: isNodeCli
            ? `Node.js script adapted into an interactive in-page runner (${rel}).`
            : `Standalone JavaScript file — runs live with console output (${rel}).`,
          type: isNodeCli ? 'node-sim' : (isCommonJs ? 'text' : 'js-sandbox'),
          preferTab: 'console',
          relPath: rel,
          inlineHtml: (isNodeCli || isCommonJs) ? undefined : `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;padding:18px;font-family:system-ui,sans-serif;background:#0e1015;color:#e5e7eb;}h3{margin:0 0 8px;color:#e0b36a;}p{color:#9ca3af;font-size:13px;}</style></head><body><h3>${ent.name}</h3><p>Executed live inside Senthil RS 200 Console Telemetry →</p><script>\n${code}\n</script></body></html>`,
          sources: [{ name: ent.name, lang: 'javascript', code }],
          badge: isNodeCli ? 'Node Sim' : 'JS Script',
          favicon: 'javascript',
          addedAt: Math.round(stat.mtimeMs),
        });
      }
    }
  }

  walk(root);

  // Merge user-added custom projects (from UI "+ Add Project" modal!)
  for (const cp of loadCustomProjects()) {
    tasks.unshift({
      ...cp,
      isCustom: true,
      favicon: cp.favicon || cp.module || 'rs200',
    });
  }

  return tasks;
}

export function writeTasksBundle(root = ROOT) {
  const tasks = scanAllTasks(root);
  const meta = {
    generatedAt: new Date().toISOString(),
    total: tasks.length,
    autoDiscovered: true,
  };
  const out = `// AUTO-GENERATED BY rs200-hub/scanner.mjs — DO NOT EDIT MANUALLY\nwindow.RS200_META = ${JSON.stringify(meta)};\nwindow.RS200_TASKS = ${JSON.stringify(tasks, null, 2)};\n`;
  fs.writeFileSync(TASKS_JS_FILE, out, 'utf8');
  return { tasks, meta };
}
