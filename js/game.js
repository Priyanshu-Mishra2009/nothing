import * as THREE from 'three';
import { AudioFX } from './audio.js';
import { MAP_DEFS, MAP_IDS, buildWorld } from './maps.js';
import { Bot, DIFFICULTIES, BOT_NAMES, VILLAINS, VILLAIN_IDS, TAGLINES } from './ai.js';
import { WEAPONS, buildViewModel } from './weapons.js';
import { SWAS } from './swas.js';
import { getBulletHoleTexture, getSoftDiscTexture, setAnisotropy } from './textures.js';

// ---------- public mode catalog (used by portal UI too) ----------
export const MODES = {
  ffa: {
    id: 'ffa', name: '🎯 Free-For-All', badge: 'FFA',
    desc: 'Classic deathmatch. Use your full loadout and switch weapons freely.',
    foot: 'First to 20 kills · Full loadout',
    target: 20, time: 300, team: false,
  },
  tdm: {
    id: 'tdm', name: '👥 Team Deathmatch', badge: 'TDM',
    desc: 'Two teams fight for the most kills. Friendly fire is off.',
    foot: 'First to 30 team kills · 4v4 squads',
    target: 30, time: 300, team: true,
  },
  squad: {
    id: 'squad', name: '👥 Squad 4v4', badge: 'SQUAD',
    desc: 'You plus 3 friendly AI teammates vs 4 enemy bots. Callouts and follow/hold.',
    foot: 'First to 25 team kills · 4v4 squads',
    target: 25, time: 300, team: true,
  },
  sniper: {
    id: 'sniper', name: '🎯 Sniper Only', badge: '1 SHOT',
    desc: 'Rail-sniper only. Hold angles, use the high ground and make every shot count.',
    foot: 'First to 12 kills · Rail-sniper only',
    target: 12, time: 300,
  },
  gunrace: {
    id: 'gunrace', name: '🔫 Gun Race', badge: 'UPGRADE',
    desc: 'Every kill upgrades your weapon: Pistol to AR to Shotgun to Sniper to Golden Gun.',
    foot: 'First to 10 kills · Auto upgrades',
    target: 10, time: 300,
  },
  thirst: {
    id: 'thirst', name: '🩸 Thirst', badge: 'DRAIN',
    desc: 'Your health drains slowly all match. Each kill restores 30 HP.',
    foot: 'First to 15 kills · HP drains',
    target: 15, time: 300, drain: 2.2,
  },
  zerog: {
    id: 'zerog', name: '🪐 Zero Gravity', badge: 'LOW-G',
    desc: 'Low gravity and high jumps. Bounce over cover and attack from above.',
    foot: 'First to 20 kills · Low gravity',
    target: 20, time: 300, gravity: -5.5, jump: 11.5,
  },
};

export const MODE_IDS = ['ffa', 'tdm', 'squad', 'sniper', 'gunrace', 'thirst', 'zerog'];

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
  constructor(canvas, audio, cg) {
    this.cg = cg || (typeof window !== 'undefined' ? window.__CG__ : null);
    this.canvas = canvas;
    this.audio = audio || new AudioFX();
    this.dom = {};

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.0));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    try { setAnisotropy(this.renderer.capabilities.getMaxAnisotropy()); } catch (err) { /* ignore */ }
    this._vpW = 1280;
    this._vpH = 720;

    this.scene = new THREE.Scene();
    // GTA V style warm haze / dust atmospheric fog
    this.scene.fog = new THREE.Fog(0xc9a87a, 22, 150);
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, 16 / 9, 0.05, 340);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    this.hemi = new THREE.HemisphereLight(0xffe6c2, 0x2a2218, 0.85);
    this.scene.add(this.hemi);
    // warm golden-hour sunlight
    this.sun = new THREE.DirectionalLight(0xffd27a, 2.0);
    this.sun.position.set(26, 44, 18);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 140;
    this.sun.shadow.camera.left = -38;
    this.sun.shadow.camera.right = 38;
    this.sun.shadow.camera.top = 38;
    this.sun.shadow.camera.bottom = -38;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.05;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    this.viewGroup = new THREE.Group();
    this.viewGroup.visible = false;
    this.camera.add(this.viewGroup);

    this.muzzleLight = new THREE.PointLight(0xffc66b, 0, 10, 1.6);
    this.muzzleLight.position.set(0.25, -0.12, -0.75);
    this.camera.add(this.muzzleLight);

    this.flashLight = new THREE.PointLight(0xffb066, 0, 26, 1.4);
    this.flashLight.position.set(0, 2, 0);
    this.scene.add(this.flashLight);

    // post-processing (bloom + vignette), loaded async with graceful fallback
    this.post = null;
    this.swasCfg = null;
    this._initPost();

    // shared raycasters
    this._rc = new THREE.Raycaster();
    this._rc.far = 400;

    // state
    this.state = 'menu';
    this.settings = {
      mode: 'ffa', map: 'complex', difficulty: 'veteran',
      primary: 'ar', secondary: 'pistol', skin: 'standard',
      name: 'PLAYER', sensitivity: 1, serverRegion: 'eu',
      playerCount: 8, allGuns: false, godMode: false,
      fov: 78, crosshairColor: '#f4fff0', crosshairSize: 9, crosshairGap: 8,
      music: true, sfx: true,
    };
    this._isTouch = (typeof window !== 'undefined') && (('ontouchstart' in window) && (navigator.maxTouchPoints || 0) > 0 || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches));
    this.scoreboardOpen = false;
    this._sbT = 0;
    this._lastKiller = '';
    this._multiCount = 0;
    this._lastKillAt = -99;
    this._bossKey = '';
    this._deathKey = '';
    this.teamKills = [0, 0];
    this.godMode = false;
    this.thirdPerson = false;
    this.wantedLevel = 0;
    this.wantedDecay = 0;
    this.killStreak = 0;
    this._lowHpShown = false;
    this._jwTimer = null;
    this.cinemaQuotes = true;
    this._cinemaCooldown = 0;
    this._tauntCooldown = 0;
    this._clutchShown = false;
    this._tauntTimer = null;
    this._splashTimer = null;
    this._clutchTimer = null;
    this.onStateChange = null;
    this.onEnd = null;
    this.onKill = null;
    this.campaign = this._loadCampaign();
    this.adActive = false;
    this._adPrevMuted = false;
    this._matchCount = 0;
    this._hasPlayed = false;

    this.world = null;
    this.bots = [];
    this.pickups = [];
    this.grenades = [];
    this.slots = { primary: null, secondary: null, special: null };
    this.curSlot = null;
    this.weapon = null;

    this.input = { keys: new Set(), fire: false, fireEdge: false, ads: false, touch: { x: 0, y: 0, active: false }, touchCrouch: false, touchSprint: false };
    this._lookTouch = null;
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
    this.shake = 0;
    this.sprinting = false;
    this.lookDX = 0;
    this.lookDY = 0;
    this.landDip = 0;
    this._ammoKey = '';
    this._particleBudget = 1;
    this.bulletHoles = [];
    this.shells = [];
    this.smoke = [];
    this.sparks = [];
    this.ambientDust = null;
    this.ambientFire = null;

    // match stats
    this.kills = 0;
    this.deaths = 0;
    this.assists = 0;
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
      slideT: 0, slideCd: 0, slideDirX: 0, slideDirZ: -1,
      hp: 100, maxHp: 100, armor: 100, maxArmor: 100, medkits: 2, grenades: 2,
      alive: true, respawnTimer: 0, spawnProtect: 0,
    };

    // shared geometries / pools
    this.tracerPool = [];
    this.impactPool = [];
    this.grenadeGeo = new THREE.SphereGeometry(0.12, 12, 10);
    this.grenadeMat = new THREE.MeshLambertMaterial({ color: 0x2f3a2f, roughness: 0.5, metalness: 0.4, emissive: 0x3a1500, emissiveIntensity: 0.6 });
    this._v1 = new THREE.Vector3();
    this._v2 = new THREE.Vector3();
    this._v3 = new THREE.Vector3();

    this._cacheDom();
    this.photoMode = false;
    const __params = (typeof window !== 'undefined' && window.location) ? new URLSearchParams(window.location.search) : null;
    this.perfDebug = !!( __params && __params.get('perf') === '1');
    if (this.perfDebug && typeof document !== 'undefined') {
      const el = document.createElement('div');
      el.id = 'perf-debug';
      el.style.cssText = 'position:fixed;top:8px;right:8px;z-index:9999;background:rgba(0,0,0,0.72);color:#7cff9a;font:12px/1.4 monospace;padding:6px 10px;border-radius:6px;pointer-events:none;white-space:pre;';
      document.body.appendChild(el);
      this.perfDebugEl = el;
    } else {
      this.perfDebugEl = null;
    }
    this._bind();
    this._bindMobile();
    this._initParticles();
    this._loop = this._loop.bind(this);
    this.swas = new SWAS({ apply: (cfg) => this._applySwas(cfg) });
    this.setPreview(this.settings.map);
    requestAnimationFrame((t) => {
      this.lastTime = t;
      this._loop(t);
    });
  }

  // ===================================================================
  // Rendering pipeline: post-processing + SWAS
  // ===================================================================
  async _initPost() {
    if (!this.renderer.capabilities.isWebGL2) return;
    try {
      const base = 'three/addons/postprocessing/';
      const mods = await Promise.all([
        import(base + 'EffectComposer.js'),
        import(base + 'RenderPass.js'),
        import(base + 'UnrealBloomPass.js'),
        import(base + 'ShaderPass.js'),
        import(base + 'OutputPass.js'),
        import('three/addons/shaders/FXAAShader.js').catch(() => null),
      ]);
      const EffectComposer = mods[0].EffectComposer;
      const RenderPass = mods[1].RenderPass;
      const UnrealBloomPass = mods[2].UnrealBloomPass;
      const ShaderPass = mods[3].ShaderPass;
      const OutputPass = mods[4].OutputPass;
      const FXAAShader = mods[5] ? mods[5].FXAAShader : null;

      const renderTarget = new THREE.WebGLRenderTarget(this._vpW || 1280, this._vpH || 720, {
        type: THREE.HalfFloatType,
        format: THREE.RGBAFormat,
        colorSpace: THREE.SRGBColorSpace,
      });
      const composer = new EffectComposer(this.renderer, renderTarget);
      composer.addPass(new RenderPass(this.scene, this.camera));
      const bloom = new UnrealBloomPass(new THREE.Vector2(this._vpW || 1280, this._vpH || 720), 0.34, 0.55, 0.82);
      composer.addPass(bloom);
      const chroma = new ShaderPass({
        uniforms: { tDiffuse: { value: null }, amount: { value: 0.0018 } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: [
          'uniform sampler2D tDiffuse;',
          'uniform float amount;',
          'varying vec2 vUv;',
          'void main() {',
          '  vec2 d = vUv - vec2(0.5);',
          '  float r = texture2D(tDiffuse, vUv + d * amount).r;',
          '  float g = texture2D(tDiffuse, vUv).g;',
          '  float b = texture2D(tDiffuse, vUv - d * amount).b;',
          '  float a = texture2D(tDiffuse, vUv).a;',
          '  gl_FragColor = vec4(r, g, b, a);',
          '}',
        ].join('\n'),
      });
      composer.addPass(chroma);
      const vignette = new ShaderPass({
        uniforms: { tDiffuse: { value: null }, strength: { value: 0.5 }, radius: { value: 0.94 } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: [
          'uniform sampler2D tDiffuse;',
          'uniform float strength;',
          'uniform float radius;',
          'varying vec2 vUv;',
          'void main() {',
          '  vec4 c = texture2D(tDiffuse, vUv);',
          '  float d = distance(vUv, vec2(0.5));',
          '  float v = smoothstep(radius, radius * 0.42, d);',
          '  gl_FragColor = vec4(c.rgb * mix(1.0, v, strength), c.a);',
          '}',
        ].join('\n'),
      });
      composer.addPass(vignette);
      let fxaa = null;
      if (FXAAShader) {
        fxaa = new ShaderPass(FXAAShader);
        this._updateFxaaResolution(fxaa);
        composer.addPass(fxaa);
      }
      composer.addPass(new OutputPass());
      this.post = { composer, bloom, vignette, chroma, fxaa };
      composer.setSize(this._vpW || 1280, this._vpH || 720);
      if (this.swas) this._applySwas(this.swas.config);
    } catch (err) {
      console.warn('[VORTEX OPS] Post-processing not available, using direct render.', err);
      this.post = null;
    }
  }

  _applySwas(cfg) {
    this.swasCfg = cfg;
    if (!cfg) return;
    this.renderer.setPixelRatio(Math.min(cfg.pixelRatio, 1.0));
    this.sun.castShadow = !!cfg.shadows;
    this.renderer.shadowMap.enabled = !!cfg.shadows;
    if (this.sun.shadow.mapSize.x !== cfg.shadowSize) {
      this.sun.shadow.mapSize.set(cfg.shadowSize, cfg.shadowSize);
      if (this.sun.shadow.map) {
        this.sun.shadow.map.dispose();
        this.sun.shadow.map = null;
      }
    }
    if (this.world && this.world.setPuddleIntensity) this.world.setPuddleIntensity(cfg.puddles);
    this._particleBudget = cfg.particles;
    const farByTier = { low: 170, medium: 230, high: 300, ultra: 340 };
    const far = farByTier[cfg.tier] || 300;
    if (Math.abs(this.camera.far - far) > 1) {
      this.camera.far = far;
      this.camera.updateProjectionMatrix();
    }
    if (this.post) {
      this.post.bloom.strength = cfg.bloomStrength || 0.3;
      this.post.bloom.enabled = cfg.bloom !== false;
      this.post.composer.enabled = !!cfg.post;
      if (this.post.chroma) this.post.chroma.enabled = !!cfg.post;
      if (this.post.fxaa) this.post.fxaa.enabled = !!cfg.post;
      if (this.post.vignette) this.post.vignette.enabled = !!cfg.post;
      this.post.composer.setPixelRatio(Math.min(cfg.pixelRatio, 1.0));
      this.post.composer.setSize(this._vpW || 1280, this._vpH || 720);
    }
    this._resize();
  }

  _initParticles() {
    const softTex = getSoftDiscTexture();
    for (let i = 0; i < 26; i++) {
      const mat = new THREE.SpriteMaterial({ map: softTex, color: 0xb8bcc4, transparent: true, opacity: 0, depthWrite: false });
      const sp = new THREE.Sprite(mat);
      sp.visible = false;
      this.scene.add(sp);
      this.smoke.push({ sprite: sp, mat, life: 0, maxLife: 0.85, vel: new THREE.Vector3(), grow: 1.5 });
    }
    const shellGeo = new THREE.BoxGeometry(0.014, 0.014, 0.034);
    const shellMat = new THREE.MeshLambertMaterial({ color: 0xd9a83a, roughness: 0.3, metalness: 0.9, emissive: 0x2a1a00, emissiveIntensity: 0.35 });
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(shellGeo, shellMat);
      m.visible = false;
      this.scene.add(m);
      this.shells.push({ mesh: m, life: 0, maxLife: 1.1, vel: new THREE.Vector3(), rest: false });
    }
    const sparkGeo = new THREE.BoxGeometry(0.03, 0.03, 0.03);
    for (let i = 0; i < 44; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
      const m = new THREE.Mesh(sparkGeo, mat);
      m.visible = false;
      this.scene.add(m);
      this.sparks.push({ mesh: m, mat, life: 0, maxLife: 0.25, vel: new THREE.Vector3() });
    }
    const holeTex = getBulletHoleTexture();
    const holeGeo = new THREE.PlaneGeometry(1, 1);
    for (let i = 0; i < 36; i++) {
      const mat = new THREE.MeshBasicMaterial({ map: holeTex, transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
      const m = new THREE.Mesh(holeGeo, mat);
      m.visible = false;
      this.scene.add(m);
      this.bulletHoles.push({ mesh: m, mat, life: 0, maxLife: 14 });
    }
  }

  // ===================================================================
  // DOM / events
  // ===================================================================
  _cacheDom() {
    const ids = [
      'viewport', 'hud', 'hp-fill', 'hp-text', 'ap-fill', 'ap-text', 'medkit', 'grenade', 'tactical-count',
      'mode-label', 'arena-label', 'score-text', 'timer-text', 'announce', 'perf', 'fps-text', 'ping-text',
      'killfeed', 'radar', 'radar-wrap', 'weapon-name', 'ammo-text', 'ammo-reserve', 'ammo-icons',
      'reload-wrap', 'reload-fill', 'weapon-slots', 'crosshair', 'hitmarker', 'dmg-ring', 'hurt', 'scope',
      'wanted', 'wasted', 'cheat-ind', 'jw-log',
      'taunt-layer', 'deploy-splash', 'deploy-tagline', 'deploy-villain', 'clutch-banner', 'clutch-text',
      'scoreboard', 'score-body', 'boss-bar', 'boss-name', 'boss-title', 'boss-fill', 'boss-emoji',
      'death-info', 'death-meta', 'mobile-controls', 'joy-base', 'joy-knob',
    ];
    for (const id of ids) this.dom[id] = document.getElementById(id);
    this.dom.radarCtx = this.dom.radar ? this.dom.radar.getContext('2d') : null;
    this.dom.hpBox = this.dom['hp-fill'] ? this.dom['hp-fill'].closest('.hp') : null;
    this.dom.armorBox = this.dom['ap-fill'] ? this.dom['ap-fill'].closest('.ap') : null;
    this.dom.ammoBox = this.dom['ammo-text'] ? this.dom['ammo-text'].closest('.ammo') : null;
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
      if (e.code === 'Tab') {
        this.scoreboardOpen = false;
        if (this.dom.scoreboard) this.dom.scoreboard.classList.remove('show');
      }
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

  _bindMobile() {
    if (!this._isTouch) return;
    if (this.dom.viewport) this.dom.viewport.classList.add('touch');
    const joy = this.dom['joy-base'];
    const knob = this.dom['joy-knob'];
    let joyId = null;
    const setJoy = (t) => {
      const r = joy.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const max = r.width * 0.36;
      let dx = t.clientX - cx;
      let dy = t.clientY - cy;
      const d = Math.hypot(dx, dy) || 1;
      if (d > max) { dx = (dx / d) * max; dy = (dy / d) * max; }
      this.input.touch.x = dx / max;
      this.input.touch.y = dy / max;
      this.input.touch.active = true;
      if (knob) knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    };
    if (joy) {
      joy.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        joyId = e.pointerId;
        try { joy.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        setJoy(e);
      });
      joy.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) setJoy(e); });
      const endJoy = (e) => {
        if (e.pointerId !== joyId) return;
        joyId = null;
        this.input.touch.x = 0; this.input.touch.y = 0; this.input.touch.active = false;
        if (knob) knob.style.transform = 'translate(0px, 0px)';
      };
      joy.addEventListener('pointerup', endJoy);
      joy.addEventListener('pointercancel', endJoy);
    }
    // touch look on the right side of the canvas
    const startLook = (e) => {
      if (this.state !== 'playing' || !this._isTouch) return;
      for (const t of e.changedTouches) {
        if (this._lookTouch) break;
        if (t.clientX > window.innerWidth * 0.4) {
          this._lookTouch = { id: t.identifier, x: t.clientX, y: t.clientY };
          break;
        }
      }
    };
    const moveLook = (e) => {
      if (!this._lookTouch || this.state !== 'playing') return;
      for (const t of e.changedTouches) {
        if (t.identifier !== this._lookTouch.id) continue;
        const dx = t.clientX - this._lookTouch.x;
        const dy = t.clientY - this._lookTouch.y;
        this._lookTouch.x = t.clientX;
        this._lookTouch.y = t.clientY;
        const p = this.player;
        if (!p.alive) continue;
        const sens = 0.0042 * (this.settings.sensitivity || 1) * (this.adsT > 0.5 ? 0.6 : 1);
        p.yaw -= dx * sens;
        p.pitch = clamp(p.pitch - dy * sens, -1.45, 1.45);
      }
      if (e.cancelable) e.preventDefault();
    };
    const endLook = (e) => {
      if (!this._lookTouch) return;
      for (const t of e.changedTouches) {
        if (t.identifier === this._lookTouch.id) { this._lookTouch = null; break; }
      }
    };
    this.canvas.addEventListener('touchstart', startLook, { passive: true });
    this.canvas.addEventListener('touchmove', moveLook, { passive: false });
    this.canvas.addEventListener('touchend', endLook, { passive: true });
    this.canvas.addEventListener('touchcancel', endLook, { passive: true });

    const wrap = this.dom['mobile-controls'];
    if (!wrap) return;
    wrap.querySelectorAll('[data-act]').forEach((btn) => {
      const act = btn.dataset.act;
      const down = (e) => {
        e.preventDefault();
        if (this.state !== 'playing' && act !== 'pause') return;
        if (act === 'fire') { this.input.fire = true; this.input.fireEdge = true; btn.classList.add('on'); }
        else if (act === 'sprint') { this.input.touchSprint = true; btn.classList.add('on'); }
        else if (act === 'jump') { this.input.keys.add('Space'); setTimeout(() => this.input.keys.delete('Space'), 130); btn.classList.add('on'); setTimeout(() => btn.classList.remove('on'), 130); }
        else if (act === 'crouch') { this.input.touchCrouch = !this.input.touchCrouch; btn.classList.toggle('on', this.input.touchCrouch); }
        else if (act === 'reload') { this.startReload(); }
        else if (act === 'switch') { this.switchSlot(1); }
        else if (act === 'fullscreen') {
          const vp = this.dom.viewport;
          if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
          else if (vp && vp.requestFullscreen) vp.requestFullscreen().catch(() => {});
        } else if (act === 'pause') { this.pause(); }
      };
      const up = (e) => {
        if (e) e.preventDefault();
        if (act === 'fire') { this.input.fire = false; btn.classList.remove('on'); }
        else if (act === 'sprint') { this.input.touchSprint = false; btn.classList.remove('on'); }
      };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('pointerleave', up);
    });
  }

  _resize() {
    const vp = this.dom.viewport || this.canvas.parentElement;
    if (!vp) return;
    const w = Math.max(1, vp.clientWidth);
    const h = Math.max(1, vp.clientHeight);
    this._vpW = w;
    this._vpH = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.post) {
      this.post.composer.setSize(w, h);
      this._updateFxaaResolution();
    }
  }

  _updateFxaaResolution(pass = this.post && this.post.fxaa) {
    if (!pass || !pass.uniforms || !pass.uniforms.resolution) return;
    const pr = (this.renderer && this.renderer.getPixelRatio()) || 1;
    const w = Math.max(1, (this._vpW || 1280) * pr);
    const h = Math.max(1, (this._vpH || 720) * pr);
    pass.uniforms.resolution.value.set(1 / w, 1 / h);
  }

  _onKeyDown(e) {
    if (this.adActive) return;
    if (e.code === 'Tab') {
      if (this.state === 'playing') {
        e.preventDefault();
        this.scoreboardOpen = true;
        this._sbT = 0;
        this.renderScoreboard();
        if (this.dom.scoreboard) this.dom.scoreboard.classList.add('show');
        return;
      }
      if (e.code === 'Tab' && this.state === 'paused') {
        e.preventDefault();
        return;
      }
    }
    if (this.state !== 'playing') return;
    const p = this.player;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    this.input.keys.add(e.code);

    if (e.code === 'KeyV') {
      this.thirdPerson = !this.thirdPerson;
      this.setAnnounce(this.thirdPerson ? 'THIRD PERSON' : 'FIRST PERSON', this.thirdPerson ? 'Over-the-shoulder camera' : 'Standard FPS camera');
      return;
    }
    if (e.code === 'KeyP') {
      this.photoMode = !this.photoMode;
      if (this.dom.hud) this.dom.hud.style.display = this.photoMode ? 'none' : '';
      this.setAnnounce(this.photoMode ? 'PHOTO MODE' : 'GAME MODE', this.photoMode ? 'HUD hidden' : 'HUD restored');
      return;
    }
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
    if (this.adActive) return;
    if (this.state !== 'playing' || document.pointerLockElement !== this.canvas) return;
    const p = this.player;
    if (!p.alive) return;
    const mx = e.movementX || 0;
    const my = e.movementY || 0;
    let sens = 0.0022 * (this.settings.sensitivity || 1);
    if (this.weapon && this.adsT > 0.5) {
      const z = this.weapon.def.adsFov / BASE_FOV;
      sens *= 0.35 + 0.65 * z;
    }
    p.yaw -= mx * sens;
    p.pitch -= my * sens;
    p.pitch = clamp(p.pitch, -1.45, 1.45);
    if (p.yaw > Math.PI * 2) p.yaw -= Math.PI * 2;
    if (p.yaw < -Math.PI * 2) p.yaw += Math.PI * 2;
    // weapon sway accumulates from mouse motion
    this.lookDX = clamp(this.lookDX + mx * 0.00075, -0.055, 0.055);
    this.lookDY = clamp(this.lookDY + my * 0.00075, -0.045, 0.045);
  }

  _onMouseDown(e) {
    if (this.adActive) return;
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
    if (s === 'playing') {
      try {
        if (this.audio.musicEnabled) this.audio.startMusic();
        this.audio.setMusicIntensity(0.2 + Math.min(5, this.wantedLevel) * 0.16);
      } catch (err) { /* ignore */ }
    } else {
      try { this.audio.stopMusic(); } catch (err) { /* ignore */ }
    }
    if (s !== 'playing') {
      this.scoreboardOpen = false;
      if (this.dom.scoreboard) this.dom.scoreboard.classList.remove('show');
      this.input.fire = false;
      this.input.ads = false;
    }
    if (this.onStateChange) this.onStateChange(s);
    try {
      if (s === 'playing') { if (this.cg) this.cg.gameplayStart(); }
      else { if (this.cg) this.cg.gameplayStop(); }
    } catch (err) { /* ignore */ }
  }

  requestLock() {
    if (this._isTouch) {
      this.input.keys.clear();
      this.setState('playing');
      return;
    }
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
    this.showDeploySplash();
    this.audio.uiDeploy();
    this.requestLock();
  }

  restartMatch() {
    this.audio.init();
    this.audio.resume();
    this.setupMatch();
    this.setState('armed');
    this.showDeploySplash();
    this.audio.uiDeploy();
    this.requestLock();
  }

  /** Pre-match deployment splash with a Sigma line and the featured villain. */
  showDeploySplash() {
    const id = VILLAINS[this.settings.featuredVillain] ? this.settings.featuredVillain : VILLAIN_IDS[Math.floor(Math.random() * VILLAIN_IDS.length)];
    const v = VILLAINS[id];
    const el = this.dom['deploy-splash'];
    if (!el) return;
    const line = TAGLINES[Math.floor(Math.random() * TAGLINES.length)];
    if (this.dom['deploy-villain']) this.dom['deploy-villain'].textContent = `${v.emoji} ${v.name} — ${v.title}`;
    if (this.dom['deploy-tagline']) this.dom['deploy-tagline'].textContent = `“${line}”`;
    el.classList.add('show');
    if (this._splashTimer) clearTimeout(this._splashTimer);
    this._splashTimer = setTimeout(() => { if (el) el.classList.remove('show'); }, 1900);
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

  _loadCampaign() {
    try {
      const raw = localStorage.getItem('vortex_campaign_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1) return parsed;
      }
    } catch (e) { /* ignore */ }
    return { version: 1, chapters: {}, completed: false, lastMission: 0, unlockedAt: null };
  }

  _saveCampaign() {
    try { localStorage.setItem('vortex_campaign_v1', JSON.stringify(this.campaign)); } catch (e) { /* ignore */ }
    try { if (this.cg && typeof this.cg.save === 'function') this.cg.save('campaign', this.campaign); } catch (e) { /* ignore */ }
  }

  startCampaignMission(n) {
    const missionMaps = ['outrange', 'shoothouse', 'nighttrain', 'mockvillage', 'finalexam'];
    const id = missionMaps[(n - 1) % missionMaps.length] || 'complex';
    this.settings.map = id;
    this.loadMap(id);
    if (!this.campaign.chapters[n]) this.campaign.chapters[n] = { completed: false };
    this.campaign.lastMission = n;
    this._saveCampaign();
    return id;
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
    const victory = mode.team
      ? this.teamKills[0] >= this.teamKills[1] && (this.teamKills[0] >= mode.target || this.teamKills[0] > this.teamKills[1])
      : this.kills >= mode.target;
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
      assists: this.assists,
      headshots: this.headshots,
      accuracy,
      target: mode.target,
      teamKills: [...this.teamKills],
      time: Math.round(this.timePlayed),
      victory,
      points: Math.max(10, Math.round(this.score / 10) + (victory ? 25 : 0)),
      tagline: victory
        ? TAGLINES[[12, 14, 17][Math.floor(Math.random() * 3)]]
        : TAGLINES[[19, 0, 2][Math.floor(Math.random() * 3)]],
    };
    if (this.onEnd) this.onEnd(result);
    this._matchCount = (this._matchCount || 0) + 1;
    if (result.victory) {
      try { if (this.cg) this.cg.happytime(); } catch (err) { /* ignore */ }
    }
    if (this._matchCount > 1) {
      try { if (this.cg) this.cg.showMidgameAd(); } catch (err) { /* ignore */ }
    }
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
    this.world = buildWorld(def, this.scene, this.renderer);
    const fog = def.fog;
    if (Array.isArray(fog)) {
      if (def.fogDensity) this.scene.fog = new THREE.FogExp2(fog[0], def.fogDensity);
      else this.scene.fog = new THREE.Fog(fog[0], fog[1], fog[2]);
    }
    this.createAmbientDust(def);
    this.createAmbientFire(def);
    const l = def.light;
    this.hemi.color.setHex(l.hemi);
    this.hemi.groundColor.setHex(l.ground);
    this.hemi.intensity = l.hemiI;
    this.sun.color.setHex(l.sun);
    this.sun.intensity = l.sunI;
    const sp = def.sunPos || [26, 44, 18];
    this.sun.position.set(sp[0], sp[1], sp[2]);
    this.sun.target.position.set(0, 0, 0);
    this.sun.target.updateMatrixWorld();
    if (this.swasCfg && this.world.setPuddleIntensity) this.world.setPuddleIntensity(this.swasCfg.puddles);
  }

  createAmbientDust(def) {
    this.disposeAmbientDust();
    const dustIds = ['bhu', 'ghats', 'burning', 'kashi', 'niet', 'range'];
    if (!def || !dustIds.includes(def.id)) return;
    const count = def.id === 'ghats' || def.id === 'range' ? 260 : 180;
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() * 2 - 1) * 29;
      pos[i * 3 + 1] = 0.7 + Math.random() * 7.2;
      pos[i * 3 + 2] = (Math.random() * 2 - 1) * 29;
      vel[i * 3] = (Math.random() - 0.5) * 0.42;
      vel[i * 3 + 1] = (Math.random() - 0.5) * 0.16;
      vel[i * 3 + 2] = (Math.random() - 0.5) * 0.42;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: def.id === 'burning' ? 0xb8b0a8 : (def.id === 'range' ? 0xaab0b6 : (def.id === 'ghats' || def.id === 'kashi' ? 0xe0b06a : 0xd8b07a)),
      size: def.id === 'ghats' || def.id === 'range' ? 0.075 : 0.06,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const points = new THREE.Points(geo, mat);
    this.scene.add(points);
    this.ambientDust = { points, pos, vel, count, mat };
  }

  disposeAmbientDust() {
    if (!this.ambientDust) return;
    const d = this.ambientDust;
    this.scene.remove(d.points);
    d.points.geometry.dispose();
    d.mat.dispose();
    this.ambientDust = null;
  }

  createAmbientFire(def) {
    this.disposeAmbientFire();
    if (!def || def.id !== 'burning' || !Array.isArray(def.fires) || def.fires.length === 0) return;
    const fires = def.fires;
    const fireCount = fires.length * 60;
    const smokeCount = fires.length * 40;
    const firePos = new Float32Array(fireCount * 3);
    const fireVel = new Float32Array(fireCount * 3);
    const fireBase = new Int8Array(fireCount);
    for (let i = 0; i < fireCount; i++) {
      const fi = i % fires.length;
      fireBase[i] = fi;
      firePos[i * 3] = fires[fi].x + (Math.random() - 0.5) * 2.0;
      firePos[i * 3 + 1] = 0.4 + Math.random() * 1.8;
      firePos[i * 3 + 2] = fires[fi].z + (Math.random() - 0.5) * 2.0;
      fireVel[i * 3] = (Math.random() - 0.5) * 0.25;
      fireVel[i * 3 + 1] = 0.7 + Math.random() * 0.9;
      fireVel[i * 3 + 2] = (Math.random() - 0.5) * 0.25;
    }
    const smokePos = new Float32Array(smokeCount * 3);
    const smokeVel = new Float32Array(smokeCount * 3);
    const smokeBase = new Int8Array(smokeCount);
    for (let i = 0; i < smokeCount; i++) {
      const fi = i % fires.length;
      smokeBase[i] = fi;
      smokePos[i * 3] = fires[fi].x + (Math.random() - 0.5) * 2.4;
      smokePos[i * 3 + 1] = 1.8 + Math.random() * 2.2;
      smokePos[i * 3 + 2] = fires[fi].z + (Math.random() - 0.5) * 2.4;
      smokeVel[i * 3] = (Math.random() - 0.5) * 0.18;
      smokeVel[i * 3 + 1] = 0.35 + Math.random() * 0.5;
      smokeVel[i * 3 + 2] = (Math.random() - 0.5) * 0.18;
    }
    const fireGeo = new THREE.BufferGeometry();
    fireGeo.setAttribute('position', new THREE.BufferAttribute(firePos, 3));
    const fireMat = new THREE.PointsMaterial({ color: 0xff7a2a, size: 0.16, transparent: true, opacity: 0.85, depthWrite: false, sizeAttenuation: true, blending: THREE.AdditiveBlending });
    const firePoints = new THREE.Points(fireGeo, fireMat);
    this.scene.add(firePoints);
    const smokeGeo = new THREE.BufferGeometry();
    smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));
    const smokeMat = new THREE.PointsMaterial({ color: 0x8a8078, size: 0.26, transparent: true, opacity: 0.32, depthWrite: false, sizeAttenuation: true });
    const smokePoints = new THREE.Points(smokeGeo, smokeMat);
    this.scene.add(smokePoints);
    this.ambientFire = {
      fires,
      firePoints, firePos, fireVel, fireBase, fireCount, fireMat,
      smokePoints, smokePos, smokeVel, smokeBase, smokeCount, smokeMat,
    };
  }

  disposeAmbientFire() {
    if (!this.ambientFire) return;
    const f = this.ambientFire;
    this.scene.remove(f.firePoints);
    f.firePoints.geometry.dispose();
    f.fireMat.dispose();
    this.scene.remove(f.smokePoints);
    f.smokePoints.geometry.dispose();
    f.smokeMat.dispose();
    this.ambientFire = null;
  }

  updateAmbientFire(dt) {
    const f = this.ambientFire;
    if (!f) return;
    for (let i = 0; i < f.fireCount; i++) {
      const ix = i * 3;
      f.firePos[ix] += f.fireVel[ix] * dt;
      f.firePos[ix + 1] += f.fireVel[ix + 1] * dt;
      f.firePos[ix + 2] += f.fireVel[ix + 2] * dt;
      if (f.firePos[ix + 1] > 4.2) {
        const fi = f.fireBase[i];
        f.firePos[ix] = f.fires[fi].x + (Math.random() - 0.5) * 2.0;
        f.firePos[ix + 1] = 0.4 + Math.random() * 0.6;
        f.firePos[ix + 2] = f.fires[fi].z + (Math.random() - 0.5) * 2.0;
        f.fireVel[ix + 1] = 0.7 + Math.random() * 0.9;
      }
    }
    f.firePoints.geometry.attributes.position.needsUpdate = true;
    for (let i = 0; i < f.smokeCount; i++) {
      const ix = i * 3;
      f.smokePos[ix] += f.smokeVel[ix] * dt;
      f.smokePos[ix + 1] += f.smokeVel[ix + 1] * dt;
      f.smokePos[ix + 2] += f.smokeVel[ix + 2] * dt;
      if (f.smokePos[ix + 1] > 8.5) {
        const fi = f.smokeBase[i];
        f.smokePos[ix] = f.fires[fi].x + (Math.random() - 0.5) * 2.4;
        f.smokePos[ix + 1] = 1.8 + Math.random() * 0.6;
        f.smokePos[ix + 2] = f.fires[fi].z + (Math.random() - 0.5) * 2.4;
      }
    }
    f.smokePoints.geometry.attributes.position.needsUpdate = true;
  }

  updateAmbientDust(dt) {
    const d = this.ambientDust;
    if (!d) return;
    const gust = Math.sin(this.time * 0.45) * 0.18;
    for (let i = 0; i < d.count; i++) {
      const ix = i * 3;
      d.pos[ix] += (d.vel[ix] + gust * 0.12) * dt;
      d.pos[ix + 1] += d.vel[ix + 1] * dt;
      d.pos[ix + 2] += (d.vel[ix + 2] + gust * 0.08) * dt;
      if (d.pos[ix] > 29.5) d.pos[ix] = -29.5;
      if (d.pos[ix] < -29.5) d.pos[ix] = 29.5;
      if (d.pos[ix + 2] > 29.5) d.pos[ix + 2] = -29.5;
      if (d.pos[ix + 2] < -29.5) d.pos[ix + 2] = 29.5;
      if (d.pos[ix + 1] > 8.2) d.pos[ix + 1] = 0.7;
      if (d.pos[ix + 1] < 0.7) d.pos[ix + 1] = 8.2;
    }
    d.points.geometry.attributes.position.needsUpdate = true;
  }

  /** Hot-swap the primary weapon quickly (sidebar quick loadout). */
  quickLoadout(id) {
    if (!['ar', 'sniper', 'shotgun'].includes(id)) return;
    this.settings.primary = id;
    const modes = ['ffa', 'thirst', 'zerog'];
    if (modes.includes(this.settings.mode) && ['playing', 'paused', 'armed'].includes(this.state)) {
      if (this.slots.primary && this.slots.primary.id !== id) {
        this.replaceSlot('primary', id);
        this.setAnnounce('LOADOUT SWAPPED', WEAPONS[id].name);
        this.audio.switchWeapon();
      }
    }
    if (this.onLoadoutChange) this.onLoadoutChange(id);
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
    this.assists = 0;
    this.headshots = 0;
    this.score = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this._lastKiller = '';
    this._multiCount = 0;
    this._lastKillAt = -99;
    this._bossKey = '';
    this._deathKey = '';
    this.scoreboardOpen = false;
    if (this.dom.scoreboard) this.dom.scoreboard.classList.remove('show');
    if (this.dom['boss-bar']) this.dom['boss-bar'].classList.remove('show');
    if (this.dom['death-info']) this.dom['death-info'].classList.remove('show');
    this.matchTime = mode.time;
    this.timePlayed = 0;
    this.raceTier = 0;
    this.time = 0;
    this.teamKills = [0, 0];
    this.wantedLevel = 0;
    this.wantedDecay = 0;
    this.killStreak = 0;
    this._lowHpShown = false;
    const wasted = this.dom.wasted;
    if (wasted) wasted.classList.remove('show');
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
    p.armor = p.maxArmor;
    p.medkits = 2;
    p.grenades = 2;
    p.alive = true;
    p.respawnTimer = 0;
    p.spawnProtect = 1.2;
    p.vel.set(0, 0, 0);
    p.crouching = false;
    p.slideT = 0;
    p.slideCd = 0;
    p.eye = EYE;
    p.onGround = true;
    p.pitch = 0;
    this.input.touchCrouch = false;
    this.input.touch.x = 0;
    this.input.touch.y = 0;
    this.input.touch.active = false;
    this.input.fire = false;
    this.input.ads = false;
    this._lookTouch = null;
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
      const primaryId = WEAPONS[this.settings.primary] ? this.settings.primary : 'ar';
      this.addSlot('primary', primaryId);
      this.addSlot('secondary', 'pistol');
      if (this.settings.allGuns) this.addSlot('special', 'golden');
      this.equipSlot('primary', true);
    }

    // bots (player count drives lobby size; teams split fairly)
    const total = Math.max(2, Math.min(16, Number(this.settings.playerCount) || 8));
    const isTeam = !!mode.team;
    let enemyCount, friendlyCount;
    if (isTeam) {
      const teamSize = Math.max(1, Math.floor(total / 2));
      enemyCount = total - teamSize;
      friendlyCount = teamSize - 1;
    } else {
      enemyCount = total - 1;
      friendlyCount = 0;
    }
    const names = [...BOT_NAMES].sort(() => Math.random() - 0.5);
    const villainOrder = [...VILLAIN_IDS].sort(() => Math.random() - 0.5);
    let idCounter = 0;
    for (let i = 0; i < friendlyCount; i++) {
      const arch = villainOrder[(i + 2) % villainOrder.length];
      const bot = new Bot(idCounter++, names[idCounter % names.length], diff, this.scene, 0, arch);
      bot.sniper = modeId === 'sniper';
      const spawn = this.pickBotSpawn();
      bot.spawn(spawn);
      bot.yaw = Math.atan2(p.pos.x - spawn.x, p.pos.z - spawn.z);
      this.bots.push(bot);
    }
    for (let i = 0; i < enemyCount; i++) {
      const arch = villainOrder[i % villainOrder.length];
      const bot = new Bot(idCounter++, VILLAINS[arch].name, diff, this.scene, 1, arch);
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
    if (this.dom['mode-label']) this.dom['mode-label'].textContent = mode.name.toUpperCase();
    if (this.dom['arena-label']) this.dom['arena-label'].textContent = def.name;
    this._ammoKey = '';
    if (this.dom['killfeed']) this.dom['killfeed'].innerHTML = '';
    if (this.dom['dmg-ring']) this.dom['dmg-ring'].innerHTML = '';
    this._refreshSlotHud();
    this.killStreak = 0;
    this._lowHpShown = false;
    this._clutchShown = false;
    this._tauntCooldown = 0;
    this.showJohnWick('🕶️ People keep asking if I\'m back... Yeah, I\'m thinking I\'m back.');
    this._syncCamera();
    this.applyCrosshairStyle();
    this.updateViewModel(0.016, true);
    this.updateHud(0.016);
  }

  applyCrosshairStyle() {
    const el = this.dom.crosshair;
    if (!el) return;
    const size = clamp(Number(this.settings.crosshairSize) || 9, 4, 16);
    const gap = clamp(Number(this.settings.crosshairGap) || 8, 2, 20);
    el.style.setProperty('--ch-color', this.settings.crosshairColor || '#f4fff0');
    el.style.setProperty('--ch-size', `${size}px`);
    el.style.setProperty('--ch-gap', `${gap}px`);
    el.style.setProperty('--ch-thick', `${size >= 12 ? 3 : 2}px`);
  }

  renderScoreboard() {
    const body = this.dom['score-body'];
    if (!body) return;
    const rows = [{
      name: this.settings.name || 'PLAYER', you: true,
      kills: this.kills, deaths: this.deaths, assists: this.assists, score: this.score,
    }];
    for (const b of this.bots) {
      rows.push({
        name: b.team === 0 ? `${b.name} [ALLY]` : `${b.villain ? b.villain.emoji : ''} ${b.name}`,
        you: false, kills: b.kills || 0, deaths: b.deaths || 0, assists: 0, score: (b.kills || 0) * 100,
      });
    }
    rows.sort((a, b) => b.kills - a.kills || b.score - a.score);
    body.innerHTML = rows.slice(0, 16).map((r, i) => `<tr class="${r.you ? 'you' : ''}"><td>${i + 1}</td><td>${escapeHtml(r.name)}</td><td>${r.kills}</td><td>${r.deaths}</td><td>${r.assists || 0}</td><td>${r.score}</td></tr>`).join('');
  }

  _faceCenter() {
    const p = this.player;
    const dx = 0 - p.pos.x;
    const dz = 0 - p.pos.z;
    p.yaw = Math.atan2(-dx, -dz);
  }

  _goldenAllowed() {
    return ['ffa', 'thirst', 'zerog', 'tdm', 'squad'].includes(this.settings.mode);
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
    const wasted = this.dom.wasted;
    if (wasted) wasted.classList.remove('show');
    const p = this.player;
    const s = this.pickPlayerSpawn();
    p.pos.set(s.x, 0, s.z);
    p.vel.set(0, 0, 0);
    p.hp = p.maxHp;
    p.armor = p.maxArmor;
    p.medkits = 2;
    p.grenades = 2;
    p.alive = true;
    p.respawnTimer = 0;
    p.spawnProtect = 1.2;
    p.onGround = true;
    if (this.dom['death-info']) this.dom['death-info'].classList.remove('show');
    this._deathKey = '';
    p.crouching = false;
    p.slideT = 0;
    p.slideCd = 0;
    p.pitch = 0;
    this._lowHpShown = false;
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
    if (this.godMode) return;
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
    if (this.godMode) {
      w.mag = def.mag;
      w.reserve = Infinity;
    }
    if (w.mag <= 0) {
      if (this.godMode) { w.mag = def.mag; }
      else if (w.reserve > 0 || (this.settings.mode === 'gunrace' && def.id === 'golden')) this.startReload();
      else { this.audio.empty(); w.cooldown = 0.25; }
      if (!this.godMode) return;
    }

    if (!this.godMode) w.mag--;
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
    if (this.scene) this.scene.updateMatrixWorld(true);
    const origin = this._v1.setFromMatrixPosition(this.camera.matrixWorld).clone();
    const fwd = new THREE.Vector3();
    this.camera.getWorldDirection(fwd);
    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0).normalize();
    const up = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 1).normalize();

    const spread = this.adsT > 0.5 ? def.adsSpread : def.spread;
    const muzzleWorld = new THREE.Vector3();
    if (w.vm && w.vm.group.parent) {
      w.vm.group.updateWorldMatrix(true, true);
      muzzleWorld.copy(w.vm.muzzle).applyMatrix4(w.vm.group.matrixWorld);
    } else {
      muzzleWorld.copy(origin);
    }
    // shell ejection, barrel smoke and recoil screen shake
    const ejectWorld = new THREE.Vector3();
    if (w.vm && w.vm.group.parent) {
      w.vm.group.updateWorldMatrix(true, true);
      ejectWorld.copy(w.vm.eject).applyMatrix4(w.vm.group.matrixWorld);
    } else {
      ejectWorld.copy(origin);
    }
    this.spawnShell(ejectWorld, right, up, fwd);
    this.spawnSmoke(muzzleWorld, fwd);
    this.shake = Math.max(this.shake, def.sound === 'pistol' ? 0.12 : 0.28);

    let hitAny = false;
    let killedAny = false;
    let headHit = false;
    let lastHitPoint = null;

    for (let i = 0; i < def.pellets; i++) {
      const dir = fwd.clone()
        .addScaledVector(right, (Math.random() * 2 - 1) * spread)
        .addScaledVector(up, (Math.random() * 2 - 1) * spread)
        .normalize();
      const res = this.raycastShot(origin, dir, def.range);
      if (res.bot) {
        if (res.bot.team === 0) continue; // friendly fire off
        const isHead = res.part === 'head';
        const dmg = def.damage * (isHead ? def.headMult : 1);
        res.bot.playerHitT = this.timePlayed;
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
        if (res.normal) {
          this.spawnSparks(res.point, res.normal, 4);
          this.spawnBulletHole(res.point, res.normal);
        }
      }
      if (i === 0) lastHitPoint = res.point;
      if (i === 0 && def.pellets === 1) {
        this.tracer(muzzleWorld, res.point, def.gold ? 0xffd257 : 0xffe0a0, def.sound === 'sniper' ? 0.1 : 0.05);
      }
    }

    // Launchers detonate at the impact point with splash damage.
    if (def.kind === 'launcher' && lastHitPoint) {
      const ep = lastHitPoint.clone();
      if (ep.distanceTo(p.pos) > 2.2) this._explode(ep, 0);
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
    this.grenades.push({ mesh, vel, fuse: 1.65, bounces: 0, ownerTeam: 0 });
    this.audio.throwG();
    this.addFeed('<b>FRAG</b> thrown');
  }

  /** Thrown by THE ANARCHIST: lobbed frag aimed at the target. */
  spawnBotGrenade(bot, targetPos) {
    if (!bot || bot.dead || !this.world) return;
    const mesh = new THREE.Mesh(this.grenadeGeo, this.grenadeMat);
    const start = new THREE.Vector3(bot.pos.x, 1.45, bot.pos.z);
    mesh.position.copy(start);
    mesh.scale.setScalar(1.15);
    this.scene.add(mesh);
    const dx = targetPos.x - start.x;
    const dz = targetPos.z - start.z;
    const d = Math.hypot(dx, dz) || 1;
    const vel = new THREE.Vector3((dx / d) * Math.min(14, 7 + d * 0.35), 5.2, (dz / d) * Math.min(14, 7 + d * 0.35));
    this.grenades.push({ mesh, vel, fuse: 1.9, bounces: 0, ownerTeam: 1 });
    this.audio.throwG();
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
      this.landDip = Math.min(1, this.landDip + 0.55);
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
    this._rc.camera = this.camera;
    this._rc.far = dist;
    const hits = this._rc.intersectObjects(this.world.meshes, false);
    this._rc.far = 400;
    return hits.length === 0;
  }

  raycastWorld(origin, dir, maxDist) {
    this._rc.set(origin, dir);
    this._rc.camera = this.camera;
    this._rc.far = maxDist;
    const hits = this._rc.intersectObjects(this.world.meshes, false);
    this._rc.far = 400;
    return hits.length ? hits[0].distance : maxDist;
  }

  raycastShot(origin, dir, range) {
    this._rc.set(origin, dir);
    this._rc.camera = this.camera;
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
      const n = new THREE.Vector3();
      if (worldHit.face) n.copy(worldHit.face.normal).transformDirection(worldHit.object.matrixWorld);
      else n.set(0, 1, 0);
      return { bot: null, hit: true, point: worldHit.point.clone(), normal: n, dist: worldHit.distance, part: null };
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
    if (this.godMode || p.spawnProtect > 0) return;
    if (!p.alive) return;
    let dmg = amount;
    if (p.armor > 0) {
      const absorbed = Math.min(p.armor, dmg * 0.6);
      p.armor -= absorbed;
      dmg -= absorbed;
    }
    p.hp -= dmg;
    this.shake = Math.max(this.shake, Math.min(1.4, 0.3 + amount * 0.03));
    this.hurtT = Math.max(this.hurtT, 0.4);
    if (fromPos) this.showDamageArc(fromPos);
    this.audio.hurt();
    if (p.hp > 0 && p.hp < 25 && !this._lowHpShown) {
      this._lowHpShown = true;
      this.showJohnWick('🩸 Everything\'s got a price. I\'m still standing.');
      this.showClutch(TAGLINES[13], 'LOW HP — STAY SHARP');
    }
    if (p.hp <= 0) {
      p.hp = 0;
      this.killPlayer(attackerName || 'Enemy');
    }
  }

  damageBot(bot, amount, fromPos, attackerTeam) {
    if (!bot || bot.dead) return false;
    if (attackerTeam !== undefined && attackerTeam === bot.team) return false; // friendly fire guard
    const recentlyHitByPlayer = Math.abs(this.timePlayed - (bot.playerHitT ?? -99)) < 6;
    const died = bot.takeDamage(amount, fromPos);
    if (died) {
      if (attackerTeam !== undefined && attackerTeam === 0 && bot.team === 1) {
        this.assists++;
        this.score += 25;
        this.addFeed(`<b>ASSIST</b> +25 · ${escapeHtml(bot.name)} down`);
      }
      if (MODES[this.settings.mode] && MODES[this.settings.mode].team) {
        if (attackerTeam === 0) this.teamKills[0]++;
        else if (attackerTeam === 1) this.teamKills[1]++;
      }
      // respawn scheduling handled in bot update via respawnTimer
    }
    return died;
  }

  killPlayer(by) {
    const p = this.player;
    if (!p.alive) return;
    p.alive = false;
    const wasted = this.dom.wasted;
    if (wasted) wasted.classList.add('show');
    p.respawnTimer = 3;
    p.crouching = false;
    this.deaths++;
    this.killStreak = 0;
    if (MODES[this.settings.mode] && MODES[this.settings.mode].team) this.teamKills[1]++;
    this.audio.death();
    this.showJohnWick('⚰️ Tell them... tell them all... whoever comes, I\'ll kill them.');
    this._lastKiller = by || 'Thirst';
    if (this.dom['death-info']) this.dom['death-info'].classList.add('show');
    const killer = this.bots.find((b) => !b.dead && b.team === 1 && b.name === by);
    if (killer) {
      killer.kills = (killer.kills || 0) + 1;
      this.botTaunt(killer, 'kill', true);
    }
    this.addFeed(`<b class="bad kf-you">${escapeHtml(by || 'Thirst')}</b>${weaponIconSvg('assault')}<span class="kf-victim">YOU</span>`, true);
    this.setAnnounce('YOU ARE DOWN', `Respawning in 3…`);
  }

  onBotKilled(bot, headshot, def) {
    if (bot.team === 0) return; // never count friendly (shouldn't happen)
    this.kills++;
    this.killStreak++;
    // multi-kill window (2.6s between kills)
    if (this.timePlayed - this._lastKillAt < 2.6) this._multiCount = (this._multiCount || 0) + 1;
    else this._multiCount = 1;
    this._lastKillAt = this.timePlayed;
    const multiLabel = this._multiCount >= 4 ? 'MULTI KILL' : this._multiCount === 3 ? 'TRIPLE KILL' : this._multiCount === 2 ? 'DOUBLE KILL' : '';
    const bossName = bot.villain ? `${bot.villain.emoji} ${bot.villain.name}` : bot.name;
    if (multiLabel) {
      this.setAnnounce(multiLabel, `${bossName} eliminated`);
      this.audio.announce();
    } else if (!headshot && this._multiCount === 1 && this.kills > 0 && this.killStreak === 1) {
      this.setAnnounce('TARGET DOWN', `${bossName} eliminated`);
    }
    // John Wick combat banter
    if (headshot) {
      const lines = ['🎯 One bullet. One problem solved.', '🎯 Precision isn\'t luck. It\'s discipline.'];
      this.showJohnWick(lines[Math.floor(Math.random() * lines.length)]);
    }
    const streakLine = { 3: TAGLINES[3], 5: TAGLINES[7], 7: TAGLINES[11], 10: TAGLINES[12] }[this.killStreak];
    if (streakLine) {
      this.showJohnWick(`🔥 ${streakLine}`);
      this.setAnnounce(`KILLSTREAK ×${this.killStreak}`, streakLine);
      this.audio.bassStinger();
      if (this.killStreak >= 5) { try { if (this.cg) this.cg.happytime(); } catch (e) {} }
    }
    if (this.player.alive && this.player.hp < 30 && !this._clutchShown) {
      this._clutchShown = true;
      this.showClutch(TAGLINES[18], 'CLUTCH KILL — NO REGRETS');
    }
    // wanted level rises with each kill
    this.wantedLevel = Math.min(5, this.wantedLevel + 1);
    this.wantedDecay = 12;
    if (MODES[this.settings.mode] && MODES[this.settings.mode].team) this.teamKills[0]++;
    if (headshot) this.headshots++;
    this.score += 100 + (headshot ? 50 : 0);
    const tag = headshot ? 'HEADSHOT' : '';
    const kind = def && def.kind ? def.kind : 'assault';
    this.addFeed(`<b class="kf-you">YOU</b>${weaponIconSvg(kind)}<span class="kf-victim">${escapeHtml(bot.name)}</span>${tag ? `<span class="tag">${tag}</span>` : ''}`);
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
      const m = new THREE.MeshLambertMaterial({ color: 0x2bd66b, emissive: 0x1c9a48, emissiveIntensity: 0.9, roughness: 0.4 });
      const m2 = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.3 });
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), m);
      b.rotation.set(0.3, 0.5, 0.2);
      g.add(b);
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.11, 0.12), m2);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 0.12), m2);
      g.add(c1, c2);
    } else if (type === 'ammo') {
      const m = new THREE.MeshLambertMaterial({ color: 0xffb347, emissive: 0xa0681a, emissiveIntensity: 0.8, roughness: 0.45 });
      const m2 = new THREE.MeshLambertMaterial({ color: 0x2a2f38, roughness: 0.6, metalness: 0.5 });
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.28, 0.3), m);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.32), m2);
      lid.position.y = 0.17;
      g.add(b, lid);
    } else if (type === 'armor') {
      const m = new THREE.MeshLambertMaterial({ color: 0x4db8ff, emissive: 0x1a6fa8, emissiveIntensity: 1.2, roughness: 0.3, metalness: 0.5 });
      const m2 = new THREE.MeshLambertMaterial({ color: 0xdfe9f5, emissive: 0x7fb8e0, emissiveIntensity: 0.5, roughness: 0.3 });
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.12, 8), m);
      plate.rotation.x = Math.PI / 2;
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.34, 0.08), m2);
      g.add(plate, core);
    } else {
      const m = new THREE.MeshLambertMaterial({ color: 0xffc63a, emissive: 0x9a6a00, emissiveIntensity: 0.85, roughness: 0.25, metalness: 0.9 });
      const m2 = new THREE.MeshLambertMaterial({ color: 0x6e5a22, roughness: 0.5, metalness: 0.6 });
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
      } else if (pk.type === 'armor') {
        if (p.armor >= p.maxArmor) continue;
        p.armor = Math.min(p.maxArmor, p.armor + 50);
        pk.timer = pk.respawn;
        this.audio.pickup();
        this.addFeed('<b>PICKUP</b> Armor +50 AP');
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
        this._explode(pos.clone(), g.ownerTeam || 0);
        this.scene.remove(g.mesh);
        this.grenades.splice(i, 1);
      }
    }
  }

  _explode(pos, ownerTeam = 0) {
    const RAD = 6;
    const distP = Math.hypot(this.player.pos.x - pos.x, this.player.pos.y + 1 - pos.y, this.player.pos.z - pos.z);
    this.audio.explosion(distP);
    this.shake = Math.max(this.shake, Math.max(0, 1.7 * (1 - distP / 22)));
    this.flashLight.position.copy(pos);
    this.flashLight.intensity = 9;
    this.flashT = 0.25;
    this.spawnImpact(pos, 0xffb066);
    this.spawnSparks(pos, new THREE.Vector3(0, 1, 0), 12);
    for (let i = 0; i < 3; i++) this.spawnSmoke(pos, new THREE.Vector3((Math.random() - 0.5) * 2, 1, (Math.random() - 0.5) * 2).normalize());

    for (const bot of this.bots) {
      if (ownerTeam !== 0) continue; // enemy frags do not hurt enemy bots
      if (bot.dead) continue;
      if (bot.team === 0) continue; // player's frag does not hurt teammates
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

  // ===================================================================
  // Particles: shell casings, muzzle smoke, sparks, bullet-hole decals
  // ===================================================================
  spawnShell(pos, right, up, fwd) {
    const budget = this.swasCfg ? this.swasCfg.particles : 1;
    if (budget < 0.45 && Math.random() > 0.6) return;
    const s = this.shells.find((x) => x.life <= 0);
    if (!s) return;
    s.life = s.maxLife;
    s.rest = false;
    s.mesh.visible = true;
    s.mesh.position.copy(pos);
    s.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    s.vel.copy(right).multiplyScalar(1.9 + Math.random() * 0.7)
      .addScaledVector(up, 1.4 + Math.random() * 0.8)
      .addScaledVector(fwd, -0.4 + Math.random() * 0.5);
  }

  spawnSmoke(pos, fwd) {
    const budget = this.swasCfg ? this.swasCfg.particles : 1;
    const wid = this.world?.def?.id;
    const varanasi = wid === 'bhu' || wid === 'ghats' || wid === 'burning' || wid === 'kashi';
    const chance = varanasi ? 0.58 + budget * 0.42 : 0.35 + budget * 0.65;
    if (Math.random() > chance) return;
    const s = this.smoke.find((x) => x.life <= 0);
    if (!s) return;
    s.life = s.maxLife;
    s.sprite.visible = true;
    s.sprite.position.copy(pos).addScaledVector(fwd, 0.12);
    s.mat.opacity = varanasi ? 0.42 : 0.32;
    s.mat.color.setHex(varanasi ? 0xd9c4a0 : 0xb8bcc4);
    s.sprite.scale.setScalar(0.1);
    s.vel.copy(fwd).multiplyScalar(0.9 + Math.random() * 0.7);
    s.vel.y += 0.55 + Math.random() * 0.4;
    s.vel.x += (Math.random() - 0.5) * 0.4;
    s.vel.z += (Math.random() - 0.5) * 0.4;
  }

  spawnSparks(point, normal, count = 4) {
    const budget = this.swasCfg ? this.swasCfg.particles : 1;
    const n = Math.max(1, Math.round(count * (0.4 + budget * 0.8)));
    for (let k = 0; k < n; k++) {
      const s = this.sparks.find((x) => x.life <= 0);
      if (!s) return;
      s.life = s.maxLife * (0.6 + Math.random() * 0.6);
      s.mesh.visible = true;
      s.mat.opacity = 1;
      s.mesh.position.copy(point).addScaledVector(normal, 0.03);
      s.mesh.scale.setScalar(0.5 + Math.random() * 0.8);
      s.vel.set(
        normal.x * 2 + (Math.random() - 0.5) * 4,
        normal.y * 1.5 + 1.0 + Math.random() * 2.2,
        normal.z * 2 + (Math.random() - 0.5) * 4
      );
    }
  }

  spawnBulletHole(point, normal) {
    const h = this.bulletHoles.find((x) => x.life <= 0) || this.bulletHoles.reduce((a, b) => (a.life < b.life ? a : b));
    if (!h) return;
    h.life = h.maxLife;
    h.mesh.visible = true;
    h.mat.opacity = 1;
    h.mesh.position.copy(point).addScaledVector(normal, 0.014);
    h.mesh.lookAt(this._v1.copy(point).add(normal));
    h.mesh.rotateZ(Math.random() * Math.PI * 2);
    const sc = 0.14 + Math.random() * 0.07;
    h.mesh.scale.set(sc, sc, sc);
  }

  _updateParticles(dt) {
    for (const s of this.smoke) {
      if (s.life <= 0) continue;
      s.life -= dt;
      if (s.life <= 0) { s.sprite.visible = false; s.mat.opacity = 0; continue; }
      const k = s.life / s.maxLife;
      s.sprite.position.addScaledVector(s.vel, dt);
      s.vel.multiplyScalar(Math.max(0, 1 - dt * 1.6));
      s.mat.opacity = 0.34 * k;
      s.sprite.scale.setScalar(0.1 + (1 - k) * 1.3 * s.grow);
    }
    for (const s of this.shells) {
      if (s.life <= 0) continue;
      s.life -= dt;
      if (s.life <= 0) { s.mesh.visible = false; continue; }
      if (!s.rest) {
        s.vel.y += GRAVITY * 0.6 * dt;
        s.mesh.position.addScaledVector(s.vel, dt);
        s.mesh.rotation.x += dt * 14;
        s.mesh.rotation.z += dt * 9;
        const floor = this.player.pos.y + 0.02;
        if (s.mesh.position.y < floor && s.vel.y < 0) {
          s.mesh.position.y = floor;
          s.vel.y = Math.abs(s.vel.y) * 0.32;
          s.vel.x *= 0.55;
          s.vel.z *= 0.55;
          if (s.vel.y < 0.6) s.rest = true;
        }
      }
    }
    for (const s of this.sparks) {
      if (s.life <= 0) continue;
      s.life -= dt;
      if (s.life <= 0) { s.mesh.visible = false; s.mat.opacity = 0; continue; }
      s.vel.y += GRAVITY * 0.5 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.rotation.x += dt * 16;
      s.mesh.rotation.y += dt * 12;
      s.mat.opacity = Math.max(0, s.life / s.maxLife);
    }
    for (const h of this.bulletHoles) {
      if (h.life <= 0) continue;
      h.life -= dt;
      if (h.life <= 0) { h.mesh.visible = false; h.mat.opacity = 0; continue; }
      h.mat.opacity = Math.min(1, h.life / 1.6);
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
    let rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (!isFinite(rawDt) || rawDt <= 0) rawDt = 0.016;
    rawDt = Math.min(rawDt, 1);
    let dt = Math.min(rawDt, 0.05);

    // FPS / simulated ping use the real frame time
    this._frames++;
    this._frameT += rawDt;
    if (this._frameT >= 0.5) {
      this.fps = Math.round(this._frames / this._frameT);
      this._frames = 0;
      this._frameT = 0;
    }
    this._pingT -= dt;
    if (this._pingT <= 0) {
      this._pingT = 1.2;
      const base = { eu: 14, us: 62, asia: 118 }[this.settings.serverRegion] || 14;
      this.ping = base + Math.round(Math.random() * 22);
    }

    // SWAS adaptive scaling samples every frame's real delta
    if (this.swas) this.swas.sample(rawDt * 1000);

    if (this.perfDebugEl) {
      const info = this.renderer.info && this.renderer.info.render;
      const dc = (info && info.calls) || 0;
      const tier = this.swas ? this.swas.tier : '?';
      this.perfDebugEl.textContent = `FPS ${this.fps} | ${(rawDt * 1000).toFixed(1)}ms | calls ${dc} | SWAS ${tier}`;
    }

    if (this.adActive) {
      // freeze gameplay while an ad is showing
    } else if (this.state === 'playing') {
      this.update(dt);
    } else if (this.state === 'menu') {
      this.updatePreview(dt);
    } else if (this.state === 'paused' || this.state === 'armed') {
      this.updateViewModel(dt, true);
    }
    if (this.post && this.swasCfg && this.swasCfg.post !== false) {
      this.post.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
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
    if (this.wantedDecay > 0) {
      this.wantedDecay -= dt;
      if (this.wantedDecay <= 0 && this.wantedLevel > 0) {
        this.wantedLevel = Math.max(0, this.wantedLevel - 1);
        this.wantedDecay = this.wantedLevel > 0 ? 8 : 0;
      }
    }
    const p = this.player;
    const mode = MODES[this.settings.mode];
    this.shake = Math.max(0, this.shake - dt * 2.8);
    this.landDip = Math.max(0, this.landDip - dt * 3.4);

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
    this._updateParticles(dt);

    // ---- mode rules ----
    if (mode.drain && p.alive) {
      p.hp -= mode.drain * dt;
      if (p.hp <= 0) {
        p.hp = 0;
        this.killPlayer('Thirst');
      }
    }

    this.matchTime -= dt;
    const teamMode = !!mode.team;
    const endNow = teamMode
      ? (this.teamKills[0] >= mode.target || this.teamKills[1] >= mode.target || this.matchTime <= 0)
      : (this.kills >= mode.target || this.matchTime <= 0);
    if (endNow) {
      this.endMatch();
      return;
    }

    this.updateViewModel(dt);
    this.updateAmbientDust(dt);
    this.updateAmbientFire(dt);
    this.updateHud(dt);
  }

  _updatePlayerMovement(dt, mode) {
    const p = this.player;
    const k = this.input.keys;
    const grav = mode.gravity ?? GRAVITY;
    const jumpV = mode.jump ?? JUMP;

    const crouchHeld = k.has('KeyC') || this.input.touchCrouch;
    const shiftHeld = k.has('ShiftLeft') || k.has('ShiftRight') || this.input.touchSprint;
    const tmove = this.input.touch;
    let f = (k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0) - (tmove.active ? tmove.y : 0);
    let s = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0) + (tmove.active ? tmove.x : 0);
    const len = Math.hypot(f, s);
    if (len > 1) { f /= len; s /= len; }
    const sinY = Math.sin(p.yaw);
    const cosY = Math.cos(p.yaw);
    const wx = -sinY * f + cosY * s;
    const wz = -cosY * f - sinY * s;
    this.sprinting = !this.input.ads && f > 0.1 && shiftHeld && !p.slideT && !crouchHeld;
    p.crouching = crouchHeld || p.slideT > 0;

    // Slide: hold sprint and press crouch on the ground.
    if (p.slideCd > 0) p.slideCd = Math.max(0, p.slideCd - dt);
    if (crouchHeld && shiftHeld && p.onGround && p.slideT <= 0 && p.slideCd <= 0) {
      p.slideT = 0.7;
      p.slideCd = 1.2;
      const dl = Math.hypot(wx, wz) || 1;
      p.slideDirX = wx / dl;
      p.slideDirZ = wz / dl;
      this.audio.slide();
    }
    if (p.slideT > 0) {
      p.slideT = Math.max(0, p.slideT - dt);
      p.crouching = true;
      this.sprinting = false;
      const sp = 8.8 * (0.35 + 0.65 * (p.slideT / 0.7));
      const kk2 = Math.min(1, (p.onGround ? 9 : 2) * dt);
      p.vel.x += (p.slideDirX * sp - p.vel.x) * kk2;
      p.vel.z += (p.slideDirZ * sp - p.vel.z) * kk2;
    } else {
      const maxSpeed = (p.crouching ? 2.6 : this.sprinting ? 7.4 : 5.4) * (this.adsT > 0.5 ? 0.72 : 1);
      const accel = p.onGround ? 14 : 3.5;
      const kk = Math.min(1, accel * dt);
      p.vel.x += (wx * maxSpeed - p.vel.x) * kk;
      p.vel.z += (wz * maxSpeed - p.vel.z) * kk;
    }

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

    // eye height (slide sits lower than a normal crouch)
    const eyeT = p.slideT > 0 ? 0.88 : p.crouching ? CROUCH_EYE : EYE;
    p.eye += (eyeT - p.eye) * Math.min(1, 11 * dt);
  }

  _syncCamera() {
    const p = this.player;
    const s = this.shake;
    if (this.thirdPerson && p.alive) {
      const sinY = Math.sin(p.yaw);
      const cosY = Math.cos(p.yaw);
      const back = 2.6;
      const right = 0.55;
      const up = 1.55;
      // head-bob
      const bob = Math.sin(this.time * 7.5) * 0.03 * Math.min(1, Math.hypot(p.vel.x, p.vel.z) / 5);
      const camX = p.pos.x + sinY * back + cosY * right;
      const camZ = p.pos.z + cosY * back - sinY * right;
      const camY = p.pos.y + up + bob - this.landDip * 0.12;
      this.camera.position.set(camX, camY, camZ);
      this.camera.lookAt(p.pos.x, p.pos.y + 1.45, p.pos.z);
      this.camera.updateMatrixWorld(true);
      return;
    }
    const shX = s > 0.001 ? Math.sin(this.time * 73) * 0.04 * s : 0;
    const shY = s > 0.001 ? Math.sin(this.time * 87 + 1.3) * 0.035 * s : 0;
    this.camera.position.set(p.pos.x + shX, p.pos.y + p.eye - this.landDip * 0.12 + shY, p.pos.z);
    this.camera.rotation.y = p.yaw;
    this.camera.rotation.x = p.pitch + (s > 0.001 ? Math.sin(this.time * 61) * 0.006 * s : 0);
    this.camera.rotation.z = s > 0.001 ? Math.sin(this.time * 53 + 0.7) * 0.012 * s : 0;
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
      if (this.godMode) {
        w.reloadT = 0;
        w.mag = w.def.mag;
        w.reserve = Infinity;
      }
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

    // fov: ADS zoom plus sprint FOV kick, smoothed (base FOV comes from settings)
    const baseFov = Number(this.settings.fov) || BASE_FOV;
    const sprintKick = this.sprinting && !idle ? 5.5 * (1 - this.adsT) : 0;
    const targetFov = (w ? baseFov + (w.def.adsFov - baseFov) * this.adsT : baseFov) + sprintKick;
    const nextFov = idle ? targetFov : this.camera.fov + (targetFov - this.camera.fov) * Math.min(1, 11 * dt);
    if (Math.abs(this.camera.fov - nextFov) > 0.005) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }

    this.viewGroup.visible = (this.state === 'playing' || this.state === 'paused' || this.state === 'armed' || this.state === 'ended') && !this.thirdPerson;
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

      // weapon sway from walking, turning and sprinting
      const swayScale = (1 - this.adsT * 0.8) * (1 + (this.sprinting ? 0.6 : 0));
      const swX = this.lookDX * swayScale;
      const swY = this.lookDY * swayScale;
      const sprintDrop = this.sprinting && !idle ? 0.05 * (1 - this.adsT) : 0;
      const sprintTilt = this.sprinting && !idle ? 0.12 * (1 - this.adsT) : 0;
      this.lookDX *= Math.max(0, 1 - 9 * dt);
      this.lookDY *= Math.max(0, 1 - 9 * dt);

      w.vm.group.position.set(px + bobX + swX * 0.9, py + bobY - kick * 0.15 - swY * 0.8 - sprintDrop, pz + kick * 0.9);
      w.vm.group.rotation.x = kick * 1.5 + swY * 1.4;
      w.vm.group.rotation.y = -swX * 2.2;
      w.vm.group.rotation.z = Math.sin(this.time * 3.5) * 0.006 * (1 - this.adsT) - swX * 1.6 + sprintTilt;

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

  /** Contextual villain taunt popup anchored over the bot. */
  botTaunt(bot, kind = 'spot', force = false) {
    if (!bot || !bot.villain || bot.team !== 1) return;
    if (!force) {
      if (this.state !== 'playing') return;
      if (this._tauntCooldown > 0) return;
      if (kind === 'hit' && Math.random() > 0.2) return;
      if (kind === 'spot' && Math.random() > 0.4) return;
    }
    const lines = bot.villain.taunts || [];
    if (!lines.length) return;
    const line = TAGLINES[lines[Math.floor(Math.random() * lines.length)]];
    this._tauntCooldown = force ? 1.2 : 2.6;
    const layer = this.dom['taunt-layer'];
    if (!layer) return;
    const el = layer.querySelector('.taunt-pop') || layer;
    if (this.camera) {
      this.camera.updateMatrixWorld();
      const p = this._v1.set(bot.pos.x, bot.jumpY ? 3.0 : 2.85, bot.pos.z).project(this.camera);
      if (p.z > 1) return;
      el.style.left = `${clamp((p.x * 0.5 + 0.5) * 100, 12, 88)}%`;
      el.style.top = `${clamp((-p.y * 0.5 + 0.5) * 100, 10, 78)}%`;
    }
    el.innerHTML = `<span class="taunt-who" style="color:${bot.villain.color}">${bot.villain.emoji} ${escapeHtml(bot.villain.name)}</span><span class="taunt-line">“${escapeHtml(line)}”</span>`;
    el.classList.add('show');
    if (this._tauntTimer) clearTimeout(this._tauntTimer);
    this._tauntTimer = setTimeout(() => { if (el) el.classList.remove('show'); }, 2600);
    try { this.audio.botCue(bot.archetypeId); } catch (e) { /* ignore */ }
  }

  /** Clutch moment banner with a Sigma line. */
  showClutch(text, tag = 'CLUTCH') {
    const el = this.dom['clutch-banner'];
    if (!el) return;
    if (this.dom['clutch-text']) this.dom['clutch-text'].textContent = `“${text}”`;
    el.querySelector('.clutch-tag').textContent = tag;
    el.classList.add('show');
    if (this._clutchTimer) clearTimeout(this._clutchTimer);
    this._clutchTimer = setTimeout(() => { if (el) el.classList.remove('show'); }, 2400);
    try { this.audio.bassStinger(); } catch (e) { /* ignore */ }
  }

  showJohnWick(text) {
    if (!this.cinemaQuotes) return;
    if (this._cinemaCooldown > 0) return;
    const el = this.dom['jw-log'];
    if (!el) return;
    el.textContent = text;
    el.classList.add('show');
    if (this._jwTimer) clearTimeout(this._jwTimer);
    this._jwTimer = setTimeout(() => { if (el) el.classList.remove('show'); }, 4200);
    try { this.audio.bassStinger(); } catch (e) { /* ignore */ }
    this._cinemaCooldown = 6;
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
    if (this._cinemaCooldown > 0) this._cinemaCooldown = Math.max(0, this._cinemaCooldown - dt);
    if (this._tauntCooldown > 0) this._tauntCooldown = Math.max(0, this._tauntCooldown - dt);
    const p = this.player;
    const mode = MODES[this.settings.mode];
    const d = this.dom;
    try { this.audio.setMusicIntensity(0.2 + Math.min(5, this.wantedLevel || 0) * 0.16); } catch (err) { /* ignore */ }

    // Boss health bar: nearest living enemy villain
    const bossEl = d['boss-bar'];
    if (bossEl) {
      let boss = null;
      let bossD = Infinity;
      for (const b of this.bots) {
        if (b.dead || b.team !== 1) continue;
        const dd = Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z);
        if (dd < bossD) { bossD = dd; boss = b; }
      }
      if (boss && bossD < 40) {
        const key = `${boss.id}:${Math.ceil(boss.hp)}:${Math.round(boss.hp / boss.maxHp * 100)}`;
        if (key !== this._bossKey) {
          this._bossKey = key;
          if (d['boss-name']) d['boss-name'].textContent = boss.name;
          if (d['boss-title']) d['boss-title'].textContent = boss.villain ? boss.villain.title : 'Hostile';
          if (d['boss-emoji']) d['boss-emoji'].textContent = boss.villain ? boss.villain.emoji : '💀';
          if (d['boss-fill']) d['boss-fill'].style.width = `${Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100)).toFixed(1)}%`;
          bossEl.style.setProperty('--boss-color', boss.villain ? boss.villain.color : '#ff4d5e');
        }
        bossEl.classList.add('show');
      } else if (this._bossKey !== '') {
        this._bossKey = '';
        bossEl.classList.remove('show');
      }
    }

    // Death panel with killer, respawn countdown and match stats
    const deathEl = d['death-info'];
    if (deathEl) {
      const dead = !p.alive && (this.state === 'playing' || this.state === 'paused');
      deathEl.classList.toggle('show', dead);
      if (dead) {
        const secs = Math.max(0, Math.ceil(p.respawnTimer));
        const key = `${this._lastKiller}:${secs}:${this.kills}:${this.deaths}:${this.score}`;
        if (key !== this._deathKey) {
          this._deathKey = key;
          deathEl.innerHTML = `<span class="death-by">KILLED BY <b>${escapeHtml(this._lastKiller || 'UNKNOWN')}</b></span><span class="death-respawn">RESPAWN IN ${secs}</span><span class="death-stats">KILLS ${this.kills} · DEATHS ${this.deaths} · ASSISTS ${this.assists} · SCORE ${this.score}</span>`;
        }
      }
    }

    // Scoreboard refresh while Tab is held
    if (this.scoreboardOpen) {
      this._sbT -= dt;
      if (this._sbT <= 0) {
        this._sbT = 0.35;
        this.renderScoreboard();
      }
    }

    // health + armor
    const hpPct = clamp(p.hp / p.maxHp, 0, 1);
    if (d['hp-fill']) d['hp-fill'].style.width = `${(hpPct * 100).toFixed(1)}%`;
    if (d['hp-text']) d['hp-text'].textContent = String(Math.max(0, Math.ceil(p.hp)));
    if (d.hpBox) d.hpBox.classList.toggle('low', p.hp <= 30);
    const apPct = clamp(p.armor / p.maxArmor, 0, 1);
    if (d['ap-fill']) d['ap-fill'].style.width = `${(apPct * 100).toFixed(1)}%`;
    if (d['ap-text']) d['ap-text'].textContent = String(Math.max(0, Math.ceil(p.armor)));
    if (d.armorBox) d.armorBox.classList.toggle('low', p.armor <= 25);
    if (d.medkit) {
      d.medkit.textContent = `MEDKIT ×${p.medkits}`;
      d.medkit.classList.toggle('empty', p.medkits <= 0);
    }
    if (d.grenade) {
      d.grenade.textContent = `FRAG ×${p.grenades}`;
      d.grenade.classList.toggle('empty', p.grenades <= 0);
    }
    if (d['tactical-count']) {
      d['tactical-count'].textContent = `FRAG ×${p.grenades}`;
      d['tactical-count'].classList.toggle('empty', p.grenades <= 0);
    }

    // match
    if (d['score-text']) {
      const mode = MODES[this.settings.mode];
      d['score-text'].textContent = mode.team
        ? `YOU ${this.teamKills[0]} — ${this.teamKills[1]} ENEMY`
        : `${this.kills} / ${mode.target}`;
    }
    const t = Math.max(0, this.matchTime);
    const mm = Math.floor(t / 60);
    const ss = Math.floor(t % 60);
    if (d['timer-text']) d['timer-text'].textContent = `${mm}:${String(ss).padStart(2, '0')}`;

    // performance
    if (d['fps-text']) d['fps-text'].textContent = `${this.fps} FPS`;
    if (d['ping-text']) d['ping-text'].textContent = `${this.ping} MS`;

    // wanted level stars
    const wantedEl = d.wanted;
    if (wantedEl) {
      wantedEl.querySelectorAll('.w-star').forEach((st) => {
        const i = Number(st.dataset.i);
        st.classList.toggle('on', i <= this.wantedLevel);
      });
      wantedEl.classList.toggle('flash', this.wantedLevel > 0);
    }

    // cheat indicator
    const cheatInd = d['cheat-ind'];
    if (cheatInd) {
      if (this.godMode) {
        cheatInd.textContent = '[CHEAT: GODMODE ACTIVE]';
        cheatInd.classList.add('show');
      } else {
        cheatInd.classList.remove('show');
      }
    }

    // weapon
    const w = this.weapon;
    if (w) {
      if (d['weapon-name']) d['weapon-name'].textContent = w.def.name;
      if (this.godMode) {
        if (d['ammo-text']) d['ammo-text'].textContent = '∞';
        if (d['ammo-reserve']) d['ammo-reserve'].textContent = ' / ∞';
      } else {
        if (d['ammo-text']) d['ammo-text'].textContent = String(w.mag);
        if (d['ammo-reserve']) d['ammo-reserve'].textContent = `/ ${w.reserve}`;
      }
      if (d.ammoBox) d.ammoBox.classList.toggle('low', w.mag <= Math.max(1, Math.ceil(w.def.mag * 0.2)));
      if (d['ammo-icons']) {
        const pips = Math.min(12, w.def.mag);
        const filled = Math.ceil((w.mag / w.def.mag) * pips);
        const key = `${pips}:${filled}`;
        if (key !== this._ammoKey) {
          this._ammoKey = key;
          let html = '';
          for (let i = 0; i < pips; i++) html += `<i class="${i < filled ? 'on' : ''}"></i>`;
          d['ammo-icons'].innerHTML = html;
        }
      }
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
      ctx.fillStyle = pk.type === 'health' ? '#7dff5e' : pk.type === 'ammo' ? '#ffb347' : pk.type === 'armor' ? '#4db8ff' : '#ffd257';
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
      const friendly = b.team === 0;
      const col = friendly ? '#4db8ff' : '#ff4d5e';
      const colFaint = friendly ? 'rgba(77,184,255,0.42)' : 'rgba(255,77,94,0.42)';
      let loud = friendly || dist < 11 || b.firedRecently > 0;
      if (!loud) {
        const te = this._v2.set(b.pos.x, 1.4, b.pos.z);
        loud = dist < 20 && this.hasLOS(eye, te);
      }
      if (loud) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(bx, by, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = friendly ? 'rgba(77,184,255,0.45)' : 'rgba(255,77,94,0.45)';
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = colFaint;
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

function weaponIconSvg(kind = 'assault') {
  const paths = {
    assault: 'M2 6h18v2h3v2h2v2h-8l-1 3h-4l-1-3h-4l-2 3H3l1-3H2z',
    shotgun: 'M2 6h19v3h4v2h4v2h-7l-1 2h-5l-1-2H9l-2 3H3l1-3H2z',
    sniper: 'M1 7h15v2h12v2h4v2h-7l-1 3h-4l-1-3h-4l-2 3H8l1-3H5L3 9H1z',
    pistol: 'M10 5h13v4h2v2h-9l-2 5h-6l1-5h-3z',
    golden: 'M10 5h13v4h2v2h-9l-2 5h-6l1-5h-3z',
  };
  const d = paths[kind] || paths.assault;
  return `<svg class="kf-ico" viewBox="0 0 32 16" aria-hidden="true"><path d="${d}"/></svg>`;
}
