import { Game } from './game.js';
import { AudioFX } from './audio.js';
import { initPortal } from './ui.js';
import cg from './crazygames.js';

function showFatal(message) {
  const vp = document.getElementById('viewport');
  if (!vp) return;
  const box = document.createElement('div');
  box.style.cssText = 'position:absolute;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;background:#05070a;color:#e9eef5;font-family:system-ui,sans-serif;';
  box.innerHTML = `<div><h2 style="margin:0 0 8px">VORTEX OPS could not start</h2><p style="margin:0;color:#8b97a8;max-width:520px">${message}</p></div>`;
  vp.appendChild(box);
}

try {
  const canvas = document.getElementById('game');
  if (!canvas) throw new Error('Game canvas not found.');
  const audio = new AudioFX();
  await cg.init();
  const game = new Game(canvas, audio, cg);
  game.cg = cg;
  cg.setControllers({
    mute: () => { game._adPrevMuted = audio.muted; audio.setMuted(true); },
    unmute: () => { audio.setMuted(!!game._adPrevMuted); },
    lock: () => { game.adActive = true; },
    unlock: () => { game.adActive = false; if (game.state === 'playing' && !game._isTouch && document.pointerLockElement !== game.canvas) { try { game.requestLock(); } catch (e) {} } },
  });
  await initPortal(game, audio, cg);
  window.__VORTEX__ = game;
  window.__CG__ = cg;
} catch (err) {
  console.error('[VORTEX OPS] startup failed:', err);
  showFatal(
    'Your browser could not create a WebGL view. Use a recent version of Chrome, Edge or Firefox and enable hardware acceleration, then reload the pages.'
  );
}
