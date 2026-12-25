import { MODES, MODE_IDS } from './game.js';
import { MAP_DEFS, MAP_IDS } from './maps.js';
import { WEAPONS, SKINS, getSkin } from './weapons.js';
import { DIFFICULTIES } from './ai.js';

const PROFILE_KEY = 'vortexops.profile.v1';
const LB_KEY = 'vortexops.lb.v1';
const DIFF_IDS = ['rookie', 'veteran', 'nightmare'];
const PRIMARY_IDS = ['ar', 'shotgun', 'sniper'];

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

function loadProfile() {
  const def = { points: 0, skins: ['standard'], skin: 'standard', primary: 'ar', secondary: 'pistol', name: 'PLAYER' };
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw);
    return {
      points: Number.isFinite(p.points) ? Math.max(0, Math.floor(p.points)) : 0,
      skins: Array.isArray(p.skins) ? p.skins.filter((id) => SKINS.some((s) => s.id === id)) : ['standard'],
      skin: SKINS.some((s) => s.id === p.skin) && (p.skins || []).includes(p.skin) ? p.skin : 'standard',
      primary: PRIMARY_IDS.includes(p.primary) ? p.primary : 'ar',
      secondary: 'pistol',
      name: 'PLAYER',
    };
  } catch (err) {
    return def;
  }
}

function saveProfile(profile) {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch (err) { /* storage disabled */ }
}

function loadLb() {
  try {
    const raw = localStorage.getItem(LB_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((e) => e && typeof e.score === 'number') : [];
  } catch (err) {
    return [];
  }
}

function saveLb(entries) {
  try { localStorage.setItem(LB_KEY, JSON.stringify(entries.slice(0, 60))); } catch (err) { /* storage disabled */ }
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

export function initPortal(game, audio) {
  const $ = (id) => document.getElementById(id);

  const overlay = $('overlay');
  const screens = { start: $('screen-start'), pause: $('screen-pause'), end: $('screen-end') };

  let profile = loadProfile();
  let lb = loadLb();
  let lbTab = 'global';
  const sel = {
    mode: 'ffa',
    map: 'complex',
    difficulty: 'veteran',
    primary: profile.primary || 'ar',
  };

  const yearEl = $('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // ---------------- overlay screens ----------------
  function showScreen(name) {
    if (!overlay) return;
    overlay.classList.toggle('hidden', name === 'none');
    for (const k of Object.keys(screens)) {
      if (screens[k]) screens[k].classList.toggle('hidden', k !== name);
    }
    if (name !== 'none' && overlay) overlay.scrollTop = 0;
  }

  // ---------------- settings pills ----------------
  function modeHint() {
    if (sel.mode === 'sniper') return 'Mode loadout: Longbow Rail-Sniper only.';
    if (sel.mode === 'gunrace') return 'Mode loadout: starts with the MK-II Heavy Pistol. Kills upgrade it.';
    return `Loadout: ${WEAPONS[sel.primary].name} + MK-II Heavy Pistol + rare Golden Gun spawn.`;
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
    const hint = $('start-loadout-hint');
    if (hint) hint.textContent = modeHint();
  }

  function applySettings() {
    game.settings.mode = sel.mode;
    game.settings.map = sel.map;
    game.settings.difficulty = sel.difficulty;
    game.settings.primary = sel.primary;
    game.settings.secondary = 'pistol';
    game.settings.skin = profile.skin;
    game.settings.name = profile.name;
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
  }

  // ---------------- mode cards ----------------
  function renderModeCards() {
    const wrap = $('mode-cards');
    if (!wrap) return;
    wrap.innerHTML = MODE_IDS.map((id) => {
      const m = MODES[id];
      return `
        <button type="button" class="mode-card${sel.mode === id ? ' active' : ''}" data-mode="${id}">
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
      sEl.innerHTML = `<button type="button" class="pill active" disabled>${WEAPONS.pistol.name}</button>`;
    }
    renderWeaponList();
  }

  function renderWeaponList() {
    const list = $('weapon-list');
    if (!list) return;
    list.innerHTML = ['ar', 'shotgun', 'sniper', 'pistol', 'golden'].map((id) => {
      const w = WEAPONS[id];
      const selected = sel.primary === id;
      const tag = id === 'golden' ? 'RARE SPAWN' : id === 'pistol' ? 'SECONDARY' : 'PRIMARY';
      const stats = id === 'shotgun'
        ? `<span><b>${w.damage}×${w.pellets}</b> DMG</span><span><b>${w.rpm}</b> RPM</span><span><b>${w.mag}</b> MAG</span>`
        : `<span><b>${w.damage}</b> DMG</span><span><b>${w.rpm}</b> RPM</span><span><b>${w.mag}</b> MAG</span><span><b>${w.headMult}×</b> HEAD</span>`;
      return `
        <div class="weapon-row${selected ? ' selected' : ''}" data-weapon="${id}">
          <span class="w-idx">${PRIMARY_IDS.includes(id) ? 'P' + (PRIMARY_IDS.indexOf(id) + 1) : id === 'pistol' ? 'SEC' : 'GLD'}</span>
          <div class="w-info">
            <h4>${esc(w.name)}</h4>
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
        saveProfile(profile);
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
        if (!PRIMARY_IDS.includes(id)) return;
        sel.primary = id;
        profile.primary = id;
        saveProfile(profile);
        audio.uiClick();
        renderLoadout();
        renderStart();
        applySettings();
      });
    }
  }

  function skinMsg(text) {
    const el = $('skin-msg');
    if (!el) return;
    el.textContent = text || '';
    if (text) el.dataset.msg = text;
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
        saveProfile(profile);
        audio.uiClick();
        skinMsg(`${skin.name} equipped. It shows on your next match.`);
      } else if (profile.points >= skin.cost) {
        profile.points -= skin.cost;
        profile.skins.push(id);
        profile.skin = id;
        saveProfile(profile);
        audio.pickup();
        skinMsg(`${skin.name} unlocked for ${skin.cost} PTS and equipped.`);
      } else {
        audio.empty();
        skinMsg(`Not enough points. You need ${skin.cost - profile.points} more PTS.`);
      }
      renderSkins();
      applySettings();
    });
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

  // ---------------- top bar toggles ----------------
  function setupTopbar() {
    const btnHud = $('btn-hud');
    const btnRadar = $('btn-radar');
    const btnMute = $('btn-mute');
    const btnFs = $('btn-fs');

    let hudOn = true;
    let radarOn = true;

    const setHud = (on) => {
      hudOn = on;
      if (btnHud) {
        btnHud.textContent = `FPS/PING: ${on ? 'ON' : 'OFF'}`;
        btnHud.classList.toggle('on', on);
      }
      const perf = $('perf') || game.dom.perf;
      if (perf) perf.classList.toggle('hidden', !on);
    };
    const setRadar = (on) => {
      radarOn = on;
      if (btnRadar) {
        btnRadar.textContent = `RADAR: ${on ? 'ON' : 'OFF'}`;
        btnRadar.classList.toggle('on', on);
      }
      const wrap = $('radar-wrap') || game.dom['radar-wrap'];
      if (wrap) wrap.classList.toggle('hidden', !on);
    };
    const setMute = (on) => {
      // on = audio enabled
      game.audio.setMuted(!on);
      if (btnMute) {
        btnMute.textContent = `AUDIO: ${on ? 'ON' : 'OFF'}`;
        btnMute.classList.toggle('on', on);
      }
    };

    if (btnHud) btnHud.addEventListener('click', () => { audio.uiClick(); setHud(!hudOn); });
    if (btnRadar) btnRadar.addEventListener('click', () => { audio.uiClick(); setRadar(!radarOn); });
    if (btnMute) btnMute.addEventListener('click', () => { audio.init(); audio.resume(); setMute(game.audio.muted); audio.uiClick(); });

    const vp = $('viewport');
    if (btnFs && vp) {
      if (!vp.requestFullscreen) {
        btnFs.style.display = 'none';
      } else {
        btnFs.addEventListener('click', () => {
          audio.uiClick();
          if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
          } else {
            vp.requestFullscreen().catch(() => {});
          }
        });
        document.addEventListener('fullscreenchange', () => {
          const on = !!document.fullscreenElement;
          btnFs.textContent = on ? 'EXIT FULLSCREEN' : 'FULLSCREEN';
          btnFs.classList.toggle('on', on);
          setTimeout(() => game._resize(), 60);
        });
      }
    }

    document.addEventListener('keydown', (e) => {
      if (e.code === 'KeyM' && !e.repeat) {
        setRadar(!radarOn);
      }
    });

    setHud(true);
    setRadar(true);
    setMute(!game.audio.muted);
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
    const mm = Math.floor(result.time / 60);
    const ss = result.time % 60;
    if (stats) {
      stats.innerHTML = `
        <div class="stat good"><b>${result.score}</b><span>Score</span></div>
        <div class="stat"><b>${result.kills}</b><span>Kills</span></div>
        <div class="stat"><b>${result.deaths}</b><span>Deaths</span></div>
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
    else if (state === 'armed' || state === 'playing') showScreen('none');
    else if (state === 'paused') showScreen('pause');
    // 'ended' is shown by onEnd once results are ready
  };

  game.onEnd = (result) => {
    // save local entry + reward points
    lb.unshift({
      name: profile.name || 'PLAYER',
      score: result.score,
      kills: result.kills,
      deaths: result.deaths,
      mode: result.modeName,
      map: result.mapName,
      date: Date.now(),
    });
    saveLb(lb);
    profile.points += result.points;
    saveProfile(profile);
    renderLb();
    renderSkins();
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

  bindStart();
  bindModeCards();
  bindLoadout();
  bindSkins();
  bindLb();
  bindFlow();
  setupTopbar();

  renderStart();
  renderModeCards();
  renderLoadout();
  renderSkins();
  renderLb();
  applySettings();
  showScreen('start');
}
