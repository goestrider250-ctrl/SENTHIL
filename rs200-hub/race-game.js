// =====================================================================
//  SENTHIL • RS 200 HIGHWAY RUSH — Realistic 60fps Racing Engine
//  Features:
//   - Wet twilight asphalt with specular headlight & taillight reflections
//   - Parallax night sky, stars, crescent moon, lit skyline, hills & trees
//   - Metallic guardrails, reflective chevrons, overhead highway gantries
//   - Multi-class traffic (sedans, SUVs, box trucks, rival sportbikes!)
//   - Detailed Stealth Black RS 200 + AGV Winter Test lime/blue helmet
//   - Dynamic lean physics, braking lamp glow, wheelie micro-lift on Nitro
//   - Subtle rain streaks, speed lines, shockwave sparks & combo multiplier
//   - Live in-canvas analog/digital RPM arc + speedometer HUD
//   - Horn [H], Nitro [SPACE], Brake [↓/S], Gas [↑/W], Gear-Shift audio!
// =====================================================================
class RS200RaceGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.W = canvas.width;
    this.H = canvas.height;
    this.raf = null;
    this.running = false;
    this.paused = false;
    this.best = Number(localStorage.getItem('rs200_best_senthil') || 0);
    this.keys = {};
    this.touchSteer = 0;
    this.touchNitro = false;
    this.stars = Array.from({ length: 58 }, () => ({
      x: Math.random() * this.W,
      y: Math.random() * (this.H * 0.28),
      r: 0.5 + Math.random() * 1.4,
      tw: Math.random() * Math.PI * 2,
    }));
    this.rain = Array.from({ length: 64 }, () => ({
      x: Math.random() * this.W,
      y: Math.random() * this.H,
      len: 14 + Math.random() * 18,
      spd: 580 + Math.random() * 420,
    }));
    this.buildings = Array.from({ length: 30 }, (_, i) => ({
      x: (i / 28) * (this.W + 120) - 60,
      w: 28 + ((i * 23) % 44),
      h: 22 + ((i * 41) % 72),
      lit: (i * 7) % 3 !== 0,
    }));
    this.reset();
    this._bindEvents();
  }

  reset() {
    this.score = 0;
    this.dist = 0;
    this.coins = 0;
    this.lives = 3;
    this.speed = 86;          // km/h
    this.gear = 2;
    this.rpm = 4200;
    this.nitro = 100;
    this.boosting = false;
    this.braking = false;
    this.playerX = 0;         // -1 .. +1
    this.playerVelX = 0;
    this.playerLean = 0;
    this.roadCurve = 0;       // gentle dynamic highway bends
    this.curveTarget = 0;
    this.curveTimer = 4;
    this.roadScroll = 0;
    this.time = 0;
    this.spawnTimer = 0.6;
    this.coinTimer = 0.8;
    this.gantryZ = -0.35;
    this.invuln = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.shake = 0;
    this.wheelie = 0;
    this.over = false;
    this.entities = [];
    this.particles = [];
    this.floaters = [];
    this.lastTs = 0;
    this._syncHud();
    this.draw();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (!this.running) return;
      const k = e.key.toLowerCase();
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault();
      this.keys[k] = true;
      if (e.key === ' ') this.keys.space = true;
      if (k === 'p') this.togglePause();
      if (k === 'h' && !e.repeat && window.rs200Audio && window.rs200Audio.horn) {
        window.rs200Audio.horn();
        this._spawnFloat('BEEP! BEEP!', this.W / 2 + this.playerX * (this.W * 0.28), this.H - 165, '#00e5ff');
      }
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      this.keys[k] = false;
      if (e.key === ' ') this.keys.space = false;
    });
  }

  start() {
    this.reset();
    this.running = true;
    this.paused = false;
    this.lastTs = performance.now();
    if (window.rs200Audio) window.rs200Audio.shiftRev(1);
    const loop = (ts) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
      this.lastTs = ts;
      if (!this.paused && !this.over) this.update(dt);
      this.draw();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = null;
  }

  togglePause() {
    if (this.over || !this.running) return;
    this.paused = !this.paused;
    this._syncHud();
  }

  _syncHud() {
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set('gScore', Math.floor(this.score).toLocaleString());
    set('gBest', Math.floor(this.best).toLocaleString());
    set('gSpeed', `${Math.round(this.speed)}`);
    set('gGear', `${this.gear}`);
    set('gDist', `${this.dist.toFixed(1)} km`);
    set('gLives', '◆'.repeat(Math.max(0, this.lives)) + '◇'.repeat(Math.max(0, 3 - this.lives)));
    set('gCoins', `${this.coins}`);
    const nb = document.getElementById('gNitroBar');
    if (nb) nb.style.width = `${Math.round(this.nitro)}%`;
    const ov = document.getElementById('gameOverlay');
    if (ov) {
      if (this.over) {
        ov.style.display = 'flex';
        set('goTitle', 'RACE OVER');
        set('goSub', `SENTHIL: ${Math.floor(this.score).toLocaleString()} pts  •  ${this.dist.toFixed(2)} km  •  Best: ${Math.floor(this.best).toLocaleString()}`);
        set('goBtn', '↻ RACE AGAIN');
      } else if (this.paused) {
        ov.style.display = 'flex';
        set('goTitle', 'PAUSED');
        set('goSub', 'Press P or tap Resume to get back on the highway.');
        set('goBtn', '▶ RESUME');
      } else if (!this.running) {
        ov.style.display = 'flex';
        set('goTitle', 'RS 200 NIGHT RUSH');
        set('goSub', 'Dodge highway traffic, near-miss for combos, [SPACE] Nitro & [H] Horn!');
        set('goBtn', '🏁 START RACE');
      } else {
        ov.style.display = 'none';
      }
    }
  }

  _spawnFloat(text, x, y, color = '#00e5ff') {
    this.floaters.push({ text, x, y, color, life: 1.0 });
  }

  _spawnSparks(x, y, count = 16, color = '#ffb300') {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 240;
      this.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        life: 0.35 + Math.random() * 0.35,
        color: i % 3 === 0 ? '#ffffff' : color,
        r: 2 + Math.random() * 2.8,
      });
    }
  }

  update(dt) {
    this.time += dt;

    // Gentle dynamic highway curves
    this.curveTimer -= dt;
    if (this.curveTimer <= 0) {
      this.curveTarget = (Math.random() - 0.5) * 0.28;
      this.curveTimer = 4.5 + Math.random() * 4;
    }
    this.roadCurve += (this.curveTarget - this.roadCurve) * dt * 0.55;

    // Smooth steering with inertia
    let steer = this.touchSteer;
    if (this.keys.arrowleft || this.keys.a) steer -= 1;
    if (this.keys.arrowright || this.keys.d) steer += 1;
    steer = Math.max(-1, Math.min(1, steer));

    const targetVel = steer * 2.25;
    this.playerVelX += (targetVel - this.playerVelX) * Math.min(1, dt * 11);
    this.playerX += this.playerVelX * dt;
    // Slight centrifugal drift on bends
    this.playerX -= this.roadCurve * (this.speed / 240) * dt * 0.45;
    this.playerX = Math.max(-0.92, Math.min(0.92, this.playerX));
    this.playerLean += (this.playerVelX * 0.145 - this.playerLean) * Math.min(1, dt * 12);

    // Throttle / Brake / Nitro
    const gas = this.keys.arrowup || this.keys.w;
    this.braking = Boolean(this.keys.arrowdown || this.keys.s);
    const wantNitro = (this.keys.space || this.keys.shift || this.touchNitro) && this.nitro > 4;

    this.boosting = wantNitro;
    if (this.boosting) {
      this.nitro = Math.max(0, this.nitro - dt * 36);
      this.speed += (208 - this.speed) * dt * 2.9;
      this.wheelie += (1 - this.wheelie) * dt * 6;
    } else {
      this.nitro = Math.min(100, this.nitro + dt * 12);
      this.wheelie += (0 - this.wheelie) * dt * 5;
      const cruise = gas ? 172 : (this.braking ? 62 : 114 + Math.min(42, this.dist * 7));
      this.speed += (cruise - this.speed) * dt * (this.braking ? 4.4 : 1.7);
    }

    // Realistic RS 200 6-speed gearbox & RPM curve
    const newGear = Math.min(6, Math.max(1, Math.floor((this.speed - 36) / 28) + 1));
    if (newGear !== this.gear) {
      const up = newGear > this.gear;
      this.gear = newGear;
      if (up && window.rs200Audio) window.rs200Audio.shiftRev(this.gear);
      if (up) this._spawnFloat(`GEAR ${this.gear}`, this.W / 2 + this.playerX * this.W * 0.28, this.H - 155, '#c084fc');
    }
    const gMin = 36 + (this.gear - 1) * 28;
    const gNorm = Math.max(0, Math.min(1, (this.speed - gMin + 12) / 36));
    this.rpm = 3800 + gNorm * 6800 + (this.boosting ? 450 : 0);

    // Distance, score, combo decay
    const worldSpeed = this.speed / 100;
    this.roadScroll += worldSpeed * dt * 480;
    this.dist += (this.speed / 3600) * dt * 5.0;
    this.score += worldSpeed * dt * (this.boosting ? 115 : 54) * (1 + Math.min(4, this.combo) * 0.12);
    if (this.score > this.best) {
      this.best = Math.floor(this.score);
      localStorage.setItem('rs200_best_senthil', String(this.best));
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    if (this.invuln > 0) this.invuln -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);

    // Overhead highway gantry cycling
    this.gantryZ += worldSpeed * dt * 0.45;
    if (this.gantryZ > 1.35) this.gantryZ = -0.35;

    // Rain streaks
    for (const r of this.rain) {
      r.y += (r.spd + this.speed * 2.5) * dt;
      r.x -= (70 + this.roadCurve * 260) * dt;
      if (r.y > this.H) { r.y = -20; r.x = Math.random() * (this.W + 120); }
      if (r.x < -40) r.x = this.W + 20;
    }

    // Exhaust flames / tire spray particles
    const px = this.W / 2 + this.playerX * (this.W * 0.28);
    if (Math.random() < (this.boosting ? 0.98 : 0.42)) {
      this.particles.push({
        x: px + (Math.random() - 0.5) * 10,
        y: this.H - 42,
        vx: (Math.random() - 0.5) * 40 - this.playerVelX * 18,
        vy: 170 + Math.random() * 140,
        life: 0.26,
        color: this.boosting ? '#00e5ff' : 'rgba(180,210,255,0.45)',
        r: this.boosting ? 4.8 : 2.4,
      });
    }

    // Spawn multi-class traffic (avoid overlapping lanes)
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const lanes = [-0.68, -0.23, 0.23, 0.68];
      const lane = lanes[Math.floor(Math.random() * lanes.length)];
      const busy = this.entities.some((e) => e.type === 'car' && Math.abs(e.lane - lane) < 0.2 && e.z < 0.26);
      if (!busy) {
        const roll = Math.random();
        const kind = roll < 0.16 ? 'truck' : (roll < 0.42 ? 'suv' : (roll < 0.56 ? 'bike' : 'sedan'));
        const palette = {
          sedan: ['#1e293b', '#334155', '#475569', '#2b243a', '#1d3640'],
          suv: ['#222731', '#3b3330', '#24313f', '#2f293c'],
          truck: ['#374151', '#4b5563', '#2d3748'],
          bike: ['#18181b', '#0f172a'],
        }[kind];
        this.entities.push({
          type: 'car',
          kind,
          lane,
          z: 0.02,
          speed: kind === 'truck' ? 0.28 : (kind === 'bike' ? 0.52 : 0.36 + Math.random() * 0.16),
          color: palette[Math.floor(Math.random() * palette.length)],
          passed: false,
        });
      }
      this.spawnTimer = Math.max(0.46, 1.18 - this.dist * 0.05) + Math.random() * 0.28;
    }

    // Spawn gold energy sparks
    this.coinTimer -= dt;
    if (this.coinTimer <= 0) {
      const lanes = [-0.68, -0.23, 0.23, 0.68];
      this.entities.push({
        type: 'coin',
        lane: lanes[Math.floor(Math.random() * lanes.length)],
        z: 0.02,
        speed: 0.04,
        passed: false,
      });
      this.coinTimer = 0.85 + Math.random() * 0.6;
    }

    // Update entities & collision detection
    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      e.z += (worldSpeed - e.speed) * dt * 0.74;
      if (e.z > 1.28) { this.entities.splice(i, 1); continue; }
      if (e.z > 0.80 && e.z < 0.96) {
        const dx = Math.abs(e.lane - this.playerX);
        if (e.type === 'coin' && dx < 0.19 && !e.passed) {
          e.passed = true;
          this.coins += 1;
          this.score += 100;
          this.nitro = Math.min(100, this.nitro + 16);
          if (window.rs200Audio) window.rs200Audio.coin();
          const cx = this._roadX(e.lane, e.z * e.z);
          this._spawnSparks(cx, this.H - 95, 10, '#ffb300');
          this._spawnFloat('+100 ⚡', cx, this.H - 130, '#ffb300');
          this.entities.splice(i, 1);
          continue;
        }
        if (e.type === 'car') {
          const hitW = e.kind === 'bike' ? 0.12 : (e.kind === 'truck' ? 0.22 : 0.18);
          if (dx < hitW && this.invuln <= 0) {
            this.lives -= 1;
            this.invuln = 1.6;
            this.shake = 14;
            this.combo = 0;
            this.speed = Math.max(58, this.speed * 0.48);
            if (window.rs200Audio) window.rs200Audio.crash();
            this._spawnSparks(px, this.H - 105, 24, '#ff9500');
            this._spawnFloat('CRASH!', px, this.H - 160, '#ff9500');
            this.entities.splice(i, 1);
            if (this.lives <= 0) { this.over = true; this._syncHud(); return; }
          } else if (!e.passed && dx >= hitW && dx < hitW + 0.22 && e.z > 0.89) {
            e.passed = true;
            this.combo += 1;
            this.comboTimer = 3.2;
            const bonus = 75 * Math.min(5, this.combo);
            this.score += bonus;
            this.nitro = Math.min(100, this.nitro + 10);
            if (window.rs200Audio) window.rs200Audio.taskBlip();
            this._spawnSparks(px, this.H - 100, 7, '#00e5ff');
            this._spawnFloat(`NEAR MISS x${this.combo} +${bonus}`, px, this.H - 175, '#00e5ff');
          }
        }
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.y -= dt * 48; f.life -= dt * 1.1;
      if (f.life <= 0) this.floaters.splice(i, 1);
    }

    this._syncHud();
  }

  _roadCenter(zp) {
    return this.W / 2 + this.roadCurve * this.W * 0.48 * Math.pow(1 - zp, 1.8);
  }
  _roadX(lane, zp) {
    const halfBottom = this.W * 0.44;
    const halfTop = this.W * 0.055;
    const half = halfTop + (halfBottom - halfTop) * zp;
    return this._roadCenter(zp) + lane * half;
  }

  draw() {
    const ctx = this.ctx, W = this.W, H = this.H;
    const horizonY = H * 0.34;
    const bobY = this.running && !this.paused ? Math.sin(this.time * (8 + this.speed * 0.14)) * (this.boosting ? 2.4 : 0.9) : 0;

    ctx.save();
    if (this.shake > 0) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    ctx.translate(0, bobY);

    // 1. Night Sky + Atmospheric Horizon
    const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, '#040610');
    sky.addColorStop(0.55, '#0b1024');
    sky.addColorStop(0.86, '#1a1533');
    sky.addColorStop(1, '#261e3a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, horizonY + 4);

    // Stars
    for (const s of this.stars) {
      const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(this.time * 2 + s.tw));
      ctx.fillStyle = `rgba(225, 240, 255, ${a.toFixed(2)})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }

    // Glowing Crescent Moon
    const mx = W * 0.78, my = H * 0.11;
    const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 68);
    mg.addColorStop(0, 'rgba(210, 235, 255, 0.34)');
    mg.addColorStop(1, 'transparent');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(mx, my, 68, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8f4ff';
    ctx.beginPath(); ctx.arc(mx, my, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#090e20';
    ctx.beginPath(); ctx.arc(mx + 6, my - 4, 16, 0, Math.PI * 2); ctx.fill();

    // City Horizon Glow
    const hCenter = this._roadCenter(0);
    const cg = ctx.createRadialGradient(hCenter, horizonY, 10, hCenter, horizonY, 260);
    cg.addColorStop(0, 'rgba(0, 229, 255, 0.28)');
    cg.addColorStop(0.45, 'rgba(168, 85, 247, 0.18)');
    cg.addColorStop(1, 'transparent');
    ctx.fillStyle = cg;
    ctx.fillRect(0, horizonY - 140, W, 150);

    // Parallax City Skyline
    const skyShift = -this.roadCurve * 140;
    for (const b of this.buildings) {
      const bx = b.x + skyShift;
      ctx.fillStyle = '#080b18';
      ctx.fillRect(bx, horizonY - b.h, b.w, b.h + 2);
      if (b.lit) {
        ctx.fillStyle = 'rgba(0, 229, 255, 0.22)';
        for (let wy = horizonY - b.h + 8; wy < horizonY - 6; wy += 11) {
          for (let wx = bx + 5; wx < bx + b.w - 6; wx += 9) {
            if (((wx + wy) % 13) > 3) ctx.fillRect(wx, wy, 4, 5);
          }
        }
      }
    }

    // 2. Ground Shoulders
    const ground = ctx.createLinearGradient(0, horizonY, 0, H);
    ground.addColorStop(0, '#0a0e1b');
    ground.addColorStop(1, '#05070e');
    ctx.fillStyle = ground;
    ctx.fillRect(0, horizonY, W, H - horizonY + 10);

    // 3. Curved Wet Asphalt Highway (Strip-rendered for realistic bends!)
    const strips = 42;
    for (let i = 0; i < strips; i++) {
      const z0 = i / strips, z1 = (i + 1) / strips;
      const p0 = z0 * z0, p1 = z1 * z1;
      const y0 = horizonY + (H - horizonY) * p0;
      const y1 = horizonY + (H - horizonY) * p1 + 1;

      const xL0 = this._roadX(-1, p0), xR0 = this._roadX(1, p0);
      const xL1 = this._roadX(-1, p1), xR1 = this._roadX(1, p1);

      // Asphalt band shading (creates speed sensation!)
      const bandPhase = Math.floor((z0 * 14) - (this.roadScroll / 75));
      const alt = bandPhase % 2 === 0;
      ctx.fillStyle = alt ? '#151925' : '#10141f';
      ctx.beginPath();
      ctx.moveTo(xL0, y0); ctx.lineTo(xR0, y0);
      ctx.lineTo(xR1, y1); ctx.lineTo(xL1, y1);
      ctx.closePath();
      ctx.fill();

      // Subtle wet sheen strip down center
      ctx.fillStyle = alt ? 'rgba(0,229,255,0.032)' : 'rgba(168,85,247,0.025)';
      ctx.beginPath();
      ctx.moveTo(this._roadX(-0.4, p0), y0); ctx.lineTo(this._roadX(0.4, p0), y0);
      ctx.lineTo(this._roadX(0.4, p1), y1); ctx.lineTo(this._roadX(-0.4, p1), y1);
      ctx.closePath();
      ctx.fill();

      // Rumble strips / red-white-style cyan/violet highway curbs
      ctx.fillStyle = alt ? '#00e5ff' : '#1e2638';
      const curbW0 = 5 + p0 * 14, curbW1 = 5 + p1 * 14;
      ctx.beginPath();
      ctx.moveTo(xL0 - curbW0, y0); ctx.lineTo(xL0, y0);
      ctx.lineTo(xL1, y1); ctx.lineTo(xL1 - curbW1, y1);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(xR0, y0); ctx.lineTo(xR0 + curbW0, y0);
      ctx.lineTo(xR1 + curbW1, y1); ctx.lineTo(xR1, y1);
      ctx.closePath(); ctx.fill();

      // Lane dashes
      if (alt) {
        ctx.strokeStyle = `rgba(226, 238, 255, ${0.14 + p1 * 0.56})`;
        ctx.lineWidth = Math.max(1, p1 * 3.8);
        [-0.45, 0, 0.45].forEach((lane) => {
          ctx.beginPath();
          ctx.moveTo(this._roadX(lane, p0), y0);
          ctx.lineTo(this._roadX(lane, p1), y1);
          ctx.stroke();
        });
      }
    }

    // 4. Roadside Guardrails, Trees & Streetlamps with Volumetric Glow Cones
    const poleCount = 10;
    for (let i = 0; i < poleCount; i++) {
      const z0 = ((i / poleCount) + (this.roadScroll % 160) / 160 / poleCount) % 1;
      const zp = z0 * z0;
      if (zp < 0.03) continue;
      const y = horizonY + (H - horizonY) * zp;
      const pH = 14 + zp * 96;

      [-1.12, 1.12].forEach((side) => {
        const xp = this._roadX(side, zp);
        // Volumetric lamp cone on wet road
        const pool = ctx.createRadialGradient(xp, y, 2, xp, y, 16 + zp * 68);
        pool.addColorStop(0, side < 0 ? 'rgba(0, 229, 255, 0.22)' : 'rgba(168, 85, 247, 0.2)');
        pool.addColorStop(1, 'transparent');
        ctx.fillStyle = pool;
        ctx.beginPath(); ctx.arc(xp, y, 16 + zp * 68, 0, Math.PI * 2); ctx.fill();

        // Pole
        ctx.strokeStyle = `rgba(110,126,155,${0.3 + zp * 0.55})`;
        ctx.lineWidth = Math.max(1, zp * 3.2);
        ctx.beginPath(); ctx.moveTo(xp, y); ctx.lineTo(xp, y - pH); ctx.stroke();
        const armDir = side < 0 ? 1 : -1;
        ctx.beginPath(); ctx.moveTo(xp, y - pH); ctx.lineTo(xp + armDir * (8 + zp * 22), y - pH); ctx.stroke();

        // Glowing lamp bulb
        ctx.fillStyle = '#e8fbff';
        ctx.shadowColor = side < 0 ? '#00e5ff' : '#a855f7';
        ctx.shadowBlur = 12 * zp;
        ctx.beginPath(); ctx.arc(xp + armDir * (8 + zp * 22), y - pH, 2 + zp * 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;

        // Roadside silhouette tree slightly further back
        const tx = this._roadX(side * 1.42, zp);
        ctx.fillStyle = '#070a13';
        ctx.beginPath(); ctx.arc(tx, y - pH * 0.55, 10 + zp * 32, 0, Math.PI * 2); ctx.fill();
      });
    }

    // 5. Overhead Highway Gantry Signboard
    if (this.gantryZ > 0.04 && this.gantryZ < 1.02) {
      const gp = this.gantryZ * this.gantryZ;
      const gy = horizonY + (H - horizonY) * gp;
      const gL = this._roadX(-1.14, gp), gR = this._roadX(1.14, gp);
      const gh = 30 + gp * 175;
      ctx.strokeStyle = `rgba(148,163,184,${0.35 + gp * 0.45})`;
      ctx.lineWidth = Math.max(2, gp * 7);
      ctx.beginPath();
      ctx.moveTo(gL, gy); ctx.lineTo(gL, gy - gh);
      ctx.moveTo(gR, gy); ctx.lineTo(gR, gy - gh);
      ctx.moveTo(gL, gy - gh); ctx.lineTo(gR, gy - gh);
      ctx.stroke();

      // Overhead glowing highway sign
      const sw = (gR - gL) * 0.52, sh = 10 + gp * 38;
      const sx = (gL + gR) / 2 - sw / 2, sy = gy - gh - sh * 0.25;
      ctx.fillStyle = '#064e3b';
      ctx.strokeStyle = '#6ee7b7';
      ctx.lineWidth = Math.max(1, gp * 2);
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeRect(sx, sy, sw, sh);
      if (gp > 0.14) {
        ctx.fillStyle = '#ecfdf5';
        ctx.font = `700 ${Math.round(7 + gp * 18)}px Rajdhani, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('CHENNAI ECR  ↑  RS 200 EXPRESSWAY', (gL + gR) / 2, sy + sh * 0.68);
      }
    }

    // 6. Traffic & Energy Sparks (sorted back-to-front)
    const sorted = this.entities.slice().sort((a, b) => a.z - b.z);
    for (const e of sorted) {
      const zp = Math.max(0.02, e.z * e.z);
      const x = this._roadX(e.lane, zp);
      const y = horizonY + (H - horizonY) * zp;

      if (e.type === 'coin') {
        const r = 4 + zp * 14;
        // Wet reflection
        ctx.fillStyle = 'rgba(255,179,0,0.2)';
        ctx.beginPath(); ctx.ellipse(x, y + 2, r * 1.1, r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffb300'; ctx.shadowColor = '#ffb300'; ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.arc(x, y - r - Math.sin(this.time * 6) * 3 * zp, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fffbe6';
        ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 1.25 - Math.sin(this.time * 6) * 3 * zp, r * 0.32, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      } else {
        this._drawTraffic(e, x, y, zp);
      }
    }

    // 7. Particles & Player RS 200
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life * 2.5);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    this._drawPlayerRS200();

    // 8. Rain streaks & Nitro speed lines
    ctx.strokeStyle = this.boosting ? 'rgba(0, 229, 255, 0.34)' : 'rgba(185, 220, 255, 0.16)';
    ctx.lineWidth = this.boosting ? 1.8 : 1.0;
    for (const r of this.rain) {
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - 4 - this.roadCurve * 12, r.y + r.len + (this.boosting ? 18 : 0));
      ctx.stroke();
    }

    // 9. Floating Combo Tags
    for (const f of this.floaters) {
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.fillStyle = f.color;
      ctx.shadowColor = f.color; ctx.shadowBlur = 10;
      ctx.font = '800 20px Rajdhani, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x, f.y);
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;

    // 10. In-Canvas Mini RS 200 Analog Tachometer / Speed Pod (bottom-right)
    this._drawMiniCluster();

    ctx.restore();
  }

  _drawTraffic(e, x, y, zp) {
    const ctx = this.ctx;
    if (e.kind === 'bike') {
      const w = 28 * zp, h = 56 * zp;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.beginPath(); ctx.ellipse(x, y, w * 0.6, 5 * zp, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = e.color;
      ctx.beginPath(); ctx.roundRect(x - w * 0.32, y - h * 0.72, w * 0.64, h * 0.68, 5 * zp); ctx.fill();
      ctx.fillStyle = '#0e1118';
      ctx.beginPath(); ctx.arc(x, y - h * 0.82, 8 * zp, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef4444'; ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 12 * zp;
      ctx.fillRect(x - 4 * zp, y - h * 0.34, 8 * zp, 5 * zp);
      ctx.shadowBlur = 0;
      return;
    }

    const cw = (e.kind === 'truck' ? 116 : (e.kind === 'suv' ? 98 : 86)) * zp;
    const ch = (e.kind === 'truck' ? 96 : (e.kind === 'suv' ? 62 : 48)) * zp;

    // Wet tail-light reflection smear on asphalt!
    const ref = ctx.createLinearGradient(x, y, x, y + 36 * zp);
    ref.addColorStop(0, 'rgba(239, 68, 68, 0.38)');
    ref.addColorStop(1, 'transparent');
    ctx.fillStyle = ref;
    ctx.fillRect(x - cw * 0.44, y - 2 * zp, cw * 0.88, 34 * zp);

    // Contact shadow
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillRect(x - cw * 0.54, y - 4 * zp, cw * 1.08, 9 * zp);

    // Tires
    ctx.fillStyle = '#07080b';
    ctx.fillRect(x - cw * 0.48, y - 14 * zp, cw * 0.16, 15 * zp);
    ctx.fillRect(x + cw * 0.32, y - 14 * zp, cw * 0.16, 15 * zp);

    // Chassis Body
    const bg = ctx.createLinearGradient(x, y - ch, x, y);
    bg.addColorStop(0, e.color);
    bg.addColorStop(1, '#0c0f16');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.roundRect(x - cw / 2, y - ch, cw, ch - 5 * zp, 6 * zp); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = Math.max(1, 1.4 * zp);
    ctx.stroke();

    // Windshield / Rear Cargo Door
    if (e.kind === 'truck') {
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.moveTo(x, y - ch + 8 * zp); ctx.lineTo(x, y - 14 * zp); ctx.stroke();
      ctx.fillStyle = 'rgba(255,179,0,0.55)';
      ctx.fillRect(x - cw * 0.45, y - ch + 5 * zp, cw * 0.9, 4 * zp);
    } else {
      ctx.fillStyle = '#0b1220';
      ctx.fillRect(x - cw * 0.36, y - ch + 6 * zp, cw * 0.72, ch * 0.34);
    }

    // Glowing brake lamps
    ctx.fillStyle = '#ff3b3b'; ctx.shadowColor = '#ff3b3b'; ctx.shadowBlur = 12 * zp;
    ctx.fillRect(x - cw * 0.45, y - ch * 0.36, cw * 0.22, 6 * zp);
    ctx.fillRect(x + cw * 0.23, y - ch * 0.36, cw * 0.22, 6 * zp);
    ctx.shadowBlur = 0;

    // Plate
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(x - cw * 0.14, y - ch * 0.24, cw * 0.28, 6 * zp);
  }

  _drawPlayerRS200() {
    const ctx = this.ctx;
    const bx = this.W / 2 + this.playerX * (this.W * 0.28);
    const by = this.H - 40 - this.wheelie * 8;
    if (this.invuln > 0 && Math.floor(this.invuln * 12) % 2 === 0) return;

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(this.playerLean);

    // Wide twin-projector headlight cone on wet road ahead!
    const beam = ctx.createLinearGradient(0, -45, 0, -250);
    beam.addColorStop(0, this.boosting ? 'rgba(0,229,255,0.34)' : 'rgba(215,245,255,0.24)');
    beam.addColorStop(1, 'transparent');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-16, -48); ctx.lineTo(16, -48);
    ctx.lineTo(96, -250); ctx.lineTo(-96, -250);
    ctx.closePath();
    ctx.fill();

    // Wet tail-light reflection underneath rear tire
    const tr = ctx.createLinearGradient(0, 6, 0, 44);
    tr.addColorStop(0, this.braking ? 'rgba(255,40,55,0.65)' : (this.boosting ? 'rgba(0,229,255,0.55)' : 'rgba(168,85,247,0.42)'));
    tr.addColorStop(1, 'transparent');
    ctx.fillStyle = tr;
    ctx.fillRect(-16, 4, 32, 38);

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.82)';
    ctx.beginPath(); ctx.ellipse(0, 14, 28, 10, 0, 0, Math.PI * 2); ctx.fill();

    // Wide Sport Rear Tire
    ctx.fillStyle = '#07080c';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-13, -16, 26, 34, 8); ctx.fill(); ctx.stroke();

    // Stealth Black RS 200 Swingarm & Rear Plate
    ctx.fillStyle = '#1e2433';
    ctx.fillRect(-11, -18, 22, 10);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-7, -8, 14, 5);

    // Aggressive Split Fairing Tail
    ctx.fillStyle = '#0d1018';
    ctx.strokeStyle = this.boosting ? '#00e5ff' : '#a855f7';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-22, -16); ctx.lineTo(-14, -56); ctx.lineTo(14, -56); ctx.lineTo(22, -16);
    ctx.lineTo(0, -4); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Iconic Twin Crystal Tail Lamps!
    const lampCol = this.braking ? '#ff2436' : (this.boosting ? '#00e5ff' : '#d946ef');
    ctx.strokeStyle = lampCol; ctx.shadowColor = lampCol; ctx.shadowBlur = this.braking ? 20 : 14;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(-12, -38); ctx.lineTo(-7, -18);
    ctx.moveTo(12, -38); ctx.lineTo(7, -18);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Rider Armored Jacket (Senthil!)
    ctx.fillStyle = '#161a26';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(-18, -86, 36, 40, 12); ctx.fill(); ctx.stroke();
    // Shoulder cyan/violet armor sliders
    ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-16, -74); ctx.lineTo(-6, -70); ctx.moveTo(16, -74); ctx.lineTo(6, -70); ctx.stroke();

    // AGV Pista GP RR Winter Test Inspired Neon Lime + Royal Blue Helmet!
    ctx.fillStyle = '#d4ff1a';
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, -98, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Rear aero spoiler + graphic stripe
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath(); ctx.roundRect(-10, -108, 20, 7, 3); ctx.fill();
    // Dark iridium visor edge
    ctx.fillStyle = '#090d16';
    ctx.fillRect(-10, -100, 20, 4);

    // Clip-on bars & side mirrors
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(-28, -64); ctx.lineTo(28, -64); ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-36, -72, 10, 5);
    ctx.fillRect(26, -72, 10, 5);

    // Nitro exhaust flame cone
    if (this.boosting) {
      ctx.fillStyle = '#00e5ff'; ctx.shadowColor = '#00e5ff'; ctx.shadowBlur = 22;
      ctx.beginPath(); ctx.moveTo(-6, 16); ctx.lineTo(6, 16); ctx.lineTo(0, 48 + Math.random() * 18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(-3, 16); ctx.lineTo(3, 16); ctx.lineTo(0, 32 + Math.random() * 10); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;
    }

    ctx.restore();
  }

  _drawMiniCluster() {
    const ctx = this.ctx, cx = this.W - 88, cy = this.H - 78, r = 54;
    ctx.save();
    ctx.fillStyle = 'rgba(6, 8, 16, 0.78)';
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.42)';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // RPM arc
    const frac = Math.max(0, Math.min(1, (this.rpm - 1200) / 10000));
    const startA = Math.PI * 0.75, sweepA = Math.PI * 1.5;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(cx, cy, r - 10, startA, startA + sweepA); ctx.stroke();

    ctx.strokeStyle = frac > 0.8 ? '#c084fc' : (frac > 0.55 ? '#ffb300' : '#00e5ff');
    ctx.beginPath(); ctx.arc(cx, cy, r - 10, startA, startA + sweepA * frac); ctx.stroke();

    // Digital speed & gear
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 28px Rajdhani, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.round(this.speed)), cx, cy + 6);
    ctx.fillStyle = '#8f9bb3';
    ctx.font = '600 9px JetBrains Mono, monospace';
    ctx.fillText('KM/H', cx, cy + 18);
    ctx.fillStyle = '#00e5ff';
    ctx.font = '800 13px JetBrains Mono, monospace';
    ctx.fillText(`G${this.gear}`, cx, cy + 36);
    ctx.restore();
  }
}

window.RS200RaceGame = RS200RaceGame;
