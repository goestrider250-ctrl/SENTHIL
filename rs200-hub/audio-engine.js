// =====================================================================
//  BAJAJ PULSAR RS 200 BS4 — HIGH-VOLUME EXHAUST SOUND ENGINE
//  Authentic 199.5cc DTS-i Triple-Spark Underbelly Short-Can Signature:
//   - Raw, bassy, free-revving BS4 single-cylinder thump (no choked cat!)
//   - Iconic high-RPM liquid-cooled mechanical/gear whine above 5000 RPM
//   - Aggressive mid-range brap + sharp BS4 shift pop & decel burble
// =====================================================================
class RS200AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = localStorage.getItem('rs200_muted') === '1';
    const savedVol = parseFloat(localStorage.getItem('rs200_vol_bs4') || '0.96');
    this.volume = Number.isFinite(savedVol) ? Math.max(0, Math.min(1, savedVol)) : 0.96;
    this.holdNodes = null;
    this.onRpmChange = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume * 1.6;

      // BS4 Underbelly short-can body + punch EQ
      const subThump = this.ctx.createBiquadFilter();
      subThump.type = 'lowshelf';
      subThump.frequency.value = 165;
      subThump.gain.value = 9;

      const throatGrowl = this.ctx.createBiquadFilter();
      throatGrowl.type = 'peaking';
      throatGrowl.frequency.value = 390;
      throatGrowl.Q.value = 1.9;
      throatGrowl.gain.value = 8;

      const midBrap = this.ctx.createBiquadFilter();
      midBrap.type = 'peaking';
      midBrap.frequency.value = 1080;
      midBrap.Q.value = 1.25;
      midBrap.gain.value = 8;

      const camWhinePresence = this.ctx.createBiquadFilter();
      camWhinePresence.type = 'peaking';
      camWhinePresence.frequency.value = 2650;
      camWhinePresence.Q.value = 1.8;
      camWhinePresence.gain.value = 5.5;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 8;
      comp.ratio.value = 14;
      comp.attack.value = 0.002;
      comp.release.value = 0.07;

      this.master.connect(subThump);
      subThump.connect(throatGrowl);
      throatGrowl.connect(midBrap);
      midBrap.connect(camWhinePresence);
      camWhinePresence.connect(comp);
      comp.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(m) {
    this.muted = !!m;
    localStorage.setItem('rs200_muted', this.muted ? '1' : '0');
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume * 1.6, this.ctx.currentTime, 0.015);
    }
    if (this.muted) this.stopHoldRev();
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    localStorage.setItem('rs200_vol_bs4', String(this.volume));
    if (this.master && this.ctx && !this.muted) {
      this.master.gain.setTargetAtTime(this.volume * 1.6, this.ctx.currentTime, 0.015);
    }
  }

  _createNoiseBuffer(ctx, dur = 1.2) {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  _makeDistortionCurve(amount = 165) {
    const samples = 512;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((Math.PI + amount) * x) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  // Exact RS 200 BS4 firing note: single-cylinder 4-stroke pulse + triple-spark bite + liquid-cooled gear whine
  _playBS4Sweep(points, opts = {}) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dur = points[points.length - 1].t;
    const peakGain = opts.gain ?? 0.78;

    const oscFund = ctx.createOscillator();   // Raw 200cc single firing pulse
    const oscPulse = ctx.createOscillator();  // Underbelly square chest thump
    const oscHarm2 = ctx.createOscillator();  // BS4 metallic mid-range bark
    const oscWhine = ctx.createOscillator();  // Iconic liquid-cooled gear/cam whine!
    const chopLfo = ctx.createOscillator();   // Distinct single-cylinder chug-chug chop
    const chopDepth = ctx.createGain();

    oscFund.type = 'sawtooth';
    oscPulse.type = 'square';
    oscHarm2.type = 'sawtooth';
    oscWhine.type = 'sine';
    chopLfo.type = 'triangle';

    // Short-can air roar / rasp noise
    const noise = ctx.createBufferSource();
    noise.buffer = this._createNoiseBuffer(ctx, dur + 0.25);
    const noiseBp = ctx.createBiquadFilter();
    noiseBp.type = 'bandpass';
    noiseBp.Q.value = 1.0;
    const noiseGain = ctx.createGain();

    // Free-flow BS4 saturation
    const shaper = ctx.createWaveShaper();
    shaper.curve = this._makeDistortionCurve(opts.grit ?? 160);
    shaper.oversample = '2x';

    // Short underbelly chamber resonance (~240-420Hz)
    const chamber = ctx.createBiquadFilter();
    chamber.type = 'peaking';
    chamber.frequency.value = 285;
    chamber.Q.value = 2.8;
    chamber.gain.value = 10;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 3.2;

    const whineGain = ctx.createGain();
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);

    // Map RPM to BS4 199.5cc acoustics
    points.forEach((p, idx) => {
      // Single-cylinder fires once every 2 revolutions; slightly pushed for rich phone/laptop punch
      const fBase = Math.max(40, (p.rpm / 60) * 1.18);
      const fWhine = Math.max(220, p.rpm * 0.29); // liquid-cooled primary gear whine!
      const chopHz = Math.max(11, (p.rpm / 120) * 0.92);
      const whineAmt = p.rpm > 4200 ? Math.min(0.24, ((p.rpm - 4200) / 7200) * 0.24) : 0.01;
      const t = now + p.t;

      if (idx === 0) {
        oscFund.frequency.setValueAtTime(fBase, t);
        oscPulse.frequency.setValueAtTime(fBase * 0.5, t);
        oscHarm2.frequency.setValueAtTime(fBase * 2.0, t);
        oscWhine.frequency.setValueAtTime(fWhine, t);
        chopLfo.frequency.setValueAtTime(chopHz, t);
        whineGain.gain.setValueAtTime(whineAmt, t);
        lp.frequency.setValueAtTime(520 + p.rpm * 0.44, t);
        noiseBp.frequency.setValueAtTime(720 + p.rpm * 0.38, t);
        noiseGain.gain.setValueAtTime(0.18 + (p.rpm / 11500) * 0.26, t);
        env.gain.linearRampToValueAtTime((p.amp ?? 1) * peakGain, t + 0.022);
      } else {
        oscFund.frequency.exponentialRampToValueAtTime(fBase, t);
        oscPulse.frequency.exponentialRampToValueAtTime(fBase * 0.5, t);
        oscHarm2.frequency.exponentialRampToValueAtTime(fBase * 2.0, t);
        oscWhine.frequency.exponentialRampToValueAtTime(fWhine, t);
        chopLfo.frequency.exponentialRampToValueAtTime(chopHz, t);
        whineGain.gain.linearRampToValueAtTime(whineAmt, t);
        lp.frequency.exponentialRampToValueAtTime(Math.min(6800, 520 + p.rpm * 0.46), t);
        noiseBp.frequency.exponentialRampToValueAtTime(Math.min(5400, 720 + p.rpm * 0.38), t);
        noiseGain.gain.linearRampToValueAtTime(0.13 + (p.rpm / 11500) * 0.28, t);
        env.gain.linearRampToValueAtTime(Math.max(0.0001, (p.amp ?? 1) * peakGain), t);
      }
    });

    const gFund = ctx.createGain(); gFund.gain.value = 0.72;
    const gPulse = ctx.createGain(); gPulse.gain.value = 0.42;
    const gH2 = ctx.createGain(); gH2.gain.value = 0.44;
    chopDepth.gain.value = 0.38; // raw BS4 single-cyl throb!

    oscFund.connect(gFund).connect(shaper);
    oscPulse.connect(gPulse).connect(shaper);
    oscHarm2.connect(gH2).connect(shaper);
    noise.connect(noiseBp).connect(noiseGain).connect(shaper);
    chopLfo.connect(chopDepth).connect(env.gain);

    shaper.connect(chamber).connect(lp).connect(env).connect(this.master);
    oscWhine.connect(whineGain).connect(env); // bypass heavy distortion for clean BS4 gear whine!

    oscFund.start(now);
    oscPulse.start(now);
    oscHarm2.start(now);
    oscWhine.start(now);
    chopLfo.start(now);
    noise.start(now);

    const stopAt = now + dur + 0.08;
    env.gain.exponentialRampToValueAtTime(0.0001, stopAt);
    oscFund.stop(stopAt);
    oscPulse.stop(stopAt);
    oscHarm2.stop(stopAt);
    oscWhine.stop(stopAt);
    chopLfo.stop(stopAt);
    noise.stop(stopAt);

    if (opts.pops) {
      opts.pops.forEach((pt, idx) => this._playExhaustPop(now + pt, idx === 0 ? 0.65 : 0.42));
    }
  }

  _playExhaustPop(atTime, vol = 0.6) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const pop = ctx.createBufferSource();
    pop.buffer = this._createNoiseBuffer(ctx, 0.14);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1180, atTime);
    bp.frequency.exponentialRampToValueAtTime(150, atTime + 0.1);
    bp.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, atTime);
    g.gain.linearRampToValueAtTime(vol, atTime + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, atTime + 0.12);
    pop.connect(bp).connect(g).connect(this.master);
    pop.start(atTime);
    pop.stop(atTime + 0.14);
  }

  // BS4 Cold-Start Ignition + Dual Throttle Blip!
  ignite() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Starter motor crank-crank
    const starter = ctx.createOscillator();
    const sg = ctx.createGain();
    starter.type = 'sawtooth';
    starter.frequency.setValueAtTime(175, now);
    starter.frequency.linearRampToValueAtTime(290, now + 0.11);
    starter.frequency.linearRampToValueAtTime(210, now + 0.17);
    starter.frequency.linearRampToValueAtTime(340, now + 0.25);
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.28, now + 0.03);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    starter.connect(sg).connect(this.master);
    starter.start(now);
    starter.stop(now + 0.3);

    setTimeout(() => {
      this._playBS4Sweep([
        { t: 0.00, rpm: 1550, amp: 0.8 },
        { t: 0.16, rpm: 6400, amp: 0.96 },
        { t: 0.32, rpm: 9400, amp: 1.0 },
        { t: 0.48, rpm: 3200, amp: 0.55 },
        { t: 0.68, rpm: 10200, amp: 0.95 },
        { t: 1.05, rpm: 1650, amp: 0.12 },
      ], { gain: 0.82, grit: 170, pops: [0.49, 0.78, 0.91] });
    }, 240);
  }

  // Authentic RS 200 BS4 Gear Shift Pull (1st -> 2nd -> 3rd snap!)
  shiftRev(gear = 2) {
    if (this.muted) return;
    const g = Math.max(1, Math.min(6, gear));
    const peak = 8900 + g * 350; // RS 200 BS4 peaks right around 9750-10800 RPM!
    this._playBS4Sweep([
      { t: 0.00, rpm: 2800 + g * 260, amp: 0.86 },
      { t: 0.19, rpm: peak, amp: 1.0 },
      { t: 0.25, rpm: peak * 0.60, amp: 0.22 }, // clutchless cut!
      { t: 0.45, rpm: Math.min(10950, peak + 350), amp: 1.0 },
      { t: 0.53, rpm: peak * 0.66, amp: 0.35 },
      { t: 0.72, rpm: 9600, amp: 0.85 },
      { t: 1.02, rpm: 1850, amp: 0.1 },
    ], { gain: 0.82, grit: 168, pops: [0.24, 0.80, 0.92] });
  }

  // Crisp BS4 Short-Can Double Blip on Task Click
  taskBlip() {
    if (this.muted) return;
    this._playBS4Sweep([
      { t: 0.00, rpm: 2400, amp: 0.78 },
      { t: 0.09, rpm: 8600, amp: 1.0 },
      { t: 0.18, rpm: 4800, amp: 0.45 },
      { t: 0.28, rpm: 9900, amp: 0.96 },
      { t: 0.52, rpm: 1800, amp: 0.08 },
    ], { gain: 0.7, grit: 155, pops: [0.35, 0.44] });
  }

  // Brutal BS4 10,800 RPM Redline Limiter Hold!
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
    shaper.curve = this._makeDistortionCurve(185);
    const chamber = ctx.createBiquadFilter();
    chamber.type = 'peaking';
    chamber.frequency.value = 290;
    chamber.Q.value = 2.8;
    chamber.gain.value = 10;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 3.6;
    const whineGain = ctx.createGain();
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.8, now + 0.06);

    oscFund.type = 'sawtooth';
    oscPulse.type = 'square';
    oscHarm2.type = 'sawtooth';
    oscWhine.type = 'sine';

    const g1 = ctx.createGain(); g1.gain.value = 0.72;
    const g2 = ctx.createGain(); g2.gain.value = 0.42;
    const g3 = ctx.createGain(); g3.gain.value = 0.46;

    oscFund.connect(g1).connect(shaper);
    oscPulse.connect(g2).connect(shaper);
    oscHarm2.connect(g3).connect(shaper);
    shaper.connect(chamber).connect(lp).connect(env).connect(this.master);
    oscWhine.connect(whineGain).connect(env);

    oscFund.start(now);
    oscPulse.start(now);
    oscHarm2.start(now);
    oscWhine.start(now);

    let rpm = 1800;
    let bounce = 1;
    let tick = 0;
    const timer = setInterval(() => {
      if (!this.holdNodes) return;
      if (rpm < 10550) {
        rpm = Math.min(10800, rpm + 760);
      } else {
        // Authentic BS4 10,800 RPM hard-cut limiter!
        bounce *= -1;
        rpm = 10450 + bounce * 520;
        tick++;
        if (tick % 2 === 0) this._playExhaustPop(ctx.currentTime, 0.42);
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
        this._playExhaustPop(now + 0.08, 0.68);
        this._playExhaustPop(now + 0.21, 0.52);
        this._playExhaustPop(now + 0.34, 0.35);
      } catch {}
    }
    if (typeof this.onRpmChange === 'function') this.onRpmChange(1400);
  }
}

window.rs200Audio = new RS200AudioEngine();
