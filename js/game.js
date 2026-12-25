import * as THREE from 'three';
import { AudioFX } from './audio.js';
import { MAP_DEFS, MAP_IDS, buildWorld } from './maps.js';
import { Bot, DIFFICULTIES, BOT_NAMES } from './ai.js';
import { WEAPONS, buildViewModel } from './weapons.js';

// ---------- public mode catalog (used by portal UI too) ----------
export const MODES = {
  ffa: {
    id: 'ffa', name: 'Free-For-All', badge: 'FFA',
    desc: 'Classic deathmatch. Use your full loadout and switch weapons freely.',
    foot: 'First to 20 kills · Full loadout',
    target: 20, time: 300,
  },
  sniper: {
    id: 'sniper', name: 'Sniper Only', badge: '1 SHOT',
    desc: 'Rail-sniper only. Hold angles, use the high ground and make every shot count.',
    foot: 'First to 12 kills · Rail-sniper only',
    target: 12, time: 300,
  },
  gunrace: {
    id: 'gunrace', name: 'Gun Race', badge: 'UPGRADE',
    desc: 'Every kill upgrades your weapon: Pistol to AR to Shotgun to Sniper to Golden Gun.',
    foot: 'First to 10 kills · Auto upgrades',
    target: 10, time: 300,
  },
  thirst: {
    id: 'thirst', name: 'Thirst', badge: 'DRAIN',
    desc: 'Your health drains slowly all match. Each kill restores 30 HP.',
    foot: 'First to 15 kills · HP drains',
    target: 15, time: 300, drain: 2.2,
  },
  zerog: {
    id: 'zerog', name: 'Zero Gravity', badge: 'LOW-G',
    desc: 'Low gravity and high jumps. Bounce over cover and attack from above.',
    foot: 'First to 20 kills · Low gravity',
    target: 20, time: 300, gravity: -5.5, jump: 11.5,
  },
};

export const MODE_IDS = ['ffa', 'sniper', 'gunrace', 'thirst', 'zerog'];

const RACE = ['pistol', 'ar', 'shotgun', 'sniper', 'golden'];

const BASE_FOV = 78;
const EYE = 1.62;
const CROUCH_EYE = 1.05;
const RADIUS = 0.42;
const HEIGHT = 1.8;
const CROUCH_HEIGHT = 1.28;
const STEP = 0.5;
const GRAVITY = -24;
const JUMP = 8.2;
const BOT_COUNT = 7;
const BOT_RADIUS = 0.45;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Game {
  constructor(canvas, audio) {
    this.canvas = canvas;
    this.audio = audio || new AudioFX();
    this.dom = {};

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, 16 / 9, 0.05, 320);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    this.hemi = new THREE.HemisphereLight(0xdfe8ff, 0x1a1f28, 1.0);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 1.5);
    this.sun.position.set(26, 44, 18);
    this.scene.add(this.sun);

    this.viewGroup = new THREE.Group();
    this.viewGroup.visible = false;
    this.camera.add(this.viewGroup);

    this.muzzleLight = new THREE.PointLight(0xffc66b, 0, 10, 1.6);
    this.muzzleLight.position.set(0.25, -0.12, -0.75);
    this.camera.add(this.muzzleLight);

    this.flashLight = new THREE.PointLight(0xffb066, 0, 26, 1.4);
    this.flashLight.position.set(0, 2, 0);
    this.scene.add(this.flashLight);

    // shared raycasters
    this._rc = new THREE.Raycaster();
    this._rc.far = 400;

    // state
    this.state = 'menu';
    this.settings = {
      mode: 'ffa', map: 'complex', difficulty: 'veteran',
      primary: 'ar', secondary: 'pistol', skin: 'standard',
      name: 'PLAYER',
    };
    this.onStateChange = null;
    this.onEnd = null;
    this.onKill = null;

    this.world = null;
    this.bots = [];
    this.pickups = [];
    this.grenades = [];
    this.slots = { primary: null, secondary: null, special: null };
    this.curSlot = null;
    this.weapon = null;

    this.input = { keys: new Set(), fire: false, fireEdge: false, ads: false };
    this.adsT = 0;
    this.viewKick = 0;
    this.muzzleT = 0;
    this.recoilHeat = 0;
    this.hitmarkerT = 0;
    this.hitmarkerKill = false;
    this.hitmarkerHead = false;
    this.announceT = 0;
    this.hurtT = 0;
    this.stepT = 0;
    this.radarT = 0;
    this.time = 0;
    this.previewT = 0;
    this.timePlayed = 0;
    this.lastTime = 0;
    this._frameT = 0;
    this._frames = 0;
    this.fps = 60;
    this.ping = 18;
    this._pingT = 0;
    this.flashT = 0;

    // match stats
    this.kills = 0;
    this.deaths = 0;
    this.headshots = 0;
    this.score = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.matchTime = 300;
    this.raceTier = 0;

    this.player = {
      pos: new THREE.Vector3(0, 0, 0),
      vel: new THREE.Vector3(0, 0, 0),
      yaw: 0, pitch: 0, eye: EYE,
      onGround: true, crouching: false,
      hp: 100, maxHp: 100, medkits: 2, grenades: 2,
      alive: true, respawnTimer: 0, spawnProtect: 0,
    };

    // shared geometries / pools
    this.tracerPool = [];
    this.impactPool = [];
    this.grenadeGeo = new THREE.SphereGeometry(0.12, 12, 10);
    this.grenadeMat = new THREE.MeshStandardMaterial({ color: 0x2f3a2f, roughness: 0.5, metalness: 0.4, emissive: 0x3a1500, emissiveIntensity: 0.6 });
    this._v1 = new THREE.Vector3();
    this._v2 = new THREE.Vector3();
    this._v3 = new THREE.Vector3();

    this._cacheDom();
    this._bind();
    this._loop = this._loop.bind(this);

    this._resize();
    this.setPreview(this.settings.map);
    requestAnimationFrame((t) => {
      this.lastTime = t;
      this._loop(t);
    });
  }

  // ===================================================================
  // DOM / events
  // ===================================================================
  _cacheDom() {
    const ids = [
      'viewport', 'hud', 'hp-fill', 'hp-text', 'medkit', 'grenade', 'mode-label', 'arena-label',
      'score-text', 'timer-text', 'announce', 'perf', 'fps-text', 'ping-text', 'killfeed',
      'radar', 'radar-wrap', 'weapon-name', 'ammo-text', 'ammo-reserve', 'reload-wrap', 'reload-fill',
      'weapon-slots', 'crosshair', 'hitmarker', 'dmg-ring', 'hurt', 'scope',
    ];
    for (const id of ids) this.dom[id] = document.getElementById(id);
    this.dom.radarCtx = this.dom.radar ? this.dom.radar.getContext('2d') : null;
    this.dom.hpBox = this.dom['hp-fill'] ? this.dom['hp-fill'].closest('.hp') : null;
    this.dom.ammoBox = this.dom['ammo-text'] ? this.dom['ammo-text'].parentElement : null;
  }

  _bind() {
    window.addEventListener('resize', () => this._resize());
    if (typeof ResizeObserver !== 'undefined' && this.dom.viewport) {
      this._ro = new ResizeObserver(() => this._resize());
      this._ro.observe(this.dom.viewport);
    }

    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === this.canvas;
      if (locked) {
        if (this.state === 'armed' || this.state === 'paused') {
          this.audio.resume();
          this.setState('playing');
        }
      } else {
        this.input.keys.clear();
        this.input.fire = false;
        this.input.fireEdge = false;
        this.input.ads = false;
        if (this.state === 'playing') this.setState('paused');
      }
    });
    document.addEventListener('pointerlockerror', () => {
      if (this.state === 'armed' || this.state === 'paused') this.setState('paused');
    });

    document.addEventListener('keydown', (e) => this._onKeyDown(e));
    document.addEventListener('keyup', (e) => {
      this.input.keys.delete(e.code);
    });

    document.addEventListener('mousemove', (e) => this._onMouseMove(e));
    document.addEventListener('mousedown', (e) => this._onMouseDown(e));
    document.addEventListener('mouseup', (e) => this._onMouseUp(e));
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('contextmenu', (e) => {
      if (this.state === 'playing') e.preventDefault();
    });
    document.addEventListener('wheel', (e) => {
      if (this.state !== 'playing' || document.pointerLockElement !== this.canvas) return;
      e.preventDefault();
      this.switchSlot(e.deltaY > 0 ? 1 : -1);
    }, { passive: false });

    window.addEventListener('blur', () => {
      this.input.keys.clear();
      this.input.fire = false;
      this.input.ads = false;
      if (this.state === 'playing' && document.pointerLockElement === this.canvas) {
        document.exitPointerLock();
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'playing' && document.pointerLockElement === this.canvas) {
        document.exitPointerLock();
      }
    });
  }

  _resize() {
    const vp = this.dom.viewport || this.canvas.parentElement;
    if (!vp) return;
    const w = Math.max(1, vp.clientWidth);
    const h = Math.max(1, vp.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  _onKeyDown(e) {
    if (e.code === 'Tab') {
      if (this.state === 'playing') {
        e.preventDefault();
        this.pause();
        return;
      }
      if (this.state === 'paused') {
        e.preventDefault();
        this.resume();
        return;
      }
    }
    if (this.state !== 'playing') return;
    const p = this.player;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    this.input.keys.add(e.code);

    if (e.code === 'Digit1') this.equipSlot('primary');
    else if (e.code === 'Digit2') this.equipSlot('secondary');
    else if (e.code === 'Digit3') this.equipSlot('special');
    else if (e.code === 'KeyR') this.startReload();
    else if (e.code === 'KeyG') this.throwGrenade();
    else if (e.code === 'KeyH') this.useMedkit();
    else if (e.code === 'Escape') this.pause();
    if (p.alive && e.code === 'Space' && p.onGround) {
      // jump is applied in movement update; nothing else to do
    }
  }

  _onMouseMove(e) {
    if (this.state !== 'playing' || document.pointerLockElement !== this.canvas) return;
    const p = this.player;
    if (!p.alive) return;
    const mx = e.movementX || 0;
    const my = e.movementY || 0;
    let sens = 0.0022;
    if (this.weapon && this.adsT > 0.5) {
      const z = this.weapon.def.adsFov / BASE_FOV;
      sens *= 0.35 + 0.65 * z;
    }
    p.yaw -= mx * sens;
    p.pitch -= my * sens;
    p.pitch = clamp(p.pitch, -1.45, 1.45);
    if (p.yaw > Math.PI * 2) p.yaw -= Math.PI * 2;
    if (p.yaw < -Math.PI * 2) p.yaw += Math.PI * 2;
  }

  _onMouseDown(e) {
    if (this.state !== 'playing' || document.pointerLockElement !== this.canvas) return;
    if (e.button === 0) {
      this.input.fire = true;
      this.input.fireEdge = true;
    } else if (e.button === 2) {
      this.input.ads = true;
    }
  }

  _onMouseUp(e) {
    if (e.button === 0) this.input.fire = false;
    else if (e.button === 2) this.input.ads = false;
  }

  // ===================================================================
  // State machine
  // ===================================================================
  setState(s) {
    if (this.state === s) return;
    this.state = s;
    if (this.dom.viewport) this.dom.viewport.dataset.state = s;
    if (this.onStateChange) this.onStateChange(s);
  }

  requestLock() {
    try {
      const res = this.canvas.requestPointerLock();
      if (res && typeof res.catch === 'function') {
        res.catch(() => {
          if (this.state === 'armed') this.setState('paused');
        });
      }
    } catch (err) {
      if (this.state === 'armed') this.setState('paused');
    }
  }

  /** Start a fresh match from the menu. Must be called from a user gesture. */
  startMatch(settings) {
    if (settings) this.settings = { ...this.settings, ...settings };
    this.audio.init();
    this.audio.resume();
    this.setupMatch();
    this.setState('armed');
    this.requestLock();
  }

  restartMatch() {
    this.audio.init();
    this.audio.resume();
    this.setupMatch();
    this.setState('armed');
    this.requestLock();
  }

  pause() {
    if (this.state !== 'playing') return;
    this.setState('paused');
    this.input.keys.clear();
    this.input.fire = false;
    this.input.ads = false;
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  resume() {
    if (this.state !== 'paused' && this.state !== 'armed') return;
    this.audio.resume();
    this.requestLock();
  }

  quitToMenu() {
    if (document.pointerLockElement) document.exitPointerLock();
    this.cleanupMatch();
    this.setState('menu');
    this.setPreview(this.settings.map);
  }

  setPreview(mapId) {
    this.settings.map = MAP_IDS.includes(mapId) ? mapId : 'complex';
    if (this.state === 'menu') {
      this.loadMap(this.settings.map);
      this.viewGroup.visible = false;
      this.previewT = 0;
    }
  }

  endMatch() {
    if (this.state !== 'playing' && this.state !== 'paused' && this.state !== 'armed') return;
    this.setState('ended');
    this.input.keys.clear();
    this.input.fire = false;
    this.input.ads = false;
    if (document.pointerLockElement) document.exitPointerLock();
    const mode = MODES[this.settings.mode];
    const victory = this.kills >= mode.target;
    const accuracy = this.shotsFired ? Math.round((this.shotsHit / this.shotsFired) * 100) : 0;
    const result = {
      mode: mode.id,
      modeName: mode.name,
      map: this.settings.map,
      mapName: this.world ? this.world.def.name : this.settings.map,
      difficulty: this.settings.difficulty,
      score: this.score,
      kills: this.kills,
      deaths: this.deaths,
      headshots: this.headshots,
      accuracy,
      target: mode.target,
      time: Math.round(this.timePlayed),
      victory,
      points: Math.max(10, Math.round(this.score / 10) + (victory ? 25 : 0)),
    };
    if (this.onEnd) this.onEnd(result);
  }

  // ===================================================================
  // World / match setup
  // ===================================================================
  loadMap(mapId) {
    if (this.world) {
      this.world.dispose();
      this.world = null;
    }
    const def = MAP_DEFS[mapId] || MAP_DEFS.complex;
    this.world = buildWorld(def, this.scene);
    const l = def.light;
    this.hemi.color.setHex(l.hemi);
    this.hemi.groundColor.setHex(l.ground);
    this.hemi.intensity = l.hemiI;
    this.sun.color.setHex(l.sun);
    this.sun.intensity = l.sunI;
  }

  setupMatch() {
    const modeId = MODES[this.settings.mode] ? this.settings.mode : 'ffa';
    this.settings.mode = modeId;
    const mode = MODES[modeId];
    const def = MAP_DEFS[this.settings.map] || MAP_DEFS.complex;
    const diff = DIFFICULTIES[this.settings.difficulty] || DIFFICULTIES.veteran;
    this.settings.difficulty = diff.id;

    this.cleanupMatch();
    this.loadMap(def.id);

    // stats
    this.kills = 0;
    this.deaths = 0;
    this.headshots = 0;
    this.score = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.matchTime = mode.time;
    this.timePlayed = 0;
    this.raceTier = 0;
    this.time = 0;
    this.adsT = 0;
    this.viewKick = 0;
    this.muzzleT = 0;
    this.hitmarkerT = 0;
    this.announceT = 0;
    this.hurtT = 0;
    this.flashT = 0;
    this.flashLight.intensity = 0;
    this.muzzleLight.intensity = 0;
    this.audio.setMuted(this.audio.muted); // keep gain in sync

    // player
    const p = this.player;
    p.hp = p.maxHp;
    p.medkits = 2;
    p.grenades = 2;
    p.alive = true;
    p.respawnTimer = 0;
    p.spawnProtect = 1.2;
    p.vel.set(0, 0, 0);
    p.crouching = false;
    p.eye = EYE;
    p.onGround = true;
    p.pitch = 0;
    const sp = def.spawns[0] || { x: 0, z: 0 };
    p.pos.set(sp.x, 0, sp.z);
    p.yaw = Math.atan2(-p.pos.x, -p.pos.z) + Math.PI; // face arena center
    this._faceCenter();

    // weapons by mode
    if (modeId === 'sniper') {
      this.addSlot('primary', 'sniper');
      this.equipSlot('primary', true);
    } else if (modeId === 'gunrace') {
      this.addSlot('primary', RACE[0]);
      this.equipSlot('primary', true);
    } else {
      this.addSlot('primary', WEAPONS[this.settings.primary] ? this.settings.primary : 'ar');
      this.addSlot('secondary', this.settings.secondary === 'pistol' ? 'pistol' : 'pistol');
      this.equipSlot('primary', true);
    }

    // bots
    const names = [...BOT_NAMES].sort(() => Math.random() - 0.5);
    for (let i = 0; i < BOT_COUNT; i++) {
      const bot = new Bot(i, names[i % names.length], diff, this.scene);
      bot.sniper = modeId === 'sniper';
      const spawn = this.pickBotSpawn();
      bot.spawn(spawn);
      bot.yaw = Math.atan2(p.pos.x - spawn.x, p.pos.z - spawn.z);
      this.bots.push(bot);
    }

    // pickups
    for (const pk of def.pickups) {
      this.pickups.push(this._makePickup(pk.type, pk.x, pk.y || 0, pk.z));
    }
    if (this._goldenAllowed() && def.golden) {
      this.pickups.push(this._makePickup('golden', def.golden.x, def.golden.y || 0, def.golden.z));
    }

    // HUD labels
    if (this.dom['mode-label']) this.dom['mode-label'].textContent = mode.name;
    if (this.dom['arena-label']) this.dom['arena-label'].textContent = def.name;
    if (this.dom['killfeed']) this.dom['killfeed'].innerHTML = '';
    if (this.dom['dmg-ring']) this.dom['dmg-ring'].innerHTML = '';
    this._refreshSlotHud();
    this._syncCamera();
    this.updateViewModel(0.016, true);
    this.updateHud(0.016);
  }

  _faceCenter() {
    const p = this.player;
    const dx = 0 - p.pos.x;
    const dz = 0 - p.pos.z;
    p.yaw = Math.atan2(-dx, -dz);
  }

  _goldenAllowed() {
    return ['ffa', 'thirst', 'zerog'].includes(this.settings.mode);
  }

  cleanupMatch() {
    for (const b of this.bots) b.dispose();
    this.bots = [];
    for (const pk of this.pickups) {
      this.scene.remove(pk.mesh);
      pk.mesh.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose();
          if (o.material && o.material.dispose) o.material.dispose();
        }
      });
    }
    this.pickups = [];
    for (const g of this.grenades) {
      this.scene.remove(g.mesh);
    }
    this.grenades = [];
    this._clearSlots();
    this.audio.setMuted(this.audio.muted);
  }

  pickBotSpawn() {
    const def = MAP_DEFS[this.settings.map] || MAP_DEFS.complex;
    let best = def.spawns[0];
    let bestD = -1;
    for (const s of def.spawns) {
      let minD = Infinity;
      const p = this.player.pos;
      minD = Math.min(minD, Math.hypot(s.x - p.x, s.z - p.z));
      for (const b of this.bots) {
        if (!b.dead) minD = Math.min(minD, Math.hypot(s.x - b.pos.x, s.z - b.pos.z));
      }
      const score = Math.min(minD, 22) + Math.random() * 4;
      if (score > bestD) { bestD = score; best = s; }
    }
    return new THREE.Vector3(best.x, 0, best.z);
  }

  pickPlayerSpawn() {
    const def = MAP_DEFS[this.settings.map] || MAP_DEFS.complex;
    let best = def.spawns[0];
    let bestD = -1;
    for (const s of def.spawns) {
      let minD = Infinity;
      for (const b of this.bots) {
        if (!b.dead) minD = Math.min(minD, Math.hypot(s.x - b.pos.x, s.z - b.pos.z));
      }
      if (minD === Infinity) minD = 20;
      const score = Math.min(minD, 20) + Math.random() * 5;
      if (score > bestD) { bestD = score; best = s; }
    }
    return new THREE.Vector3(best.x, 0, best.z);
  }

  respawnPlayer() {
    const p = this.player;
    const s = this.pickPlayerSpawn();
    p.pos.set(s.x, 0, s.z);
    p.vel.set(0, 0, 0);
    p.hp = p.maxHp;
    p.medkits = 2;
    p.grenades = 2;
    p.alive = true;
    p.respawnTimer = 0;
    p.spawnProtect = 1.2;
    p.onGround = true;
    p.crouching = false;
    p.pitch = 0;
    this._faceCenter();
    for (const k of Object.keys(this.slots)) {
      const w = this.slots[k];
      if (!w) continue;
      w.mag = w.def.mag;
      w.reserve = w.def.reserveStart;
      w.reloadT = 0;
      w.cooldown = 0;
    }
    if (this.curSlot !== 'special') this.equipSlot('primary', true);
  }

  // ===================================================================
  // Weapons & slots
  // ===================================================================
  _slotOf(id) {
    const def = WEAPONS[id];
    if (!def) return 'primary';
    if (this.settings.mode === 'gunrace') return 'primary';
    if (def.slot === 'secondary' && this.settings.mode === 'sniper') return 'primary';
    return def.slot;
  }

  addSlot(slot, id) {
    const def = WEAPONS[id];
    if (!def) return null;
    if (this.slots[slot]) this._removeSlot(slot);
    const vm = buildViewModel(id, this.settings.skin);
    vm.group.position.set(def.hipPos[0], def.hipPos[1], def.hipPos[2]);
    vm.group.visible = false;
    const flashMat = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.95, depthTest: false });
    const flash = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), flashMat);
    flash.position.copy(vm.muzzle);
    flash.visible = false;
    flash.renderOrder = 5;
    vm.group.add(flash);
    this.viewGroup.add(vm.group);
    const w = {
      slot, id, def, vm, flash, flashMat,
      mag: def.mag, reserve: def.reserveStart,
      reloadT: 0, reloadDur: def.reload, cooldown: 0,
    };
    this.slots[slot] = w;
    return w;
  }

  _removeSlot(slot) {
    const w = this.slots[slot];
    if (!w) return;
    if (this.curSlot === slot) {
      this.curSlot = null;
      this.weapon = null;
    }
    this.viewGroup.remove(w.vm.group);
    w.vm.group.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose();
        if (o.material && o.material.dispose) o.material.dispose();
      }
    });
    this.slots[slot] = null;
    this._refreshSlotHud();
  }

  replaceSlot(slot, id) {
    const wasCur = this.curSlot === slot;
    if (this.slots[slot]) this._removeSlot(slot);
    this.addSlot(slot, id);
    if (wasCur) {
      this.curSlot = null;
      this.equipSlot(slot, true);
    }
    this._refreshSlotHud();
  }

  _clearSlots() {
    for (const k of Object.keys(this.slots)) {
      const w = this.slots[k];
      if (!w) continue;
      this.viewGroup.remove(w.vm.group);
      w.vm.group.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose();
          if (o.material && o.material.dispose) o.material.dispose();
        }
      });
      this.slots[k] = null;
    }
    this.curSlot = null;
    this.weapon = null;
  }

  equipSlot(slot, silent = false) {
    const w = this.slots[slot];
    if (!w) return;
    if (this.curSlot === slot) return;
    if (this.slots[this.curSlot] && this.slots[this.curSlot].vm) {
      this.slots[this.curSlot].vm.group.visible = false;
      this.slots[this.curSlot].reloadT = 0;
    }
    this.curSlot = slot;
    this.weapon = w;
    w.vm.group.visible = true;
    w.cooldown = Math.max(w.cooldown, 0.16);
    this.viewKick = Math.max(this.viewKick, 0.35);
    if (!silent) this.audio.switchWeapon();
    this._refreshSlotHud();
  }

  switchSlot(dir) {
    const order = ['primary', 'secondary', 'special'].filter((s) => this.slots[s]);
    if (order.length < 2) return;
    const idx = order.indexOf(this.curSlot);
    const next = order[(idx + dir + order.length) % order.length];
    this.equipSlot(next);
  }

  startReload() {
    const w = this.weapon;
    if (!w) return;
    if (w.reloadT > 0) return;
    const def = w.def;
    if (w.mag >= def.mag) return;
    // golden gun has no reserve except in Gun Race final tier
    if (w.reserve <= 0 && !(this.settings.mode === 'gunrace' && def.id === 'golden')) return;
    w.reloadT = def.reload;
    w.reloadDur = def.reload;
    this.audio.reload();
  }

  tryFire() {
    if (this.state !== 'playing') return;
    const p = this.player;
    if (!p.alive) return;
    const w = this.weapon;
    if (!w) return;
    const def = w.def;
    if (w.cooldown > 0 || w.reloadT > 0) return;
    if (w.mag <= 0) {
      if (w.reserve > 0 || (this.settings.mode === 'gunrace' && def.id === 'golden')) this.startReload();
      else { this.audio.empty(); w.cooldown = 0.25; }
      return;
    }

    w.mag--;
    w.cooldown = 60 / def.rpm;
    this.shotsFired++;
    this.audio.shot(def.sound, 1);
    this.muzzleT = 0.055;
    this.muzzleLight.intensity = 2.8;
    if (w.flash) {
      w.flash.visible = true;
      w.flash.rotation.z = Math.random() * Math.PI;
      w.flash.scale.setScalar(0.8 + Math.random() * 0.6);
    }
    if (w.def.sound === 'sniper' || w.def.sound === 'shotgun' || w.def.sound === 'golden') {
      this.viewKick = Math.min(1.4, this.viewKick + 1);
    } else {
      this.viewKick = Math.min(1.4, this.viewKick + 0.55);
    }

    // camera basis
    this.camera.updateMatrixWorld(true);
    const origin = this._v1.setFromMatrixPosition(this.camera.matrixWorld).clone();
    const fwd = new THREE.Vector3();
    this.camera.getWorldDirection(fwd);
    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0).normalize();
    const up = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 1).normalize();

    const spread = this.adsT > 0.5 ? def.adsSpread : def.spread;
    const muzzleWorld = new THREE.Vector3();
    if (w.vm && w.vm.group.parent) {
      w.vm.group.updateWorldMatrix(true, false);
      muzzleWorld.copy(w.vm.muzzle).applyMatrix4(w.vm.group.matrixWorld);
    } else {
      muzzleWorld.copy(origin);
    }

    let hitAny = false;
    let killedAny = false;
    let headHit = false;

    for (let i = 0; i < def.pellets; i++) {
      const dir = fwd.clone()
        .addScaledVector(right, (Math.random() * 2 - 1) * spread)
        .addScaledVector(up, (Math.random() * 2 - 1) * spread)
        .normalize();
      const res = this.raycastShot(origin, dir, def.range);
      if (res.bot) {
        const isHead = res.part === 'head';
        const dmg = def.damage * (isHead ? def.headMult : 1);
        const died = res.bot.takeDamage(dmg, p.pos);
        hitAny = true;
        if (isHead) headHit = true;
        if (died) {
          killedAny = true;
          this.onBotKilled(res.bot, isHead, def);
        }
        this.spawnImpact(res.point, isHead ? 0xffd257 : 0xff6b6b);
      } else if (res.hit) {
        this.spawnImpact(res.point, 0xbfd4e6);
      }
      if (i === 0 && def.pellets === 1) {
        this.tracer(muzzleWorld, res.point, def.gold ? 0xffd257 : 0xffe0a0, def.sound === 'sniper' ? 0.1 : 0.05);
      }
    }

    if (hitAny) {
      this.shotsHit++;
      this.hitmarkerT = killedAny ? 0.3 : 0.2;
      this.hitmarkerKill = killedAny;
      this.hitmarkerHead = headHit;
      if (killedAny) this.audio.kill();
      else this.audio.hit(headHit);
    }

    // recoil
    const rec = def.recoil * (this.adsT > 0.5 ? 0.75 : 1);
    this._recoilPitch = (this._recoilPitch || 0) + rec * (0.85 + Math.random() * 0.35);
    this._recoilYaw = (this._recoilYaw || 0) + (Math.random() - 0.5) * rec * 0.7;

    // auto switch / top-up for golden
    if (w.def.id === 'golden' && w.mag <= 0) {
      if (this.settings.mode === 'gunrace') {
        w.mag = def.mag;
      } else if (w.slot === 'special') {
        // keep the slot until the player switches, but auto switch now
        const old = w;
        this.curSlot = null;
        this.weapon = null;
        old.vm.group.visible = false;
        this._removeSlot('special');
        this.equipSlot('primary', true);
        this.setAnnounce('GOLDEN GUN SPENT', 'Back to your primary');
      }
    }
  }

  useMedkit() {
    const p = this.player;
    if (!p.alive || p.medkits <= 0 || p.hp >= p.maxHp) return;
    p.medkits--;
    p.hp = Math.min(p.maxHp, p.hp + 50);
    this.audio.heal();
    this.addFeed('<b>MEDKIT</b> +50 HP');
  }

  throwGrenade() {
    const p = this.player;
    if (!p.alive || p.grenades <= 0) return;
    p.grenades--;
    const mesh = new THREE.Mesh(this.grenadeGeo, this.grenadeMat);
    const fwd = new THREE.Vector3();
    this.camera.getWorldDirection(fwd);
    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0);
    const start = new THREE.Vector3().copy(this.camera.position)
      .addScaledVector(fwd, 0.45)
      .addScaledVector(right, 0.22);
    start.y -= 0.12;
    mesh.position.copy(start);
    this.scene.add(mesh);
    const vel = fwd.clone().multiplyScalar(15.5);
    vel.y += 3.6;
    vel.x += p.vel.x * 0.5;
    vel.z += p.vel.z * 0.5;
    this.grenades.push({ mesh, vel, fuse: 1.65, bounces: 0 });
    this.audio.throwG();
    this.addFeed('<b>FRAG</b> thrown');
  }

  // ===================================================================
  // Combat helpers
  // ===================================================================
  collidesAt(x, y, z, r, h) {
    const cols = this.world.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (x + r > c.min.x && x - r < c.max.x && z + r > c.min.z && z - r < c.max.z && y + h > c.min.y + 0.05 && y < c.max.y - 0.05) return c;
    }
    return null;
  }

  _stepTop(toX, fromY, toZ, r, h) {
    const cols = this.world.colliders;
    let best = null;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (toX + r > c.min.x && toX - r < c.max.x && toZ + r > c.min.z && toZ - r < c.max.z) {
        const top = c.max.y;
        if (top > fromY + 0.02 && top <= fromY + STEP + 0.001 && top < fromY + h) {
          if (best === null || top > best) {
            if (!this.collidesAt(toX, top + 0.02, toZ, r, h)) best = top;
          }
        }
      }
    }
    return best;
  }

  movePlayer(dt) {
    const p = this.player;
    const r = RADIUS;
    const h = p.crouching ? CROUCH_HEIGHT : HEIGHT;
    const cols = this.world.colliders;
    const wasGround = p.onGround;

    // X axis
    const nx = p.pos.x + p.vel.x * dt;
    if (!this.collidesAt(nx, p.pos.y, p.pos.z, r, h)) {
      p.pos.x = nx;
    } else {
      const top = this._stepTop(nx, p.pos.y, p.pos.z, r, h);
      if (top !== null) { p.pos.x = nx; p.pos.y = top; }
      else p.vel.x = 0;
    }
    // Z axis
    const nz = p.pos.z + p.vel.z * dt;
    if (!this.collidesAt(p.pos.x, p.pos.y, nz, r, h)) {
      p.pos.z = nz;
    } else {
      const top = this._stepTop(p.pos.x, p.pos.y, nz, r, h);
      if (top !== null) { p.pos.z = nz; p.pos.y = top; }
      else p.vel.z = 0;
    }
    // Y axis
    const prevY = p.pos.y;
    p.pos.y += p.vel.y * dt;
    if (p.vel.y > 0) {
      let ceiling = Infinity;
      for (const c of cols) {
        if (p.pos.x + r > c.min.x && p.pos.x - r < c.max.x && p.pos.z + r > c.min.z && p.pos.z - r < c.max.z) {
          if (p.pos.y + h > c.min.y && prevY + h <= c.min.y + 0.06) ceiling = Math.min(ceiling, c.min.y);
        }
      }
      if (ceiling !== Infinity) {
        p.pos.y = ceiling - h - 0.002;
        p.vel.y = 0;
      }
      p.onGround = false;
    } else {
      let land = null;
      if (p.pos.y <= 0) land = 0;
      for (const c of cols) {
        if (p.pos.x + r > c.min.x && p.pos.x - r < c.max.x && p.pos.z + r > c.min.z && p.pos.z - r < c.max.z) {
          const top = c.max.y;
          if (top <= prevY + 0.03 && top >= p.pos.y - 0.002) {
            if (land === null || top > land) land = top;
          }
        }
      }
      if (land !== null) {
        p.pos.y = land;
        p.vel.y = 0;
        p.onGround = true;
      } else {
        p.onGround = false;
      }
    }

    // keep inside the arena bounds as a safety net
    p.pos.x = clamp(p.pos.x, -29.4, 29.4);
    p.pos.z = clamp(p.pos.z, -29.4, 29.4);

    if (!wasGround && p.onGround) {
      this.audio.land();
    }
  }

  collidesBot(x, z) {
    const r = BOT_RADIUS;
    const cols = this.world.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (c.max.y <= 0.5 || c.min.y >= 1.7) continue;
      if (x + r > c.min.x && x - r < c.max.x && z + r > c.min.z && z - r < c.max.z) return c;
    }
    return null;
  }

  moveBot(bot, dx, dz) {
    const startX = bot.pos.x;
    const startZ = bot.pos.z;
    const nx = bot.pos.x + dx;
    if (!this.collidesBot(nx, bot.pos.z)) bot.pos.x = nx;
    const nz = bot.pos.z + dz;
    if (!this.collidesBot(bot.pos.x, nz)) bot.pos.z = nz;
    bot.pos.x = clamp(bot.pos.x, -29.2, 29.2);
    bot.pos.z = clamp(bot.pos.z, -29.2, 29.2);
    const moved = Math.hypot(bot.pos.x - startX, bot.pos.z - startZ);
    return moved > Math.hypot(dx, dz) * 0.25;
  }

  hasLOS(from, to) {
    this._v2.subVectors(to, from);
    const dist = this._v2.length();
    if (dist < 0.01) return true;
    this._v2.multiplyScalar(1 / dist);
    this._rc.set(from, this._v2);
    this._rc.far = dist;
    const hits = this._rc.intersectObjects(this.world.meshes, false);
    this._rc.far = 400;
    return hits.length === 0;
  }

  raycastWorld(origin, dir, maxDist) {
    this._rc.set(origin, dir);
    this._rc.far = maxDist;
    const hits = this._rc.intersectObjects(this.world.meshes, false);
    this._rc.far = 400;
    return hits.length ? hits[0].distance : maxDist;
  }

  raycastShot(origin, dir, range) {
    this._rc.set(origin, dir);
    this._rc.far = range;
    const wHits = this._rc.intersectObjects(this.world.meshes, false);
    const worldHit = wHits.length ? wHits[0] : null;

    const botGroups = [];
    for (const b of this.bots) if (!b.dead) botGroups.push(b.mesh);
    const bHits = botGroups.length ? this._rc.intersectObjects(botGroups, true) : [];
    this._rc.far = 400;

    let botHit = null;
    for (const h of bHits) {
      const id = h.object.userData.botId;
      if (id === undefined) continue;
      botHit = h;
      break;
    }

    if (botHit && (!worldHit || botHit.distance < worldHit.distance)) {
      const bot = this.bots[botHit.object.userData.botId];
      if (bot && !bot.dead) {
        return {
          bot,
          part: botHit.object.userData.part || 'body',
          point: botHit.point.clone(),
          dist: botHit.distance,
          hit: true,
        };
      }
    }
    if (worldHit) {
      return { bot: null, hit: true, point: worldHit.point.clone(), dist: worldHit.distance, part: null };
    }
    return {
      bot: null, hit: false, part: null, dist: range,
      point: origin.clone().addScaledVector(dir, range),
    };
  }

  findCover(botPos, threatPos) {
    const nav = this.world.nav;
    const threatEye = new THREE.Vector3(threatPos.x, 1.45, threatPos.z);
    let best = null;
    let bestD = Infinity;
    const eye = new THREE.Vector3();
    for (let k = 0; k < 34; k++) {
      const ix = Math.floor(Math.random() * nav.size);
      const iz = Math.floor(Math.random() * nav.size);
      if (!nav.isWalk(ix, iz)) continue;
      const c = nav.center(ix, iz);
      const d = Math.hypot(c.x - botPos.x, c.z - botPos.z);
      if (d < 2.5 || d > 16 || d >= bestD) continue;
      eye.set(c.x, 1.45, c.z);
      if (this.hasLOS(eye, threatEye)) continue;
      const path = nav.findPath(botPos, c);
      if (!path || path.length === 0) continue;
      bestD = d;
      best = new THREE.Vector3(c.x, 0, c.z);
    }
    return best;
  }

  damagePlayer(amount, fromPos, attackerName) {
    if (this.state !== 'playing') return;
    const p = this.player;
    if (!p.alive || p.spawnProtect > 0) return;
    p.hp -= amount;
    this.hurtT = Math.max(this.hurtT, 0.4);
    if (fromPos) this.showDamageArc(fromPos);
    this.audio.hurt();
    if (p.hp <= 0) {
      p.hp = 0;
      this.killPlayer(attackerName || 'Enemy');
    }
  }

  killPlayer(by) {
    const p = this.player;
    if (!p.alive) return;
    p.alive = false;
    p.respawnTimer = 3;
    p.crouching = false;
    this.deaths++;
    this.audio.death();
    this.addFeed(`<b class="bad">${escapeHtml(by || 'Thirst')}</b> ▸ YOU`, true);
    this.setAnnounce('YOU ARE DOWN', `Respawning in 3…`);
  }

  onBotKilled(bot, headshot, def) {
    this.kills++;
    if (headshot) this.headshots++;
    this.score += 100 + (headshot ? 50 : 0);
    const tag = headshot ? 'HEADSHOT' : (def && def.short ? def.short : '');
    this.addFeed(`<b>YOU</b> ▸ ${escapeHtml(bot.name)}${tag ? `<span class="tag">${tag}</span>` : ''}`);
    if (headshot) this.setAnnounce('HEADSHOT', `${bot.name} down · +150`);
    if (this.settings.mode === 'thirst') {
      const p = this.player;
      if (p.alive) p.hp = Math.min(p.maxHp, p.hp + 30);
    }
    if (this.settings.mode === 'gunrace') this._upgradeRace();
  }

  _upgradeRace() {
    if (this.raceTier >= RACE.length - 1) return;
    this.raceTier++;
    const newId = RACE[this.raceTier];
    this.replaceSlot('primary', newId);
    this.equipSlot('primary', true);
    this.setAnnounce('WEAPON UPGRADED', WEAPONS[newId].name);
    this.audio.announce();
  }

  showDamageArc(fromPos) {
    if (!this.dom['dmg-ring']) return;
    const p = this.player;
    const dx = fromPos.x - p.pos.x;
    const dz = fromPos.z - p.pos.z;
    const fx = -Math.sin(p.yaw);
    const fz = -Math.cos(p.yaw);
    const rx = Math.cos(p.yaw);
    const rz = -Math.sin(p.yaw);
    const ang = Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz);
    const el = document.createElement('div');
    el.className = 'dmg-arc';
    el.style.transform = `rotate(${ang}deg)`;
    this.dom['dmg-ring'].appendChild(el);
    setTimeout(() => el.remove(), 960);
  }

  // ===================================================================
  // Tracers / impacts / pickups / grenades
  // ===================================================================
  tracer(from, to, color = 0xffe0a0, dur = 0.05) {
    const d = this._v3.subVectors(to, from);
    const len = d.length();
    if (len < 0.05) return;
    let tr = this.tracerPool.find((t) => !t.active);
    if (!tr) {
      if (this.tracerPool.length >= 56) {
        tr = this.tracerPool.reduce((a, b) => (a.t < b.t ? a : b));
      } else {
        const mat = new THREE.MeshBasicMaterial({
          color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
        });
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
        mesh.visible = false;
        mesh.frustumCulled = false;
        this.scene.add(mesh);
        tr = { mesh, mat, active: false, t: 0, dur };
        this.tracerPool.push(tr);
      }
    }
    tr.active = true;
    tr.t = dur;
    tr.dur = dur;
    tr.mat.color.setHex(color);
    tr.mat.opacity = 0.85;
    tr.mesh.visible = true;
    tr.mesh.position.copy(from).addScaledVector(d, 0.5);
    tr.mesh.lookAt(to);
    tr.mesh.scale.set(0.022, 0.022, len);
  }

  spawnImpact(point, color = 0xffe0a0) {
    let im = this.impactPool.find((i) => !i.active);
    if (!im) {
      if (this.impactPool.length >= 28) {
        im = this.impactPool.reduce((a, b) => (a.t < b.t ? a : b));
      } else {
        const mat = new THREE.MeshBasicMaterial({
          color, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
        });
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), mat);
        mesh.visible = false;
        mesh.frustumCulled = false;
        this.scene.add(mesh);
        im = { mesh, mat, active: false, t: 0, dur: 0.16 };
        this.impactPool.push(im);
      }
    }
    im.active = true;
    im.t = im.dur;
    im.mat.color.setHex(color);
    im.mat.opacity = 1;
    im.mesh.visible = true;
    im.mesh.position.copy(point);
    im.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    im.mesh.scale.setScalar(1.4);
  }

  _makePickup(type, x, y, z, startTimer = 0) {
    const g = new THREE.Group();
    if (type === 'health') {
      const m = new THREE.MeshStandardMaterial({ color: 0x2bd66b, emissive: 0x1c9a48, emissiveIntensity: 0.9, roughness: 0.4 });
      const m2 = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.3 });
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), m);
      b.rotation.set(0.3, 0.5, 0.2);
      g.add(b);
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.11, 0.12), m2);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 0.12), m2);
      g.add(c1, c2);
    } else if (type === 'ammo') {
      const m = new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xa0681a, emissiveIntensity: 0.8, roughness: 0.45 });
      const m2 = new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.6, metalness: 0.5 });
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.28, 0.3), m);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.32), m2);
      lid.position.y = 0.17;
      g.add(b, lid);
    } else {
      const m = new THREE.MeshStandardMaterial({ color: 0xffc63a, emissive: 0x9a6a00, emissiveIntensity: 0.85, roughness: 0.25, metalness: 0.9 });
      const m2 = new THREE.MeshStandardMaterial({ color: 0x6e5a22, roughness: 0.5, metalness: 0.6 });
      const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.11, 0.42), m);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.18, 0.09), m2);
      grip.position.set(0, -0.12, 0.08);
      grip.rotation.x = 0.2;
      g.add(barrel, grip);
    }
    g.position.set(x, y + 0.75, z);
    g.traverse((o) => { if (o.isMesh) o.frustumCulled = true; });
    this.scene.add(g);
    return { type, x, y, z, baseY: y, mesh: g, timer: startTimer, respawn: type === 'golden' ? 45 : 18, radius: type === 'golden' ? 1.5 : 1.35 };
  }

  _updatePickups(dt) {
    const p = this.player;
    for (const pk of this.pickups) {
      if (pk.timer > 0) {
        pk.timer -= dt;
        pk.mesh.visible = false;
        if (pk.timer <= 0) pk.mesh.visible = true;
        continue;
      }
      pk.mesh.visible = true;
      pk.mesh.rotation.y += dt * (pk.type === 'golden' ? 2.2 : 1.4);
      pk.mesh.position.y = pk.baseY + 0.78 + Math.sin(this.time * 2 + pk.x + pk.z) * 0.08;

      if (!p.alive) continue;
      const dx = p.pos.x - pk.x;
      const dz = p.pos.z - pk.z;
      const dy = (p.pos.y + 1.0) - (pk.baseY + 0.78);
      if (dx * dx + dz * dz > pk.radius * pk.radius || Math.abs(dy) > 1.7) continue;

      if (pk.type === 'health') {
        if (p.hp >= p.maxHp) continue;
        p.hp = Math.min(p.maxHp, p.hp + 40);
        pk.timer = pk.respawn;
        this.audio.pickup();
        this.addFeed('<b>PICKUP</b> Health +40');
      } else if (pk.type === 'ammo') {
        let need = false;
        for (const k of Object.keys(this.slots)) {
          const w = this.slots[k];
          if (!w || w.def.id === 'golden') continue;
          if (w.reserve < w.def.reserveMax) need = true;
        }
        if (!need) continue;
        for (const k of Object.keys(this.slots)) {
          const w = this.slots[k];
          if (!w || w.def.id === 'golden') continue;
          w.reserve = w.def.reserveMax;
        }
        pk.timer = pk.respawn;
        this.audio.pickup();
        this.addFeed('<b>PICKUP</b> Ammo resupply');
      } else if (pk.type === 'golden') {
        if (this.slots.special) continue;
        this.addSlot('special', 'golden');
        this.equipSlot('special');
        pk.timer = pk.respawn;
        this.audio.pickup();
        this.audio.announce();
        this.setAnnounce('GOLDEN GUN', 'One shot. One kill.');
      }
    }
  }

  _updateGrenades(dt) {
    const p = this.player;
    const mode = MODES[this.settings.mode];
    const grav = mode.gravity ?? GRAVITY;
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i];
      g.fuse -= dt;
      g.vel.y += grav * dt;
      g.mesh.position.addScaledVector(g.vel, dt);
      const pos = g.mesh.position;

      // ground bounce
      if (pos.y < 0.14) {
        pos.y = 0.14;
        if (g.vel.y < -1.2) {
          g.vel.y *= -0.35;
          g.vel.x *= 0.55;
          g.vel.z *= 0.55;
          g.bounces++;
          if (g.bounces <= 2) this.audio.bounce();
        } else {
          g.vel.y = 0;
          g.vel.x *= 0.8;
          g.vel.z *= 0.8;
        }
      }
      // simple box collision: reflect off walls
      if (this.collidesAt(pos.x, pos.y - 0.12, pos.z, 0.12, 0.3)) {
        if (this.collidesAt(pos.x - g.vel.x * dt, pos.y - 0.12, pos.z, 0.12, 0.3)) g.vel.x *= -0.4;
        else g.vel.z *= -0.4;
        g.mesh.position.x -= g.vel.x * dt;
        g.mesh.position.z -= g.vel.z * dt;
      }
      g.mesh.rotation.x += dt * 6;
      g.mesh.rotation.z += dt * 4;

      if (g.fuse <= 0) {
        this._explode(pos.clone());
        this.scene.remove(g.mesh);
        this.grenades.splice(i, 1);
      }
    }
  }

  _explode(pos) {
    const RAD = 6;
    const distP = Math.hypot(this.player.pos.x - pos.x, this.player.pos.y + 1 - pos.y, this.player.pos.z - pos.z);
    this.audio.explosion(distP);
    this.flashLight.position.copy(pos);
    this.flashLight.intensity = 9;
    this.flashT = 0.25;
    this.spawnImpact(pos, 0xffb066);

    for (const bot of this.bots) {
      if (bot.dead) continue;
      const d = Math.hypot(bot.pos.x - pos.x, 1.0 - pos.y, bot.pos.z - pos.z);
      if (d > RAD) continue;
      const dmg = 135 * (1 - d / RAD);
      const died = bot.takeDamage(dmg, pos);
      if (died) this.onBotKilled(bot, false, { short: 'FRAG' });
    }
    if (this.player.alive) {
      const d = Math.hypot(this.player.pos.x - pos.x, this.player.pos.y + 1 - pos.y, this.player.pos.z - pos.z);
      if (d < 5.2) {
        const dmg = 60 * (1 - d / 5.2);
        const before = this.player.spawnProtect;
        this.player.spawnProtect = 0;
        this.damagePlayer(dmg, pos, 'Frag');
        this.player.spawnProtect = before;
      }
    }
  }

  _updateEffects(dt) {
    for (const tr of this.tracerPool) {
      if (!tr.active) continue;
      tr.t -= dt;
      if (tr.t <= 0) { tr.active = false; tr.mesh.visible = false; }
      else tr.mat.opacity = 0.85 * (tr.t / tr.dur);
    }
    for (const im of this.impactPool) {
      if (!im.active) continue;
      im.t -= dt;
      if (im.t <= 0) { im.active = false; im.mesh.visible = false; }
      else {
        const k = im.t / im.dur;
        im.mat.opacity = k;
        im.mesh.scale.setScalar(0.3 + k * 1.3);
      }
    }
    if (this.flashT > 0) {
      this.flashT -= dt;
      this.flashLight.intensity = Math.max(0, 9 * (this.flashT / 0.25));
    } else if (this.flashLight.intensity !== 0) {
      this.flashLight.intensity = 0;
    }

    if (this.muzzleT > 0) {
      this.muzzleT -= dt;
      if (this.muzzleT <= 0) {
        if (this.weapon && this.weapon.flash) this.weapon.flash.visible = false;
      }
    }
    if (this.muzzleLight.intensity > 0) {
      this.muzzleLight.intensity = Math.max(0, this.muzzleLight.intensity - dt * 46);
    }
  }

  // ===================================================================
  // Per-frame updates
  // ===================================================================
  _loop(now) {
    requestAnimationFrame(this._loop);
    let dt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (!isFinite(dt) || dt <= 0) dt = 0.016;
    dt = Math.min(dt, 0.05);

    // FPS / simulated ping
    this._frames++;
    this._frameT += dt;
    if (this._frameT >= 0.5) {
      this.fps = Math.round(this._frames / this._frameT);
      this._frames = 0;
      this._frameT = 0;
    }
    this._pingT -= dt;
    if (this._pingT <= 0) {
      this._pingT = 1.2;
      this.ping = 12 + Math.round(Math.random() * 26);
    }

    if (this.state === 'playing') {
      this.update(dt);
    } else if (this.state === 'menu') {
      this.updatePreview(dt);
    } else if (this.state === 'paused' || this.state === 'armed') {
      this.updateViewModel(dt, true);
    }
    this.renderer.render(this.scene, this.camera);
  }

  updatePreview(dt) {
    this.previewT += dt;
    const a = this.previewT * 0.07;
    this.camera.position.set(Math.cos(a) * 26, 10.5, Math.sin(a) * 26);
    this.camera.lookAt(0, 2.2, 0);
    if (Math.abs(this.camera.fov - 60) > 0.01) {
      this.camera.fov = 60;
      this.camera.updateProjectionMatrix();
    }
    this.viewGroup.visible = false;
    if (this.dom.scope) this.dom.scope.classList.remove('show');
  }

  update(dt) {
    this.time += dt;
    this.timePlayed += dt;
    const p = this.player;
    const mode = MODES[this.settings.mode];

    if (p.spawnProtect > 0) p.spawnProtect -= dt;

    // ---- player ----
    if (p.alive) {
      this._updatePlayerMovement(dt, mode);
    } else {
      p.respawnTimer -= dt;
      if (p.respawnTimer <= 0) this.respawnPlayer();
    }

    // camera follows player (or death cam)
    this._syncCamera();

    // weapons timers + actions
    this._updateWeapons(dt);
    if (p.alive) this._updateActions();

    // recoil relax
    if (this._recoilPitch) {
      const back = Math.min(1, 7 * dt);
      const dp = this._recoilPitch * back;
      p.pitch -= dp * 0.35;
      this._recoilPitch -= dp;
      if (Math.abs(this._recoilPitch) < 0.0002) this._recoilPitch = 0;
    }
    if (this._recoilYaw) {
      p.yaw += this._recoilYaw * Math.min(1, 5 * dt);
      this._recoilYaw *= Math.max(0, 1 - Math.min(1, 5 * dt));
      if (Math.abs(this._recoilYaw) < 0.0002) this._recoilYaw = 0;
    }

    // ---- bots ----
    for (const b of this.bots) {
      if (b.dead && b.respawnTimer <= 0) {
        const s = this.pickBotSpawn();
        b.spawn(s);
      }
      b.update(dt, this);
    }

    // ---- world objects ----
    this._updateGrenades(dt);
    this._updatePickups(dt);
    this._updateEffects(dt);

    // ---- mode rules ----
    if (mode.drain && p.alive) {
      p.hp -= mode.drain * dt;
      if (p.hp <= 0) {
        p.hp = 0;
        this.killPlayer('Thirst');
      }
    }

    this.matchTime -= dt;
    if (this.kills >= mode.target || this.matchTime <= 0) {
      this.endMatch();
      return;
    }

    this.updateViewModel(dt);
    this.updateHud(dt);
  }

  _updatePlayerMovement(dt, mode) {
    const p = this.player;
    const k = this.input.keys;
    const grav = mode.gravity ?? GRAVITY;
    const jumpV = mode.jump ?? JUMP;

    p.crouching = k.has('KeyC');
    let f = (k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0);
    let s = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0);
    const len = Math.hypot(f, s);
    if (len > 0) { f /= len; s /= len; }
    const sinY = Math.sin(p.yaw);
    const cosY = Math.cos(p.yaw);
    const wx = -sinY * f + cosY * s;
    const wz = -cosY * f - sinY * s;
    const maxSpeed = (p.crouching ? 2.6 : 5.4) * (this.adsT > 0.5 ? 0.72 : 1);
    const accel = p.onGround ? 14 : 3.5;
    const kk = Math.min(1, accel * dt);
    p.vel.x += (wx * maxSpeed - p.vel.x) * kk;
    p.vel.z += (wz * maxSpeed - p.vel.z) * kk;

    if (k.has('Space') && p.onGround) {
      p.vel.y = jumpV;
      p.onGround = false;
      this.audio.jump();
    }
    p.vel.y += grav * dt;
    if (p.vel.y < -42) p.vel.y = -42;

    this.movePlayer(dt);

    // footsteps
    const hSpeed = Math.hypot(p.vel.x, p.vel.z);
    if (p.onGround && hSpeed > 2.0) {
      this.stepT -= dt;
      if (this.stepT <= 0) {
        this.audio.step(p.crouching);
        this.stepT = p.crouching ? 0.52 : (hSpeed > 4.4 ? 0.34 : 0.44);
      }
    } else {
      this.stepT = 0.05;
    }

    // eye height
    const eyeT = p.crouching ? CROUCH_EYE : EYE;
    p.eye += (eyeT - p.eye) * Math.min(1, 11 * dt);
  }

  _syncCamera() {
    const p = this.player;
    this.camera.position.set(p.pos.x, p.pos.y + p.eye, p.pos.z);
    this.camera.rotation.y = p.yaw;
    this.camera.rotation.x = p.pitch;
    this.camera.rotation.z = 0;
    this.camera.updateMatrixWorld(true);
  }

  _updateActions() {
    const w = this.weapon;
    if (!w) return;
    // fire
    const wantFire = this.input.fire;
    if (wantFire && (w.def.auto || this.input.fireEdge)) this.tryFire();
    this.input.fireEdge = false;
  }

  _updateWeapons(dt) {
    for (const k of Object.keys(this.slots)) {
      const w = this.slots[k];
      if (!w) continue;
      if (w.cooldown > 0) w.cooldown = Math.max(0, w.cooldown - dt);
      if (w.reloadT > 0) {
        w.reloadT -= dt;
        if (w.reloadT <= 0) {
          w.reloadT = 0;
          const def = w.def;
          if (this.settings.mode === 'gunrace' && def.id === 'golden') {
            w.mag = def.mag;
          } else {
            const need = def.mag - w.mag;
            const take = Math.min(need, w.reserve);
            w.mag += take;
            w.reserve -= take;
          }
          if (w === this.weapon) this.audio.reloadDone();
        }
      }
    }
    // Gun Race final tier: golden gun keeps topping up its magazine
    const cur = this.weapon;
    if (cur && cur.def.id === 'golden' && this.settings.mode === 'gunrace' && cur.mag <= 0 && cur.reloadT <= 0) {
      cur.mag = cur.def.mag;
    }
  }

  updateViewModel(dt, idle = false) {
    const w = this.weapon;
    const p = this.player;
    const wantAds = !idle && this.input.ads && w && w.reloadT <= 0 && p.alive && this.state === 'playing';
    const target = wantAds ? 1 : 0;
    this.adsT += (target - this.adsT) * Math.min(1, 14 * dt);
    if (Math.abs(this.adsT - target) < 0.002) this.adsT = target;

    // fov
    const targetFov = w ? BASE_FOV + (w.def.adsFov - BASE_FOV) * this.adsT : BASE_FOV;
    if (Math.abs(this.camera.fov - targetFov) > 0.01) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }

    this.viewGroup.visible = this.state === 'playing' || this.state === 'paused' || this.state === 'armed' || this.state === 'ended';
    if (w) {
      const def = w.def;
      const hip = def.hipPos;
      const ads = def.adsPos;
      const px = hip[0] + (ads[0] - hip[0]) * this.adsT;
      const py = hip[1] + (ads[1] - hip[1]) * this.adsT;
      const pz = hip[2] + (ads[2] - hip[2]) * this.adsT;

      const hSpeed = Math.hypot(p.vel.x, p.vel.z);
      const bobA = (1 - this.adsT * 0.85) * (p.onGround ? 1 : 0.35);
      const bobX = Math.sin(this.time * 7.5) * 0.008 * Math.min(1, hSpeed / 5) * bobA;
      const bobY = Math.abs(Math.cos(this.time * 7.5)) * 0.011 * Math.min(1, hSpeed / 5) * bobA;

      this.viewKick = Math.max(0, this.viewKick - dt * 5.5);
      const kick = this.viewKick * (def.kick || 0.05);

      w.vm.group.position.set(px + bobX, py + bobY - kick * 0.15, pz + kick * 0.9);
      w.vm.group.rotation.x = kick * 1.5;
      w.vm.group.rotation.z = Math.sin(this.time * 3.5) * 0.006 * (1 - this.adsT) + (this.adsT * 0.0);

      const scoped = !!def.scope && this.adsT > 0.78;
      w.vm.group.visible = !scoped && this.state !== 'ended';
      if (this.dom.scope) this.dom.scope.classList.toggle('show', scoped && this.state === 'playing');
      if (this.dom.crosshair) this.dom.crosshair.classList.toggle('hidden', scoped);
      if (this.dom.crosshair) this.dom.crosshair.classList.toggle('ads', this.adsT > 0.5 && !scoped);
    } else {
      if (this.dom.scope) this.dom.scope.classList.remove('show');
      if (this.dom.crosshair) this.dom.crosshair.classList.remove('hidden');
    }
  }

  // ===================================================================
  // HUD
  // ===================================================================
  setAnnounce(title, sub = '') {
    const el = this.dom.announce;
    if (!el) return;
    el.innerHTML = escapeHtml(title) + (sub ? `<small>${escapeHtml(sub)}</small>` : '');
    el.classList.add('show');
    this.announceT = 2.1;
  }

  addFeed(html, bad = false) {
    const feed = this.dom.killfeed;
    if (!feed) return;
    const el = document.createElement('div');
    el.className = 'feed-item' + (bad ? ' bad' : '');
    el.innerHTML = html;
    feed.prepend(el);
    while (feed.children.length > 5) feed.lastElementChild.remove();
    setTimeout(() => el.remove(), 5200);
  }

  _refreshSlotHud() {
    const el = this.dom['weapon-slots'];
    if (!el) return;
    const order = ['primary', 'secondary', 'special'];
    const parts = [];
    order.forEach((s, i) => {
      const w = this.slots[s];
      if (!w) return;
      parts.push(`<span class="wslot${s === this.curSlot ? ' active' : ''}">${i + 1} ${w.def.short}</span>`);
    });
    el.innerHTML = parts.join('');
  }

  updateHud(dt) {
    const p = this.player;
    const mode = MODES[this.settings.mode];
    const d = this.dom;

    // health
    const hpPct = clamp(p.hp / p.maxHp, 0, 1);
    if (d['hp-fill']) d['hp-fill'].style.width = `${(hpPct * 100).toFixed(1)}%`;
    if (d['hp-text']) d['hp-text'].textContent = String(Math.max(0, Math.ceil(p.hp)));
    if (d.hpBox) d.hpBox.classList.toggle('low', p.hp <= 30);
    if (d.medkit) {
      d.medkit.textContent = `MEDKIT ×${p.medkits}`;
      d.medkit.classList.toggle('empty', p.medkits <= 0);
    }
    if (d.grenade) {
      d.grenade.textContent = `FRAG ×${p.grenades}`;
      d.grenade.classList.toggle('empty', p.grenades <= 0);
    }

    // match
    if (d['score-text']) d['score-text'].textContent = `${this.kills} / ${mode.target}`;
    const t = Math.max(0, this.matchTime);
    const mm = Math.floor(t / 60);
    const ss = Math.floor(t % 60);
    if (d['timer-text']) d['timer-text'].textContent = `${mm}:${String(ss).padStart(2, '0')}`;

    // performance
    if (d['fps-text']) d['fps-text'].textContent = `${this.fps} FPS`;
    if (d['ping-text']) d['ping-text'].textContent = `${this.ping} MS`;

    // weapon
    const w = this.weapon;
    if (w) {
      if (d['weapon-name']) d['weapon-name'].textContent = w.def.name;
      if (d['ammo-text']) d['ammo-text'].textContent = String(w.mag);
      if (d['ammo-reserve']) d['ammo-reserve'].textContent = `/ ${w.reserve}`;
      if (d.ammoBox) d.ammoBox.classList.toggle('low', w.mag <= Math.max(1, Math.ceil(w.def.mag * 0.2)));
      if (d['reload-wrap']) d['reload-wrap'].classList.toggle('show', w.reloadT > 0);
      if (d['reload-fill'] && w.reloadT > 0) {
        d['reload-fill'].style.width = `${clamp(1 - w.reloadT / w.reloadDur, 0, 1) * 100}%`;
      }
    }

    // hitmarker
    if (this.hitmarkerT > 0) {
      this.hitmarkerT -= dt;
      const hm = d.hitmarker;
      if (hm) {
        hm.style.opacity = String(clamp(this.hitmarkerT / 0.2, 0, 1));
        hm.classList.toggle('kill', this.hitmarkerKill);
        hm.classList.toggle('head', !this.hitmarkerKill && this.hitmarkerHead);
      }
    } else if (d.hitmarker && d.hitmarker.style.opacity !== '0') {
      d.hitmarker.style.opacity = '0';
    }

    // hurt vignette
    if (this.hurtT > 0) this.hurtT -= dt;
    if (d.hurt) d.hurt.style.opacity = String(clamp(this.hurtT / 0.4, 0, 1) * 0.9);

    // announce
    if (this.announceT > 0) {
      this.announceT -= dt;
      if (this.announceT <= 0 && d.announce) d.announce.classList.remove('show');
    }

    // radar
    this.radarT -= dt;
    if (this.radarT <= 0) {
      this.radarT = 0.05;
      this.drawRadar();
    }
  }

  drawRadar() {
    const c = this.dom.radar;
    const ctx = this.dom.radarCtx;
    if (!c || !ctx || !this.world) return;
    const W = c.width;
    const H = c.height;
    const cx = W / 2;
    const cy = H / 2;
    const R = W / 2 - 3;
    const p = this.player;
    const range = 30;
    const sc = R / range;

    const fx = -Math.sin(p.yaw);
    const fz = -Math.cos(p.yaw);
    const rx = Math.cos(p.yaw);
    const rz = -Math.sin(p.yaw);
    const toX = (wx, wz) => cx + ((wx - p.pos.x) * rx + (wz - p.pos.z) * rz) * sc;
    const toY = (wx, wz) => cy - ((wx - p.pos.x) * fx + (wz - p.pos.z) * fz) * sc;

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = 'rgba(6, 12, 10, 0.86)';
    ctx.fillRect(0, 0, W, H);

    // rings
    ctx.strokeStyle = 'rgba(182, 255, 60, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, R - 1, 0, Math.PI * 2);
    ctx.stroke();

    // walls
    const cols = this.world.colliders;
    ctx.fillStyle = 'rgba(120, 140, 170, 0.4)';
    for (const b of cols) {
      if (b.min.y > 2.2 || b.max.y < 0.6) continue;
      if (b.max.x - b.min.x > 20 || b.max.z - b.min.z > 20) continue;
      const cs = [
        [b.min.x, b.min.z], [b.max.x, b.min.z], [b.max.x, b.max.z], [b.min.x, b.max.z],
      ];
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const x = toX(cs[i][0], cs[i][1]);
        const y = toY(cs[i][0], cs[i][1]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    }

    // pickups
    for (const pk of this.pickups) {
      if (pk.timer > 0) continue;
      const dist = Math.hypot(pk.x - p.pos.x, pk.z - p.pos.z);
      if (dist > range) continue;
      ctx.fillStyle = pk.type === 'health' ? '#7dff5e' : pk.type === 'ammo' ? '#ffb347' : '#ffd257';
      ctx.beginPath();
      ctx.arc(toX(pk.x, pk.z), toY(pk.x, pk.z), pk.type === 'golden' ? 4 : 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // bots
    const eye = this._v1.set(p.pos.x, p.eye, p.pos.z);
    for (const b of this.bots) {
      if (b.dead) continue;
      const dist = Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z);
      if (dist > range) continue;
      const bx = toX(b.pos.x, b.pos.z);
      const by = toY(b.pos.x, b.pos.z);
      let loud = dist < 11 || b.firedRecently > 0;
      if (!loud) {
        const te = this._v2.set(b.pos.x, 1.4, b.pos.z);
        loud = dist < 20 && this.hasLOS(eye, te);
      }
      if (loud) {
        ctx.fillStyle = '#ff4d5e';
        ctx.beginPath();
        ctx.arc(bx, by, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,77,94,0.45)';
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(255,77,94,0.42)';
        ctx.beginPath();
        ctx.arc(bx, by, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // player arrow
    ctx.fillStyle = '#b6ff3c';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx + 5.5, cy + 5);
    ctx.lineTo(cx, cy + 2.5);
    ctx.lineTo(cx - 5.5, cy + 5);
    ctx.closePath();
    ctx.fill();

    // view cone
    ctx.strokeStyle = 'rgba(182, 255, 60, 0.22)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - R * 0.42, cy - R * 0.86);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + R * 0.42, cy - R * 0.86);
    ctx.stroke();

    ctx.restore();
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
