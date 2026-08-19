export class AudioManager {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.master = null;
    this.initialized = false;
    this.sim = null;
    this.night = 0;
    this.footTimer = 0;
    this.birdTimer = 6;
    this.cricketTimer = 3;
    this._last = 0;
  }

  init() {
    if (this.initialized) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
      this.initialized = true;

      this._makeNoiseSource(0.6, 220, 2.5, 0.07);
      this._makeNoiseSource(1.8, 90, 1.5, 0.035);
      this._makeNoiseSource(0, 300, 1.2, 0.08);
      this.wind = this._makeNoiseSource(0, 450, 1.1, 0);
      this.surf = this._makeNoiseSource(0.4, 240, 0.7, 0);
    } catch (e) {
      this.initialized = false;
    }
  }

  _makeNoiseSource(pan, freq, q, gain) {
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    const panner = this.ctx.createStereoPanner();
    panner.pan.value = pan;
    src.connect(filter);
    filter.connect(g);
    g.connect(panner);
    panner.connect(this.master);
    src.start();
    return { src, filter, gain: g };
  }

  _chirp(freq1, freq2, dur, gain, pan) {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq1, t);
    osc.frequency.exponentialRampToValueAtTime(freq2, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const p = this.ctx.createStereoPanner();
    p.pan.value = pan;
    osc.connect(g);
    g.connect(p);
    p.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  _swoosh(from, to, dur, gain) {
    if (!this.initialized) return;
    const t = this.ctx.currentTime;
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 2;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start();
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.master) this.master.gain.value = this.enabled ? 0.55 : 0;
    return this.enabled;
  }

  dispose() {
    this.enabled = false;
    this.initialized = false;
    if (this.wind) this.wind.gain.gain.value = 0;
    if (this.surf) this.surf.gain.gain.value = 0;
    try {
      if (this.ctx) this.ctx.close();
    } catch (e) {
      console.error(e);
    }
    this.ctx = null;
    this.master = null;
    this.wind = null;
    this.surf = null;
  }

  footstep(heavy) {
    if (!this.initialized || !this.enabled) return;
    this._chirp(220 + Math.random() * 120, 80, 0.09, heavy ? 0.06 : 0.035, 0);
  }

  flightToggle() {
    if (!this.initialized || !this.enabled) return;
    this._swoosh(300, 900, 0.9, 0.05);
    this._chirp(140, 90, 0.7, 0.04, 0);
  }

  land() {
    if (!this.initialized || !this.enabled) return;
    this._chirp(120, 55, 0.3, 0.07, 0);
  }

  vehicleRev() {
    if (!this.initialized || !this.enabled) return;
    this._chirp(90, 140, 0.5, 0.045, 0);
    this._swoosh(200, 400, 0.6, 0.04);
  }

  interact() {
    if (!this.initialized || !this.enabled) return;
    this._chirp(620, 880, 0.16, 0.03, 0);
  }

  launch() {
    if (!this.initialized || !this.enabled) return;
    this._swoosh(140, 900, 4.5, 0.09);
    this._swoosh(60, 180, 6, 0.1);
  }

  chime() {
    if (!this.initialized || !this.enabled) return;
    this._chirp(440, 660, 0.9, 0.025, 0);
    setTimeout(() => this._chirp(660, 880, 1.1, 0.02, 0.1), 350);
  }

  update(dt, playerPos, waterDist, wind = 0, surf = 0) {
    if (!this.initialized || !this.enabled || !this.ctx) return;
    if (this.wind) this.wind.gain.gain.value = wind * 0.14;
    if (this.surf) this.surf.gain.gain.value = surf * 0.16;
    const now = performance.now() / 1000;
    if (now - this._last < 0.5) return;
    this._last = now;

    if (this.birdTimer > 0) this.birdTimer -= dt;
    if (this.birdTimer <= 0 && this.night < 0.3) {
      this.birdTimer = 3 + Math.random() * 7;
      this._chirp(2500 + Math.random() * 900, 3000 + Math.random() * 1200, 0.12, 0.012, (Math.random() - 0.5) * 0.7);
      if (Math.random() > 0.6) {
        setTimeout(() => this._chirp(2800 + Math.random() * 600, 3400, 0.1, 0.01, (Math.random() - 0.5) * 0.7), 140);
      }
    }

    if (this.cricketTimer > 0) this.cricketTimer -= dt;
    if (this.cricketTimer <= 0 && this.night > 0.6) {
      this.cricketTimer = 1.2 + Math.random() * 2;
      this._chirp(4200, 4300, 0.08, 0.008, (Math.random() - 0.5) * 0.6);
      setTimeout(() => this._chirp(4400, 4350, 0.06, 0.007, (Math.random() - 0.5) * 0.6), 120);
    }

    if (waterDist < 160 && Math.random() < 0.4) {
      this._chirp(500 + Math.random() * 300, 300, 0.25, 0.006 + waterDist < 60 ? 0.01 : 0.004, 0);
    }
  }
}
