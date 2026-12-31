// =====================================================================
//  SENTHIL • RS 200 MERN Full Stack Garage — Restored 5-Slide + Gear UI
//  Includes: 5-Slide Auto Hero (Poster/RS200/Exhaust/AGV/Jacket),
//  Riding Gadgets HUD, Race Game, Mild Gear-Shift Click, SSE Auto-Sync,
//  <base href> JS Sandbox & React Live Console Telemetry Bridge!
// =====================================================================
(function () {
  const GADGETS = window.RS200_GADGETS || {};
  let TASKS = Array.isArray(window.RS200_TASKS) ? window.RS200_TASKS.slice() : [];

  const FAVICON_MAP = {
    rs200: 'rs200-hub/favicons/rs200.svg',
    home: 'rs200-hub/favicons/rs200.svg',
    frontend: 'rs200-hub/favicons/frontend.svg',
    backend: 'rs200-hub/favicons/backend.svg',
    html: 'rs200-hub/favicons/html.svg',
    css: 'rs200-hub/favicons/css.svg',
    bootstrap: 'rs200-hub/favicons/bootstrap.svg',
    tailwind: 'rs200-hub/favicons/tailwind.svg',
    javascript: 'rs200-hub/favicons/javascript.svg',
    react: 'rs200-hub/favicons/react.svg',
    sql: 'rs200-hub/favicons/sql.svg',
    weekend: 'rs200-hub/favicons/diwali.svg',
    diwali: 'rs200-hub/favicons/diwali.svg',
    'be-js': 'rs200-hub/favicons/javascript.svg',
    'be-react': 'rs200-hub/favicons/react.svg',
    projects: 'rs200-hub/favicons/police360.svg',
    police360: 'rs200-hub/favicons/police360.svg',
  };

  const MODULE_META = {
    html:       { label: 'HTML & Basics',  color: '#ff6d2b', desc: 'Structure, forms, semantic tags, Git & web basics.' },
    css:        { label: 'CSS',            color: '#3b9eff', desc: 'Layouts, Flexbox, cards, shadows & landing clones.' },
    bootstrap:  { label: 'Bootstrap',      color: '#a855f7', desc: 'Responsive 12-col grids & reusable UI components.' },
    tailwind:   { label: 'Tailwind CSS',   color: '#06e0cf', desc: 'Modern utility-first designs & Decathlon UI clone.' },
    javascript: { label: 'JavaScript',     color: '#ffcf24', desc: 'Console logs, DOM apps, calculator & Auth storage.' },
    react:      { label: 'React',          color: '#38bdf8', desc: 'Pre-built React 19 apps with live console telemetry.' },
    sql:        { label: 'SQL',            color: '#34d399', desc: 'Interactive DDL schema builder & query runner.' },
    weekend:    { label: 'Weekend & Extra',color: '#f472b6', desc: 'Diwali React project, Node filter, login & examples.' },
    'be-js':    { label: 'Backend JS',     color: '#ff9500', desc: 'Scope, closures, arrays & live console output.' },
    'be-react': { label: 'Backend React',  color: '#a855f7', desc: 'State, handlers, useEffect, timers & CRUD React apps.' },
    projects:   { label: 'Projects & API', color: '#22d37f', desc: 'Police360 dashboards, Express API & custom projects.' },
  };

  const TRACK_MODULES = {
    frontend: ['html', 'css', 'bootstrap', 'tailwind', 'javascript', 'react', 'sql', 'weekend'],
    backend:  ['be-js', 'be-react'],
    projects: ['projects'],
  };

  const state = {
    view: 'home',
    track: null,
    module: null,
    search: '',
    statusFilter: 'all',
    currentTask: null,
    activeTab: 'output',
    runId: 0,
    tasksRunCount: Number(localStorage.getItem('rs200_trip') || 0),
    unlocked: new Set(JSON.parse(localStorage.getItem('rs200_unlocked') || '["home"]')),
    favs: new Set(JSON.parse(localStorage.getItem('rs200_favs') || '[]')),
    done: new Set(JSON.parse(localStorage.getItem('rs200_done') || '[]')),
    localCustom: JSON.parse(localStorage.getItem('rs200_local_custom') || '[]'),
    liveServer: false,
    logs: [],
    currentCodeIdx: 0,
    rpm: 1400,
    slideIdx: 0,
    slideTimer: null,
    slidePaused: false,
    knownIds: new Set(TASKS.map((t) => t.id)),
    game: null,
  };

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function saveSets() {
    localStorage.setItem('rs200_favs', JSON.stringify([...state.favs]));
    localStorage.setItem('rs200_done', JSON.stringify([...state.done]));
    localStorage.setItem('rs200_local_custom', JSON.stringify(state.localCustom));
  }

  function toast(msg, kind = 'info') {
    const stack = $('#toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(16px)'; el.style.transition = '0.22s'; setTimeout(() => el.remove(), 230); }, 3000);
  }

  const getFaviconUrl = (k) => FAVICON_MAP[k] || FAVICON_MAP.rs200;
  function setPageIdentity(key, title) {
    const href = getFaviconUrl(key);
    if ($('#appFavicon')) $('#appFavicon').href = `${href}?v=${key}`;
    if (title) document.title = title;
    if ($('#runnerFavIcon')) $('#runnerFavIcon').src = href;
  }

  // =========================================================
  //  5-SLIDE AUTO-ROTATING HERO (4s, pause on hover)
  // =========================================================
  function restartSlideTimer() {
    clearInterval(state.slideTimer);
    if (!state.slidePaused) state.slideTimer = setInterval(() => showSlide(state.slideIdx + 1), 4000);
  }
  function showSlide(idx) {
    const slides = $$('.hero-slide'), dots = $$('.s-dot'), bar = $('#slideProgress');
    if (!slides.length) return;
    state.slideIdx = (idx + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle('active', i === state.slideIdx));
    dots.forEach((d, i) => d.classList.toggle('active', i === state.slideIdx));
    if (bar) { bar.classList.remove('running'); void bar.offsetWidth; if (!state.slidePaused) bar.classList.add('running'); }
    restartSlideTimer();
  }
  function initSlider() {
    const slider = $('#heroSlider');
    slider.addEventListener('mouseenter', () => { state.slidePaused = true; clearInterval(state.slideTimer); $('#slideProgress').style.animationPlayState = 'paused'; });
    slider.addEventListener('mouseleave', () => { state.slidePaused = false; $('#slideProgress').style.animationPlayState = 'running'; restartSlideTimer(); });
    $('#slidePrev').onclick = () => { window.rs200Audio.taskBlip(); showSlide(state.slideIdx - 1); };
    $('#slideNext').onclick = () => { window.rs200Audio.taskBlip(); showSlide(state.slideIdx + 1); };
    $$('.s-dot').forEach((d) => { d.onclick = () => { window.rs200Audio.taskBlip(); showSlide(Number(d.dataset.dot)); }; });
    showSlide(0);
  }

  // =========================================================
  //  RPM BAR & GADGET HUD
  // =========================================================
  function initRpmBars() {
    const wrap = $('#rpmBars'); if (!wrap) return;
    wrap.innerHTML = '';
    for (let i = 0; i < 18; i++) { const d = document.createElement('div'); d.className = 'rpm-seg'; wrap.appendChild(d); }
  }
  function renderRpm(rpm) {
    state.rpm = rpm;
    if ($('#rpmText')) $('#rpmText').textContent = `${Math.round(rpm).toLocaleString()} RPM`;
    const segs = $$('.rpm-seg'), lit = Math.round((Math.max(0, rpm - 900) / 10500) * segs.length);
    segs.forEach((s, i) => { s.classList.remove('on', 'mid', 'red'); if (i < lit) { s.classList.add('on'); if (i >= 14) s.classList.add('red'); else if (i >= 10) s.classList.add('mid'); } });
  }
  let rpmAnim = null;
  function pulseShift(peak = 7600, speed = 72, gear = '1') {
    if ($('#gearVal')) $('#gearVal').textContent = String(gear);
    if ($('#spdVal')) $('#spdVal').textContent = String(speed);
    clearInterval(rpmAnim);
    let phase = 'up', cur = 1600;
    rpmAnim = setInterval(() => {
      if (phase === 'up') { cur += 980; if (cur >= peak) { cur = peak; phase = 'down'; } }
      else { cur -= 480; if (cur <= 1400) { cur = 1400; clearInterval(rpmAnim); } }
      renderRpm(cur);
    }, 30);
  }
  function flashSweep() {
    const el = $('#headlightSweep'); if (!el) return;
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }
  function updateGadgetHUD(key) {
    const g = GADGETS[key] || GADGETS.home;
    state.unlocked.add(g.id);
    localStorage.setItem('rs200_unlocked', JSON.stringify([...state.unlocked]));
    const hud = $('#gadgetHud');
    hud.style.setProperty('--gadget-accent', g.accent);
    hud.classList.remove('animate-in'); void hud.offsetWidth; hud.classList.add('animate-in');
    $('#gadgetVisual').innerHTML = g.svg;
    $('#gadgetCat').textContent = `GEAR ${g.gear} • ${g.category}`;
    $('#gadgetName').textContent = g.gadgetName;
    $('#gadgetDesc').textContent = g.desc;
    $('#gadgetSpec').innerHTML = `${escapeHtml(g.spec)}<span class="unlocked-count">✓ ${state.unlocked.size} / ${Object.keys(GADGETS).length} GEAR UNLOCKED</span>`;
    renderKitStrip(g.id);
  }
  function renderKitStrip(currentId) {
    const strip = $('#kitStrip'); if (!strip) return;
    strip.innerHTML = `<span class="kit-label">Riding Kit:</span>`;
    Object.values(GADGETS).forEach((g) => {
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'kit-chip' + (state.unlocked.has(g.id) ? ' unlocked' : '') + (g.id === currentId ? ' current' : '');
      b.textContent = `${state.unlocked.has(g.id) ? '✓' : '🔒'} ${g.gadgetName.split('&')[0].trim()}`;
      b.onclick = () => {
        if (g.id === 'home') goHome();
        else if (['frontend', 'backend', 'projects'].includes(g.id)) goTrack(g.id);
        else if (['be-js', 'be-react'].includes(g.id)) goModule('backend', g.id);
        else goModule('frontend', g.id);
      };
      strip.appendChild(b);
    });
  }

  // =========================================================
  //  REAL-TIME SSE AUTO-SYNC
  // =========================================================
  const mergeLocalCustom = (srv) => { const ids = new Set(srv.map((t) => t.id)); return [...state.localCustom.filter((c) => !ids.has(c.id)), ...srv]; };
  function applyCatalog(nextTasks, announce = false) {
    const merged = mergeLocalCustom(nextTasks);
    const added = merged.filter((t) => !state.knownIds.has(t.id));
    TASKS = merged; state.knownIds = new Set(TASKS.map((t) => t.id));
    updateAllCounts();
    if (state.view === 'track' && state.track) renderBayGrid(state.track);
    if (state.view === 'tasks' && state.module) renderModuleView();
    if (announce && added.length) toast(`⚡ Auto-added ${added.length} new project(s): ${added[0].title}`, 'ok');
    return added.length;
  }
  function setSyncBadge(live, count = TASKS.length) {
    const b = $('#syncBadge'); if (!b) return;
    b.className = 'sync-badge' + (live ? ' live' : '');
    b.textContent = live ? `● Live Auto-Add • ${count}` : `● Local • ${count}`;
  }
  function connectSSE() {
    if (location.protocol === 'file:' || typeof EventSource === 'undefined') return;
    try {
      const es = new EventSource('/api/events');
      es.onmessage = (ev) => {
        const d = JSON.parse(ev.data);
        if (d.type === 'connected') { state.liveServer = true; setSyncBadge(true, d.total); }
        else if (d.type === 'sync' && Array.isArray(d.tasks)) { state.liveServer = true; setSyncBadge(true, d.total); applyCatalog(d.tasks, true); }
      };
    } catch {}
  }
  async function syncCatalog(manual = false) {
    if (location.protocol === 'file:') { setSyncBadge(false); if (manual) toast('Run START_RS200.bat for auto-sync!', 'warn'); return; }
    try {
      const res = await fetch(manual ? '/api/rescan' : '/api/catalog', { method: manual ? 'POST' : 'GET', cache: 'no-store' });
      const data = await res.json();
      if (data && Array.isArray(data.tasks)) {
        state.liveServer = true; setSyncBadge(true, data.total);
        const added = applyCatalog(data.tasks, !manual);
        if (manual) toast(added > 0 ? `✓ Synced ${added} new project(s)!` : `✓ All ${data.total} projects synced`, 'ok');
      }
    } catch { setSyncBadge(false); }
  }

  // =========================================================
  //  COUNTS, VIEWS & NAVIGATION
  // =========================================================
  function updateAllCounts() {
    const fe = TASKS.filter((t) => t.track === 'frontend');
    const be = TASKS.filter((t) => t.track === 'backend');
    const pr = TASKS.filter((t) => t.track === 'projects');
    const dFe = fe.filter((t) => state.done.has(t.id)).length;
    const dBe = be.filter((t) => state.done.has(t.id)).length;
    const dPr = pr.filter((t) => state.done.has(t.id)).length;
    const pct = TASKS.length ? Math.round(((dFe + dBe + dPr) / TASKS.length) * 100) : 0;

    $('#statTotal').textContent = TASKS.length;
    $('#statFe').textContent = fe.length;
    $('#statBe').textContent = be.length;
    $('#statProj').textContent = pr.length;
    $('#statDone').textContent = `${pct}%`;
    $('#portalFeCount').textContent = `${fe.length} Tasks`;
    $('#portalBeCount').textContent = `${be.length} Tasks`;
    $('#portalProjCount').textContent = `${pr.length} Apps`;
    $('#progFeBar').style.width = `${fe.length ? (dFe / fe.length) * 100 : 0}%`;
    $('#progBeBar').style.width = `${be.length ? (dBe / be.length) * 100 : 0}%`;
    $('#progProjBar').style.width = `${pr.length ? (dPr / pr.length) * 100 : 0}%`;
    $('#progFeText').textContent = `${dFe} / ${fe.length}`;
    $('#progBeText').textContent = `${dBe} / ${be.length}`;
    $('#progProjText').textContent = `${dPr} / ${pr.length}`;
    const best = Number(localStorage.getItem('rs200_best_senthil') || 0);
    if ($('#portalBestScore')) $('#portalBestScore').textContent = `Best ${best.toLocaleString()}`;
  }

  function updateBackBtn() { $('#globalBackBtn').classList.toggle('visible', state.view !== 'home' || Boolean(state.currentTask)); }
  function showOnlyView(v) {
    if (v !== 'game' && state.game) state.game.stop();
    state.view = v;
    $('#viewHome').classList.toggle('active', v === 'home');
    $('#viewTrack').classList.toggle('active', v === 'track');
    $('#viewTasks').classList.toggle('active', v === 'tasks');
    $('#viewGame').classList.toggle('active', v === 'game');
    $$('.qnav-btn').forEach((b) => {
      if (b.hasAttribute('data-nav-home')) b.classList.toggle('active', v === 'home');
      else if (b.id === 'btnNavRace') b.classList.toggle('active', v === 'game');
      else b.classList.toggle('active', b.dataset.navTrack === state.track && (v === 'track' || v === 'tasks'));
    });
    renderBreadcrumb(); updateBackBtn();
  }
  function renderBreadcrumb() {
    const bc = $('#breadcrumb');
    if (state.view === 'home') bc.innerHTML = `<span class="bc-cur">🏠 SENTHIL · Home</span>`;
    else if (state.view === 'game') bc.innerHTML = `<button class="bc-btn" id="bcHome">Home</button><span class="bc-sep">›</span><span class="bc-cur">RS 200 Race Game</span>`;
    else if (state.view === 'track') bc.innerHTML = `<button class="bc-btn" id="bcHome">Home</button><span class="bc-sep">›</span><span class="bc-cur">${state.track.toUpperCase()}</span>`;
    else bc.innerHTML = `<button class="bc-btn" id="bcHome">Home</button><span class="bc-sep">›</span><button class="bc-btn" id="bcTrack">${state.track.toUpperCase()}</button><span class="bc-sep">›</span><span class="bc-cur">${escapeHtml(MODULE_META[state.module]?.label || state.module)}</span>`;
    if ($('#bcHome')) $('#bcHome').onclick = () => goHome();
    if ($('#bcTrack')) $('#bcTrack').onclick = () => goTrack(state.track);
  }
  function pushHist(hash) { if (location.hash !== hash) try { history.pushState({}, '', hash); } catch {} }
  function stepBack() {
    if (state.currentTask) { closeRunner(); window.rs200Audio.shiftRev(2); renderTaskGrid(); updateBackBtn(); return; }
    if (state.view === 'tasks') { if (state.track === 'projects') goHome(); else goTrack(state.track); return; }
    goHome();
  }

  function goHome(fromPop = false) {
    closeRunner(); state.track = null; state.module = null;
    window.rs200Audio.ignite(); pulseShift(5200, 0, 'N'); flashSweep();
    updateGadgetHUD('home'); setPageIdentity('rs200', 'SENTHIL • RS 200 MERN Full Stack Developer');
    updateAllCounts(); showOnlyView('home'); if (!fromPop) pushHist('#home');
  }
  function goTrack(track, fromPop = false) {
    closeRunner(); state.track = track; state.module = null;
    const g = GADGETS[track] || GADGETS.home;
    window.rs200Audio.shiftRev(g.gear === 'N' ? 1 : Number(g.gear) || 3);
    pulseShift(g.rpmPeak, g.speed, g.gear); flashSweep();
    updateGadgetHUD(track); setPageIdentity(track, `${track.toUpperCase()} • SENTHIL RS 200`);
    if (track === 'projects') { state.module = 'projects'; renderModuleView(); showOnlyView('tasks'); if (!fromPop) pushHist('#projects'); $('#navStrip').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    $('#trackViewTitle').textContent = track === 'frontend' ? 'FRONTEND GARAGE BAYS' : 'BACKEND POWERTRAIN BAYS';
    $('#trackViewSub').textContent = track === 'frontend' ? 'HTML, CSS, Bootstrap, Tailwind, JavaScript, React, SQL & Weekend tasks.' : 'Backend JS console tasks & Backend React apps.';
    renderBayGrid(track); showOnlyView('track'); if (!fromPop) pushHist(`#${track}`);
    $('#navStrip').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function goGame(fromPop = false) {
    closeRunner(); window.rs200Audio.shiftRev(4); pulseShift(9200, 138, 4); flashSweep();
    setPageIdentity('rs200', 'RS 200 Night Rush • SENTHIL');
    showOnlyView('game'); if (!fromPop) pushHist('#race');
    if (!state.game) state.game = new window.RS200RaceGame($('#raceCanvas'));
    state.game._syncHud(); $('#navStrip').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function renderBayGrid(track) {
    const grid = $('#bayGrid'); grid.innerHTML = '';
    (TRACK_MODULES[track] || []).forEach((mk) => {
      const meta = MODULE_META[mk], g = GADGETS[mk] || GADGETS[track];
      const list = TASKS.filter((t) => t.module === mk);
      const doneCnt = list.filter((t) => state.done.has(t.id)).length;
      const pct = list.length ? Math.round((doneCnt / list.length) * 100) : 0;
      const card = document.createElement('button'); card.type = 'button'; card.className = 'bay-card';
      card.style.setProperty('--bay-color', meta.color);
      card.innerHTML = `<div class="bay-head"><div class="bay-svg">${g ? g.svg : ''}</div><span class="bay-count">${list.length} Task${list.length === 1 ? '' : 's'}</span></div><h4>${escapeHtml(meta.label)}</h4><p>${escapeHtml(meta.desc)}</p><div class="portal-progress" style="margin-bottom:10px;"><div class="pp-bar"><span style="width:${pct}%;background:${meta.color};"></span></div><small>${doneCnt}/${list.length}</small></div><div class="bay-foot"><span>GEAR ${g.gear}</span><span>ENTER →</span></div>`;
      card.onclick = () => goModule(track, mk); grid.appendChild(card);
    });
  }
  function goModule(track, modKey, fromPop = false) {
    closeRunner(); state.track = track; state.module = modKey; state.search = '';
    if ($('#taskSearch')) $('#taskSearch').value = '';
    const g = GADGETS[modKey] || GADGETS[track] || GADGETS.home;
    window.rs200Audio.shiftRev(g.gear === 'N' ? 1 : Number(g.gear) || 3);
    pulseShift(g.rpmPeak, g.speed, g.gear); flashSweep(); updateGadgetHUD(modKey);
    setPageIdentity(modKey, `${MODULE_META[modKey]?.label || modKey} • SENTHIL RS 200`);
    renderModuleView(); showOnlyView('tasks'); if (!fromPop) pushHist(`#${track}/${modKey}`);
    $('#navStrip').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function renderModuleView() {
    const meta = MODULE_META[state.module] || { label: state.module, desc: '' };
    $('#tasksViewTitle').textContent = `${meta.label.toUpperCase()} — TASK ARENA`;
    $('#tasksViewSub').textContent = meta.desc;
    const wrap = $('#moduleTabs'); wrap.innerHTML = '';
    (TRACK_MODULES[state.track] || []).forEach((mk) => {
      const m = MODULE_META[mk], cnt = TASKS.filter((t) => t.module === mk).length;
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'mod-tab' + (state.module === mk ? ' active' : '');
      b.innerHTML = `${escapeHtml(m.label)} <span class="cnt">${cnt}</span>`;
      b.onclick = () => goModule(state.track, mk); wrap.appendChild(b);
    });
    renderTaskGrid();
  }
  function getFilteredTasks() {
    const q = state.search.trim().toLowerCase();
    return TASKS.filter((t) => {
      if (state.module && t.module !== state.module) return false;
      if (state.statusFilter === 'fav' && !state.favs.has(t.id)) return false;
      if (state.statusFilter === 'done' && !state.done.has(t.id)) return false;
      if (state.statusFilter === 'todo' && state.done.has(t.id)) return false;
      return !q || (t.title + ' ' + t.day + ' ' + t.desc + ' ' + (t.badge || '')).toLowerCase().includes(q);
    });
  }
  function toggleFav(id) { state.favs.has(id) ? state.favs.delete(id) : state.favs.add(id); saveSets(); renderTaskGrid(); syncStageBtns(); }
  function toggleDone(id) { state.done.has(id) ? state.done.delete(id) : (state.done.add(id), toast('✓ Completed!', 'ok')); saveSets(); updateAllCounts(); renderTaskGrid(); syncStageBtns(); }
  async function deleteCustom(t) {
    if (state.liveServer && !t.localOnly) { await fetch(`/api/custom-projects/${encodeURIComponent(t.id)}`, { method: 'DELETE' }).catch(() => {}); await syncCatalog(false); }
    else { state.localCustom = state.localCustom.filter((p) => p.id !== t.id); saveSets(); TASKS = TASKS.filter((p) => p.id !== t.id); updateAllCounts(); renderTaskGrid(); }
  }
  function renderTaskGrid() {
    const grid = $('#taskGrid'), list = getFilteredTasks();
    if (!list.length) { grid.innerHTML = `<div class="notice-box" style="grid-column:1/-1;margin:8px auto;"><h4>No matching tasks</h4></div>`; return; }
    grid.innerHTML = ''; const now = Date.now();
    list.forEach((t, idx) => {
      const isFav = state.favs.has(t.id), isDone = state.done.has(t.id), isNew = t.addedAt && (now - t.addedAt) < 1000 * 60 * 60 * 24 * 3;
      const card = document.createElement('article');
      card.className = `race-card mod-${t.module}` + (state.currentTask?.id === t.id ? ' running' : '') + (isDone ? ' is-done' : '') + (isNew ? ' is-new' : '');
      const kind = { iframe: 'LIVE UI', 'js-sandbox': 'JS RUN', 'react-build': t.emptyStarter ? 'EMPTY' : (t.needsBuild ? 'BUILD' : 'REACT'), sql: 'SQL', 'node-sim': 'NODE', text: 'CODE' }[t.type] || 'RUN';
      card.innerHTML = `<div class="rc-num-plate"><span>${isDone ? '✓' : String(idx + 1).padStart(2, '0')}</span><small>${kind}</small></div><div class="rc-body"><div class="rc-meta"><span class="rc-day">${escapeHtml(t.day)}</span><span class="rc-badge">${escapeHtml(t.badge || t.module)}</span>${isNew ? '<span class="new-pill">NEW</span>' : ''}</div><h4>${escapeHtml(t.title)}</h4><p>${escapeHtml(t.desc)}</p></div><div class="rc-actions"><button type="button" class="rc-mini fav ${isFav ? 'on' : ''}">${isFav ? '★' : '☆'}</button><button type="button" class="rc-mini done ${isDone ? 'on' : ''}">${isDone ? '✓' : '○'}</button>${t.isCustom ? '<button type="button" class="rc-mini del">🗑</button>' : ''}<div class="rc-go">▶</div></div>`;
      card.querySelector('.rc-mini.fav').onclick = (e) => { e.stopPropagation(); toggleFav(t.id); };
      card.querySelector('.rc-mini.done').onclick = (e) => { e.stopPropagation(); toggleDone(t.id); };
      const del = card.querySelector('.rc-mini.del'); if (del) del.onclick = (e) => { e.stopPropagation(); deleteCustom(t); };
      card.onclick = () => runTask(t); grid.appendChild(card);
    });
  }

  // =========================================================
  //  IN-PAGE RUNNER (JS <base href> + REACT CONSOLE BRIDGE)
  // =========================================================
  const formatArg = (a) => typeof a === 'string' ? a : (() => { try { return JSON.stringify(a, null, 2); } catch { return String(a); } })();
  function appendLog(level, text) { state.logs.push({ level, text, time: new Date().toLocaleTimeString() }); renderLogs(); }
  function renderLogs() {
    [$('#inlineConsoleLogs'), $('#fullConsoleLogs')].filter(Boolean).forEach((el) => {
      el.innerHTML = state.logs.length
        ? state.logs.map((l) => `<div class="log-line ${escapeHtml(l.level)}"><span class="log-meta">[${l.time}] ${l.level.toUpperCase()}</span>${escapeHtml(l.text)}</div>`).join('')
        : `<div class="log-line empty">Console ready — any console.log / warn / error / alert appears here.</div>`;
      el.scrollTop = el.scrollHeight;
    });
  }
  window.addEventListener('message', (ev) => {
    const d = ev.data; if (!d) return;
    if (d.type === 'RS200_LOG' && d.runId === state.runId) appendLog(d.level || 'log', (d.args || []).map(formatArg).join(' '));
    else if (d.type === 'RS200_REACT_LOG' && state.currentTask) appendLog(d.level || 'log', (d.args || []).map(formatArg).join(' '));
  });
  function buildInstrumentedHtml(rawHtml, runId, relPath) {
    let baseTag = '';
    if (location.protocol !== 'file:' && relPath && relPath.includes('/') && !relPath.startsWith('custom://') && !relPath.startsWith('local://')) {
      baseTag = `<base href="${location.origin}/${relPath.split('/').slice(0, -1).map(encodeURIComponent).join('/')}/">`;
    }
    const shim = `<script>(function(){var rid=${runId};function send(l,a){try{var s=Array.prototype.slice.call(a).map(function(x){if(x instanceof Error)return x.name+': '+x.message;if(typeof x==='object'&&x!==null){try{return JSON.parse(JSON.stringify(x));}catch(e){return String(x);}}return x;});parent.postMessage({type:'RS200_LOG',runId:rid,level:l,args:s},'*');}catch(e){}}['log','info','warn','error','debug'].forEach(function(m){var o=console[m];console[m]=function(){send(m==='debug'?'log':m,arguments);if(o)return o.apply(console,arguments);};});console.table=function(d){send('log',['[TABLE]',d]);};window.alert=function(msg){send('alert',['ALERT → '+String(msg)]);var d=document.createElement('div');d.textContent='🔔 '+String(msg);d.style.cssText='position:fixed;bottom:14px;right:14px;z-index:99999;background:#1e1635;color:#f3e8ff;border:1px solid #c084fc;padding:10px 14px;border-radius:10px;font:600 13px sans-serif';(document.body||document.documentElement).appendChild(d);setTimeout(function(){d.remove();},3500);};var op=window.prompt;window.prompt=function(q,df){var r=op?op(q,df):df;send('info',['PROMPT "'+q+'" →',r]);return r;};window.addEventListener('error',function(e){send('error',[e.message]);});})();<\/script>`;
    return /<head[^>]*>/i.test(rawHtml) ? rawHtml.replace(/<head[^>]*>/i, (m) => m + baseTag + shim) : baseTag + shim + rawHtml;
  }
  function highlightCode(code) {
    return escapeHtml(code)
      .replace(/(\/\/[^\n]*|\/\*[\s\S]*?\*\/|&lt;!--[\s\S]*?--&gt;)/g, '<span class="tok-com">$1</span>')
      .replace(/(&quot;[^&]*?&quot;|&#39;[^&]*?&#39;|`[^`]*?`)/g, '<span class="tok-str">$1</span>')
      .replace(/\b(const|let|var|function|return|import|export|default|from|if|else|for|while|new|async|await|try|catch|CREATE|TABLE|INSERT|INTO|VALUES|SELECT|FROM|WHERE|PRIMARY|KEY|FOREIGN|REFERENCES|DATABASE|USE)\b/g, '<span class="tok-kw">$1</span>')
      .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
  }
  function syncStageBtns() {
    if (!state.currentTask) return;
    const f = state.favs.has(state.currentTask.id), d = state.done.has(state.currentTask.id);
    $('#btnFavCurrent').textContent = f ? '★ Fav' : '☆ Fav'; $('#btnFavCurrent').classList.toggle('active', f);
    $('#btnDoneCurrent').textContent = d ? '✓ Done' : '○ Done'; $('#btnDoneCurrent').classList.toggle('active', d);
  }
  function closeRunner() { $('#runnerStage').classList.remove('open', 'fullscreen'); state.currentTask = null; }
  function runTask(task, keepScroll = false) {
    state.currentTask = task; state.runId += 1; state.logs = []; state.currentCodeIdx = 0;
    state.tasksRunCount += 1; localStorage.setItem('rs200_trip', String(state.tasksRunCount));
    if ($('#tripVal')) $('#tripVal').textContent = String(state.tasksRunCount);
    const g = GADGETS[task.module] || GADGETS[task.track] || GADGETS.home;
    window.rs200Audio.shiftRev(g.gear === 'N' ? 2 : Number(g.gear) || 3);
    pulseShift(g.rpmPeak, g.speed, g.gear); updateGadgetHUD(g.id);
    setPageIdentity(task.favicon || task.module, `${task.title} • SENTHIL RS 200`);
    const stage = $('#runnerStage'); stage.classList.add('open');
    $('#runnerTitle').textContent = `${task.day} — ${task.title}`; $('#runnerPath').textContent = task.relPath || '';
    if (task.url) { $('#btnOpenRaw').href = task.url; $('#btnOpenRaw').style.display = 'inline-flex'; } else $('#btnOpenRaw').style.display = 'none';
    syncStageBtns(); updateBackBtn(); renderOutputPane(task); renderCodePane(task); renderLogs(); setRunnerTab('output'); renderTaskGrid();
    if (!keepScroll && !stage.classList.contains('fullscreen')) stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function renderOutputPane(task) {
    const pane = $('#paneOutput');
    if (task.type === 'iframe') { pane.innerHTML = `<div class="preview-split"><iframe class="preview-iframe" src="${task.url}" sandbox="allow-scripts allow-forms allow-modals allow-same-origin allow-popups"></iframe></div>`; appendLog('info', `Loaded: ${task.url}`); return; }
    if (task.type === 'js-sandbox') {
      pane.innerHTML = `<div class="preview-split with-console"><iframe class="preview-iframe" id="jsSandboxFrame" sandbox="allow-scripts allow-forms allow-modals allow-same-origin allow-popups"></iframe><div class="console-panel"><div class="console-head"><span>⚡ LIVE CONSOLE OUTPUT</span><button type="button" class="r-btn" id="btnClearInlineLog" style="padding:3px 8px;font-size:10px;">Clear</button></div><div class="console-logs" id="inlineConsoleLogs"></div></div></div>`;
      $('#btnClearInlineLog').onclick = () => { state.logs = []; renderLogs(); };
      $('#jsSandboxFrame').srcdoc = buildInstrumentedHtml(task.inlineHtml || '', state.runId, task.relPath); return;
    }
    if (task.type === 'react-build') {
      if (task.emptyStarter) { pane.innerHTML = `<div class="notice-box"><h4>Empty Starter Component</h4><p><code>${escapeHtml(task.relPath)}/src/App.jsx</code> is empty — add code &amp; save to auto-build!</p></div>`; return; }
      if (task.needsBuild || !task.built) {
        pane.innerHTML = `<div class="notice-box"><h4>New React App Ready</h4><p><code>${escapeHtml(task.relPath)}</code></p><button type="button" class="r-btn primary" id="btnBuildNow" style="margin-top:14px;">⚡ Build &amp; Run</button></div>`;
        $('#btnBuildNow').onclick = async () => {
          const r = await fetch('/api/build-react', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ relPath: task.relPath }) });
          const d = await r.json(); if (d.ok) { applyCatalog(d.tasks, false); const u = TASKS.find((x) => x.relPath === task.relPath); if (u) runTask(u, true); }
        }; return;
      }
      if (location.protocol === 'file:') { pane.innerHTML = `<div class="notice-box"><h4>Launch via START_RS200.bat</h4><p>Double-click <code>START_RS200.bat</code> inside <code>E:\\SLA\\FULL STACK\\</code> to run React apps live.</p></div>`; return; }
      pane.innerHTML = `<div class="preview-split with-console"><iframe class="preview-iframe" src="${task.url}" sandbox="allow-scripts allow-forms allow-modals allow-same-origin allow-popups"></iframe><div class="console-panel"><div class="console-head"><span>⚡ REACT CONSOLE TELEMETRY</span><button type="button" class="r-btn" id="btnClearInlineLog" style="padding:3px 8px;font-size:10px;">Clear</button></div><div class="console-logs" id="inlineConsoleLogs"></div></div></div>`;
      $('#btnClearInlineLog').onclick = () => { state.logs = []; renderLogs(); }; appendLog('info', `Mounted React app: ${task.relPath}`); return;
    }
    if (task.type === 'sql') { renderSqlRunner(pane, task); return; }
    if (task.type === 'node-sim') {
      pane.innerHTML = `<div class="custom-runner"><h3 style="font-family:var(--font-display);font-size:24px;color:var(--cyan);margin-bottom:8px;">Even Numbers Filter</h3><div style="display:flex;gap:10px;margin-bottom:14px;"><input id="evenInput" type="text" value="10, 15, 22, 33, 44, 57, 68, 91, 100" style="flex:1;padding:10px 14px;border-radius:9px;border:1px solid var(--cyan);background:#070a12;color:#fff;font-family:var(--font-mono);"><button id="evenRunBtn" type="button" class="r-btn primary">▶ Run</button></div><div id="evenOut" class="code-block"></div></div>`;
      const go = () => { const a = ($('#evenInput').value || '').split(',').map((s) => Number(s.trim())).filter((n) => !Number.isNaN(n)); const e = a.filter((n) => n % 2 === 0); const out = `Original: [ ${a.join(', ')} ]\nEven:     [ ${e.join(', ')} ]`; $('#evenOut').textContent = out; appendLog('log', out); };
      $('#evenRunBtn').onclick = () => { window.rs200Audio.taskBlip(); go(); }; go(); return;
    }
    const first = (task.sources || [])[0] || { name: 'file', code: '' };
    pane.innerHTML = `<div class="custom-runner"><div class="code-file-tabs" id="textViewerTabs"></div><pre class="code-block" id="textViewerPre"></pre></div>`;
    (task.sources || [first]).forEach((src, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'r-btn' + (i === 0 ? ' active' : ''); b.textContent = src.name;
      b.onclick = () => { $('#textViewerTabs').querySelectorAll('button').forEach((x) => x.classList.remove('active')); b.classList.add('active'); $('#textViewerPre').innerHTML = highlightCode(src.code); };
      $('#textViewerTabs').appendChild(b);
    });
    $('#textViewerPre').innerHTML = highlightCode(first.code);
  }
  function renderSqlRunner(pane, task) {
    pane.innerHTML = `<div class="custom-runner"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><h3 style="font-family:var(--font-display);font-size:22px;color:#6ee7b7;">Interactive SQL Runner</h3><button type="button" class="r-btn primary" id="runSqlBtn">▶ Run SQL</button></div><textarea class="sql-editor" id="sqlEditor"></textarea><div id="sqlOutput"></div></div>`;
    $('#sqlEditor').value = task.sql || '';
    const exec = () => {
      const sql = $('#sqlEditor').value.replace(/--.*$/gm, ''), tables = {}, logs = [];
      for (const st of sql.split(';').map((s) => s.trim()).filter(Boolean)) {
        let m;
        if ((m = st.match(/^CREATE\s+DATABASE\s+(\w+)/i))) logs.push(`Database: ${m[1]}`);
        else if ((m = st.match(/^USE\s+(\w+)/i))) logs.push(`Using: ${m[1]}`);
        else if ((m = st.match(/^CREATE\s+TABLE\s+(\w+)\s*\(([\s\S]+)\)$/i))) {
          const parts = []; let cur = '', d = 0;
          for (const ch of m[2]) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && d === 0) { parts.push(cur.trim()); cur = ''; } else cur += ch; }
          if (cur.trim()) parts.push(cur.trim());
          const cols = [];
          for (const p of parts) { if (!/^(PRIMARY\s+KEY|FOREIGN\s+KEY|UNIQUE|CHECK|CONSTRAINT)/i.test(p)) { const tok = p.replace(/\s+/g, ' ').split(' '); cols.push({ name: tok[0], spec: tok.slice(1).join(' ') }); } }
          tables[m[1]] = { cols, rows: [] }; logs.push(`Table: ${m[1]}`);
        } else if ((m = st.match(/^INSERT\s+INTO\s+(\w+)(?:\s*\(([^)]+)\))?\s*VALUES\s*([\s\S]+)$/i))) {
          const cl = m[2] ? m[2].split(',').map((s) => s.trim()) : null, rms = [...m[3].matchAll(/\(([^)]+)\)/g)];
          const tk = Object.keys(tables).find((k) => k.toLowerCase() === m[1].toLowerCase());
          if (tk) { for (const rm of rms) { const vs = rm[1].split(',').map((v) => v.trim().replace(/^'|'$/g, '')); const ro = {}; (cl || tables[tk].cols.map((c) => c.name)).forEach((cn, i) => { ro[cn] = vs[i] ?? ''; }); tables[tk].rows.push(ro); } logs.push(`Inserted ${rms.length} row(s) into ${tk}`); }
        } else if ((m = st.match(/^SELECT\s+\*\s+FROM\s+([\w.]+)/i))) logs.push(`SELECT ${m[1]}`);
      }
      let h = `<div style="font-family:var(--font-mono);font-size:11.5px;color:#a7f3d0;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.25);border-radius:10px;padding:10px 14px;">${logs.map((l) => `✓ ${escapeHtml(l)}`).join('<br>')}</div>`;
      const ks = Object.keys(tables);
      if (ks.length) {
        h += `<div class="sql-schema-grid">` + ks.map((k) => {
          const t = tables[k];
          let card = `<div class="sql-card"><h4>📋 ${escapeHtml(k)} (${t.rows.length} rows)</h4><table class="sql-table"><thead><tr><th>Column</th><th>Spec</th></tr></thead><tbody>${t.cols.map((c) => `<tr><td style="color:#fff;font-weight:700;">${escapeHtml(c.name)}</td><td style="color:#94a3b8;">${escapeHtml(c.spec)}</td></tr>`).join('')}</tbody></table>`;
          if (t.rows.length) { const hs = Object.keys(t.rows[0]); card += `<div style="overflow:auto;border-top:1px solid rgba(52,211,153,0.25);"><table class="sql-table"><thead><tr>${hs.map((x) => `<th>${escapeHtml(x)}</th>`).join('')}</tr></thead><tbody>${t.rows.map((r) => `<tr>${hs.map((x) => `<td>${escapeHtml(r[x])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
          return card + `</div>`;
        }).join('') + `</div>`;
      }
      $('#sqlOutput').innerHTML = h; logs.forEach((l) => appendLog('info', `[SQL] ${l}`));
    };
    $('#runSqlBtn').onclick = () => { window.rs200Audio.taskBlip(); exec(); }; exec();
  }
  function renderCodePane(task) {
    const tabs = $('#codeFileTabs'), srcs = task.sources || []; tabs.innerHTML = '';
    if (!srcs.length) { $('#codeBlock').textContent = '// Source unavailable'; return; }
    srcs.forEach((s, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'r-btn' + (i === state.currentCodeIdx ? ' active' : ''); b.textContent = s.name;
      b.onclick = () => { state.currentCodeIdx = i; renderCodePane(task); }; tabs.appendChild(b);
    });
    $('#codeBlock').innerHTML = highlightCode((srcs[state.currentCodeIdx] || srcs[0]).code || '');
  }
  function setRunnerTab(tab) {
    state.activeTab = tab;
    $$('.rtab').forEach((b) => b.classList.toggle('active', b.dataset.rtab === tab));
    $('#paneOutput').classList.toggle('active', tab === 'output');
    $('#paneConsole').classList.toggle('active', tab === 'console');
    $('#paneCode').classList.toggle('active', tab === 'code');
  }
  function navigateTask(delta) {
    if (!state.currentTask) return;
    const list = getFilteredTasks(), idx = list.findIndex((t) => t.id === state.currentTask.id);
    if (idx >= 0) runTask(list[(idx + delta + list.length) % list.length], true);
  }

  function init() {
    initRpmBars(); renderRpm(1400); initSlider();
    if ($('#tripVal')) $('#tripVal').textContent = String(state.tasksRunCount);
    TASKS = mergeLocalCustom(TASKS); updateAllCounts(); setSyncBadge(false, TASKS.length);
    syncCatalog(false); connectSSE(); setInterval(() => { if (state.liveServer) syncCatalog(false); }, 10000);

    $('#brandBtn').onclick = () => goHome();
    $('#globalBackBtn').onclick = () => stepBack();
    $('[data-nav-home]').onclick = () => goHome();
    $$('[data-nav-track]').forEach((b) => { b.onclick = () => goTrack(b.dataset.navTrack); });
    $$('[data-enter]').forEach((b) => { b.onclick = () => goTrack(b.dataset.enter); });
    $('#btnBackHome').onclick = () => goHome();
    $('#btnBackTrack').onclick = () => stepBack();
    $('#btnRescan').onclick = () => { window.rs200Audio.shiftRev(2); syncCatalog(true); };

    // Race Game
    ['#btnHeaderRace', '#btnNavRace', '#cardOpenRace'].forEach((id) => { if ($(id)) $(id).onclick = () => goGame(); });
    $('#btnBackGame').onclick = () => goHome();
    $('#btnPauseGame').onclick = () => { if (state.game) state.game.togglePause(); };
    $('#goBtn').onclick = () => { if (!state.game) state.game = new window.RS200RaceGame($('#raceCanvas')); if (state.game.paused) state.game.togglePause(); else state.game.start(); };
    const bindPad = (id, down, up) => { const el = $(id); if (!el) return; el.addEventListener('mousedown', (e) => { e.preventDefault(); down(); }); el.addEventListener('touchstart', (e) => { e.preventDefault(); down(); }, { passive: false }); window.addEventListener('mouseup', up); window.addEventListener('touchend', up); };
    bindPad('#padLeft', () => { if (state.game) state.game.touchSteer = -1; }, () => { if (state.game && state.game.touchSteer < 0) state.game.touchSteer = 0; });
    bindPad('#padRight', () => { if (state.game) state.game.touchSteer = 1; }, () => { if (state.game && state.game.touchSteer > 0) state.game.touchSteer = 0; });
    bindPad('#padNitro', () => { if (state.game) state.game.touchNitro = true; }, () => { if (state.game) state.game.touchNitro = false; });
    const hornBtn = $('#padHorn');
    if (hornBtn) hornBtn.onclick = () => { if (window.rs200Audio && window.rs200Audio.horn) window.rs200Audio.horn(); };

    // Rider Poster Lightbox
    const pm = $('#posterModal');
    const openPoster = () => { window.rs200Audio.shiftRev(4); pulseShift(9200, 155, '6'); pm.classList.add('open'); };
    if ($('#openPosterBtn')) $('#openPosterBtn').onclick = openPoster;
    if ($('#heroPosterImg')) $('#heroPosterImg').onclick = openPoster;
    $('#closePosterModal').onclick = () => pm.classList.remove('open');
    pm.onclick = (e) => { if (e.target === pm) pm.classList.remove('open'); };

    // Add Project & Help Modals
    const am = $('#addModal'), mode = $('#apMode');
    mode.onchange = () => { const u = mode.value === 'url'; $('#apUrlWrap').style.display = u ? 'flex' : 'none'; $('#apCodeWrap').style.display = u ? 'none' : 'flex'; };
    $('#btnAddProject').onclick = () => { am.classList.add('open'); window.rs200Audio.taskBlip(); };
    $('#closeAddModal').onclick = () => am.classList.remove('open');
    $('#cancelAddModal').onclick = () => am.classList.remove('open');
    am.onclick = (e) => { if (e.target === am) am.classList.remove('open'); };
    $('#addProjectForm').onsubmit = async (e) => {
      e.preventDefault();
      const payload = { title: $('#apTitle').value.trim(), day: $('#apDay').value.trim() || 'Custom', track: $('#apTrack').value, module: $('#apModule').value, desc: $('#apDesc').value.trim() || 'Added by Senthil.', mode: mode.value, badge: $('#apBadge').value.trim() || 'New', url: $('#apUrl').value.trim(), code: $('#apCode').value };
      if (!payload.title) return;
      if (state.liveServer) { const r = await fetch('/api/custom-projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }); const d = await r.json(); if (d.ok) { am.classList.remove('open'); e.target.reset(); await syncCatalog(false); toast(`✓ Added "${payload.title}"`, 'ok'); goModule(payload.track, payload.module); return; } }
      state.localCustom.unshift({ id: `local-${Date.now()}`, isCustom: true, localOnly: true, addedAt: Date.now(), ...payload, favicon: payload.module, type: payload.mode === 'url' ? 'iframe' : (payload.mode === 'html' ? 'js-sandbox' : 'text'), inlineHtml: payload.mode === 'html' ? payload.code : undefined, relPath: payload.mode === 'url' ? payload.url : 'local://custom', sources: [{ name: 'index.html', lang: 'html', code: payload.code || payload.url }] });
      saveSets(); applyCatalog(TASKS, false); am.classList.remove('open'); e.target.reset(); toast(`✓ Added "${payload.title}"`, 'ok'); goModule(payload.track, payload.module);
    };
    const hm = $('#helpModal');
    $('#btnShortcuts').onclick = () => hm.classList.add('open');
    $('#closeHelpModal').onclick = () => hm.classList.remove('open');
    hm.onclick = (e) => { if (e.target === hm) hm.classList.remove('open'); };

    $('#taskSearch').addEventListener('input', (e) => { state.search = e.target.value; renderTaskGrid(); });
    $$('.sf-btn').forEach((b) => { b.onclick = () => { state.statusFilter = b.dataset.sf; $$('.sf-btn').forEach((x) => x.classList.toggle('active', x === b)); renderTaskGrid(); }; });
    $$('.rtab').forEach((b) => { b.onclick = () => setRunnerTab(b.dataset.rtab); });
    $('#btnStageBack').onclick = () => stepBack();
    $('#btnFavCurrent').onclick = () => { if (state.currentTask) toggleFav(state.currentTask.id); };
    $('#btnDoneCurrent').onclick = () => { if (state.currentTask) toggleDone(state.currentTask.id); };
    $('#btnRerun').onclick = () => { if (state.currentTask) runTask(state.currentTask, true); };
    $('#btnPrevTask').onclick = () => navigateTask(-1);
    $('#btnNextTask').onclick = () => navigateTask(1);
    $('#btnFullscreen').onclick = () => $('#runnerStage').classList.toggle('fullscreen');
    $('#btnCloseStage').onclick = () => { closeRunner(); renderTaskGrid(); updateBackBtn(); };
    $('#btnCopyCode').onclick = async () => { try { await navigator.clipboard.writeText($('#codeBlock').textContent); toast('✓ Copied!', 'ok'); } catch {} };
    $('#btnCopyPath').onclick = async () => { if (state.currentTask) try { await navigator.clipboard.writeText(state.currentTask.relPath || ''); toast('✓ Path copied!', 'ok'); } catch {} };
    $('#btnDownloadCode').onclick = () => { const c = (state.currentTask?.sources || [])[state.currentCodeIdx]; if (!c) return; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([c.code || ''], { type: 'text/plain' })); a.download = c.name || 'code.txt'; a.click(); URL.revokeObjectURL(a.href); };
    $('#btnClearFullLog').onclick = () => { state.logs = []; renderLogs(); };

    const sb = $('#btnSound'), vs = $('#volSlider');
    const syncS = () => { const m = window.rs200Audio.muted; sb.className = 'btn-sound ' + (m ? 'off' : 'on'); sb.textContent = m ? '🔇 Muted' : '🔊 Gear Click'; };
    syncS(); vs.value = String(Math.round(window.rs200Audio.volume * 100));
    sb.onclick = () => { window.rs200Audio.setMuted(!window.rs200Audio.muted); syncS(); if (!window.rs200Audio.muted) window.rs200Audio.shiftRev(2); };
    vs.oninput = (e) => window.rs200Audio.setVolume(Number(e.target.value) / 100);

    // Throttle HOLD REV button (ONLY this triggers the RS 200 BS4 exhaust roar!)
    const revBtn = $('#btnRev'), gauges = document.querySelector('.cluster-gauges');
    window.rs200Audio.onRpmChange = (rpm) => {
      renderRpm(rpm);
      if ($('#spdVal')) $('#spdVal').textContent = String(Math.min(155, Math.max(0, Math.round((rpm - 1200) / 62))));
    };
    const startRev = (e) => {
      if (e && e.preventDefault) e.preventDefault();
      if (!revBtn || revBtn.classList.contains('active')) return;
      revBtn.classList.add('active');
      if (gauges) gauges.classList.add('revving');
      flashSweep();
      window.rs200Audio.startHoldRev();
    };
    const stopRev = () => {
      if (!revBtn || !revBtn.classList.contains('active')) return;
      revBtn.classList.remove('active');
      if (gauges) gauges.classList.remove('revving');
      window.rs200Audio.stopHoldRev();
    };
    if (revBtn) {
      revBtn.addEventListener('mousedown', startRev);
      revBtn.addEventListener('touchstart', startRev, { passive: false });
      window.addEventListener('mouseup', stopRev);
      window.addEventListener('touchend', stopRev);
    }

    window.addEventListener('popstate', () => {
      const h = (location.hash || '#home').replace('#', '');
      if (!h || h === 'home') goHome(true);
      else if (h === 'race') goGame(true);
      else if (['frontend', 'backend', 'projects'].includes(h)) goTrack(h, true);
      else if (h.includes('/')) { const [t, m] = h.split('/'); goModule(t, m, true); }
    });
    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'Escape') { $('#runnerStage').classList.remove('fullscreen'); am.classList.remove('open'); hm.classList.remove('open'); pm.classList.remove('open'); }
      else if (e.key.toLowerCase() === 'm') sb.click();
      else if (e.key.toLowerCase() === 'r' && !e.repeat && state.view !== 'game') startRev(e);
      else if (e.key.toLowerCase() === 's' && state.view !== 'game') syncCatalog(true);
      else if (e.key.toLowerCase() === 'g') goGame();
      else if (e.key === '?') hm.classList.toggle('open');
      else if (state.view !== 'game' && e.key === 'ArrowRight' && state.currentTask) navigateTask(1);
      else if (state.view !== 'game' && e.key === 'ArrowLeft' && state.currentTask) navigateTask(-1);
    });
    window.addEventListener('keyup', (e) => { if (e.key.toLowerCase() === 'r') stopRev(); });

    updateGadgetHUD('home'); showOnlyView('home');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
