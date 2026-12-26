// Procedural Web Audio sound effects — no external files.
export class AudioFX {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.noiseBuf = null;
    this.volume = 0.42;
    this.sfxEnabled = true;
    this.musicEnabled = true;
    this._musicTimer = null;
    this._musicStep = 0;
    this._musicIntensity = 0.25;
  }

  setSfxEnabled(v) {
    this.sfxEnabled = !!v;
  }

  setMusicEnabled(v) {
    this.musicEnabled = !!v;
    if (!this.musicEnabled) this.stopMusic();
    else if (this.ctx) this.startMusic();
  }

  setMusicIntensity(v) {
    this._musicIntensity = Math.max(0, Math.min(1, Number(v) || 0));
  }

  startMusic() {
    if (!this.ctx || !this.musicEnabled || this._musicTimer) return;
    this._musicStep = 0;
    this._musicTimer = setInterval(() => this._musicTick(), 250);
  }

  stopMusic() {
    if (this._musicTimer) {
      clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
  }

  _musicTick() {
    if (!this.ctx || !this.musicEnabled || this.ctx.state !== 'running') return;
    const step = this._musicStep++;
    const k = this._musicIntensity;
    const root = [55, 55, 65.4, 49][Math.floor(step / 16) % 4];
    if (step % 4 === 0) {
      this._tone('sawtooth', root, root * 0.82, 0.42, 0.07 + k * 0.06, 0, true);
      this._tone('sine', root * 0.5, root * 0.44, 0.5, 0.06 + k * 0.04, 0.02, true);
    }
    if (step % 2 === 1) {
      this._noise(0.035, 0.012 + k * 0.02, 'highpass', 6500, 4200, 0, 1, true);
    }
    if (k > 0.45 && step % 8 === 2) {
      this._noise(0.09, 0.035 + k * 0.03, 'bandpass', 1800, 700, 0, 0.8, true);
    }
    if (step % 8 === 0) {
      const notes = [220, 261.6, 293.7, 329.6];
      const n = notes[(Math.floor(step / 8) + Math.floor(k * 4)) % notes.length];
      this._tone('triangle', n, n * 1.01, 0.32, 0.014 + k * 0.02, 0, true);
    }
  }

  /** Short synthesized voice cue per villain archetype. */
  botCue(id = 'anarchist') {
    if (!this.ctx) return;
    switch (id) {
      case 'titan':
        this._tone('sawtooth', 72, 48, 0.34, 0.13, 0);
        this._noise(0.22, 0.08, 'lowpass', 340, 90, 0, 0.8);
        break;
      case 'shadow':
        this._tone('sine', 160, 92, 0.36, 0.11, 0);
        this._tone('sine', 80, 52, 0.42, 0.09, 0.05);
        break;
      case 'heisenberg':
        this._tone('square', 320, 240, 0.09, 0.05, 0);
        this._tone('square', 260, 190, 0.1, 0.05, 0.11);
        break;
      case 'terminator':
        this._tone('square', 120, 118, 0.16, 0.07, 0);
        this._tone('square', 118, 110, 0.2, 0.07, 0.16);
        break;
      case 'assassin':
        this._tone('triangle', 520, 380, 0.12, 0.06, 0);
        this._tone('triangle', 720, 520, 0.14, 0.05, 0.09);
        break;
      default:
        this._tone('sawtooth', 420, 180, 0.14, 0.08, 0);
        this._tone('square', 640, 300, 0.1, 0.05, 0.06);
        this._noise(0.16, 0.06, 'bandpass', 1600, 500, 0, 0.8);
    }
  }

  slide() {
    this._noise(0.22, 0.1, 'bandpass', 900, 240, 0, 0.7);
  }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch (err) {
      this.ctx = null;
      return;
    }
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume;
    this.master.connect(this.ctx.destination);

    const len = Math.floor(this.ctx.sampleRate * 1.0);
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.master) this.master.gain.value = this.muted ? 0 : this.volume;
  }

  setVolume(v) {
    const val = Math.max(0, Math.min(1, Number(v)));
    if (!Number.isFinite(val)) return;
    this.volume = val;
    if (this.master) this.master.gain.value = this.muted ? 0 : this.volume;
  }

  _noise(dur, vol, type, f0, f1, delay = 0, q = 1, force = false) {
    if (!this.ctx || this.muted || (!this.sfxEnabled && !force) || !this.noiseBuf) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const flt = this.ctx.createBiquadFilter();
    flt.type = type;
    flt.Q.value = q;
    flt.frequency.setValueAtTime(Math.max(30, f0), t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.0001, vol), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.03);
  }

  _tone(type, f0, f1, dur, vol, delay = 0, force = false) {
    if (!this.ctx || this.muted || (!this.sfxEnabled && !force)) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, f0), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol), t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  // ---------- Weapons ----------
  shot(kind, gain = 1) {
    if (!this.ctx) return;
    const v = gain;
    switch (kind) {
      case 'shotgun':
        this._noise(0.26, 0.8 * v, 'lowpass', 2400, 240, 0, 0.8);
        this._tone('sawtooth', 120, 38, 0.22, 0.32 * v);
        this._noise(0.06, 0.35 * v, 'highpass', 3000, 1200);
        break;
      case 'sniper':
        this._noise(0.34, 0.85 * v, 'bandpass', 2000, 160, 0, 0.7);
        this._tone('sine', 240, 42, 0.32, 0.4 * v);
        this._noise(0.04, 0.4 * v, 'highpass', 4200, 2000);
        break;
      case 'pistol':
        this._noise(0.1, 0.5 * v, 'lowpass', 2800, 520, 0, 0.8);
        this._tone('square', 250, 80, 0.08, 0.22 * v);
        break;
      case 'golden':
        this._noise(0.22, 0.7 * v, 'bandpass', 3200, 700, 0, 0.6);
        this._tone('sine', 1500, 280, 0.24, 0.26 * v);
        this._tone('triangle', 2200, 500, 0.16, 0.14 * v, 0.02);
        break;
      case 'smg':
        this._noise(0.08, 0.4 * v, 'lowpass', 4200, 600, 0, 0.8);
        this._tone('square', 220, 90, 0.06, 0.16 * v);
        break;
      case 'lmg':
        this._noise(0.16, 0.6 * v, 'lowpass', 2600, 420, 0, 0.8);
        this._tone('sawtooth', 140, 50, 0.12, 0.24 * v);
        break;
      case 'marksman':
        this._noise(0.18, 0.55 * v, 'bandpass', 2400, 220, 0, 0.7);
        this._tone('sine', 320, 90, 0.14, 0.22 * v);
        this._noise(0.03, 0.25 * v, 'highpass', 4000, 1800);
        break;
      case 'deagle':
        this._noise(0.14, 0.6 * v, 'lowpass', 2200, 400, 0, 0.8);
        this._tone('square', 180, 60, 0.1, 0.26 * v);
        this._tone('sine', 900, 300, 0.06, 0.12 * v, 0.01);
        break;
      case 'rpg':
        this._noise(0.4, 0.85 * v, 'lowpass', 900, 80, 0, 0.7);
        this._tone('sine', 80, 24, 0.4, 0.4 * v);
        this._noise(0.05, 0.3 * v, 'highpass', 2600, 1200);
        break;
      case 'rifle':
      default:
        this._noise(0.12, 0.52 * v, 'lowpass', 3400, 520, 0, 0.8);
        this._tone('square', 165, 58, 0.09, 0.2 * v);
        break;
    }
  }

  enemyShot(dist = 12, sniper = false) {
    const g = Math.max(0.05, 0.32 * (1 - Math.min(dist, 60) / 70));
    if (sniper) {
      this._noise(0.22, g * 0.9, 'bandpass', 1500, 140, 0, 0.7);
      this._tone('sine', 200, 45, 0.2, g * 0.35);
    } else {
      this._noise(0.1, g * 0.8, 'lowpass', 2000, 420, 0, 0.8);
      this._tone('square', 150, 60, 0.07, g * 0.2);
    }
  }

  reload() {
    this._tone('square', 900, 500, 0.03, 0.1, 0);
    this._noise(0.05, 0.1, 'bandpass', 1400, 600, 0.06);
    this._tone('square', 700, 420, 0.035, 0.1, 0.22);
    this._noise(0.06, 0.12, 'bandpass', 900, 400, 0.3);
  }

  reloadDone() {
    this._tone('square', 1100, 700, 0.03, 0.12, 0);
    this._noise(0.05, 0.12, 'bandpass', 1800, 900, 0.02);
  }

  empty() {
    this._tone('square', 1300, 700, 0.03, 0.08, 0);
  }

  switchWeapon() {
    this._noise(0.06, 0.12, 'bandpass', 1200, 600, 0);
    this._tone('square', 600, 420, 0.03, 0.06, 0.01);
  }

  step(crouch = false) {
    this._noise(0.07, crouch ? 0.045 : 0.085, 'lowpass', 460, 130, 0, 0.7);
  }

  land() {
    this._noise(0.09, 0.13, 'lowpass', 300, 90, 0, 0.7);
  }

  jump() {
    this._noise(0.06, 0.05, 'bandpass', 500, 1200, 0, 0.8);
  }

  // ---------- Feedback ----------
  // Crisp metallic tick on body hits, bright two-tone chime on headshots.
  hit(head = false) {
    if (head) {
      this._tone('sine', 2150, 2150, 0.055, 0.15, 0);
      this._tone('sine', 3200, 3200, 0.13, 0.13, 0.04);
      this._tone('triangle', 1600, 1600, 0.04, 0.08, 0);
      this._noise(0.03, 0.12, 'highpass', 5200, 4200, 0, 1);
    } else {
      this._noise(0.035, 0.16, 'bandpass', 3300, 2400, 0, 2.4);
      this._tone('triangle', 1500, 1150, 0.045, 0.14, 0);
    }
  }

  headshot() {
    this._tone('sine', 2150, 2150, 0.055, 0.16, 0);
    this._tone('sine', 3200, 3200, 0.14, 0.14, 0.04);
  }

  kill() {
    this._tone('triangle', 1400, 1000, 0.05, 0.2, 0);
    this._tone('triangle', 2100, 1500, 0.08, 0.2, 0.06);
  }

  hurt() {
    this._tone('sawtooth', 190, 70, 0.18, 0.22, 0);
    this._noise(0.14, 0.16, 'lowpass', 700, 200, 0, 0.8);
  }

  death() {
    this._tone('sawtooth', 320, 60, 0.5, 0.28, 0);
    this._noise(0.4, 0.25, 'lowpass', 900, 120, 0, 0.8);
  }

  pickup() {
    this._tone('sine', 620, 1100, 0.09, 0.16, 0);
    this._tone('sine', 930, 1500, 0.1, 0.14, 0.07);
  }

  heal() {
    this._tone('sine', 480, 760, 0.12, 0.16, 0);
    this._tone('sine', 640, 980, 0.14, 0.14, 0.1);
  }

  explosion(dist = 10) {
    const g = Math.max(0.12, 1 - Math.min(dist, 40) / 45);
    this._noise(0.75, 0.95 * g, 'lowpass', 1100, 60, 0, 0.8);
    this._tone('sine', 95, 28, 0.6, 0.5 * g, 0);
    this._noise(0.12, 0.4 * g, 'highpass', 3200, 1400, 0, 0.8);
  }

  throwG() {
    this._noise(0.14, 0.14, 'bandpass', 700, 250, 0, 0.7);
  }

  bounce() {
    this._noise(0.04, 0.12, 'bandpass', 1400, 900, 0, 2);
    this._tone('triangle', 700, 420, 0.035, 0.06, 0);
  }

  announce() {
    this._tone('triangle', 780, 780, 0.08, 0.1, 0);
    this._tone('triangle', 1040, 1040, 0.12, 0.1, 0.09);
  }

  bassStinger() {
    this._tone('sawtooth', 55, 40, 0.7, 0.28, 0);
    this._tone('sine', 82, 58, 0.85, 0.22, 0.06);
    this._noise(0.45, 0.18, 'lowpass', 420, 90, 0, 0.9);
  }

  uiClick() {
    this._tone('square', 820, 620, 0.025, 0.04, 0);
  }

  // ---------- Tactical portal UI ----------
  uiHover() {
    if (!this.ctx) return;
    this._tone('sine', 1320, 1680, 0.03, 0.022, 0);
    this._noise(0.025, 0.02, 'highpass', 4800, 3600, 0, 1);
  }

  uiTab() {
    if (!this.ctx) return;
    this._noise(0.16, 0.11, 'bandpass', 520, 2600, 0, 0.9);
    this._tone('triangle', 520, 1040, 0.11, 0.05, 0);
  }

  uiDeploy() {
    if (!this.ctx) return;
    this._tone('sawtooth', 130, 34, 0.65, 0.26, 0);
    this._tone('sine', 72, 28, 0.8, 0.3, 0.03);
    this._noise(0.5, 0.16, 'lowpass', 900, 70, 0, 0.8);
    this._tone('triangle', 880, 1320, 0.09, 0.06, 0.18);
  }
}
