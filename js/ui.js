import * as THREE from 'three';
import { MODES, MODE_IDS } from './game.js';
import { MAP_DEFS, MAP_IDS } from './maps.js';
import { WEAPONS, SKINS, getSkin, buildViewModel } from './weapons.js';
import { DIFFICULTIES, VILLAINS, VILLAIN_IDS, TAGLINES, Bot } from './ai.js';
import { SWAS_MODES } from './swas.js';

const PROFILE_KEY = 'vortexops.profile.v1';
const LB_KEY = 'vortexops.lb.v1';
const SETTINGS_KEY = 'vortexops.settings.v1';
const CHEATS_KEY = 'vortexops.cheats.v1';
const DIFF_IDS = ['rookie', 'veteran', 'nightmare'];
const PRIMARY_IDS = Object.keys(WEAPONS).filter((id) => WEAPONS[id].slot === 'primary');
const SECONDARY_IDS = Object.keys(WEAPONS).filter((id) => WEAPONS[id].slot === 'secondary');
const CATEGORY_LABELS = { assault: 'Assault Rifle', shotgun: 'Shotgun', sniper: 'Sniper', marksman: 'Sniper', pistol: 'Pistol', smg: 'SMG', lmg: 'Heavy', launcher: 'Launcher', golden: 'Special' };
const SERVER_NAMES = { eu: 'EU-WEST #1', us: 'US-EAST #1', asia: 'ASIA-SG #1' };

// simulated world ranking (merged with local scores on the Global tab)
const SIM_GLOBAL = [
  { name: 'VoidRaven', score: 3450, kills: 32, mode: 'Free-For-All', map: 'Neon Cyber-Street', date: '2026-12-18' },
  { name: 'K3rnelPanic', score: 3120, kills: 29, mode: 'Zero Gravity', map: 'Desert Outpost', date: '2026-12-19' },
  { name: 'GhostLine', score: 2880, kills: 27, mode: 'Gun Race', map: 'Abandoned Complex', date: '2026-12-17' },
  { name: 'Nyx_07', score: 2650, kills: 24, mode: 'Free-For-All', map: 'Abandoned Complex', date: '2026-12-15' },
  { name: 'ThirstTrap', score: 2400, kills: 23, mode: 'Thirst', map: 'Neon Cyber-Street', date: '2026-12-20' },
  { name: 'Longbow_Lou', score: 2150, kills: 21, mode: 'Sniper Only', map: 'Desert Outpost', date: '2026-12-14' },
  { name: 'Static', score: 1920, kills: 19, mode: 'Free-For-All', map: 'Desert Outpost', date: '2026-12-13' },
  { name: 'Mirage', score: 1740, kills: 18, mode: 'Gun Race', map: 'Neon Cyber-Street', date: '2026-12-16' },
  { name: 'FragDaddy', score: 1500, kills: 15, mode: 'Thirst', map: 'Abandoned Complex', date: '2026-12-12' },
  { name: 'ZeroPing', score: 1260, kills: 13, mode: 'Zero Gravity', map: 'Neon Cyber-Street', date: '2026-12-11' },
  { name: 'Orbital', score: 980, kills: 11, mode: 'Sniper Only', map: 'Abandoned Complex', date: '2026-12-10' },
  { name: 'Rook', score: 640, kills: 8, mode: 'Free-For-All', map: 'Desert Outpost', date: '2026-12-09' },
];

async function loadProfile(cg) {
  const def = { points: 0, skins: ['standard'], skin: 'standard', primary: 'ar', secondary: 'pistol', name: 'PLAYER', motto: null, villain: 'anarchist' };
  cg = cg || (typeof window !== 'undefined' ? window.__CG__ : null);
  let raw = null;
  try { if (cg) raw = await cg.dataGet(PROFILE_KEY); } catch (e) { raw = null; }
  if (raw === null || raw === undefined) {
    try { raw = localStorage.getItem(PROFILE_KEY); } catch (e) { raw = null; }
  }
  if (!raw) return def;
  let p;
  try { p = (typeof raw === 'string') ? JSON.parse(raw) : raw; } catch (e) { return def; }
  if (!p || typeof p !== 'object') return def;
  return {
    points: Number.isFinite(p.points) ? Math.max(0, Math.floor(p.points)) : 0,
    skins: Array.isArray(p.skins) ? p.skins.filter((id) => SKINS.some((s) => s.id === id)) : ['standard'],
    skin: SKINS.some((s) => s.id === p.skin) && (p.skins || []).includes(p.skin) ? p.skin : 'standard',
    primary: PRIMARY_IDS.includes(p.primary) ? p.primary : 'ar',
    secondary: SECONDARY_IDS.includes(p.secondary) ? p.secondary : 'pistol',
    name: 'PLAYER',
    motto: TAGLINES.includes(p.motto) ? p.motto : null,
    villain: VILLAINS[p.villain] ? p.villain : 'anarchist',
  };
}

function saveProfile(profile, cg) {
  cg = cg || (typeof window !== 'undefined' ? window.__CG__ : null);
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch (err) { /* storage disabled */ }
  try { if (cg) cg.dataSet(PROFILE_KEY, profile); } catch (err) { /* ignore */ }
}

async function loadSettings(cg) {
  const def = { swas: 'auto', sens: 1, volume: 0.42, server: 'eu', muted: false, fov: 78, chColor: '#f4fff0', chSize: 9, chGap: 8, music: true, sfx: true };
  cg = cg || (typeof window !== 'undefined' ? window.__CG__ : null);
  let raw = null;
  try { if (cg) raw = await cg.dataGet(SETTINGS_KEY); } catch (e) { raw = null; }
  if (raw === null || raw === undefined) {
    try { raw = localStorage.getItem(SETTINGS_KEY); } catch (e) { raw = null; }
  }
  if (!raw) return def;
  let s;
  try { s = (typeof raw === 'string') ? JSON.parse(raw) : raw; } catch (e) { return def; }
  if (!s || typeof s !== 'object') return def;
  const chColors = ['#f4fff0', '#b6ff3c', '#35d6ff', '#ff4d5e', '#ffd257'];
  return {
      swas: SWAS_MODES.includes(s.swas) ? s.swas : 'auto',
      sens: Number.isFinite(s.sens) ? Math.max(0.4, Math.min(2.2, s.sens)) : 1,
      volume: Number.isFinite(s.volume) ? Math.max(0, Math.min(1, s.volume)) : 0.42,
      server: SERVER_NAMES[s.server] ? s.server : 'eu',
      muted: !!s.muted,
      fov: Number.isFinite(s.fov) ? Math.max(60, Math.min(100, s.fov)) : 78,
      chColor: chColors.includes(s.chColor) ? s.chColor : '#f4fff0',
      chSize: Number.isFinite(s.chSize) ? Math.max(4, Math.min(16, s.chSize)) : 9,
      chGap: Number.isFinite(s.chGap) ? Math.max(2, Math.min(20, s.chGap)) : 8,
      music: s.music !== false,
      sfx: s.sfx !== false,
    };
}

function saveSettings(settings, cg) {
  cg = cg || (typeof window !== 'undefined' ? window.__CG__ : null);
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (err) { /* storage disabled */ }
  try { if (cg) cg.dataSet(SETTINGS_KEY, settings); } catch (err) { /* ignore */ }
}

async function loadLb(cg) {
  cg = cg || (typeof window !== 'undefined' ? window.__CG__ : null);
  let raw = null;
  try { if (cg) raw = await cg.dataGet(LB_KEY); } catch (e) { raw = null; }
  if (raw === null || raw === undefined) {
    try { raw = localStorage.getItem(LB_KEY); } catch (e) { raw = null; }
  }
  if (!raw) return [];
  let arr;
  try { arr = (typeof raw === 'string') ? JSON.parse(raw) : raw; } catch (e) { return []; }
  return Array.isArray(arr) ? arr.filter((e) => e && typeof e.score === 'number') : [];
}

function saveLb(entries, cg) {
  cg = cg || (typeof window !== 'undefined' ? window.__CG__ : null);
  const sliced = entries.slice(0, 60);
  try { localStorage.setItem(LB_KEY, JSON.stringify(sliced)); } catch (err) { /* storage disabled */ }
  try { if (cg) cg.dataSet(LB_KEY, sliced); } catch (err) { /* ignore */ }
}

function fmtDate(ts) {
  const dt = new Date(ts);
  if (isNaN(dt.getTime())) return '—';
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export async function initPortal(game, audio, cg) {
  cg = cg || (typeof window !== 'undefined' ? window.__CG__ : null);
  const $ = (id) => document.getElementById(id);

  const overlay = $('overlay');
  const screens = { start: $('screen-start'), pause: $('screen-pause'), end: $('screen-end') };

  let profile = await loadProfile(cg);
  let lb = await loadLb(cg);
  let settings = await loadSettings(cg);
  let lbTab = 'global';
  let currentTab = 'play';
  let radarOn = true;
  let cheats = { allGuns: false, godMode: false, maxPts: false, squad4: false, bots16: false, bgmihd: false };
  try {
    const raw = localStorage.getItem(CHEATS_KEY);
    if (raw) cheats = { ...cheats, ...JSON.parse(raw) };
  } catch (err) { /* ignore */ }
  game.godMode = !!cheats.godMode;
  game.settings.allGuns = !!cheats.allGuns;
  game.settings.godMode = !!cheats.godMode;
  function saveCheats() { try { localStorage.setItem(CHEATS_KEY, JSON.stringify(cheats)); } catch (err) {} }

  function showToast(text, bad = false) {
    const el = $('toast');
    if (!el) return;
    el.textContent = text;
    el.classList.toggle('bad', bad);
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function updateCheatStatus() {
    const el = $('cheat-status');
    if (!el) return;
    const active = Object.keys(cheats).filter((k) => cheats[k]);
    el.textContent = active.length ? `Active: ${active.join(', ').toUpperCase()}` : 'No cheats active.';
  }

  const sel = {
    mode: 'ffa',
    map: 'complex',
    difficulty: 'veteran',
    primary: profile.primary || 'ar',
    secondary: profile.secondary || 'pistol',
    playerCount: 8,
    villain: VILLAINS[profile.villain] ? profile.villain : 'anarchist',
  };
  let holoApi = null;
  let weaponPreviewApi = null;

  const yearEl = $('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // ---------------- overlay screens ----------------
  function showScreen(name) {
    if (!overlay) return;
    overlay.classList.toggle('hidden', name === 'none');
    for (const k of Object.keys(screens)) {
      if (screens[k]) screens[k].classList.toggle('hidden', k !== name);
    }
  }

  // ---------------- tabs ----------------
  function setTab(name) {
    currentTab = name;
    document.querySelectorAll('.nav-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.dataset.tabPanel === name));
    if (name === 'play') setTimeout(() => game._resize(), 40);
  }

  function bindTabs() {
    const nav = $('topnav');
    if (nav) {
      nav.addEventListener('click', (e) => {
        const b = e.target.closest('[data-tab]');
        if (!b) return;
        audio.init();
        audio.uiTab();
        setTab(b.dataset.tab);
      });
    }
    const brand = $('brand-home');
    if (brand) {
      brand.addEventListener('click', (e) => {
        e.preventDefault();
        setTab('play');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  }

  // ---------------- tactical portal: hero rotator, villains, manifesto, holo, tilt, sound ----------------
  function startTaglineRotator() {
    const el = $('hero-tagline');
    if (!el) return;
    let idx = Math.floor(Math.random() * TAGLINES.length);
    const paint = (withFade) => {
      const line = `“${TAGLINES[idx]}”`;
      if (!withFade) { el.textContent = line; return; }
      el.classList.add('swap');
      setTimeout(() => { el.textContent = line; el.classList.remove('swap'); }, 240);
    };
    paint(false);
    idx = (idx + 1) % TAGLINES.length;
    setInterval(() => {
      if (document.hidden || currentTab !== 'play') return;
      paint(true);
      idx = (idx + 1) % TAGLINES.length;
    }, 3600);
  }

  function updateCallingCard() {
    const el = $('calling-card-text');
    if (el) el.textContent = `“${profile.motto || TAGLINES[0]}”`;
  }

  function renderManifesto() {
    const list = $('manifesto-list');
    if (!list) return;
    list.innerHTML = TAGLINES.map((line, i) => {
      const pinned = profile.motto === line;
      return `<div class="manifesto-row${pinned ? ' pinned' : ''}" data-motto="${i}">
        <span class="m-num">${String(i + 1).padStart(2, '0')}</span>
        <p>“${esc(line)}”</p>
        <button type="button" class="m-pin">${pinned ? 'PINNED ✓' : 'PIN'}</button>
      </div>`;
    }).join('');
  }

  function bindManifesto() {
    const openBtn = $('btn-manifesto');
    const modal = $('manifesto-modal');
    const list = $('manifesto-list');
    if (openBtn && modal) {
      openBtn.addEventListener('click', () => {
        audio.init(); audio.uiClick();
        renderManifesto();
        modal.hidden = false;
      });
    }
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.hidden = true;
        const close = e.target.closest('[data-close]');
        if (close) { audio.uiClick(); modal.hidden = true; }
      });
    }
    if (list) {
      list.addEventListener('click', (e) => {
        const row = e.target.closest('[data-motto]');
        if (!row) return;
        const line = TAGLINES[Number(row.dataset.motto)];
        if (!line) return;
        profile.motto = profile.motto === line ? null : line;
        saveProfile(profile, cg);
        audio.init(); audio.pickup();
        renderManifesto();
        updateCallingCard();
        showToast(profile.motto ? 'Calling Card motto pinned.' : 'Motto unpinned — default card restored.');
      });
    }
  }

  function renderVillains() {
    const wrap = $('villain-select');
    if (wrap) {
      wrap.innerHTML = VILLAIN_IDS.map((id) => {
        const v = VILLAINS[id];
        return `<button type="button" class="villain-pill${sel.villain === id ? ' active' : ''}" data-villain="${id}" style="--vc:${v.color}" title="${esc(v.title)}"><span>${v.emoji}</span><b>${esc(v.short)}</b></button>`;
      }).join('');
    }
    const v = VILLAINS[sel.villain];
    const holoName = $('holo-name');
    if (holoName) holoName.textContent = `${v.emoji} ${v.name}`;
    const heroV = $('hero-villain');
    if (heroV) heroV.textContent = `${v.emoji} ${v.name} — ${v.title}`;
    const holoWeapon = $('holo-weapon');
    if (holoWeapon) holoWeapon.textContent = `${WEAPONS[sel.primary] ? WEAPONS[sel.primary].name : 'VK-7 Assault Rifle'} + MK-II Pistol`;
    if (holoApi) holoApi.rebuild();
  }

  function bindVillainSelect() {
    const wrap = $('villain-select');
    if (!wrap) return;
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('[data-villain]');
      if (!b) return;
      sel.villain = b.dataset.villain;
      profile.villain = sel.villain;
      saveProfile(profile, cg);
      audio.init(); audio.uiClick();
      renderVillains();
      applySettings();
    });
  }

  function initHoloPreview() {
    const canvas = $('archetype-preview');
    if (!canvas) return;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch (err) {
      const wrap = $('holo-wrap');
      if (wrap) wrap.classList.add('holo-fallback');
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1.4, 0.1, 30);
    camera.position.set(0, 1.58, 5.4);
    camera.lookAt(0, 1.3, 0);

    scene.add(new THREE.HemisphereLight(0xdaf2ff, 0x1c1a12, 1.2));
    const key = new THREE.DirectionalLight(0xffe4ad, 2.3);
    key.position.set(3.2, 5, 4.2);
    scene.add(key);
    const rim = new THREE.PointLight(0xb6ff3c, 16, 16, 2);
    rim.position.set(-3.2, 2.6, -2.6);
    scene.add(rim);
    const fill = new THREE.PointLight(0xffd257, 9, 14, 2);
    fill.position.set(2.8, 0.9, 2.6);
    scene.add(fill);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(1.15, 40),
      new THREE.MeshBasicMaterial({ color: 0xb6ff3c, transparent: true, opacity: 0.16, depthWrite: false })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.012;
    scene.add(floor);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.2, 1.27, 48),
      new THREE.MeshBasicMaterial({ color: 0xb6ff3c, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.014;
    scene.add(ring);

    let bot = null;
    let drag = false;
    let lastX = 0;
    let autoSpin = true;
    let lastT = performance.now();
    let lastW = 0;
    let lastH = 0;

    function resize() {
      const w = Math.max(120, canvas.clientWidth || 260);
      const h = Math.max(120, canvas.clientHeight || 190);
      if (w === lastW && h === lastH) return;
      lastW = w; lastH = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    function rebuild() {
      if (bot) {
        scene.remove(bot.mesh);
        bot.dispose();
        bot = null;
      }
      const v = VILLAINS[sel.villain] || VILLAINS.anarchist;
      bot = new Bot(0, v.name, DIFFICULTIES.veteran, scene, 1, sel.villain);
      bot.spawn(new THREE.Vector3(0, 0, 0));
      bot.mesh.visible = true;
      bot.mesh.rotation.y = 0.35;
      if (bot.plate) {
        bot.plate.spr.scale.set(2.0, 0.5, 1);
        bot.plate.spr.position.y = 2.28;
      }
      rim.color.setHex(v.ui);
      ring.material.color.setHex(v.ui);
      floor.material.color.setHex(v.ui);
    }

    canvas.addEventListener('pointerdown', (e) => {
      drag = true; autoSpin = false; lastX = e.clientX;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag || !bot) return;
      bot.mesh.rotation.y += (e.clientX - lastX) * 0.013;
      lastX = e.clientX;
    });
    const endDrag = () => { drag = false; setTimeout(() => { autoSpin = true; }, 1400); };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    window.addEventListener('resize', resize);
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(canvas);

    function frame(now) {
      const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
      lastT = now;
      if (currentTab === 'play' && !document.hidden && bot) {
        resize();
        const t = now / 1000;
        if (autoSpin && !drag) bot.mesh.rotation.y += dt * 0.72;
        const r = bot.rig;
        r.body.position.y = Math.sin(t * 2.1) * 0.022;
        r.head.rotation.y = Math.sin(t * 0.9) * 0.16;
        r.armL.rotation.x = -0.9 + Math.sin(t * 1.5) * 0.05;
        r.gunG.position.z = 0.34 + Math.max(0, Math.sin(t * 0.8)) * 0.05;
        ring.rotation.z = t * 0.25;
        renderer.render(scene, camera);
      }
      requestAnimationFrame(frame);
    }

    holoApi = { rebuild, resize };
    rebuild();
    resize();
    requestAnimationFrame(frame);
  }

  function setupTilt() {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const reset = (card) => { if (card) { card.style.transform = ''; card.classList.remove('tilting'); } };
    document.addEventListener('pointermove', (e) => {
      const card = e.target.closest && e.target.closest('.tilt');
      if (!card) return;
      if (e.pointerType === 'touch') return;
      const r = card.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      card.classList.add('tilting');
      card.style.transform = `perspective(900px) rotateX(${(-py * 7).toFixed(2)}deg) rotateY(${(px * 9).toFixed(2)}deg) translateY(-2px)`;
      card.style.setProperty('--mx', `${((px + 0.5) * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${((py + 0.5) * 100).toFixed(1)}%`);
    });
    document.addEventListener('pointerout', (e) => {
      const card = e.target.closest && e.target.closest('.tilt');
      if (!card) return;
      if (e.relatedTarget && card.contains(e.relatedTarget)) return;
      reset(card);
    });
  }

  function bindUiSounds() {
    let lastHover = 0;
    document.addEventListener('pointerdown', () => { audio.init(); audio.resume(); }, { once: true, passive: true });
    document.addEventListener('mouseover', (e) => {
      const el = e.target.closest && e.target.closest('button, .mode-card, .pill, .ql-btn');
      if (!el || el.disabled) return;
      if (e.relatedTarget && el.contains(e.relatedTarget)) return;
      const now = performance.now();
      if (now - lastHover < 70) return;
      lastHover = now;
      audio.uiHover();
    });
  }

  // ---------------- sidebar: quick loadout + server + rating ----------------
  function renderQuickLoadout() {
    const wrap = $('quick-loadout');
    if (!wrap) return;
    wrap.querySelectorAll('[data-loadout]').forEach((b) => b.classList.toggle('active', b.dataset.loadout === sel.primary));
  }

  function bindQuickLoadout() {
    const wrap = $('quick-loadout');
    if (!wrap) return;
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('[data-loadout]');
      if (!b) return;
      const id = b.dataset.loadout;
      sel.primary = id;
      profile.primary = id;
      saveProfile(profile, cg);
      audio.uiClick();
      applySettings();
      game.quickLoadout(id);
      renderQuickLoadout();
      renderLoadout();
      renderStart();
      renderVillains();
    });
  }

  game.onLoadoutChange = (id) => {
    sel.primary = id;
    renderQuickLoadout();
    renderLoadout();
    renderStart();
  };

  function renderServer() {
    const selEl = $('server-select');
    if (selEl) selEl.value = settings.server;
  }

  function bindServer() {
    const selEl = $('server-select');
    if (!selEl) return;
    selEl.addEventListener('change', () => {
      settings.server = SERVER_NAMES[selEl.value] ? selEl.value : 'eu';
      saveSettings(settings, cg);
      applySettings();
      audio.uiClick();
    });
  }

  function updateRating() {
    const el = $('rating-badge');
    if (!el) return;
    const best = lb.reduce((m, e) => Math.max(m, e.score || 0), 0);
    const rating = 1000 + Math.floor(profile.points * 0.6 + best * 0.25);
    el.textContent = String(rating);
  }

  // ---------------- settings pills ----------------
  function modeHint() {
    if (sel.mode === 'sniper') return 'Mode loadout: Longbow Rail-Sniper only.';
    if (sel.mode === 'gunrace') return 'Mode loadout: starts with the MK-II Heavy Pistol. Kills upgrade it.';
    return `Loadout: ${WEAPONS[sel.primary].name} + ${WEAPONS[sel.secondary] ? WEAPONS[sel.secondary].name : 'MK-II Heavy Pistol'} + rare Golden Gun spawn.`;
  }

  function renderStart() {
    const modesEl = $('start-modes');
    if (modesEl) {
      modesEl.innerHTML = MODE_IDS.map((id) =>
        `<button type="button" class="pill${sel.mode === id ? ' active' : ''}" data-mode="${id}">${MODES[id].name}</button>`
      ).join('');
    }
    const mapsEl = $('start-maps');
    if (mapsEl) {
      mapsEl.innerHTML = MAP_IDS.map((id) =>
        `<button type="button" class="pill${sel.map === id ? ' active' : ''}" data-map="${id}">${MAP_DEFS[id].name}</button>`
      ).join('');
    }
    const diffEl = $('start-difficulty');
    if (diffEl) {
      diffEl.innerHTML = DIFF_IDS.map((id) =>
        `<button type="button" class="pill${sel.difficulty === id ? ' active' : ''}" data-diff="${id}">${DIFFICULTIES[id].label}</button>`
      ).join('');
    }
    const countEl = $('start-count');
    if (countEl) {
      const opts = [2,4,6,8,10,12,16];
      countEl.innerHTML = opts.map((n) =>
        `<button type="button" class="pill${sel.playerCount === n ? ' active' : ''}" data-count="${n}">${n}</button>`
      ).join('');
    }
    const hint = $('start-loadout-hint');
    if (hint) hint.textContent = modeHint();
  }

  function applySettings() {
    game.settings.mode = sel.mode;
    game.settings.map = sel.map;
    game.settings.difficulty = sel.difficulty;
    game.settings.primary = sel.primary;
    game.settings.secondary = sel.secondary;
    game.settings.skin = profile.skin;
    game.settings.name = profile.name;
    game.settings.sensitivity = settings.sens;
    game.settings.serverRegion = settings.server;
    game.settings.playerCount = sel.playerCount || 8;
    game.settings.featuredVillain = sel.villain;
    game.settings.allGuns = !!cheats.allGuns;
    game.settings.godMode = !!cheats.godMode;
    game.settings.fov = settings.fov;
    game.settings.crosshairColor = settings.chColor;
    game.settings.crosshairSize = settings.chSize;
    game.settings.crosshairGap = settings.chGap;
    game.settings.music = settings.music;
    game.settings.sfx = settings.sfx;
    game.godMode = !!cheats.godMode;
    game.audio.setVolume(settings.volume);
    game.audio.setMusicEnabled(!!settings.music);
    game.audio.setSfxEnabled(!!settings.sfx);
    if (game.applyCrosshairStyle) game.applyCrosshairStyle();
  }

  function bindStart() {
    const modesEl = $('start-modes');
    if (modesEl) {
      modesEl.addEventListener('click', (e) => {
        const b = e.target.closest('[data-mode]');
        if (!b) return;
        sel.mode = b.dataset.mode;
        audio.uiClick();
        renderStart();
        renderModeCards();
      });
    }
    const mapsEl = $('start-maps');
    if (mapsEl) {
      mapsEl.addEventListener('click', (e) => {
        const b = e.target.closest('[data-map]');
        if (!b) return;
        sel.map = b.dataset.map;
        audio.uiClick();
        game.setPreview(sel.map);
        renderStart();
        renderMapCards();
      });
    }
    const diffEl = $('start-difficulty');
    if (diffEl) {
      diffEl.addEventListener('click', (e) => {
        const b = e.target.closest('[data-diff]');
        if (!b) return;
        sel.difficulty = b.dataset.diff;
        audio.uiClick();
        renderStart();
      });
    }
    const countEl = $('start-count');
    if (countEl) {
      countEl.addEventListener('click', (e) => {
        const b = e.target.closest('[data-count]');
        if (!b) return;
        sel.playerCount = Number(b.dataset.count);
        audio.uiClick();
        renderStart();
      });
    }
  }

  // ---------------- mode + map cards ----------------
  function renderModeCards() {
    const wrap = $('mode-cards');
    if (!wrap) return;
    wrap.innerHTML = MODE_IDS.map((id) => {
      const m = MODES[id];
      return `
        <button type="button" class="mode-card tilt${sel.mode === id ? ' active' : ''}" data-mode="${id}">
          <span class="mode-top"><h3>${esc(m.name)}</h3><span class="mode-badge">${esc(m.badge)}</span></span>
          <p>${esc(m.desc)}</p>
          <span class="mode-foot">${esc(m.foot)}</span>
          <span class="mode-pick">▶ SELECTED FOR NEXT MATCH</span>
        </button>`;
    }).join('');
  }

  function bindModeCards() {
    const wrap = $('mode-cards');
    if (!wrap) return;
    wrap.addEventListener('click', (e) => {
      const card = e.target.closest('[data-mode]');
      if (!card) return;
      sel.mode = card.dataset.mode;
      audio.uiClick();
      renderModeCards();
      renderStart();
    });
  }

  function renderMapCards() {
    const wrap = $('map-cards');
    if (!wrap) return;
    wrap.innerHTML = MAP_IDS.map((id) => {
      const m = MAP_DEFS[id];
      return `
        <button type="button" class="mode-card map-card tilt${sel.map === id ? ' active' : ''}" data-map="${id}" style="--map-accent:${m.accent}">
          <span class="mode-top"><h3>${esc(m.name)}</h3><span class="mode-badge">${esc(m.tag)}</span></span>
          <p>${esc(m.desc)}</p>
          <span class="mode-pick">▶ PREVIEWING</span>
        </button>`;
    }).join('');
  }

  function bindMapCards() {
    const wrap = $('map-cards');
    if (!wrap) return;
    wrap.addEventListener('click', (e) => {
      const card = e.target.closest('[data-map]');
      if (!card) return;
      sel.map = card.dataset.map;
      audio.uiClick();
      game.setPreview(sel.map);
      renderMapCards();
      renderStart();
    });
  }

  // ---------------- arsenal: loadout + weapons + skins ----------------
  function renderLoadout() {
    const pEl = $('loadout-primary');
    if (pEl) {
      pEl.innerHTML = PRIMARY_IDS.map((id) =>
        `<button type="button" class="pill${sel.primary === id ? ' active' : ''}" data-primary="${id}">${WEAPONS[id].name}</button>`
      ).join('');
    }
    const sEl = $('loadout-secondary');
    if (sEl) {
      sEl.innerHTML = SECONDARY_IDS.map((id) =>
        `<button type="button" class="pill${sel.secondary === id ? ' active' : ''}" data-secondary="${id}">${esc(WEAPONS[id].name)}</button>`
      ).join('');
    }
    renderWeaponList();
    renderQuickLoadout();
    if (weaponPreviewApi) weaponPreviewApi.rebuild();
  }

  function renderWeaponList() {
    const list = $('weapon-list');
    if (!list) return;
    const wEmoji = (w) => ({ assault: '🔫', shotgun: '🔥', sniper: '🎯', pistol: '🔫', golden: '✨', smg: '⚡', lmg: '💀', marksman: '🎯', launcher: '🚀' })[w.kind] || '🔫';
    list.innerHTML = Object.keys(WEAPONS).map((id) => {
      const w = WEAPONS[id];
      const selected = sel.primary === id || sel.secondary === id;
      const tag = id === 'golden' ? 'RARE SPAWN' : w.slot === 'secondary' ? 'SECONDARY' : CATEGORY_LABELS[w.kind] || 'PRIMARY';
      const stats = id === 'shotgun'
        ? `<span><b>${w.damage}×${w.pellets}</b> DMG</span><span><b>${w.rpm}</b> RPM</span><span><b>${w.mag}</b> MAG</span>`
        : `<span><b>${w.damage}</b> DMG</span><span><b>${w.rpm}</b> RPM</span><span><b>${w.mag}</b> MAG</span><span><b>${w.headMult}×</b> HEAD</span>`;
      return `
        <div class="weapon-row${selected ? ' selected' : ''}" data-weapon="${id}">
          <span class="w-idx">${PRIMARY_IDS.includes(id) ? 'P' + (PRIMARY_IDS.indexOf(id) + 1) : id === 'pistol' ? 'SEC' : 'GLD'}</span>
          <div class="w-info">
            <h4>${wEmoji(w)} ${esc(w.name)}</h4>
            <p>${esc(w.desc)}</p>
            <div class="w-stats">${stats}</div>
          </div>
          <span class="w-tag">${tag}</span>
        </div>`;
    }).join('');
  }

  function bindLoadout() {
    const pEl = $('loadout-primary');
    if (pEl) {
      pEl.addEventListener('click', (e) => {
        const b = e.target.closest('[data-primary]');
        if (!b) return;
        sel.primary = b.dataset.primary;
        profile.primary = sel.primary;
        saveProfile(profile, cg);
        audio.uiClick();
        renderLoadout();
        renderStart();
        renderVillains();
        applySettings();
      });
    }
    const sEl = $('loadout-secondary');
    if (sEl) {
      sEl.addEventListener('click', (e) => {
        const b = e.target.closest('[data-secondary]');
        if (!b) return;
        sel.secondary = b.dataset.secondary;
        profile.secondary = sel.secondary;
        saveProfile(profile, cg);
        audio.uiClick();
        renderLoadout();
        renderStart();
        applySettings();
      });
    }
    const list = $('weapon-list');
    if (list) {
      list.addEventListener('click', (e) => {
        const row = e.target.closest('[data-weapon]');
        if (!row) return;
        const id = row.dataset.weapon;
        if (id === 'golden') return;
        if (SECONDARY_IDS.includes(id)) {
          sel.secondary = id;
          profile.secondary = id;
        } else {
          if (!PRIMARY_IDS.includes(id)) return;
          sel.primary = id;
          profile.primary = id;
        }
        saveProfile(profile, cg);
        audio.uiClick();
        renderLoadout();
        renderStart();
        renderVillains();
        applySettings();
      });
    }
  }

  function skinMsg(text) {
    const el = $('skin-msg');
    if (!el) return;
    el.textContent = text || '';
    clearTimeout(skinMsg._t);
    if (text) skinMsg._t = setTimeout(() => { if (el.textContent === text) el.textContent = ''; }, 3200);
  }

  function renderSkins() {
    const chip = $('points-chip');
    if (chip) chip.textContent = `${profile.points} PTS`;
    const grid = $('skin-grid');
    if (!grid) return;
    grid.innerHTML = SKINS.map((s) => {
      const owned = profile.skins.includes(s.id) || s.cost === 0;
      const equipped = profile.skin === s.id;
      const canBuy = profile.points >= s.cost;
      let status;
      if (equipped) status = 'EQUIPPED';
      else if (owned) status = 'TAP TO EQUIP';
      else status = `<span class="cost">UNLOCK · ${s.cost} PTS</span>`;
      const cls = equipped ? 'equipped' : owned ? 'owned' : (canBuy ? '' : 'cant');
      return `
        <button type="button" class="skin-card ${cls}" data-skin="${s.id}">
          <span class="skin-swatch" style="background:${s.swatch}"></span>
          <h4>${esc(s.name)}</h4>
          <p>${status}</p>
        </button>`;
    }).join('');
  }

  function bindSkins() {
    const grid = $('skin-grid');
    if (!grid) return;
    grid.addEventListener('click', (e) => {
      const card = e.target.closest('[data-skin]');
      if (!card) return;
      const id = card.dataset.skin;
      const skin = getSkin(id);
      const owned = profile.skins.includes(id) || skin.cost === 0;
      if (owned) {
        profile.skin = id;
        saveProfile(profile, cg);
        audio.uiClick();
        skinMsg(`${skin.name} equipped. It shows on your next match.`);
      } else if (profile.points >= skin.cost) {
        profile.points -= skin.cost;
        profile.skins.push(id);
        profile.skin = id;
        saveProfile(profile, cg);
        audio.pickup();
        skinMsg(`${skin.name} unlocked for ${skin.cost} PTS and equipped.`);
      } else {
        audio.empty();
        skinMsg(`Not enough points. You need ${skin.cost - profile.points} more PTS.`);
      }
      renderSkins();
      updateRating();
      applySettings();
      if (weaponPreviewApi) weaponPreviewApi.rebuild();
    });
  }

  function initWeaponPreview() {
    const canvas = $('weapon-preview');
    if (!canvas) return;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch (err) {
      const wrap = $('weapon-preview-wrap');
      if (wrap) wrap.classList.add('wp-fallback');
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 2.4, 0.05, 20);
    camera.position.set(0, 0.16, 1.45);
    camera.lookAt(0, -0.02, 0);
    scene.add(new THREE.HemisphereLight(0xdff2ff, 0x181a1f, 1.25));
    const key = new THREE.DirectionalLight(0xffe2a8, 2.4);
    key.position.set(1.6, 2.4, 2.2);
    scene.add(key);
    const rim = new THREE.PointLight(0x35d6ff, 8, 8, 2);
    rim.position.set(-1.6, 0.8, -1.2);
    scene.add(rim);

    const holder = new THREE.Group();
    scene.add(holder);
    let vm = null;
    let drag = false;
    let autoSpin = true;
    let lastX = 0;
    let lastT = performance.now();
    let lastW = 0, lastH = 0;

    function resize() {
      const w = Math.max(140, canvas.clientWidth || 640);
      const h = Math.max(120, canvas.clientHeight || 170);
      if (w === lastW && h === lastH) return;
      lastW = w; lastH = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    function rebuild() {
      if (vm) {
        holder.remove(vm.group);
        vm.dispose();
        vm = null;
      }
      const focusId = sel.primary || 'ar';
      vm = buildViewModel(focusId, profile.skin);
      holder.add(vm.group);
      holder.position.set(0, -0.03, 0);
      holder.rotation.set(0.12, 0.5, 0);
      const w = WEAPONS[focusId] || WEAPONS.ar;
      const nm = $('wp-name');
      const sk = $('wp-skin');
      if (nm) nm.textContent = `${w.name} · ${CATEGORY_LABELS[w.kind] || 'Weapon'}`;
      if (sk) sk.textContent = `${getSkin(profile.skin).name} · ${w.damage} DMG · ${w.rpm} RPM · ${w.mag} MAG`;
    }
    canvas.addEventListener('pointerdown', (e) => {
      drag = true; autoSpin = false; lastX = e.clientX;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return;
      holder.rotation.y += (e.clientX - lastX) * 0.011;
      lastX = e.clientX;
    });
    const endDrag = () => { drag = false; setTimeout(() => { autoSpin = true; }, 1300); };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    window.addEventListener('resize', resize);
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(canvas);

    function frame(now) {
      const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
      lastT = now;
      if (currentTab === 'weapons' && !document.hidden && vm) {
        resize();
        if (autoSpin && !drag) holder.rotation.y += dt * 0.42;
        holder.position.y = -0.03 + Math.sin(now / 900) * 0.018;
        renderer.render(scene, camera);
      }
      requestAnimationFrame(frame);
    }
    weaponPreviewApi = { rebuild, resize };
    rebuild();
    resize();
    requestAnimationFrame(frame);
  }

  // ---------------- leaderboard ----------------
  function renderLb() {
    const body = $('lb-body');
    if (!body) return;
    const tabGlobal = $('tab-global');
    const tabFriends = $('tab-friends');
    if (tabGlobal) tabGlobal.classList.toggle('active', lbTab === 'global');
    if (tabFriends) tabFriends.classList.toggle('active', lbTab === 'friends');

    let rows = [];
    if (lbTab === 'global') {
      const local = lb.map((e) => ({ ...e, local: true, date: fmtDate(e.date) }));
      const sim = SIM_GLOBAL.map((e) => ({ ...e, local: false }));
      rows = [...sim, ...local].sort((a, b) => b.score - a.score).slice(0, 12);
    } else {
      rows = [...lb].sort((a, b) => b.date - a.date).slice(0, 20).map((e) => ({ ...e, local: true, date: fmtDate(e.date) }));
    }

    if (!rows.length) {
      body.innerHTML = `<tr><td colspan="7" class="lb-empty">No local matches yet. Finish a match to post a score here.</td></tr>`;
      return;
    }
    body.innerHTML = rows.map((r, i) => `
      <tr>
        <td class="rank">${i + 1}</td>
        <td class="player">${esc(r.name)}${r.local ? '<span class="you">YOU</span>' : ''}</td>
        <td class="sc">${r.score}</td>
        <td>${r.kills}</td>
        <td>${esc(r.mode)}</td>
        <td>${esc(r.map)}</td>
        <td>${esc(r.date)}</td>
      </tr>`).join('');
  }

      function bindLb() {
    const g = $('tab-global');
    const f = $('tab-friends');
    if (g) g.addEventListener('click', () => { lbTab = 'global'; audio.uiClick(); renderLb(); });
    if (f) f.addEventListener('click', () => { lbTab = 'friends'; audio.uiClick(); renderLb(); });
  }

  function bindCheat() {
    function apply(cd) {
      if (!cd) return;
      const code = String(cd).trim().toUpperCase();
      let msg = '';
      let bad = false;
      switch (code) {
        case 'ALLGUNS':
          cheats.allGuns = true;
          profile.points = Math.max(profile.points, 0);
          saveCheats(); saveProfile(profile, cg);
          game.settings.allGuns = true;
          // ensure all primary weapons are selectable; update UI
          renderQuickLoadout(); renderLoadout(); renderSkins(); updateRating();
          msg = 'ALLGUNS: all weapons and Golden Gun unlocked.';
          break;
        case 'MAXPTS':
          profile.points += 10000;
          cheats.maxPts = true;
          saveProfile(profile, cg); saveCheats();
          msg = '+10000 reward points granted.';
          break;
        case 'GODMODE':
          cheats.godMode = !cheats.godMode;
          game.godMode = cheats.godMode;
          game.settings.godMode = cheats.godMode;
          saveCheats();
          msg = `GODMODE: ${cheats.godMode ? 'ON' : 'OFF'}.`;
          if (cheats.godMode) {
            try { game.setAnnounce('CHEAT ACTIVATED: GODMODE', 'Infinite ammo + invulnerability'); } catch (e) {}
            try { game.showJohnWick('👑 Rules and consequences... neither apply to me anymore.'); } catch (e) {}
            try { game.audio.announce(); } catch (e) {}
          }
          break;
        case 'SQUAD4':
          sel.mode = 'squad';
          sel.playerCount = 8;
          saveProfile(profile, cg); saveSettings(settings, cg);
          applySettings();
          renderModeCards(); renderStart();
          msg = 'SQUAD4: 4v4 squad mode set.';
          break;
        case 'BOTS16':
          sel.playerCount = 16;
          saveSettings(settings, cg); applySettings();
          msg = 'BOTS16: max lobby size 16.';
          break;
        case 'BGMIHD':
          if (game.swas) game.swas.setMode('ultra');
          msg = 'BGMIHD: High/Ultra PBR + SWAS Ultra.';
          break;
        case 'RESETCHEATS':
          cheats = { allGuns: false, godMode: false, maxPts: false, squad4: false, bots16: false, bgmihd: false };
          for (const k of Object.keys(cheats)) saveCheats ? saveCheats() : {};
          // reset all game state
          game.settings.allGuns = false; game.settings.godMode = false;
          game.godMode = false; profile.points = Math.max(profile.points - 10000, 0);
          saveProfile(profile, cg); saveCheats();
          renderSkins(); renderLoadout(); updateCheatStatus();
          msg = 'CHEATS RESET.';
          break;
        default:
          msg = `Unknown code: ${code}`;
          bad = true;
      }
      showToast(msg, bad);
      updateCheatStatus();
    }

    // portal apply
    const cEl = $('cheat-input');
    if (cEl) {
      cEl.addEventListener('keypress', (e) => { if (e.key === 'Enter') { apply(cEl.value); cEl.value = ''; } });
      $('cheat-apply').addEventListener('click', () => { apply(cEl.value); cEl.value = ''; });
    }
    // pause apply
    const cp = $('cheat-input-pause');
    if (cp) {
      cp.addEventListener('keypress', (e) => { if (e.key === 'Enter') { apply(cp.value); cp.value = ''; } });
      $('cheat-apply-pause').addEventListener('click', () => { apply(cp.value); cp.value = ''; });
    }
    // global key buffer for typing cheat codes anywhere
    let keyBuffer = '';
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Backquote') {
        e.preventDefault();
        const inp = $('cheat-input') || $('cheat-input-pause') || $('cheat-input-settings');
        if (inp) inp.focus();
        return;
      }
      if (e.key && e.key.length === 1 && /[a-z]/i.test(e.key)) {
        keyBuffer = (keyBuffer + e.key.toLowerCase()).slice(-24);
        if (keyBuffer.endsWith('godmode')) { apply('GODMODE'); keyBuffer = ''; }
        else if (keyBuffer.endsWith('allguns')) { apply('ALLGUNS'); keyBuffer = ''; }
        else if (keyBuffer.endsWith('maxpts')) { apply('MAXPTS'); keyBuffer = ''; }
      } else {
        // reset on non-letter to avoid stale partial matches across words
        if (e.code === 'Space') keyBuffer = '';
      }
    });

    // settings apply
    const cs = $('cheat-input-settings');
    if (cs) {
      cs.addEventListener('keypress', (e) => { if (e.key === 'Enter') { apply(cs.value); cs.value = ''; } });
      $('cheat-apply-settings').addEventListener('click', () => { apply(cs.value); cs.value = ''; });
    }
    // clickable quick-cheat pills (pause drawer + settings + mobile one-tap)
    document.querySelectorAll('[data-cheat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.uiClick();
        apply(btn.dataset.cheat);
        const key = { GODMODE: 'godMode', ALLGUNS: 'allGuns', MAXPTS: 'maxPts' }[btn.dataset.cheat];
        if (key) {
          document.querySelectorAll(`[data-cheat="${btn.dataset.cheat}"]`).forEach((b) => b.classList.toggle('active', !!cheats[key]));
        }
      });
    });
  }

  // ---------------- settings: SWAS + sliders + audio/fullscreen ----------------
  function updateSwasUi() {
    const s = game.swas;
    if (!s) return;
    const status = $('swas-status');
    if (status) status.textContent = `SWAS: ${s.describe()}`;
    document.querySelectorAll('#swas-modes [data-swas]').forEach((b) => {
      b.classList.toggle('active', b.dataset.swas === s.mode);
    });
  }

  function bindSettings() {
    const swasWrap = $('swas-modes');
    if (swasWrap) {
      swasWrap.addEventListener('click', (e) => {
        const b = e.target.closest('[data-swas]');
        if (!b) return;
        settings.swas = b.dataset.swas;
        saveSettings(settings, cg);
        audio.uiClick();
        if (game.swas) game.swas.setMode(settings.swas);
        updateSwasUi();
      });
    }
    const sens = $('sens-range');
    const sensVal = $('sens-val');
    if (sens) {
      sens.value = String(settings.sens);
      if (sensVal) sensVal.textContent = `${Number(settings.sens).toFixed(2)}×`;
      sens.addEventListener('input', () => {
        settings.sens = Number(sens.value);
        if (sensVal) sensVal.textContent = `${settings.sens.toFixed(2)}×`;
        saveSettings(settings, cg);
        applySettings();
      });
    }
    const vol = $('vol-range');
    const volVal = $('vol-val');
    if (vol) {
      vol.value = String(settings.volume);
      if (volVal) volVal.textContent = `${Math.round(settings.volume * 100)}%`;
      vol.addEventListener('input', () => {
        settings.volume = Number(vol.value);
        if (volVal) volVal.textContent = `${Math.round(settings.volume * 100)}%`;
        saveSettings(settings, cg);
        audio.setVolume(settings.volume);
      });
    }

    // crosshair customization
    const chColors = $('ch-colors');
    const syncChColors = () => {
      if (!chColors) return;
      chColors.querySelectorAll('[data-chcolor]').forEach((b) => b.classList.toggle('active', b.dataset.chcolor === settings.chColor));
    };
    if (chColors) {
      chColors.addEventListener('click', (e) => {
        const b = e.target.closest('[data-chcolor]');
        if (!b) return;
        settings.chColor = b.dataset.chcolor;
        saveSettings(settings, cg);
        syncChColors();
        applySettings();
        audio.uiClick();
      });
      syncChColors();
    }
    const bindRange = (id, valId, key, unit, cb) => {
      const el = $(id);
      const val = $(valId);
      if (!el) return;
      el.value = String(settings[key]);
      if (val) val.textContent = `${settings[key]}${unit}`;
      el.addEventListener('input', () => {
        settings[key] = Number(el.value);
        if (val) val.textContent = `${settings[key]}${unit}`;
        saveSettings(settings, cg);
        if (cb) cb();
        applySettings();
      });
    };
    bindRange('ch-size', 'ch-size-val', 'chSize', ' px');
    bindRange('ch-gap', 'ch-gap-val', 'chGap', ' px');
    bindRange('fov-range', 'fov-val', 'fov', '°');

    const btnTps = $('btn-tps');
    const syncTps = () => {
      if (!btnTps) return;
      btnTps.textContent = `THIRD PERSON: ${game.thirdPerson ? 'ON' : 'OFF'}`;
      btnTps.classList.toggle('on', !!game.thirdPerson);
    };
    if (btnTps) {
      btnTps.addEventListener('click', () => {
        game.thirdPerson = !game.thirdPerson;
        syncTps();
        audio.uiClick();
      });
      syncTps();
    }
    const btnMusic = $('btn-music');
    const btnSfx = $('btn-sfx');
    const syncAudioToggles = () => {
      if (btnMusic) {
        btnMusic.textContent = `🎵 MUSIC: ${settings.music ? 'ON' : 'OFF'}`;
        btnMusic.classList.toggle('on', !!settings.music);
      }
      if (btnSfx) {
        btnSfx.textContent = `🔫 SFX: ${settings.sfx ? 'ON' : 'OFF'}`;
        btnSfx.classList.toggle('on', !!settings.sfx);
      }
    };
    if (btnMusic) {
      btnMusic.addEventListener('click', () => {
        settings.music = !settings.music;
        saveSettings(settings, cg);
        applySettings();
        syncAudioToggles();
        audio.uiClick();
      });
    }
    if (btnSfx) {
      btnSfx.addEventListener('click', () => {
        settings.sfx = !settings.sfx;
        saveSettings(settings, cg);
        applySettings();
        syncAudioToggles();
        audio.uiClick();
      });
    }
    syncAudioToggles();

    const btnMute = $('btn-mute');
    const btnSound = $('btn-sound');
    const btnFs = $('btn-fs');
    const btnPauseFs = $('btn-pause-fs');
    const btnCinema = $('btn-cinema');
    const setMuteUi = () => {
      const on = !audio.muted;
      if (btnMute) {
        btnMute.textContent = `AUDIO: ${on ? 'ON' : 'OFF'}`;
        btnMute.classList.toggle('on', on);
      }
      if (btnSound) {
        btnSound.textContent = on ? '🔊 SOUND: ON' : '🔇 SOUND: OFF';
        btnSound.classList.toggle('on', on);
        btnSound.setAttribute('aria-pressed', String(!on));
      }
    };
    const toggleMute = () => {
      audio.init();
      audio.resume();
      audio.setMuted(!audio.muted);
      settings.muted = audio.muted;
      saveSettings(settings, cg);
      setMuteUi();
      audio.uiClick();
    };
    if (btnMute) btnMute.addEventListener('click', toggleMute);
    if (btnSound) btnSound.addEventListener('click', toggleMute);
    setMuteUi();

    const vp = $('viewport');
    // cinema quotes toggle
    const syncCinemaUi = () => {
      if (!btnCinema) return;
      const on = !!game.cinemaQuotes;
      btnCinema.textContent = `🎬 CINEMA QUOTES: ${on ? 'ON' : 'OFF'}`;
      btnCinema.classList.toggle('on', on);
    };
    if (btnCinema) {
      btnCinema.addEventListener('click', () => {
        game.cinemaQuotes = !game.cinemaQuotes;
        syncCinemaUi();
        audio.uiClick();
      });
      syncCinemaUi();
    }
    const syncFsUi = () => {
      const on = !!document.fullscreenElement;
      if (btnFs) {
        btnFs.textContent = on ? 'EXIT FULLSCREEN' : 'FULLSCREEN';
        btnFs.classList.toggle('on', on);
      }
      const hudFs = $('hud-fs');
      if (hudFs) hudFs.textContent = on ? '🗗 EXIT FULLSCREEN' : '⛶ MAXIMIZE';
      const pauseFs = $('btn-pause-fs');
      if (pauseFs) pauseFs.textContent = on ? 'EXIT FULLSCREEN' : 'FULLSCREEN';
      setTimeout(() => game._resize(), 60);
    };
    if (btnFs && vp) {
      if (!vp.requestFullscreen) {
        btnFs.style.display = 'none';
      } else {
        btnFs.addEventListener('click', () => {
          audio.uiClick();
          if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
          else vp.requestFullscreen().catch(() => {});
        });
        document.addEventListener('fullscreenchange', syncFsUi);
      }
    }
    const hudFs = $('hud-fs');
    if (hudFs && vp && vp.requestFullscreen) {
      hudFs.addEventListener('click', () => {
        audio.uiClick();
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else vp.requestFullscreen().catch(() => {});
      });
      document.addEventListener('fullscreenchange', syncFsUi);
    } else if (hudFs) {
      hudFs.style.display = 'none';
    }
    if (btnPauseFs && vp && vp.requestFullscreen) {
      btnPauseFs.addEventListener('click', () => {
        audio.uiClick();
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else vp.requestFullscreen().catch(() => {});
      });
      document.addEventListener('fullscreenchange', () => {
        btnPauseFs.textContent = document.fullscreenElement ? 'EXIT FULLSCREEN' : 'FULLSCREEN';
        syncFsUi();
      });
    } else if (btnPauseFs) {
      btnPauseFs.style.display = 'none';
    }

    document.addEventListener('keydown', (e) => {
      if (e.code === 'KeyM' && !e.repeat) {
        radarOn = !radarOn;
        const wrap = $('radar-wrap') || game.dom['radar-wrap'];
        if (wrap) wrap.classList.toggle('hidden', !radarOn);
      }
      if (e.code === 'KeyF' && !e.repeat) {
        const vp = $('viewport');
        if (!vp) return;
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else if (vp.requestFullscreen) vp.requestFullscreen().catch(() => {});
      }
    });
  }

  // ---------------- live badge + SWAS status ----------------
  function bindLiveBadge() {
    const el = $('live-fps');
    const badge = $('live-badge');
    setInterval(() => {
      if (!el) return;
      const fps = Math.max(0, Math.round(game.fps || 0));
      el.textContent = `LIVE — ${fps} FPS`;
      if (badge) badge.classList.toggle('warn', fps > 0 && fps < 40);
    }, 500);
    if (game.swas) game.swas.onUpdate = () => updateSwasUi();
  }

  // ---------------- match flow ----------------
  function bindFlow() {
    const deploy = $('btn-deploy');
    if (deploy) {
      deploy.addEventListener('click', () => {
        audio.uiClick();
        applySettings();
        game.startMatch();
      });
    }
    const resume = $('btn-resume');
    if (resume) resume.addEventListener('click', () => { audio.uiClick(); game.resume(); });
    const restart = $('btn-restart');
    if (restart) restart.addEventListener('click', () => { audio.uiClick(); game.restartMatch(); });
    const quit = $('btn-quit');
    if (quit) quit.addEventListener('click', () => { audio.uiClick(); game.quitToMenu(); });
    const again = $('btn-again');
    if (again) {
      again.addEventListener('click', () => {
        audio.uiClick();
        applySettings();
        game.startMatch();
      });
    }
    const endQuit = $('btn-end-quit');
    if (endQuit) endQuit.addEventListener('click', () => { audio.uiClick(); game.quitToMenu(); });

    if (overlay) {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay && game.state === 'paused') game.resume();
      });
    }
  }

  function showEndScreen(result) {
    const title = $('end-title');
    const eyebrow = $('end-eyebrow');
    const stats = $('end-stats');
    const reward = $('end-reward');
    const diff = DIFFICULTIES[result.difficulty] || { label: result.difficulty };

    if (eyebrow) eyebrow.textContent = `${result.modeName} · ${result.mapName} · ${diff.label} bots`;
    if (title) {
      title.textContent = result.victory ? 'VICTORY' : 'TIME UP';
      title.className = result.victory ? 'win' : 'loss';
    }
    const endTag = $('end-tagline');
    if (endTag) endTag.textContent = `“${profile.motto || result.tagline || TAGLINES[0]}”`;
    const mm = Math.floor(result.time / 60);
    const ss = result.time % 60;
    if (stats) {
      stats.innerHTML = `
        <div class="stat good"><b>${result.score}</b><span>Score</span></div>
        <div class="stat"><b>${result.kills}</b><span>Kills</span></div>
        <div class="stat"><b>${result.deaths}</b><span>Deaths</span></div>
        <div class="stat"><b>${result.assists || 0}</b><span>Assists</span></div>
        <div class="stat gold"><b>${result.headshots}</b><span>Headshots</span></div>
        <div class="stat"><b>${result.accuracy}%</b><span>Accuracy</span></div>
        <div class="stat"><b>${mm}:${String(ss).padStart(2, '0')}</b><span>Time</span></div>`;
    }
    if (reward) {
      reward.textContent = `+${result.points} reward points saved. You now have ${profile.points} PTS.`;
    }
    showScreen('end');
  }

  // ---------------- game callbacks ----------------
  game.onStateChange = (state) => {
    if (state === 'menu') showScreen('start');
    else if (state === 'armed' || state === 'playing') {
      showScreen('none');
      if (currentTab !== 'play') setTab('play');
    } else if (state === 'paused') showScreen('pause');
    // 'ended' is shown by onEnd once results are ready
  };

  game.onEnd = (result) => {
    lb.unshift({
      name: profile.name || 'PLAYER',
      score: result.score,
      kills: result.kills,
      deaths: result.deaths,
      mode: result.modeName,
      map: result.mapName,
      date: Date.now(),
    });
    saveLb(lb, cg);
    profile.points += result.points;
    saveProfile(profile, cg);
    renderLb();
    renderSkins();
    updateRating();
    showEndScreen(result);
  };

  // ---------------- boot ----------------
  const skinCol = $('skin-grid') ? $('skin-grid').parentElement : null;
  if (skinCol && !$('skin-msg')) {
    const msg = document.createElement('p');
    msg.id = 'skin-msg';
    msg.className = 'hint';
    msg.style.marginTop = '10px';
    msg.style.minHeight = '1.2em';
    skinCol.appendChild(msg);
  }

  audio.setMuted(!!settings.muted);
  audio.setMusicEnabled(!!settings.music);
  audio.setSfxEnabled(!!settings.sfx);
  bindTabs();
  bindStart();
  bindModeCards();
  bindMapCards();
  bindQuickLoadout();
  bindServer();
  bindLoadout();
  bindSkins();
  bindLb();
  bindSettings();
  bindCheat();
  bindFlow();
  bindLiveBadge();
  bindManifesto();
  bindVillainSelect();
  startTaglineRotator();
  updateCallingCard();
  bindUiSounds();
  setupTilt();
  initHoloPreview();
  initWeaponPreview();
  renderVillains();

  renderServer();
  renderQuickLoadout();
  renderStart();
  renderModeCards();
  renderMapCards();
  // Ref gallery
  const refBtn = $('btn-ref-gallery');
  if (refBtn) {
    refBtn.addEventListener('click', () => {
      const grid = $('ref-gallery-grid');
      if (grid) {
        grid.innerHTML = '';
        const files = ['vishwanath_bhu_1.jpg', 'vishwanath_bhu_2.jpg', 'dashashwamedh_ghat.jpg'];
        files.forEach((f) => {
          const img = document.createElement('img');
          img.src = `./assets/refs/${f}`;
          img.alt = f;
          img.loading = 'lazy';
          grid.appendChild(img);
        });
      }
      const modal = $('ref-gallery-modal');
      if (modal) modal.hidden = false;
    });
  }
  document.querySelectorAll('[data-close="ref-gallery-modal"]').forEach((b) => {
    b.addEventListener('click', () => { const m = $('ref-gallery-modal'); if (m) m.hidden = true; });
  });
  renderLoadout();
  renderSkins();
  renderLb();
  updateRating();

  // apply saved settings to the engine
  applySettings();
  audio.setVolume(settings.volume);
  if (game.swas) game.swas.setMode(settings.swas, false);
  updateSwasUi();
  showScreen('start');
  setTab('play');
}
