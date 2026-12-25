// SWAS — Smart WebGL Adaptive Scaling
// Watches frame time in rolling 60-frame windows and scales render cost
// (pixel ratio, shadow map size, puddle reflection, particle density, bloom)
// so weaker devices stay near 60 FPS without stutter.

export const SWAS_MODES = ['auto', 'low', 'medium', 'high', 'ultra'];

// Quality tiers. `pixelRatio` is a multiplier cap (never above devicePixelRatio).
export const SWAS_PRESETS = {
  low: {
    label: 'Low', pixelRatio: 0.65, shadowSize: 512, shadows: false,
    puddles: 0.2, particles: 0.35, bloom: false, bloomStrength: 0, post: false,
  },
  medium: {
    label: 'Medium', pixelRatio: 1.0, shadowSize: 1024, shadows: true,
    puddles: 0.5, particles: 0.6, bloom: true, bloomStrength: 0.22, post: true,
  },
  high: {
    label: 'High', pixelRatio: 1.4, shadowSize: 2048, shadows: true,
    puddles: 0.8, particles: 0.85, bloom: true, bloomStrength: 0.34, post: true,
  },
  ultra: {
    label: 'Ultra', pixelRatio: 2.0, shadowSize: 2048, shadows: true,
    puddles: 1.0, particles: 1.0, bloom: true, bloomStrength: 0.46, post: true,
  },
};

const TIERS = ['low', 'medium', 'high', 'ultra'];

export class SWAS {
  /**
   * @param {{ apply?: (config: object, swas: SWAS) => void, onUpdate?: (swas: SWAS) => void }} opts
   */
  constructor(opts = {}) {
    this.applyCb = opts.apply || (() => {});
    this.onUpdate = opts.onUpdate || null;
    this.mode = 'auto';
    this.frames = 0;
    this.windowSize = 60;
    this.window = [];
    this.avgMs = 16.6;
    this.fps = 60;
    this.badStreak = 0;
    this.goodStreak = 0;
    this._hold = 0;
    this.tierIndex = this._autoStartTier();
    this.setMode('auto', true);
  }

  _autoStartTier() {
    const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
    const mobile = /Mobi|Android|iPhone|iPad|iPod/i.test(ua);
    const cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4;
    if (mobile || cores <= 2) return 1; // medium
    if (dpr >= 1.5 && cores >= 8) return 2; // high
    if (cores >= 6) return 2;
    return 1;
  }

  get tier() {
    return TIERS[this.tierIndex] || 'high';
  }

  get preset() {
    return SWAS_PRESETS[this.tier];
  }

  get config() {
    const p = this.preset;
    const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    return { ...p, tier: this.tier, pixelRatio: Math.min(p.pixelRatio, dpr) };
  }

  /** mode: 'auto' | 'low' | 'medium' | 'high' | 'ultra' */
  setMode(mode, silent = false) {
    if (!SWAS_MODES.includes(mode)) mode = 'auto';
    this.mode = mode;
    this.tierIndex = mode === 'auto' ? this._autoStartTier() : Math.max(0, TIERS.indexOf(mode));
    this.frames = 0;
    this.window.length = 0;
    this.badStreak = 0;
    this.goodStreak = 0;
    this._hold = 0;
    this._apply(silent);
  }

  _apply(silent) {
    const cfg = this.config;
    this.applyCb(cfg, this);
    if (this.onUpdate && !silent) this.onUpdate(this);
  }

  /** Call once per animation frame with the raw frame delta in milliseconds. */
  sample(frameMs) {
    if (!Number.isFinite(frameMs) || frameMs <= 0) return;
    this.frames++;
    this.window.push(frameMs);
    if (this.window.length > this.windowSize) this.window.shift();

    if (this.mode !== 'auto') {
      if (this.frames % this.windowSize === 0) this._measure();
      return;
    }
    if (this.frames % this.windowSize !== 0) return;
    this._measure();
    if (this._hold > 0) {
      this._hold--;
      return;
    }
    // below ~49 FPS -> step down after 2 bad windows
    if (this.avgMs > 20.5) {
      this.badStreak++;
      this.goodStreak = 0;
      if (this.badStreak >= 2 && this.tierIndex > 0) {
        this.tierIndex--;
        this.badStreak = 0;
        this._hold = 3;
        this._apply(false);
      }
      return;
    }
    // above ~73 FPS -> step up after 4 good windows
    if (this.avgMs < 13.6) {
      this.goodStreak++;
      this.badStreak = 0;
      if (this.goodStreak >= 4 && this.tierIndex < TIERS.length - 1) {
        this.tierIndex++;
        this.goodStreak = 0;
        this._hold = 4;
        this._apply(false);
      }
      return;
    }
    // near target: relax the upgrade streak slowly
    this.badStreak = 0;
    if (this.goodStreak > 0) this.goodStreak--;
  }

  _measure() {
    let sum = 0;
    for (let i = 0; i < this.window.length; i++) sum += this.window[i];
    if (!this.window.length) return;
    this.avgMs = sum / this.window.length;
    this.fps = 1000 / this.avgMs;
  }

  /** Short label for the settings UI, e.g. "AUTO -> High". */
  describe() {
    const p = this.preset;
    const modeLabel = this.mode === 'auto' ? `AUTO (${p.label})` : p.label.toUpperCase();
    const scale = Math.round(p.pixelRatio * 100);
    return `${modeLabel} · ${scale}% RES · SHADOW ${p.shadows ? p.shadowSize : 'OFF'}`;
  }
}
