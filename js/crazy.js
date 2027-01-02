// CrazyGames SDK v3 integration with a safe fallback.
// Outside CrazyGames (or offline) every call is a harmless no-op, and
// data falls back to localStorage so the game still works as a plain site.

const SDK_URL = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';
const MIDGAME_COOLDOWN_MS = 180000; // at most one midgame ad every 3 minutes
const REWARDED_COOLDOWN_MS = 45000;

function loadScript(src, timeoutMs = 6000) {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') return resolve(false);
    let done = false;
    const finish = (ok) => {
      if (done) return;
      done = true;
      resolve(ok);
    };
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => finish(true);
    s.onerror = () => finish(false);
    document.head.appendChild(s);
    setTimeout(() => finish(false), timeoutMs);
  });
}

function lsGet(key) {
  try { return localStorage.getItem(key); } catch (err) { return null; }
}
function lsSet(key, value) {
  try { localStorage.setItem(key, value); return true; } catch (err) { return false; }
}
function lsRemove(key) {
  try { localStorage.removeItem(key); } catch (err) { /* ignore */ }
}

export const Crazy = {
  available: false,
  sdk: null,
  _initPromise: null,
  _adPlaying: false,
  _lastMidgame: 0,
  _lastRewarded: 0,
  /** Called by the game when an ad opens / closes. */
  onAdStart: null,
  onAdEnd: null,

  /** Load the SDK script and initialize it. Never throws. Resolves to true/false. */
  init() {
    if (this._initPromise) return this._initPromise;
    this._initPromise = (async () => {
      try {
        if (!window.CrazyGames || !window.CrazyGames.SDK) {
          const ok = await loadScript(SDK_URL);
          if (!ok) return false;
        }
        const sdk = window.CrazyGames && window.CrazyGames.SDK;
        if (!sdk) return false;
        this.sdk = sdk;
        try {
          if (typeof sdk.init === 'function') await sdk.init();
        } catch (err) { /* init can reject outside the portal host */ }
        this.available = true;
        return true;
      } catch (err) {
        this.available = false;
        return false;
      }
    })();
    return this._initPromise;
  },

  isAdPlaying() {
    return this._adPlaying;
  },

  // ---------- lifecycle ----------
  gameplayStart() {
    if (!this.available || !this.sdk || this._adPlaying) return;
    try { this.sdk.game.gameplayStart(); } catch (err) { /* ignore */ }
  },
  gameplayStop() {
    if (!this.available || !this.sdk) return;
    try { this.sdk.game.gameplayStop(); } catch (err) { /* ignore */ }
  },
  happytime() {
    if (!this.available || !this.sdk) return;
    try { this.sdk.game.happytime(); } catch (err) { /* ignore */ }
  },

  // ---------- ads ----------
  _beginAd() {
    if (this._adPlaying) return false;
    this._adPlaying = true;
    try { if (this.onAdStart) this.onAdStart(); } catch (err) { /* ignore */ }
    return true;
  },
  _endAd() {
    if (!this._adPlaying) return;
    this._adPlaying = false;
    try { if (this.onAdEnd) this.onAdEnd(); } catch (err) { /* ignore */ }
  },

  /**
   * Request a midgame ad if one is allowed right now.
   * Resolves to true when an ad was requested, false when skipped/no-fill.
   */
  async requestMidgameAd() {
    if (!this.available || !this.sdk || !this.sdk.ad || this._adPlaying) return false;
    const now = Date.now();
    if (now - this._lastMidgame < MIDGAME_COOLDOWN_MS) return false;
    this._lastMidgame = now;
    if (!this._beginAd()) return false;
    return new Promise((resolve) => {
      let settled = false;
      const finish = (shown) => {
        if (settled) return;
        settled = true;
        this._endAd();
        resolve(shown);
      };
      try {
        this.sdk.ad.requestAd('midgame', {
          adStarted: () => {},
          adFinished: () => finish(true),
          adError: () => finish(false),
        });
      } catch (err) {
        finish(false);
      }
      // Safety net: never leave the game stuck if callbacks never arrive.
      setTimeout(() => finish(false), 90000);
    });
  },

  /**
   * Request a rewarded ad. `onReward` runs only when the ad completes.
   * Resolves to true when the reward was granted.
   */
  async requestRewardedAd(onReward) {
    if (!this.available || !this.sdk || !this.sdk.ad || this._adPlaying) return false;
    const now = Date.now();
    if (now - this._lastRewarded < REWARDED_COOLDOWN_MS) return false;
    this._lastRewarded = now;
    if (!this._beginAd()) return false;
    return new Promise((resolve) => {
      let settled = false;
      const finish = (rewarded) => {
        if (settled) return;
        settled = true;
        if (rewarded) {
          try { if (onReward) onReward(); } catch (err) { /* ignore */ }
        }
        this._endAd();
        resolve(rewarded);
      };
      try {
        this.sdk.ad.requestAd('rewarded', {
          adStarted: () => {},
          adFinished: () => finish(true),
          adError: () => finish(false),
        });
      } catch (err) {
        finish(false);
      }
      setTimeout(() => finish(false), 120000);
    });
  },

  // ---------- cloud data (localStorage fallback) ----------
  async dataGet(key) {
    if (this.available && this.sdk && this.sdk.data) {
      try {
        const v = await this.sdk.data.getItem(key);
        if (typeof v === 'string' && v.length) return v;
        if (v !== null && v !== undefined && typeof v === 'object') return JSON.stringify(v);
      } catch (err) { /* fall through to local */ }
    }
    return lsGet(key);
  },
  async dataSet(key, value) {
    lsSet(key, value);
    if (this.available && this.sdk && this.sdk.data) {
      try { await this.sdk.data.setItem(key, value); } catch (err) { /* local copy kept */ }
    }
    return true;
  },
  async dataRemove(key) {
    lsRemove(key);
    if (this.available && this.sdk && this.sdk.data) {
      try { await this.sdk.data.removeItem(key); } catch (err) { /* ignore */ }
    }
  },
};
