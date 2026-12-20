// audio.js — generated WebAudio: radial engine, slipstream wind, ring
// chimes, crash thud and a soft music-box aurora theme. No audio files.

export class MailAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noteTimer = 0;
    this.noteIndex = 0;
  }

  ensureStarted() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(ctx.destination);

    // Engine: two detuned saws through a lowpass, pitch follows throttle.
    this.engineGain = ctx.createGain(); this.engineGain.gain.value = 0.0;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    this.oscA = ctx.createOscillator(); this.oscA.type = 'sawtooth';
    this.oscB = ctx.createOscillator(); this.oscB.type = 'square';
    const gB = ctx.createGain(); gB.gain.value = 0.4;
    this.oscA.connect(lp); this.oscB.connect(gB); gB.connect(lp);
    lp.connect(this.engineGain); this.engineGain.connect(this.master);
    this.oscA.start(); this.oscB.start();

    // Wind: filtered noise, gain follows airspeed.
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.03 * w) / 1.03; data[i] = last * 3.2; }
    this.wind = ctx.createBufferSource(); this.wind.buffer = buffer; this.wind.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 760; bp.Q.value = 0.55;
    this.windGain = ctx.createGain(); this.windGain.gain.value = 0;
    this.wind.connect(bp); bp.connect(this.windGain); this.windGain.connect(this.master);
    this.wind.start();
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }

  update(flight, dt, flying) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const rpm = flying ? 0.25 + flight.throttle * 0.95 : 0;
    this.oscA.frequency.setTargetAtTime(46 + rpm * 74, t, 0.09);
    this.oscB.frequency.setTargetAtTime(23 + rpm * 37.5, t, 0.09);
    this.engineGain.gain.setTargetAtTime(flying ? 0.055 + flight.throttle * 0.075 : 0, t, 0.12);
    this.windGain.gain.setTargetAtTime(flying ? Math.min(0.16, flight.speed / 900) : 0, t, 0.18);
    // Music box: a slow pentatonic figure under the engine.
    this.noteTimer -= dt;
    if (flying && this.noteTimer <= 0) {
      this.noteTimer = 0.92;
      const scale = [523.25, 587.33, 659.25, 783.99, 880, 783.99, 659.25, 587.33];
      this.pluck(scale[this.noteIndex++ % scale.length], 0.028);
    }
  }

  pluck(freq, gain = 0.06, dur = 1.4) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = freq;
    const harm = ctx.createOscillator(); harm.type = 'sine'; harm.frequency.value = freq * 3.01;
    const g = ctx.createGain(), gh = ctx.createGain();
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    gh.gain.setValueAtTime(gain * 0.25, t); gh.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.4);
    osc.connect(g); harm.connect(gh); g.connect(this.master); gh.connect(this.master);
    osc.start(t); harm.start(t); osc.stop(t + dur); harm.stop(t + dur * 0.4);
  }

  ringChime(combo, centre) {
    const base = 659.25 * Math.pow(2, Math.min(combo, 8) / 12);
    this.pluck(base, 0.11, 1.6);
    setTimeout(() => this.pluck(base * 1.5, 0.09, 1.8), 90);
    if (centre) setTimeout(() => this.pluck(base * 2, 0.08, 2.1), 190);
  }

  missBuzz() { this.pluck(196, 0.07, 0.5); }
  crashThud() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const osc = ctx.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(88, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.5);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    osc.connect(g); g.connect(this.master); osc.start(t); osc.stop(t + 0.65);
  }
  landedFanfare() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      setTimeout(() => this.pluck(f, 0.1, 2.2), i * 150));
  }
}
