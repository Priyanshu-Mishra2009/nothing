// CrazyGames SDK v3 wrapper.
// Loads the SDK safely, falls back to a no-op stub when offline or outside
// CrazyGames, and exposes lifecycle hooks, ads and a cloud/local save layer.
export class CrazyGames {
  constructor() {
    this.sdk = null;
    this.ready = false;
    this._initPromise = null;
    this._controllers = { mute: null, unmute: null, lock: null, unlock: null };
    this._prevMuted = false;
  }

  setControllers(c) {
    if (!c) return;
    if (typeof c.mute === 'function') this._controllers.mute = c.mute;
    if (typeof c.unmute === 'function') this._controllers.unmute = c.unmute;
    if (typeof c.lock === 'function') this._controllers.lock = c.lock;
    if (typeof c.unlock === 'function') this._controllers.unlock = c.unlock;
  }

  async init() {
    if (this._initPromise) return this._initPromise;
    this._initPromise = this._doInit();
    return this._initPromise;
  }

  async _doInit() {
    try {
      if (!window.CrazyGames || !window.CrazyGames.SDK) {
        await this._loadScript();
      }
      if (window.CrazyGames && window.CrazyGames.SDK && typeof window.CrazyGames.SDK.init === 'function') {
        await window.CrazyGames.SDK.init();
        this.sdk = window.CrazyGames.SDK;
        this.ready = true;
      }
    } catch (err) {
      console.warn('[CrazyGames] SDK not available, using fallback.', err);
      this.sdk = null;
      this.ready = false;
    }
    if (!this.sdk) this.sdk = this._fallback();
  }

  _loadScript() {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-cg-sdk]');
      if (existing) { resolve(); return; }
      const s = document.createElement('script');
      s.src = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';
      s.async = true;
      s.dataset.cgSdk = '1';
      let settled = false;
      const done = (ok) => {
        if (settled) return;
        settled = true;
        ok ? resolve() : reject(new Error('cg sdk load failed'));
      };
      s.onload = () => done(true);
      s.onerror = () => done(false);
      setTimeout(() => done(false), 8000);
      document.head.appendChild(s);
    });
  }

  _fallback() {
    const self = this;
    return {
      game: { gameplayStart() {}, gameplayStop() {}, happytime() {} },
      ad: {
        requestAd(type, cb) {
          cb = cb || {};
          try { if (cb.adStarted) cb.adStarted(); } catch (e) {}
          setTimeout(() => { try { if (cb.adFinished) cb.adFinished(); } catch (e) {} }, 0);
        },
      },
      data: {
        async setItem(key, value) {
          try { localStorage.setItem('cg.' + key, JSON.stringify(value)); } catch (e) {}
        },
        async getItem(key) {
          try {
            const r = localStorage.getItem('cg.' + key);
            return r === null ? null : JSON.parse(r);
          } catch (e) { return null; }
        },
        async removeItem(key) {
          try { localStorage.removeItem('cg.' + key); } catch (e) {}
        },
        async clear() {},
      },
    };
  }

  // ---------- lifecycle ----------
  // The SDK throttles gameplay events (1s). Debounce and send only state changes.
  _lifecycle(kind) {
    if (this._gpTimer) {
      if (this._gpPendingKind === kind) return;
      clearTimeout(this._gpTimer);
      this._gpTimer = null;
    } else if (this._gpLastKind === kind) {
      return;
    }
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this._gpPendingKind = kind;
    const wait = Math.max(0, 1100 - (now - (this._gpLastAt || 0)));
    const fire = () => {
      this._gpTimer = null;
      this._gpPendingKind = null;
      this._gpLastKind = kind;
      this._gpLastAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
      try {
        if (this.sdk && this.sdk.game) {
          if (kind === 'start') this.sdk.game.gameplayStart();
          else this.sdk.game.gameplayStop();
        }
      } catch (e) {}
    };
    if (wait <= 0) fire();
    else this._gpTimer = setTimeout(fire, wait);
  }
  gameplayStart() { this._lifecycle('start'); }
  gameplayStop() { this._lifecycle('stop'); }
  happytime() { try { if (this.sdk && this.sdk.game) this.sdk.game.happytime(); } catch (e) {} }

  // ---------- ads ----------
  _mute() { try { if (this._controllers.mute) this._controllers.mute(); } catch (e) {} }
  _unmute() { try { if (this._controllers.unmute) this._controllers.unmute(); } catch (e) {} }
  _lock() { try { if (this._controllers.lock) this._controllers.lock(); } catch (e) {} }
  _unlock() { try { if (this._controllers.unlock) this._controllers.unlock(); } catch (e) {} }

  showMidgameAd(opts) {
    opts = opts || {};
    return new Promise((resolve) => {
      const sdk = this.sdk;
      if (!sdk || !sdk.ad || typeof sdk.ad.requestAd !== 'function') {
        resolve({ shown: false });
        return;
      }
      let finished = false;
      const done = (shown) => {
        if (finished) return;
        finished = true;
        this._unmute();
        this._unlock();
        resolve({ shown: !!shown });
      };
      this._mute();
      this._lock();
      try {
        sdk.ad.requestAd('midgame', {
          adStarted: () => { try { if (opts.onStarted) opts.onStarted(); } catch (e) {} },
          adFinished: () => done(true),
          adError: (e) => { console.warn('[CrazyGames] midgame ad error', e); done(false); },
        });
      } catch (e) {
        console.warn('[CrazyGames] midgame ad threw', e);
        done(false);
      }
      setTimeout(() => done(false), 35000);
    });
  }

  showRewardedAd(opts) {
    opts = opts || {};
    return new Promise((resolve) => {
      const sdk = this.sdk;
      if (!sdk || !sdk.ad || typeof sdk.ad.requestAd !== 'function') {
        resolve({ rewarded: false });
        return;
      }
      let finished = false;
      const done = (rewarded) => {
        if (finished) return;
        finished = true;
        this._unmute();
        this._unlock();
        resolve({ rewarded: !!rewarded });
      };
      this._mute();
      this._lock();
      try {
        sdk.ad.requestAd('rewarded', {
          adStarted: () => { try { if (opts.onStarted) opts.onStarted(); } catch (e) {} },
          adFinished: () => done(true),
          adError: (e) => { console.warn('[CrazyGames] rewarded ad error', e); done(false); },
        });
      } catch (e) {
        console.warn('[CrazyGames] rewarded ad threw', e);
        done(false);
      }
      setTimeout(() => done(false), 60000);
    });
  }

  // ---------- cloud / local save ----------
  async dataGet(key) {
    const sdk = this.sdk;
    try {
      if (sdk && sdk.data && typeof sdk.data.getItem === 'function') {
        const v = await sdk.data.getItem(key);
        if (v !== null && v !== undefined) return v;
      }
    } catch (e) { /* fall through */ }
    try {
      const r = localStorage.getItem(key);
      return r === null ? null : JSON.parse(r);
    } catch (e) { return null; }
  }

  async dataSet(key, value) {
    const sdk = this.sdk;
    try {
      if (sdk && sdk.data && typeof sdk.data.setItem === 'function') {
        await sdk.data.setItem(key, value);
      }
    } catch (e) { /* ignore */ }
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
  }

  async dataRemove(key) {
    const sdk = this.sdk;
    try {
      if (sdk && sdk.data && typeof sdk.data.removeItem === 'function') {
        await sdk.data.removeItem(key);
      }
    } catch (e) { /* ignore */ }
    try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
  }
}

const instance = new CrazyGames();
export default instance;
