import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, CUSTOM_FILE, scanAllTasks, writeTasksBundle } from './scanner.mjs';
import { buildSingleReactApp } from './build_react_apps.mjs';

const PORT = Number(process.env.PORT || 5520);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
  '.sql': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

let lastScan = writeTasksBundle().meta;
let watchTimer = null;
let autoBuilding = new Set();

// Automatically rescan & auto-build any newly dropped React project inside E:\SLA\FULL STACK
function startWatcher() {
  try {
    fs.watch(ROOT, { recursive: true }, (eventType, filename) => {
      if (!filename) return;
      const norm = filename.replace(/\\/g, '/');
      if (
        norm.includes('node_modules/') ||
        norm.includes('.git/') ||
        norm.startsWith('rs200-hub/tasks-data.js') ||
        norm.startsWith('rs200-hub/builds/')
      ) return;
      clearTimeout(watchTimer);
      watchTimer = setTimeout(async () => {
        try {
          const { tasks, meta } = writeTasksBundle();
          lastScan = meta;
          console.log(`[AUTO-SYNC] Detected change (${norm}) -> ${lastScan.total} projects indexed`);
          // Auto-build newly added runnable React projects!
          for (const t of tasks) {
            if (t.type === 'react-build' && t.needsBuild && !autoBuilding.has(t.relPath)) {
              autoBuilding.add(t.relPath);
              console.log(`[AUTO-BUILD] Building new React project: ${t.relPath}`);
              const res = await buildSingleReactApp(t.relPath);
              if (res.ok) {
                lastScan = writeTasksBundle().meta;
                console.log(`[AUTO-BUILD] Ready -> ${t.relPath}`);
              }
              autoBuilding.delete(t.relPath);
            }
          }
        } catch (err) {
          console.error('[AUTO-SYNC] Error:', err.message);
        }
      }, 900);
    });
    console.log('[AUTO-SYNC] Watching E:\\SLA\\FULL STACK for newly added projects (auto-build ON)...');
  } catch (err) {
    console.warn('[AUTO-SYNC] Watcher unavailable:', err.message);
  }
}

function sendJson(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => {
      raw += c;
      if (raw.length > 2 * 1024 * 1024) reject(new Error('Body too large'));
    });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

function readCustomList() {
  if (!fs.existsSync(CUSTOM_FILE)) return [];
  try {
    const data = JSON.parse(fs.readFileSync(CUSTOM_FILE, 'utf8'));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function writeCustomList(list) {
  fs.writeFileSync(CUSTOM_FILE, JSON.stringify(list, null, 2), 'utf8');
  lastScan = writeTasksBundle().meta;
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = decodeURIComponent(urlObj.pathname);

  // ---------------- LIVE AUTO-SYNC API ----------------
  if (pathname === '/api/catalog' && req.method === 'GET') {
    const tasks = scanAllTasks();
    return sendJson(res, 200, {
      ok: true,
      autoSync: true,
      lastScan: lastScan.generatedAt,
      total: tasks.length,
      tasks,
    });
  }

  if (pathname === '/api/rescan' && req.method === 'POST') {
    const { tasks, meta } = writeTasksBundle();
    lastScan = meta;
    return sendJson(res, 200, { ok: true, total: tasks.length, lastScan: meta.generatedAt, tasks });
  }

  if (pathname === '/api/build-react' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      if (!body.relPath) return sendJson(res, 400, { ok: false, error: 'Missing relPath' });
      const result = await buildSingleReactApp(body.relPath);
      if (result.ok) {
        const { tasks, meta } = writeTasksBundle();
        lastScan = meta;
        return sendJson(res, 200, { ok: true, result, total: tasks.length, tasks });
      }
      return sendJson(res, 500, { ok: false, result });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  if (pathname === '/api/custom-projects' && req.method === 'GET') {
    return sendJson(res, 200, { ok: true, projects: readCustomList() });
  }

  if (pathname === '/api/custom-projects' && req.method === 'POST') {
    try {
      const b = await readBody(req);
      const title = String(b.title || '').trim();
      if (!title) return sendJson(res, 400, { ok: false, error: 'Project title is required' });
      const track = ['frontend', 'backend', 'projects'].includes(b.track) ? b.track : 'projects';
      const module = String(b.module || (track === 'backend' ? 'be-js' : (track === 'frontend' ? 'weekend' : 'projects')));
      const mode = b.mode || 'html'; // 'html' | 'url' | 'note'
      const item = {
        id: `custom-${Date.now()}`,
        track,
        module,
        day: String(b.day || 'My Project'),
        title,
        desc: String(b.desc || 'Added directly from RS 200 Garage Manager.'),
        badge: String(b.badge || 'Custom'),
        favicon: module,
        addedAt: Date.now(),
      };
      if (mode === 'url' && b.url) {
        item.type = 'iframe';
        item.url = String(b.url).trim();
        item.relPath = item.url;
        item.sources = [{ name: 'link.txt', lang: 'text', code: item.url }];
      } else if (mode === 'html') {
        const code = String(b.code || `<h2>${title}</h2>\n<script>console.log("${title} running live!");</script>`);
        item.type = 'js-sandbox';
        item.preferTab = /console\./.test(code) ? 'console' : 'preview';
        item.inlineHtml = code;
        item.relPath = 'custom://in-page';
        item.sources = [{ name: 'index.html', lang: 'html', code }];
      } else {
        const code = String(b.code || '// Project notes');
        item.type = 'text';
        item.relPath = 'custom://notes';
        item.sources = [{ name: 'notes.txt', lang: 'text', code }];
      }
      const list = readCustomList();
      list.unshift(item);
      writeCustomList(list);
      return sendJson(res, 201, { ok: true, project: item, total: scanAllTasks().length });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  if (pathname.startsWith('/api/custom-projects/') && req.method === 'DELETE') {
    const id = pathname.slice('/api/custom-projects/'.length);
    const list = readCustomList().filter((p) => p.id !== id);
    writeCustomList(list);
    return sendJson(res, 200, { ok: true, total: scanAllTasks().length });
  }

  // ---------------- STATIC FILE SERVING ----------------
  let reqPath = pathname === '/' ? '/index.html' : pathname;
  const safePath = path.normalize(path.join(ROOT, reqPath));
  if (!safePath.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  let target = safePath;
  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
    target = path.join(target, 'index.html');
  }
  if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end(`Not Found: ${reqPath}`);
  }
  const ext = path.extname(target).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.html' || ext === '.js' || ext === '.css' ? 'no-cache' : 'public, max-age=3600',
  });
  fs.createReadStream(target).pipe(res);
});

server.listen(PORT, () => {
  console.log(`\n=========================================================`);
  console.log(`  BLACK PULSAR RS 200 — LIVE AUTO-SYNC SERVER`);
  console.log(`  URL: http://localhost:${PORT}/index.html`);
  console.log(`  Indexed Projects: ${lastScan.total}`);
  console.log(`=========================================================\n`);
  startWatcher();
});
