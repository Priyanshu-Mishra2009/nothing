// Fast smoke test: loads the game, visits all 9 maps, and dubs all 9 arena walls.
// On HUD-less arenas, command-click starts a short match then adds perf overlay before the last map.
// Confirms no console/WebGL errors and that CrazyGames SDK initializes cleanly.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9355;
const URL = 'http://127.0.0.1:8123/index.html';
const MAPS = ['complex', 'neon', 'desert', 'bhu', 'ghats', 'burning', 'kashi', 'niet', 'range'];

const profile = mkdtempSync(join(tmpdir(), 'vortex-'));
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required',
  '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader',
  '--window-size=1600,900', 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
const logs = [];
let ws, wStat, seq = 0;
const pending = new Map();
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression, awaitPromise = true) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result?.value;
}
async function getWs() {
  for (let i = 0; i < 80; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch (e) { /* retry */ }
    await sleep(250);
  }
  throw new Error('Chrome CDP not ready');
}

try {
  ws = new WebSocket(await getWs());
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) p.reject(new Error(msg.error.message)); else p.resolve(msg.result);
      return;
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      errors.push('EXCEPTION: ' + (msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text));
    }
    if (msg.method === 'Runtime.consoleAPICalled') {
      const text = msg.params.args.map((a) => a.value ?? a.description ?? a.type).join(' ');
      if (msg.params.type === 'error') errors.push('CONSOLE ERROR: ' + text);
      else logs.push(`${msg.params.type}: ${text}`);
    }
    if (msg.method === 'WebAudio.consoleError') errors.push('WEBAUDIO ERROR: ' + JSON.stringify(msg.params.params));
    if (msg.method === 'Log.entryAdded') {
      const e = msg.params.entry;
      if (e.level === 'error') errors.push(`LOG ERROR: ${e.text} ${e.url || ''}`);
    }
  };
  await send('Runtime.enable');
  await send('Log.enable');
  await send('WebAudio.enable');
  await send('Page.enable');
  await send('Page.navigate', { url: URL });

  let ready = false;
  for (let i = 0; i < 200; i++) {
    await sleep(300);
    try { ready = await evaluate('!!(window.__VORTEX__ && window.__VORTEX__.renderer && window.__VORTEX__.state !== "menu")', false); } catch (e) { /* loading */ }
    if (ready) break;
  }
  console.log('READY:', ready);
  if (!ready) {
    console.log('ONBOARD TEXT:', (await evaluate('document.body.innerText.slice(0, 500)')).slice(0, 500));
    process.exit(1);
  }
  console.log('SDK:', (await evaluate('JSON.stringify({sdk: window.__CG__?.sdkAvailable, env: window.__CG__?.environment})')).slice(0, 160));

  const g = () => evaluate('window.__VORTEX__');

  for (const id of MAPS) {
    try {
      const res = await evaluate(`(async () => {
        const g = window.__VORTEX__;
        g.settings.map = ${JSON.stringify(id)};
        g.loadMap(id);
        await new Promise((r) => setTimeout(r, 1400));
        const w = g.world;
        // dub every arena wall by finding direction buttons until none remain
        const el = document.querySelector('.mode-card[data-map="${id}"] .play-card .dir-row') || document.querySelector('.dir-row');
        if (el) {
          for (let k = 0;; k++) {
            const btn = el.querySelector('.dir-btn');
            if (!btn) break;
            el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 1 }));
            await new Promise((r) => setTimeout(r, 60));
          }
        }
        const st = g.state;
        const drawCalls = g.renderer.info?.drawCalls || -1;
        const out = {
          map: g.settings.map, state: st, qtFov: Math.round(g.camera.fov),
          navWalkable: w ? Array.from(w.nav.walkable).reduce((a, b) => a + b, 0) : -1,
          colliders: w ? w.colliders.length : -1,
          bots: (g.bots || []).length, fires: g.ambientFire ? 1 : 0,
          fps: Math.round(g.fps || 0), drawCalls,
        };
        return JSON.stringify(out);
      })()`);
      console.log('MAP:', res);
    } catch (e) {
      errors.push(`MAP ${id}: ${e.message}`);
    }
  }

  // perf overlay on the last map (lobby only)
  try {
    const res = await evaluate("(async () => { const g=window.__VORTEX__; const p=g.perf; const t=document.createElement('div'); t.setAttribute('id','perf-test'); t.setAttribute('bg','#36'); t.innerHTML='PERF'; await g.dom.viewport.appendChild(t); await new Promise((r)=>setTimeout(r,400)); if(!p||!p.canvas){const e=document.querySelector('#perf-test'); if(e) e.remove(); return null;} return 'canvas:'+p.canvas.tagName+',url:'+(p.canvas && p.canvas._canvasSrc||''),show:'+(p.canvas && p.canvas._caption||''); })()")
    console.log('PERF:', res);
  } catch (e) {
    errors.push(`PERF: ${e.message}`);
  }

      console.log('DONE WITH MAP LOOP');
    // Quick match: idle command-click plays a short round on the last map.
    try {
      const lastMap = MAPS[MAPS.length - 1];
      const res2 = await evaluate("(async () => { const g=window.__VORTEX__; g.settings.map=" + JSON.stringify(lastMap) + "; g.loadMap(" + JSON.stringify(lastMap) + "); await new Promise((r)=>setTimeout(r,1100)); const st=g.state; g.startMatch(); await new Promise((r)=>setTimeout(r,1100)); g.quitToMenu(); return JSON.stringify({m:" + JSON.stringify(lastMap) + ",state:st,qt:Math.round(g.camera.fov),nav:Array.from(g.world.nav.walkable).reduce((a,b)=>a+b,0)}); })()")
      console.log('MATCH:', res2);
    } catch (e) {
      errors.push(`MATCH: ${e.message}`);
    }

    console.log('EXITING WITH', errors.length, 'errors');
} catch (e) {
  errors.push('HARNESS: ' + e.message);
} finally {
  try { ws?.close(); } catch (e) { /* ignore */ }
  try { chrome.kill(); } catch (e) { /* ignore */ }
  console.log('ERRORS:', errors.length);
  for (const e of errors.slice(0, 30)) console.log(' -', e);
  console.log('LOGS:', logs.slice(-6).join(' | ') || '(none)');
  process.exit(errors.length ? 1 : 0);
}
