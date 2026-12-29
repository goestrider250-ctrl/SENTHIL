// =====================================================================
//  Black Pulsar RS 200 — Auto-Sync Full-Stack Cockpit Controller
//  Features:
//   - Dynamic project-specific SVG favicons & tab titles
//   - Live auto-discovery sync (/api/catalog, /api/rescan, /api/build-react)
//   - "+ Add Project" persistent Garage Manager
//   - Favorites, Completion Progress Bars, Status Filters, Continue Riding
//   - 4-Second auto hero slideshow (pauses on hover)
//   - Syntax-highlighted code viewer + Download + Copy Path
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
    react:      { label: 'React',          color: '#38bdf8', desc: 'Pre-built React 19 apps running live inside stage.' },
    sql:        { label: 'SQL',            color: '#34d399', desc: 'Interactive DDL schema builder & query runner.' },
    weekend:    { label: 'Weekend & Extra',color: '#f472b6', desc: 'Diwali React project, Node filter, login & examples.' },
    'be-js':    { label: 'Backend JS',     color: '#ff9500', desc: 'Scope, closures, arrays & live console telemetry.' },
    'be-react': { label: 'Backend React',  color: '#ff2436', desc: 'State, handlers, useEffect, timers & CRUD React apps.' },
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
    statusFilter: 'all', // 'all' | 'fav' | 'done' | 'todo'
    currentTask: null,
    activeTab: 'output',
    runId: 0,
    tasksRunCount: Number(localStorage.getItem('rs200_trip') || 0),
    unlocked: new Set(JSON.parse(localStorage.getItem('rs200_unlocked') || '["home"]')),
    favs: new Set(JSON.parse(localStorage.getItem('rs200_favs') || '[]')),
    done: new Set(JSON.parse(localStorage.getItem('rs200_done') || '[]')),
    recent: JSON.parse(localStorage.getItem('rs200_recent') || '[]'),
    localCustom: JSON.parse(localStorage.getItem('rs200_local_custom') || '[]'),
    liveServer: false,
    logs: [],
    currentCodeIdx: 0,
    rpm: 1400,
    slideIdx: 0,
    slideTimer: null,
    slidePaused: false,
    knownIds: new Set(TASKS.map((t) => t.id)),
  };

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function saveSets() {
    localStorage.setItem('rs200_favs', JSON.stringify([...state.favs]));
    localStorage.setItem('rs200_done', JSON.stringify([...state.done]));
    localStorage.setItem('rs200_recent', JSON.stringify(state.recent.slice(0, 6)));
    localStorage.setItem('rs200_local_custom', JSON.stringify(state.localCustom));
  }

  // =========================================================
  //  TOAST NOTIFICATIONS
  // =========================================================
  function toast(msg, kind = 'info') {
    const stack = $('#toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(20px)';
      el.style.transition = '0.25s';
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  // =========================================================
  //  DYNAMIC FAVICON & TAB TITLE PER PROJECT
  // =========================================================
  function getFaviconUrl(key) {
    return FAVICON_MAP[key] || FAVICON_MAP.rs200;
  }

  function setPageIdentity(faviconKey, title) {
    const href = getFaviconUrl(faviconKey);
    const link = $('#appFavicon');
    if (link) link.href = `${href}?v=${faviconKey}`;
    if (title) document.title = title;
    const rFav = $('#runnerFavIcon');
    if (rFav) rFav.src = href;
  }

  // =========================================================
  //  AUTO-SYNC WITH NODE LIVE SERVER (rs200-hub/server.mjs)
  // =========================================================
  function mergeLocalCustom(serverTasks) {
    const ids = new Set(serverTasks.map((t) => t.id));
    const extras = state.localCustom.filter((c) => !ids.has(c.id));
    return [...extras, ...serverTasks];
  }

  function applyCatalog(nextTasks, announceNew = false) {
    const merged = mergeLocalCustom(nextTasks);
    const added = merged.filter((t) => !state.knownIds.has(t.id));
    TASKS = merged;
    state.knownIds = new Set(TASKS.map((t) => t.id));

    updateAllCounts();
    renderRecent();
    if (state.view === 'track' && state.track) renderBayGrid(state.track);
    if (state.view === 'tasks' && state.module) renderModuleView();

    if (announceNew && added.length > 0) {
      toast(`⚡ Auto-added ${added.length} new project${added.length === 1 ? '' : 's'}: ${added[0].title}`, 'ok');
    }
    return added.length;
  }

  async function syncCatalog(manual = false) {
    if (location.protocol === 'file:') {
      setSyncBadge(false);
      if (manual) toast('Run START_RS200.bat for live folder auto-sync!', 'warn');
      return;
    }
    try {
      const res = await fetch(manual ? '/api/rescan' : '/api/catalog', {
        method: manual ? 'POST' : 'GET',
        cache: 'no-store',
      });
      if (!res.ok) throw new Error('API unavailable');
      const data = await res.json();
      if (data && Array.isArray(data.tasks)) {
        state.liveServer = true;
        setSyncBadge(true, data.total);
        const added = applyCatalog(data.tasks, !manual);
        if (manual) {
          toast(added > 0 ? `✓ Synced! Found ${added} new project(s) (${data.total} total)` : `✓ Up to date! ${data.total} projects synced`, 'ok');
        }
      }
    } catch {
      state.liveServer = false;
      setSyncBadge(false);
      if (manual) toast('Static server mode — start via START_RS200.bat for live auto-sync', 'warn');
    }
  }

  function setSyncBadge(isLive, count = TASKS.length) {
    const b = $('#syncBadge');
    const fi = $('#syncIndicator');
    if (b) {
      b.className = 'sync-badge' + (isLive ? ' live' : '');
      b.textContent = isLive ? `● Auto-Sync ON • ${count}` : `● Local • ${count}`;
    }
    if (fi) fi.textContent = isLive ? 'SYNC ON' : 'FI OK';
  }

  // =========================================================
  //  4-SECOND AUTO HERO SLIDESHOW (PAUSES ON HOVER)
  // =========================================================
  function restartSlideTimer() {
    clearInterval(state.slideTimer);
    if (state.slidePaused) return;
    state.slideTimer = setInterval(() => showSlide(state.slideIdx + 1), 4000);
  }

  function showSlide(idx) {
    const slides = $$('.hero-slide');
    const dots = $$('.s-dot');
    const bar = $('#slideProgress');
    if (!slides.length) return;
    state.slideIdx = (idx + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle('active', i === state.slideIdx));
    dots.forEach((d, i) => d.classList.toggle('active', i === state.slideIdx));
    if (bar) {
      bar.classList.remove('running');
      void bar.offsetWidth;
      if (!state.slidePaused) bar.classList.add('running');
    }
    restartSlideTimer();
  }

  function initSlider() {
    const slider = $('#heroSlider');
    slider.addEventListener('mouseenter', () => {
      state.slidePaused = true;
      clearInterval(state.slideTimer);
      $('#slideProgress').style.animationPlayState = 'paused';
    });
    slider.addEventListener('mouseleave', () => {
      state.slidePaused = false;
      $('#slideProgress').style.animationPlayState = 'running';
      restartSlideTimer();
    });
    $('#slidePrev').onclick = () => { window.rs200Audio.taskBlip(); showSlide(state.slideIdx - 1); };
    $('#slideNext').onclick = () => { window.rs200Audio.taskBlip(); showSlide(state.slideIdx + 1); };
    $$('.s-dot').forEach((d) => {
      d.onclick = () => { window.rs200Audio.taskBlip(); showSlide(Number(d.dataset.dot)); };
    });
    showSlide(0);
  }

  // =========================================================
  //  RPM INSTRUMENT CLUSTER & SOUND
  // =========================================================
  function initRpmBars() {
    const wrap = $('#rpmBars');
    if (!wrap) return;
    wrap.innerHTML = '';
    for (let i = 0; i < 20; i++) {
      const seg = document.createElement('div');
      seg.className = 'rpm-seg';
      wrap.appendChild(seg);
    }
  }

  function renderRpm(rpm) {
    state.rpm = rpm;
    const text = $('#rpmText');
    if (text) text.textContent = `${Math.round(rpm).toLocaleString()} RPM`;
    const segs = $$('.rpm-seg');
    const lit = Math.round((Math.max(0, rpm - 800) / 11000) * segs.length);
    segs.forEach((s, i) => {
      s.classList.remove('on', 'mid', 'red');
      if (i < lit) {
        s.classList.add('on');
        if (i >= 15) s.classList.add('red');
        else if (i >= 10) s.classList.add('mid');
      }
    });
  }

  let rpmAnim = null;
  function pulseRpm(peak = 9500, speed = 80, gear = 'N') {
    if ($('#gearVal')) $('#gearVal').textContent = gear;
    if ($('#spdVal')) $('#spdVal').textContent = String(speed);
    const gauges = $('#clusterGauges');
    if (gauges) gauges.classList.add('revving');
    clearInterval(rpmAnim);
    let phase = 'up';
    let cur = Math.max(1800, state.rpm);
    rpmAnim = setInterval(() => {
      if (phase === 'up') {
        cur += 1150;
        if (cur >= peak) { cur = peak; phase = 'hold'; setTimeout(() => { phase = 'down'; }, 120); }
      } else if (phase === 'down') {
        cur -= 520;
        if (gauges) gauges.classList.remove('revving');
        if (cur <= 1450) { cur = 1450; clearInterval(rpmAnim); }
      }
      renderRpm(cur);
    }, 30);
  }

  function flashHeadlight() {
    const sweep = $('#headlightSweep');
    if (!sweep) return;
    sweep.classList.remove('flash');
    void sweep.offsetWidth;
    sweep.classList.add('flash');
  }

  function updateGadgetHUD(gadgetKey) {
    const g = GADGETS[gadgetKey] || GADGETS.home;
    state.unlocked.add(g.id);
    localStorage.setItem('rs200_unlocked', JSON.stringify([...state.unlocked]));
    const hud = $('#gadgetHud');
    hud.style.setProperty('--gadget-accent', g.accent);
    hud.classList.remove('animate-in');
    void hud.offsetWidth;
    hud.classList.add('animate-in');
    $('#gadgetVisual').innerHTML = g.svg;
    $('#gadgetCat').textContent = `GEAR ${g.gear} • ${g.category}`;
    $('#gadgetName').textContent = g.gadgetName;
    $('#gadgetDesc').textContent = g.desc;
    const totalGear = Object.keys(GADGETS).length;
    $('#gadgetSpec').innerHTML = `${escapeHtml(g.spec)}<span class="unlocked-count">✓ ${state.unlocked.size} / ${totalGear} GEAR UNLOCKED</span>`;
    renderKitStrip(g.id);
  }

  function renderKitStrip(currentId) {
    const strip = $('#kitStrip');
    if (!strip) return;
    strip.innerHTML = `<span class="kit-label">Riding Kit:</span>`;
    Object.values(GADGETS).forEach((g) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kit-chip' + (state.unlocked.has(g.id) ? ' unlocked' : '') + (g.id === currentId ? ' current' : '');
      btn.textContent = `${state.unlocked.has(g.id) ? '✓' : '🔒'} ${g.gadgetName.split('&')[0].trim()}`;
      btn.onclick = () => {
        if (g.id === 'home') goHome();
        else if (['frontend', 'backend', 'projects'].includes(g.id)) goTrack(g.id);
        else if (['be-js', 'be-react'].includes(g.id)) goModule('backend', g.id);
        else goModule('frontend', g.id);
      };
      strip.appendChild(btn);
    });
  }

  // =========================================================
  //  COUNTS, PROGRESS & CONTINUE RIDING
  // =========================================================
  function updateAllCounts() {
    const feList = TASKS.filter((t) => t.track === 'frontend');
    const beList = TASKS.filter((t) => t.track === 'backend');
    const prList = TASKS.filter((t) => t.track === 'projects');

    const doneFe = feList.filter((t) => state.done.has(t.id)).length;
    const doneBe = beList.filter((t) => state.done.has(t.id)).length;
    const donePr = prList.filter((t) => state.done.has(t.id)).length;
    const totalDone = doneFe + doneBe + donePr;
    const pct = TASKS.length ? Math.round((totalDone / TASKS.length) * 100) : 0;

    $('#statTotal').textContent = TASKS.length;
    $('#statFe').textContent = feList.length;
    $('#statBe').textContent = beList.length;
    $('#statProj').textContent = prList.length;
    $('#statDone').textContent = `${pct}%`;

    $('#portalFeCount').textContent = `${feList.length} Tasks`;
    $('#portalBeCount').textContent = `${beList.length} Tasks`;
    $('#portalProjCount').textContent = `${prList.length} Apps`;

    $('#progFeBar').style.width = `${feList.length ? (doneFe / feList.length) * 100 : 0}%`;
    $('#progBeBar').style.width = `${beList.length ? (doneBe / beList.length) * 100 : 0}%`;
    $('#progProjBar').style.width = `${prList.length ? (donePr / prList.length) * 100 : 0}%`;

    $('#progFeText').textContent = `${doneFe} / ${feList.length} Done`;
    $('#progBeText').textContent = `${doneBe} / ${beList.length} Done`;
    $('#progProjText').textContent = `${donePr} / ${prList.length} Done`;
  }

  function renderRecent() {
    const wrap = $('#recentWrap');
    const grid = $('#recentGrid');
    if (!wrap || !grid) return;
    const items = state.recent
      .map((id) => TASKS.find((t) => t.id === id))
      .filter(Boolean)
      .slice(0, 4);
    if (!items.length) {
      wrap.style.display = 'none';
      return;
    }
    wrap.style.display = 'block';
    grid.innerHTML = '';
    items.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'recent-card';
      btn.innerHTML = `
        <img src="${getFaviconUrl(t.favicon || t.module)}" alt="">
        <div>
          <strong>${escapeHtml(t.title)}</strong>
          <small>${escapeHtml(t.track.toUpperCase())} • ${escapeHtml(t.day)}</small>
        </div>
      `;
      btn.onclick = () => {
        goModule(t.track, t.module);
        setTimeout(() => runTask(t), 60);
      };
      grid.appendChild(btn);
    });
  }

  // =========================================================
  //  MULTI-VIEW NAVIGATION
  // =========================================================
  function updateGlobalBackVisibility() {
    const gb = $('#globalBackBtn');
    if (!gb) return;
    const shouldShow = state.view !== 'home' || Boolean(state.currentTask);
    gb.classList.toggle('visible', shouldShow);
  }

  function stepBack() {
    if (state.currentTask) {
      closeRunner();
      window.rs200Audio.shiftRev(2);
      renderTaskGrid();
      updateGlobalBackVisibility();
      return;
    }
    if (state.view === 'tasks') {
      if (state.track === 'projects') goHome();
      else goTrack(state.track);
      return;
    }
    if (state.view === 'track') {
      goHome();
    }
  }

  function pushNavHistory(hash) {
    if (location.hash === hash) return;
    try { history.pushState({ view: state.view, track: state.track, module: state.module }, '', hash); } catch {}
  }

  function showOnlyView(viewName) {
    state.view = viewName;
    $('#viewHome').classList.toggle('active', viewName === 'home');
    $('#viewTrack').classList.toggle('active', viewName === 'track');
    $('#viewTasks').classList.toggle('active', viewName === 'tasks');
    $$('.qnav-btn').forEach((b) => {
      if (b.hasAttribute('data-nav-home')) b.classList.toggle('active', viewName === 'home');
      else b.classList.toggle('active', b.dataset.navTrack === state.track && viewName !== 'home');
    });
    renderBreadcrumb();
    updateGlobalBackVisibility();
  }

  function renderBreadcrumb() {
    const bc = $('#breadcrumb');
    const parts = [];
    if (state.view === 'home') {
      parts.push(`<span class="bc-cur">🏠 Garage Home</span>`);
    } else if (state.view === 'track') {
      parts.push(`<button type="button" class="bc-btn" id="bcHome">🏠 Home</button>`);
      parts.push(`<span class="bc-sep">›</span>`);
      parts.push(`<span class="bc-cur">${state.track.toUpperCase()}</span>`);
    } else {
      parts.push(`<button type="button" class="bc-btn" id="bcHome">🏠 Home</button>`);
      parts.push(`<span class="bc-sep">›</span>`);
      parts.push(`<button type="button" class="bc-btn" id="bcTrack">${state.track.toUpperCase()}</button>`);
      parts.push(`<span class="bc-sep">›</span>`);
      parts.push(`<span class="bc-cur">${escapeHtml(MODULE_META[state.module]?.label || state.module)}</span>`);
    }
    bc.innerHTML = parts.join('');
    if ($('#bcHome')) $('#bcHome').onclick = () => goHome();
    if ($('#bcTrack')) $('#bcTrack').onclick = () => goTrack(state.track);
  }

  function goHome(fromPop = false) {
    closeRunner();
    state.track = null;
    state.module = null;
    window.rs200Audio.ignite();
    pulseRpm(6800, 0, 'N');
    flashHeadlight();
    updateGadgetHUD('home');
    setPageIdentity('rs200', 'RS 200 • MERN Full Stack Developer');
    renderRecent();
    showOnlyView('home');
    if (!fromPop) pushNavHistory('#home');
  }

  function goTrack(track, fromPop = false) {
    closeRunner();
    state.track = track;
    state.module = null;
    const g = GADGETS[track] || GADGETS.home;
    window.rs200Audio.shiftRev(g.gear === 'N' ? 1 : Number(g.gear) || 3);
    pulseRpm(g.rpmPeak, g.speed, g.gear);
    flashHeadlight();
    updateGadgetHUD(track);
    setPageIdentity(track, `${track.toUpperCase()} • MERN Full Stack RS 200`);

    if (track === 'projects') {
      state.module = 'projects';
      renderModuleView();
      showOnlyView('tasks');
      if (!fromPop) pushNavHistory('#projects');
      $('#navStrip').scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    $('#trackViewTitle').textContent = track === 'frontend' ? 'FRONTEND GARAGE BAYS' : 'BACKEND POWERTRAIN BAYS';
    $('#trackViewSub').textContent = track === 'frontend'
      ? 'Click any Frontend module bay to open its tasks and run them live inside the cockpit.'
      : 'Click Backend JS or Backend React to open its tasks and run them live inside the cockpit.';

    renderBayGrid(track);
    showOnlyView('track');
    if (!fromPop) pushNavHistory(`#${track}`);
    $('#navStrip').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderBayGrid(track) {
    const grid = $('#bayGrid');
    grid.innerHTML = '';
    (TRACK_MODULES[track] || []).forEach((modKey) => {
      const meta = MODULE_META[modKey];
      const g = GADGETS[modKey] || GADGETS[track];
      const modTasks = TASKS.filter((t) => t.module === modKey);
      const doneCnt = modTasks.filter((t) => state.done.has(t.id)).length;
      const pct = modTasks.length ? Math.round((doneCnt / modTasks.length) * 100) : 0;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'bay-card';
      card.style.setProperty('--bay-color', meta.color);
      card.innerHTML = `
        <div class="bay-head">
          <div class="bay-svg">${g.svg}</div>
          <span class="bay-count">${modTasks.length} Task${modTasks.length === 1 ? '' : 's'}</span>
        </div>
        <h4>${escapeHtml(meta.label)}</h4>
        <p>${escapeHtml(meta.desc)}</p>
        <div class="portal-progress" style="margin-bottom:10px;">
          <div class="pp-bar"><span style="width:${pct}%;background:${meta.color};"></span></div>
          <small>${doneCnt}/${modTasks.length}</small>
        </div>
        <div class="bay-foot">
          <span>GEAR ${g.gear} • ${escapeHtml(g.gadgetName.split('&')[0].trim())}</span>
          <span>ENTER →</span>
        </div>
      `;
      card.onclick = () => goModule(track, modKey);
      grid.appendChild(card);
    });
  }

  function goModule(track, modKey, fromPop = false) {
    closeRunner();
    state.track = track;
    state.module = modKey;
    state.search = '';
    if ($('#taskSearch')) $('#taskSearch').value = '';
    const g = GADGETS[modKey] || GADGETS[track] || GADGETS.home;
    window.rs200Audio.shiftRev(g.gear === 'N' ? 1 : Number(g.gear) || 3);
    pulseRpm(g.rpmPeak, g.speed, g.gear);
    flashHeadlight();
    updateGadgetHUD(modKey);
    setPageIdentity(modKey, `${MODULE_META[modKey]?.label || modKey} • MERN Full Stack`);
    renderModuleView();
    showOnlyView('tasks');
    if (!fromPop) pushNavHistory(`#${track}/${modKey}`);
    $('#navStrip').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderModuleView() {
    const meta = MODULE_META[state.module] || { label: state.module, desc: '' };
    $('#tasksViewTitle').textContent = `${meta.label.toUpperCase()} — TASK ARENA`;
    $('#tasksViewSub').textContent = meta.desc;

    const wrap = $('#moduleTabs');
    wrap.innerHTML = '';
    (TRACK_MODULES[state.track] || []).forEach((mk) => {
      const m = MODULE_META[mk];
      const cnt = TASKS.filter((t) => t.module === mk).length;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mod-tab' + (state.module === mk ? ' active' : '');
      b.innerHTML = `${escapeHtml(m.label)} <span class="cnt">${cnt}</span>`;
      b.onclick = () => goModule(state.track, mk);
      wrap.appendChild(b);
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
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.day.toLowerCase().includes(q) ||
        t.desc.toLowerCase().includes(q) ||
        (t.badge || '').toLowerCase().includes(q)
      );
    });
  }

  function toggleFav(id) {
    if (state.favs.has(id)) state.favs.delete(id);
    else state.favs.add(id);
    saveSets();
    renderTaskGrid();
    syncStageMetaBtns();
  }

  function toggleDone(id) {
    if (state.done.has(id)) state.done.delete(id);
    else { state.done.add(id); toast('✓ Marked completed!', 'ok'); }
    saveSets();
    updateAllCounts();
    renderTaskGrid();
    syncStageMetaBtns();
  }

  async function deleteCustomProject(task) {
    if (state.liveServer && !task.localOnly) {
      try {
        await fetch(`/api/custom-projects/${encodeURIComponent(task.id)}`, { method: 'DELETE' });
        await syncCatalog(false);
        toast('Deleted custom project', 'info');
        return;
      } catch {}
    }
    state.localCustom = state.localCustom.filter((p) => p.id !== task.id);
    saveSets();
    TASKS = TASKS.filter((p) => p.id !== task.id);
    updateAllCounts();
    renderTaskGrid();
    toast('Deleted custom project', 'info');
  }

  function renderTaskGrid() {
    const grid = $('#taskGrid');
    const list = getFilteredTasks();
    if (!list.length) {
      grid.innerHTML = `<div class="notice-box" style="grid-column:1/-1;margin:8px auto;"><h4>No matching tasks</h4><p>Try switching status filter to <strong>All</strong> or clearing your search.</p></div>`;
      return;
    }
    grid.innerHTML = '';
    const now = Date.now();
    list.forEach((t, idx) => {
      const isFav = state.favs.has(t.id);
      const isDone = state.done.has(t.id);
      const isNew = t.addedAt && (now - t.addedAt) < 1000 * 60 * 60 * 24 * 3;
      const card = document.createElement('article');
      card.className = `race-card mod-${t.module}` +
        (state.currentTask && state.currentTask.id === t.id ? ' running' : '') +
        (isDone ? ' is-done' : '') +
        (isNew ? ' is-new' : '');
      const num = String(idx + 1).padStart(2, '0');
      const typeLabel = {
        'iframe': 'LIVE UI',
        'js-sandbox': t.preferTab === 'console' ? 'CONSOLE' : 'DOM APP',
        'react-build': t.emptyStarter ? 'EMPTY' : (t.needsBuild ? 'BUILD' : 'REACT'),
        'sql': 'SQL DB',
        'node-sim': 'NODE SIM',
        'text': 'CODE',
      }[t.type] || 'RUN';

      card.innerHTML = `
        <div class="rc-num-plate">
          <span>${isDone ? '✓' : num}</span>
          <small>${typeLabel}</small>
        </div>
        <div class="rc-body">
          <div class="rc-meta">
            <span class="rc-day">${escapeHtml(t.day)}</span>
            <span class="rc-badge">${escapeHtml(t.badge || t.module)}</span>
            ${isNew ? '<span class="new-pill">NEW</span>' : ''}
          </div>
          <h4>${escapeHtml(t.title)}</h4>
          <p>${escapeHtml(t.desc)}</p>
        </div>
        <div class="rc-actions">
          <button type="button" class="rc-mini fav ${isFav ? 'on' : ''}" title="Favorite">${isFav ? '★' : '☆'}</button>
          <button type="button" class="rc-mini done ${isDone ? 'on' : ''}" title="Mark Done">${isDone ? '✓' : '○'}</button>
          ${t.isCustom ? '<button type="button" class="rc-mini del" title="Delete custom project">🗑</button>' : ''}
          <div class="rc-go" title="Run Task">▶</div>
        </div>
      `;
      card.querySelector('.rc-mini.fav').onclick = (e) => { e.stopPropagation(); toggleFav(t.id); };
      card.querySelector('.rc-mini.done').onclick = (e) => { e.stopPropagation(); toggleDone(t.id); };
      const delBtn = card.querySelector('.rc-mini.del');
      if (delBtn) delBtn.onclick = (e) => { e.stopPropagation(); deleteCustomProject(t); };
      card.onclick = () => runTask(t);
      grid.appendChild(card);
    });
  }

  // =========================================================
  //  IN-PAGE EXECUTION STAGE + SYNTAX HIGHLIGHTER
  // =========================================================
  function formatArg(a) {
    if (typeof a === 'string') return a;
    try { return JSON.stringify(a, null, 2); } catch { return String(a); }
  }
  function appendLog(level, text) {
    const time = new Date().toLocaleTimeString();
    state.logs.push({ level, text, time });
    renderLogs();
  }
  function renderLogs() {
    [$('#inlineConsoleLogs'), $('#fullConsoleLogs')].filter(Boolean).forEach((el) => {
      if (!state.logs.length) {
        el.innerHTML = `<div class="log-line empty">Waiting for output... (console.log, warn, error, alert appear here)</div>`;
        return;
      }
      el.innerHTML = state.logs.map((l) => `<div class="log-line ${escapeHtml(l.level)}"><span class="log-meta">[${l.time}] ${l.level.toUpperCase()}</span>${escapeHtml(l.text)}</div>`).join('');
      el.scrollTop = el.scrollHeight;
    });
  }

  window.addEventListener('message', (ev) => {
    const d = ev.data;
    if (!d || d.type !== 'RS200_LOG' || d.runId !== state.runId) return;
    appendLog(d.level || 'log', (d.args || []).map(formatArg).join(' '));
  });

  function buildInstrumentedHtml(rawHtml, runId) {
    const shim = `<script>
(function(){
  var rid = ${runId};
  function send(level, args){
    try {
      var safe = Array.prototype.slice.call(args).map(function(x){
        if (x instanceof Error) return x.name + ': ' + x.message;
        if (typeof x === 'object' && x !== null) {
          try { return JSON.parse(JSON.stringify(x)); } catch(e){ return String(x); }
        }
        return x;
      });
      parent.postMessage({ type: 'RS200_LOG', runId: rid, level: level, args: safe }, '*');
    } catch(e){}
  }
  ['log','info','warn','error','debug'].forEach(function(m){
    var orig = console[m];
    console[m] = function(){
      send(m === 'debug' ? 'log' : m, arguments);
      if (orig) return orig.apply(console, arguments);
    };
  });
  console.table = function(data){ send('log', ['[TABLE]', data]); };
  window.alert = function(msg){
    send('alert', ['ALERT → ' + String(msg)]);
    var d = document.createElement('div');
    d.textContent = '🔔 ' + String(msg);
    d.style.cssText = 'position:fixed;bottom:14px;right:14px;z-index:99999;background:#2a1540;color:#f3e8ff;border:1px solid #c084fc;padding:10px 14px;border-radius:10px;font:600 13px sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.45)';
    (document.body || document.documentElement).appendChild(d);
    setTimeout(function(){ d.remove(); }, 3500);
  };
  var origPrompt = window.prompt;
  window.prompt = function(q, def){
    var res = origPrompt ? origPrompt(q, def) : def;
    send('info', ['PROMPT "' + q + '" →', res]);
    return res;
  };
  window.addEventListener('error', function(e){ send('error', [e.message + (e.lineno ? ' (line ' + e.lineno + ')' : '')]); });
  window.addEventListener('unhandledrejection', function(e){ send('error', ['Unhandled Promise Rejection:', e.reason]); });
})();
<\/script>`;
    return /<head[^>]*>/i.test(rawHtml) ? rawHtml.replace(/<head[^>]*>/i, (m) => m + shim) : shim + rawHtml;
  }

  function highlightCode(code) {
    let html = escapeHtml(code);
    // Comments
    html = html.replace(/(\/\/[^\n]*|\/\*[\s\S]*?\*\/|&lt;!--[\s\S]*?--&gt;)/g, '<span class="tok-com">$1</span>');
    // Strings
    html = html.replace(/(&quot;[^&]*?&quot;|&#39;[^&]*?&#39;|`[^`]*?`)/g, '<span class="tok-str">$1</span>');
    // Keywords
    html = html.replace(/\b(const|let|var|function|return|import|export|default|from|if|else|for|while|new|async|await|try|catch|CREATE|TABLE|INSERT|INTO|VALUES|SELECT|FROM|WHERE|PRIMARY|KEY|FOREIGN|REFERENCES|DATABASE|USE)\b/g, '<span class="tok-kw">$1</span>');
    // Numbers
    html = html.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
    return html;
  }

  function syncStageMetaBtns() {
    if (!state.currentTask) return;
    const isFav = state.favs.has(state.currentTask.id);
    const isDone = state.done.has(state.currentTask.id);
    $('#btnFavCurrent').textContent = isFav ? '★ Fav' : '☆ Fav';
    $('#btnFavCurrent').classList.toggle('active', isFav);
    $('#btnDoneCurrent').textContent = isDone ? '✓ Done' : '○ Done';
    $('#btnDoneCurrent').classList.toggle('active', isDone);
  }

  function closeRunner() {
    $('#runnerStage').classList.remove('open', 'fullscreen');
    state.currentTask = null;
  }

  function runTask(task, keepScroll = false) {
    state.currentTask = task;
    state.runId += 1;
    state.logs = [];
    state.currentCodeIdx = 0;
    state.tasksRunCount += 1;
    localStorage.setItem('rs200_trip', String(state.tasksRunCount));
    if ($('#tripVal')) $('#tripVal').textContent = String(state.tasksRunCount);

    state.recent = [task.id, ...state.recent.filter((id) => id !== task.id)].slice(0, 6);
    saveSets();

    const g = GADGETS[task.module] || GADGETS[task.track] || GADGETS.home;
    window.rs200Audio.taskBlip();
    pulseRpm(Math.min(11600, g.rpmPeak + 700), Math.min(158, g.speed + 8), g.gear);
    updateGadgetHUD(g.id);
    setPageIdentity(task.favicon || task.module, `${task.title} • RS 200`);

    const stage = $('#runnerStage');
    stage.classList.add('open');
    $('#runnerTitle').textContent = `${task.day} — ${task.title}`;
    $('#runnerPath').textContent = task.relPath || '';
    const openRaw = $('#btnOpenRaw');
    if (task.url) { openRaw.href = task.url; openRaw.style.display = 'inline-flex'; }
    else openRaw.style.display = 'none';

    syncStageMetaBtns();
    updateGlobalBackVisibility();
    renderOutputPane(task);
    renderCodePane(task);
    renderLogs();
    setRunnerTab('output');
    renderTaskGrid();
    if (!keepScroll && !stage.classList.contains('fullscreen')) {
      stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function renderOutputPane(task) {
    const pane = $('#paneOutput');
    if (task.type === 'iframe') {
      pane.innerHTML = `<div class="preview-split"><iframe class="preview-iframe" src="${task.url}" sandbox="allow-scripts allow-forms allow-modals allow-same-origin allow-popups"></iframe></div>`;
      appendLog('info', `Loaded live page: ${task.url}`);
      return;
    }
    if (task.type === 'js-sandbox') {
      const html = buildInstrumentedHtml(task.inlineHtml || '', state.runId);
      pane.innerHTML = `
        <div class="preview-split with-console">
          <iframe class="preview-iframe" id="jsSandboxFrame" sandbox="allow-scripts allow-forms allow-modals allow-same-origin allow-popups"></iframe>
          <div class="console-panel">
            <div class="console-head">
              <span>⚡ RS 200 LIVE CONSOLE TELEMETRY</span>
              <button type="button" class="r-btn" id="btnClearInlineLog" style="padding:3px 8px;font-size:10px;">Clear</button>
            </div>
            <div class="console-logs" id="inlineConsoleLogs"></div>
          </div>
        </div>`;
      $('#btnClearInlineLog').onclick = () => { state.logs = []; renderLogs(); };
      $('#jsSandboxFrame').srcdoc = html;
      return;
    }
    if (task.type === 'react-build') {
      if (task.emptyStarter) {
        pane.innerHTML = `<div class="notice-box"><h4>Empty Starter Component</h4><p><code>${escapeHtml(task.relPath)}/src/App.jsx</code> is currently empty in your workspace. Once you write a React component with <code>export default</code> and click <strong>↻ Sync</strong>, it builds &amp; runs right here!</p></div>`;
        return;
      }
      if (task.needsBuild || !task.built) {
        pane.innerHTML = `<div class="notice-box">
          <h4>⚡ New React Project Detected!</h4>
          <p>Found <code>${escapeHtml(task.relPath)}</code> — click below to build &amp; mount it live inside the cockpit!</p>
          <div style="margin-top:16px;"><button type="button" class="r-btn primary" id="btnBuildNow" style="padding:10px 18px;font-size:13px;">⚡ Build &amp; Run Now</button></div>
        </div>`;
        $('#btnBuildNow').onclick = async () => {
          if (!state.liveServer) { toast('Start via START_RS200.bat to build React apps in-page!', 'warn'); return; }
          $('#btnBuildNow').textContent = 'Building...';
          $('#btnBuildNow').disabled = true;
          try {
            const res = await fetch('/api/build-react', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ relPath: task.relPath }),
            });
            const data = await res.json();
            if (data.ok) {
              toast('✓ Built & ready! Launching live...', 'ok');
              applyCatalog(data.tasks, false);
              const updated = TASKS.find((t) => t.relPath === task.relPath);
              if (updated) runTask(updated, true);
            } else {
              toast('Build failed: ' + (data.result?.reason || data.error), 'err');
              $('#btnBuildNow').textContent = '↻ Retry Build';
              $('#btnBuildNow').disabled = false;
            }
          } catch (e) {
            toast('Build error: ' + e.message, 'err');
          }
        };
        return;
      }
      if (location.protocol === 'file:') {
        pane.innerHTML = `<div class="notice-box"><h4>🚀 Launch via START_RS200.bat</h4><p>Chrome/Edge block ES module scripts on <code>file://</code>. Double-click <code>START_RS200.bat</code> inside <code>E:\\SLA\\FULL STACK\\</code> to run ALL React apps &amp; Police360 live at <code>http://localhost:5520</code> with Live Auto-Sync!</p></div>`;
        return;
      }
      pane.innerHTML = `<div class="preview-split"><iframe class="preview-iframe" src="${task.url}" sandbox="allow-scripts allow-forms allow-modals allow-same-origin allow-popups"></iframe></div>`;
      appendLog('info', `Mounted pre-built React app: ${task.url}`);
      return;
    }
    if (task.type === 'sql') { renderSqlRunner(pane, task); return; }
    if (task.type === 'node-sim') {
      pane.innerHTML = `
        <div class="custom-runner">
          <h3 style="font-family:var(--font-display);font-size:24px;color:var(--cyan);margin-bottom:8px;">Even Numbers Filter — Interactive Runner</h3>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px;">
            <input id="evenInput" type="text" value="10, 15, 22, 33, 44, 57, 68, 91, 100" style="flex:1;min-width:240px;padding:11px 14px;border-radius:10px;border:1px solid var(--cyan);background:#070a10;color:#fff;font-family:var(--font-mono);font-size:14px;">
            <button id="evenRunBtn" type="button" class="r-btn primary" style="padding:10px 18px;">▶ Run Script</button>
          </div>
          <div id="evenOut" class="code-block" style="min-height:140px;"></div>
        </div>`;
      const runEven = () => {
        const arr = ($('#evenInput').value || '').split(',').map((s) => Number(s.trim())).filter((n) => !Number.isNaN(n));
        const evenArr = arr.filter((n) => n % 2 === 0);
        const text = `Original Array: [ ${arr.join(', ')} ]\nEven Numbers Array: [ ${evenArr.join(', ')} ]\nCount: ${evenArr.length} even / ${arr.length} total`;
        $('#evenOut').textContent = text;
        appendLog('log', text);
      };
      $('#evenRunBtn').onclick = () => { window.rs200Audio.taskBlip(); runEven(); };
      runEven();
      return;
    }
    const first = (task.sources && task.sources[0]) || { name: 'file', code: '' };
    pane.innerHTML = `<div class="custom-runner"><div class="code-file-tabs" id="textViewerTabs"></div><pre class="code-block" id="textViewerPre"></pre></div>`;
    const tabs = $('#textViewerTabs');
    const pre = $('#textViewerPre');
    (task.sources || [first]).forEach((src, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'r-btn' + (i === 0 ? ' active' : '');
      b.textContent = src.name;
      b.onclick = () => { tabs.querySelectorAll('button').forEach((x) => x.classList.remove('active')); b.classList.add('active'); pre.innerHTML = highlightCode(src.code); };
      tabs.appendChild(b);
    });
    pre.innerHTML = highlightCode(first.code);
  }

  function renderSqlRunner(pane, task) {
    pane.innerHTML = `
      <div class="custom-runner">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
          <div>
            <h3 style="font-family:var(--font-display);font-size:22px;color:#6ee7b7;">Interactive SQL Schema &amp; Query Runner</h3>
            <p style="font-size:12px;color:var(--muted);">Edit the SQL below and click <strong>Run SQL</strong> to rebuild tables &amp; inspect rows live.</p>
          </div>
          <button type="button" class="r-btn primary" id="runSqlBtn">▶ Run SQL</button>
        </div>
        <textarea class="sql-editor" id="sqlEditor"></textarea>
        <div id="sqlOutput"></div>
      </div>`;
    const editor = $('#sqlEditor');
    editor.value = task.sql || '';
    const execSql = () => {
      const sql = editor.value.replace(/--.*$/gm, '');
      const tables = {};
      const logs = [];
      for (const st of sql.split(';').map((s) => s.trim()).filter(Boolean)) {
        let m;
        if ((m = st.match(/^CREATE\s+DATABASE\s+(\w+)/i))) logs.push(`Database created: ${m[1]}`);
        else if ((m = st.match(/^USE\s+(\w+)/i))) logs.push(`Switched database: ${m[1]}`);
        else if ((m = st.match(/^CREATE\s+TABLE\s+(\w+)\s*\(([\s\S]+)\)$/i))) {
          const tName = m[1], parts = [];
          let cur = '', depth = 0;
          for (const ch of m[2]) {
            if (ch === '(') depth++;
            if (ch === ')') depth--;
            if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; } else cur += ch;
          }
          if (cur.trim()) parts.push(cur.trim());
          const cols = [], constraints = [];
          for (const p of parts) {
            if (/^(PRIMARY\s+KEY|FOREIGN\s+KEY|UNIQUE|CHECK|CONSTRAINT)/i.test(p)) constraints.push(p.replace(/\s+/g, ' '));
            else { const tok = p.replace(/\s+/g, ' ').split(' '); cols.push({ name: tok[0], spec: tok.slice(1).join(' ') }); }
          }
          tables[tName] = { cols, constraints, rows: [] };
          logs.push(`Table created: ${tName} (${cols.length} columns)`);
        } else if ((m = st.match(/^INSERT\s+INTO\s+(\w+)(?:\s*\(([^)]+)\))?\s*VALUES\s*([\s\S]+)$/i))) {
          const colList = m[2] ? m[2].split(',').map((s) => s.trim()) : null;
          const rowMatches = [...m[3].matchAll(/\(([^)]+)\)/g)];
          const tk = Object.keys(tables).find((k) => k.toLowerCase() === m[1].toLowerCase());
          if (tk) {
            for (const rm of rowMatches) {
              const vals = rm[1].split(',').map((v) => v.trim().replace(/^'|'$/g, ''));
              const rowObj = {};
              (colList || tables[tk].cols.map((c) => c.name)).forEach((cn, idx) => { rowObj[cn] = vals[idx] ?? ''; });
              tables[tk].rows.push(rowObj);
            }
            logs.push(`Inserted ${rowMatches.length} row(s) into ${tk}`);
          } else logs.push(`Warning: INSERT references table "${m[1]}" (not defined in this script)`);
        } else if ((m = st.match(/^SELECT\s+\*\s+FROM\s+([\w.]+)/i))) logs.push(`SELECT executed on ${m[1]}`);
      }
      let html = `<div style="font-family:var(--font-mono);font-size:11.5px;color:#a7f3d0;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.25);border-radius:10px;padding:10px 14px;margin-bottom:12px;">${logs.map((l) => `✓ ${escapeHtml(l)}`).join('<br>')}</div>`;
      const keys = Object.keys(tables);
      if (keys.length) {
        html += `<div class="sql-schema-grid">`;
        for (const k of keys) {
          const t = tables[k];
          html += `<div class="sql-card"><h4>📋 ${escapeHtml(k)} (${t.rows.length} rows)</h4><table class="sql-table"><thead><tr><th>Column</th><th>Type / Constraints</th></tr></thead><tbody>`;
          for (const c of t.cols) html += `<tr><td style="color:#fff;font-weight:700;">${escapeHtml(c.name)}</td><td style="color:#94a3b8;">${escapeHtml(c.spec)}</td></tr>`;
          html += `</tbody></table>`;
          if (t.constraints.length) html += `<div style="padding:8px 10px;font-family:var(--font-mono);font-size:10.5px;color:#fbbf24;border-top:1px solid rgba(255,255,255,0.06);">${t.constraints.map(escapeHtml).join('<br>')}</div>`;
          if (t.rows.length) {
            const headers = Object.keys(t.rows[0]);
            html += `<div style="overflow:auto;border-top:1px solid rgba(52,211,153,0.25);"><table class="sql-table"><thead><tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead><tbody>`;
            for (const r of t.rows) html += `<tr>${headers.map((h) => `<td>${escapeHtml(r[h])}</td>`).join('')}</tr>`;
            html += `</tbody></table></div>`;
          }
          html += `</div>`;
        }
        html += `</div>`;
      } else html += `<div class="notice-box" style="margin:12px auto;"><h4>Query Ready</h4><p>No <code>CREATE TABLE</code> statements found in this snippet.</p></div>`;
      $('#sqlOutput').innerHTML = html;
      logs.forEach((l) => appendLog('info', `[SQL] ${l}`));
    };
    $('#runSqlBtn').onclick = () => { window.rs200Audio.taskBlip(); execSql(); };
    execSql();
  }

  function renderCodePane(task) {
    const tabs = $('#codeFileTabs'), pre = $('#codeBlock'), srcs = task.sources || [];
    tabs.innerHTML = '';
    if (!srcs.length) { pre.textContent = '// Source code not attached for this task.'; return; }
    srcs.forEach((s, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'r-btn' + (i === state.currentCodeIdx ? ' active' : '');
      b.textContent = s.name;
      b.onclick = () => { state.currentCodeIdx = i; renderCodePane(task); };
      tabs.appendChild(b);
    });
    const cur = srcs[state.currentCodeIdx] || srcs[0];
    pre.innerHTML = highlightCode(cur.code || '// Empty file');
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
    const list = getFilteredTasks();
    const idx = list.findIndex((t) => t.id === state.currentTask.id);
    if (idx === -1) return;
    runTask(list[(idx + delta + list.length) % list.length], true);
  }

  // =========================================================
  //  ADD PROJECT MODAL
  // =========================================================
  function initAddModal() {
    const modal = $('#addModal');
    const modeSel = $('#apMode');
    const toggleMode = () => {
      const isUrl = modeSel.value === 'url';
      $('#apUrlWrap').style.display = isUrl ? 'flex' : 'none';
      $('#apCodeWrap').style.display = isUrl ? 'none' : 'flex';
    };
    modeSel.onchange = toggleMode;
    $('#btnAddProject').onclick = () => { modal.classList.add('open'); window.rs200Audio.taskBlip(); };
    $('#closeAddModal').onclick = () => modal.classList.remove('open');
    $('#cancelAddModal').onclick = () => modal.classList.remove('open');
    modal.onclick = (e) => { if (e.target === modal) modal.classList.remove('open'); };

    $('#apTrack').onchange = (e) => {
      const modSel = $('#apModule');
      if (e.target.value === 'backend') modSel.value = 'be-js';
      else if (e.target.value === 'frontend') modSel.value = 'weekend';
      else modSel.value = 'projects';
    };

    $('#addProjectForm').onsubmit = async (e) => {
      e.preventDefault();
      const payload = {
        title: $('#apTitle').value.trim(),
        day: $('#apDay').value.trim() || 'Custom',
        track: $('#apTrack').value,
        module: $('#apModule').value,
        desc: $('#apDesc').value.trim() || 'Added directly from RS 200 Garage.',
        mode: $('#apMode').value,
        badge: $('#apBadge').value.trim() || 'Custom',
        url: $('#apUrl').value.trim(),
        code: $('#apCode').value,
      };
      if (!payload.title) return;

      if (state.liveServer) {
        try {
          const res = await fetch('/api/custom-projects', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          const data = await res.json();
          if (data.ok) {
            modal.classList.remove('open');
            e.target.reset();
            toggleMode();
            await syncCatalog(false);
            toast(`✓ Saved "${payload.title}" permanently!`, 'ok');
            goModule(payload.track, payload.module);
            return;
          }
        } catch {}
      }

      // Offline / static fallback stored in localStorage
      const item = {
        id: `local-${Date.now()}`,
        isCustom: true,
        localOnly: true,
        track: payload.track,
        module: payload.module,
        day: payload.day,
        title: payload.title,
        desc: payload.desc,
        badge: payload.badge,
        favicon: payload.module,
        addedAt: Date.now(),
        type: payload.mode === 'url' ? 'iframe' : (payload.mode === 'html' ? 'js-sandbox' : 'text'),
        url: payload.mode === 'url' ? payload.url : undefined,
        inlineHtml: payload.mode === 'html' ? payload.code : undefined,
        relPath: payload.mode === 'url' ? payload.url : 'local://custom',
        sources: [{ name: payload.mode === 'html' ? 'index.html' : 'notes.txt', lang: 'html', code: payload.code || payload.url }],
      };
      state.localCustom.unshift(item);
      saveSets();
      applyCatalog(TASKS, false);
      modal.classList.remove('open');
      e.target.reset();
      toggleMode();
      toast(`✓ Added "${payload.title}" to garage!`, 'ok');
      goModule(payload.track, payload.module);
    };
  }

  // =========================================================
  //  INIT
  // =========================================================
  function init() {
    initRpmBars();
    renderRpm(1400);
    initSlider();
    initAddModal();
    if ($('#tripVal')) $('#tripVal').textContent = String(state.tasksRunCount);

    TASKS = mergeLocalCustom(TASKS);
    updateAllCounts();
    setSyncBadge(false, TASKS.length);
    setPageIdentity('rs200', 'Black Pulsar RS 200 — Full-Stack Command Center');

    // Auto-sync live server on load & every 8s (instant auto-add for new projects!)
    syncCatalog(false);
    setInterval(() => { if (state.liveServer) syncCatalog(false); }, 8000);

    // Nav triggers
    $('#brandBtn').onclick = () => goHome();
    $('[data-nav-home]').onclick = () => goHome();
    $$('[data-nav-track]').forEach((b) => { b.onclick = () => goTrack(b.dataset.navTrack); });
    $$('[data-enter]').forEach((b) => { b.onclick = () => goTrack(b.dataset.enter); });
    $('#btnBackHome').onclick = () => goHome();
    $('#btnBackTrack').onclick = () => { if (state.track === 'projects') goHome(); else goTrack(state.track); };
    $('#btnRescan').onclick = () => { window.rs200Audio.shiftRev(3); flashHeadlight(); syncCatalog(true); };

    // Shortcuts modal
    const helpModal = $('#helpModal');
    $('#btnShortcuts').onclick = () => helpModal.classList.add('open');
    $('#closeHelpModal').onclick = () => helpModal.classList.remove('open');
    helpModal.onclick = (e) => { if (e.target === helpModal) helpModal.classList.remove('open'); };

    // Rider Poster Lightbox
    const posterModal = $('#posterModal');
    const openPosterBtn = $('#openPosterBtn');
    if (openPosterBtn && posterModal) {
      openPosterBtn.onclick = () => {
        window.rs200Audio.shiftRev(4);
        pulseRpm(10200, 155, '6');
        flashHeadlight();
        posterModal.classList.add('open');
      };
      $('#closePosterModal').onclick = () => posterModal.classList.remove('open');
      posterModal.onclick = (e) => { if (e.target === posterModal) posterModal.classList.remove('open'); };
    }
    const heroPosterImg = document.querySelector('.hero-poster-img');
    if (heroPosterImg && posterModal) {
      heroPosterImg.style.cursor = 'pointer';
      heroPosterImg.onclick = () => {
        window.rs200Audio.shiftRev(4);
        posterModal.classList.add('open');
      };
    }

    // Filters
    $('#taskSearch').addEventListener('input', (e) => { state.search = e.target.value; renderTaskGrid(); });
    $$('.sf-btn').forEach((b) => {
      b.onclick = () => {
        state.statusFilter = b.dataset.sf;
        $$('.sf-btn').forEach((x) => x.classList.toggle('active', x === b));
        renderTaskGrid();
      };
    });

    // Runner buttons
    $$('.rtab').forEach((b) => { b.onclick = () => setRunnerTab(b.dataset.rtab); });
    if ($('#btnStageBack')) $('#btnStageBack').onclick = () => stepBack();
    if ($('#globalBackBtn')) $('#globalBackBtn').onclick = (e) => { e.stopPropagation(); stepBack(); };
    if ($('.brand-logo-svg')) $('.brand-logo-svg').onclick = (e) => { e.stopPropagation(); goHome(); };
    window.addEventListener('popstate', () => {
      const h = (location.hash || '#home').replace('#', '');
      if (!h || h === 'home') goHome(true);
      else if (h === 'frontend' || h === 'backend' || h === 'projects') goTrack(h, true);
      else if (h.includes('/')) {
        const [tr, mk] = h.split('/');
        goModule(tr, mk, true);
      } else goHome(true);
    });
    $('#btnFavCurrent').onclick = () => { if (state.currentTask) toggleFav(state.currentTask.id); };
    $('#btnDoneCurrent').onclick = () => { if (state.currentTask) toggleDone(state.currentTask.id); };
    $('#btnRerun').onclick = () => { if (state.currentTask) runTask(state.currentTask, true); };
    $('#btnPrevTask').onclick = () => navigateTask(-1);
    $('#btnNextTask').onclick = () => navigateTask(1);
    $('#btnFullscreen').onclick = () => $('#runnerStage').classList.toggle('fullscreen');
    $('#btnCloseStage').onclick = () => { closeRunner(); renderTaskGrid(); updateGlobalBackVisibility(); };
    $('#btnCopyCode').onclick = async () => {
      try {
        await navigator.clipboard.writeText($('#codeBlock').textContent);
        toast('✓ Source code copied!', 'ok');
      } catch {}
    };
    $('#btnCopyPath').onclick = async () => {
      if (!state.currentTask) return;
      try {
        await navigator.clipboard.writeText(state.currentTask.relPath || '');
        toast('✓ File path copied!', 'ok');
      } catch {}
    };
    $('#btnDownloadCode').onclick = () => {
      if (!state.currentTask) return;
      const srcs = state.currentTask.sources || [];
      const cur = srcs[state.currentCodeIdx] || srcs[0];
      if (!cur) return;
      const blob = new Blob([cur.code || ''], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = cur.name || 'code.txt';
      a.click();
      URL.revokeObjectURL(a.href);
      toast(`⬇ Downloaded ${cur.name}`, 'ok');
    };
    $('#btnClearFullLog').onclick = () => { state.logs = []; renderLogs(); };

    // Sound controls
    const soundBtn = $('#btnSound'), volSlider = $('#volSlider');
    const syncSound = () => {
      const m = window.rs200Audio.muted;
      soundBtn.className = 'btn-sound ' + (m ? 'off' : 'on');
      soundBtn.innerHTML = m ? '🔇 Muted' : '🔊 Exhaust ON';
    };
    syncSound();
    volSlider.value = String(Math.round(window.rs200Audio.volume * 100));
    soundBtn.onclick = () => {
      window.rs200Audio.setMuted(!window.rs200Audio.muted);
      syncSound();
      if (!window.rs200Audio.muted) { window.rs200Audio.taskBlip(); pulseRpm(8600, 56, $('#gearVal').textContent); }
    };
    volSlider.oninput = (e) => window.rs200Audio.setVolume(Number(e.target.value) / 100);

    // Hold-to-rev throttle
    const revBtn = $('#btnRev');
    window.rs200Audio.onRpmChange = (rpm) => {
      renderRpm(rpm);
      $('#spdVal').textContent = String(Math.min(156, Math.round((rpm - 1200) / 68)));
    };
    const startRev = (e) => {
      e.preventDefault();
      revBtn.classList.add('active');
      $('#clusterGauges').classList.add('revving');
      flashHeadlight();
      window.rs200Audio.startHoldRev();
    };
    const stopRev = () => {
      if (!revBtn.classList.contains('active')) return;
      revBtn.classList.remove('active');
      $('#clusterGauges').classList.remove('revving');
      window.rs200Audio.stopHoldRev();
    };
    revBtn.addEventListener('mousedown', startRev);
    revBtn.addEventListener('touchstart', startRev, { passive: false });
    window.addEventListener('mouseup', stopRev);
    window.addEventListener('touchend', stopRev);

    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'Escape') {
        $('#runnerStage').classList.remove('fullscreen');
        $('#addModal').classList.remove('open');
        $('#helpModal').classList.remove('open');
        if ($('#posterModal')) $('#posterModal').classList.remove('open');
      } else if (e.key.toLowerCase() === 'm') soundBtn.click();
      else if (e.key.toLowerCase() === 's') syncCatalog(true);
      else if (e.key === '?') helpModal.classList.toggle('open');
      else if (e.key.toLowerCase() === 'r' && !e.repeat) startRev(e);
      else if (e.key === 'ArrowRight' && state.currentTask) navigateTask(1);
      else if (e.key === 'ArrowLeft' && state.currentTask) navigateTask(-1);
    });
    window.addEventListener('keyup', (e) => { if (e.key.toLowerCase() === 'r') stopRev(); });

    updateGadgetHUD('home');
    renderRecent();
    showOnlyView('home');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
