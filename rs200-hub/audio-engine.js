// =====================================================================
//  SENTHIL • RS 200 — Punchy Mechanical Gear-Shift Sound + BS4 Throttle
//   - Every click: LOUDER, crisper, realistic motorcycle gearbox shift
//     (metallic lever snap + solid dog-clutch CLUNK + short exhaust blip!)
//   - HOLD REV / 'R': Full RS 200 BS4 exhaust roar & 10,800 RPM limiter
// =====================================================================
class RS200GearAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = localStorage.getItem('rs200_muted') === '1';
    const saved = parseFloat(localStorage.getItem('rs200_vol_gear_v2') || '0.82');
    this.volume = Number.isFinite(saved) ? Math.max(0, Math.min(1, saved)) : 0.82;
    this.lastPlay = 0;
    this.holdNodes = null;
    this.onRpmChange = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume * 1.15;

      // Presence boost so the gearbox clunk hits hard on laptop & mobile speakers
      const punchLow = this.ctx.createBiquadFilter();
      punchLow.type = 'lowshelf';
      punchLow.frequency.value = 175;
      punchLow.gain.value = 7;

      const mechMid = this.ctx.createBiquadFilter();
      mechMid.type = 'peaking';
      mechMid.frequency.value = 1450;
      mechMid.Q.value = 1.4;
      mechMid.gain.value = 6.5;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 10;
      comp.ratio.value = 10;
      comp.attack.value = 0.002;
      comp.release.value = 0.07;

      this.master.connect(punchLow);
      punchLow.connect(mechMid);
      mechMid.connect(comp);
      comp.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  setMuted(m) {
    this.muted = !!m;
    localStorage.setItem('rs200_muted', this.muted ? '1' : '0');
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume * 1.15, this.ctx.currentTime, 0.015);
    }
    if (this.muted) this.stopHoldRev();
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    localStorage.setItem('rs200_vol_gear_v2', String(this.volume));
    if (this.master && this.ctx && !this.muted) {
      this.master.gain.setTargetAtTime(this.volume * 1.15, this.ctx.currentTime, 0.015);
    }
  }

  _noise(ctx, dur = 0.08) {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    return buf;
  }

  // LOUD, crisp motorcycle gear-shifter lever snap + dog-clutch THUNK + punchy shift blip!
  shiftRev(gear = 2) {
    if (this.muted) return;
    const nowMs = Date.now();
    if (nowMs - this.lastPlay < 75) return;
    this.lastPlay = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const g = Math.max(1, Math.min(6, Number(gear) || 2));

    // 1. Sharp metallic shifter latch CLICK (instant snap)
    const click = ctx.createBufferSource();
    click.buffer = this._noise(ctx, 0.042);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1650 + g * 145;
    bp.Q.value = 2.6;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.001, now);
    cg.gain.linearRampToValueAtTime(0.95, now + 0.004);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);
    click.connect(bp).connect(cg).connect(this.master);
    click.start(now);
    click.stop(now + 0.048);

    // 2. Heavy solid dog-clutch gearbox CLUNK ("KA-THUNK!")
    const clunk = ctx.createOscillator();
    clunk.type = 'triangle';
    clunk.frequency.setValueAtTime(195 + g * 12, now + 0.008);
    clunk.frequency.exponentialRampToValueAtTime(62, now + 0.115);
    const kg = ctx.createGain();
    kg.gain.setValueAtTime(0.001, now + 0.008);
    kg.gain.linearRampToValueAtTime(1.0, now + 0.016);
    kg.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    clunk.connect(kg).connect(this.master);
    clunk.start(now + 0.008);
    clunk.stop(now + 0.14);

    // 3. Punchy mid-metallic ring (sounds like a real forged gear lever!)
    const ring = ctx.createOscillator();
    ring.type = 'square';
    ring.frequency.setValueAtTime(540 + g * 55, now + 0.012);
    ring.frequency.exponentialRampToValueAtTime(210, now + 0.068);
    const rp = ctx.createBiquadFilter();
    rp.type = 'bandpass';
    rp.frequency.value = 720;
    rp.Q.value = 3.0;
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.001, now + 0.012);
    rg.gain.linearRampToValueAtTime(0.42, now + 0.018);
    rg.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    ring.connect(rp).connect(rg).connect(this.master);
    ring.start(now + 0.012);
    ring.stop(now + 0.08);

    // 4. Short, audible rev-match exhaust engagement blip
    const blip = ctx.createOscillator();
    blip.type = 'sawtooth';
    const base = 92 + g * 11;
    blip.frequency.setValueAtTime(base, now + 0.038);
    blip.frequency.exponentialRampToValueAtTime(base * 1.62, now + 0.11);
    blip.frequency.exponentialRampToValueAtTime(base * 0.9, now + 0.24);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 540 + g * 65;
    lp.Q.value = 2.0;
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.001, now + 0.038);
    bg.gain.linearRampToValueAtTime(0.44, now + 0.065);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    blip.connect(lp).connect(bg).connect(this.master);
    blip.start(now + 0.038);
    blip.stop(now + 0.26);
  }

  ignite() {
    this.shiftRev(1);
  }

  // Crisp, louder tactile mechanical switch click for task buttons
  taskBlip() {
    if (this.muted) return;
    const nowMs = Date.now();
    if (nowMs - this.lastPlay < 55) return;
    this.lastPlay = nowMs;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const click = ctx.createBufferSource();
    click.buffer = this._noise(ctx, 0.034);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1850;
    bp.Q.value = 3.0;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.68, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.034);
    click.connect(bp).connect(g).connect(this.master);
    click.start(now);
    click.stop(now + 0.038);

    const thud = ctx.createOscillator();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(160, now + 0.004);
    thud.frequency.exponentialRampToValueAtTime(75, now + 0.06);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.001, now + 0.004);
    tg.gain.linearRampToValueAtTime(0.55, now + 0.01);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    thud.connect(tg).connect(this.master);
    thud.start(now + 0.004);
    thud.stop(now + 0.07);
  }

  coin() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(840, now);
    o.frequency.exponentialRampToValueAtTime(1320, now + 0.09);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    o.connect(g).connect(this.master);
    o.start(now);
    o.stop(now + 0.16);
  }

  horn() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [415, 515].forEach((freq) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = freq;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.015);
      g.gain.setValueAtTime(0.18, now + 0.16);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      o.connect(lp).connect(g).connect(this.master);
      o.start(now);
      o.stop(now + 0.24);
    });
  }

  crash() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = this._noise(ctx, 0.28);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(640, now);
    lp.frequency.exponentialRampToValueAtTime(70, now + 0.28);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.7, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    n.connect(lp).connect(g).connect(this.master);
    n.start(now);
    n.stop(now + 0.3);
  }

  // =================================================================
  //  RS 200 BS4 EXHAUST THROTTLE — ONLY triggered by HOLD REV / 'R'!
  // =================================================================
  _makeDistortionCurve(amount = 165) {
    const samples = 512;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((Math.PI + amount) * x) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  _playThrottlePop(atTime, vol = 0.48) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const pop = ctx.createBufferSource();
    pop.buffer = this._noise(ctx, 0.12);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1180, atTime);
    bp.frequency.exponentialRampToValueAtTime(160, atTime + 0.09);
    bp.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, atTime);
    g.gain.linearRampToValueAtTime(vol, atTime + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, atTime + 0.1);
    pop.connect(bp).connect(g).connect(this.master);
    pop.start(atTime);
    pop.stop(atTime + 0.12);
  }

  startHoldRev() {
    if (this.muted || this.holdNodes) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const oscFund = ctx.createOscillator();
    const oscPulse = ctx.createOscillator();
    const oscHarm2 = ctx.createOscillator();
    const oscWhine = ctx.createOscillator();
    const shaper = ctx.createWaveShaper();
    shaper.curve = this._makeDistortionCurve(175);
    const chamber = ctx.createBiquadFilter();
    chamber.type = 'peaking';
    chamber.frequency.value = 290;
    chamber.Q.value = 2.6;
    chamber.gain.value = 9;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 3.4;
    const whineGain = ctx.createGain();
    const env = ctx.createGain();
    const revGain = Math.max(0.6, Math.min(1.4, this.volume * 1.4));
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(revGain, now + 0.06);

    oscFund.type = 'sawtooth';
    oscPulse.type = 'square';
    oscHarm2.type = 'sawtooth';
    oscWhine.type = 'sine';

    const g1 = ctx.createGain(); g1.gain.value = 0.72;
    const g2 = ctx.createGain(); g2.gain.value = 0.42;
    const g3 = ctx.createGain(); g3.gain.value = 0.45;
    oscFund.connect(g1).connect(shaper);
    oscPulse.connect(g2).connect(shaper);
    oscHarm2.connect(g3).connect(shaper);
    shaper.connect(chamber).connect(lp).connect(env).connect(this.master);
    oscWhine.connect(whineGain).connect(env);

    oscFund.start(now);
    oscPulse.start(now);
    oscHarm2.start(now);
    oscWhine.start(now);

    let rpm = 1800, bounce = 1, tick = 0;
    const timer = setInterval(() => {
      if (!this.holdNodes) return;
      if (rpm < 10550) rpm = Math.min(10800, rpm + 760);
      else {
        bounce *= -1;
        rpm = 10450 + bounce * 520;
        tick++;
        if (tick % 2 === 0) this._playThrottlePop(ctx.currentTime, 0.42);
      }
      const fBase = (rpm / 60) * 1.18;
      const t = ctx.currentTime;
      oscFund.frequency.setTargetAtTime(fBase, t, 0.018);
      oscPulse.frequency.setTargetAtTime(fBase * 0.5, t, 0.018);
      oscHarm2.frequency.setTargetAtTime(fBase * 2.0, t, 0.018);
      oscWhine.frequency.setTargetAtTime(rpm * 0.29, t, 0.018);
      whineGain.gain.setTargetAtTime(rpm > 4200 ? Math.min(0.24, ((rpm - 4200) / 7200) * 0.24) : 0.01, t, 0.02);
      lp.frequency.setTargetAtTime(Math.min(6800, 560 + rpm * 0.48), t, 0.02);
      if (typeof this.onRpmChange === 'function') this.onRpmChange(rpm);
    }, 42);

    this.holdNodes = { oscFund, oscPulse, oscHarm2, oscWhine, env, timer };
  }

  stopHoldRev() {
    if (!this.holdNodes) return;
    const { oscFund, oscPulse, oscHarm2, oscWhine, env, timer } = this.holdNodes;
    clearInterval(timer);
    this.holdNodes = null;
    if (this.ctx) {
      const now = this.ctx.currentTime;
      try {
        env.gain.cancelScheduledValues(now);
        env.gain.setTargetAtTime(0.0001, now, 0.12);
        oscFund.frequency.exponentialRampToValueAtTime(42, now + 0.44);
        oscPulse.frequency.exponentialRampToValueAtTime(21, now + 0.44);
        oscHarm2.frequency.exponentialRampToValueAtTime(84, now + 0.44);
        oscWhine.frequency.exponentialRampToValueAtTime(200, now + 0.44);
        oscFund.stop(now + 0.48);
        oscPulse.stop(now + 0.48);
        oscHarm2.stop(now + 0.48);
        oscWhine.stop(now + 0.48);
        this._playThrottlePop(now + 0.08, 0.5);
        this._playThrottlePop(now + 0.21, 0.36);
      } catch {}
    }
    if (typeof this.onRpmChange === 'function') this.onRpmChange(1400);
  }
}

window.rs200Audio = new RS200GearAudio();
