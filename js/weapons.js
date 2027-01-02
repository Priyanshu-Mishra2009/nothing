import * as THREE from 'three';
import { getGearTextures } from './textures.js';

// Weapon definitions. All values are tuned for an arcade-tactical feel.
export const WEAPONS = {
  ar: {
    id: 'ar',
    name: 'VK-7 Assault Rifle',
    short: 'AR',
    slot: 'primary',
    kind: 'assault',
    desc: 'Full-auto workhorse. Good at every range.',
    auto: true,
    damage: 21,
    headMult: 1.8,
    rpm: 640,
    mag: 30,
    reserveStart: 120,
    reserveMax: 180,
    reload: 1.9,
    pellets: 1,
    spread: 0.011,
    adsSpread: 0.004,
    recoil: 0.012,
    range: 90,
    adsFov: 52,
    sound: 'rifle',
    body: 0x2c3340,
    accent: 0x63d2ff,
    muzzleZ: -0.68,
    hipPos: [0.33, -0.31, -0.72],
    adsPos: [0, -0.118, -0.34],
    kick: 0.055,
  },
  shotgun: {
    id: 'shotgun',
    name: 'Breacher Tactical Shotgun',
    short: 'SG',
    slot: 'primary',
    kind: 'shotgun',
    desc: 'Eight pellets per shell. Deadly up close.',
    auto: false,
    damage: 10,
    headMult: 1.3,
    rpm: 80,
    mag: 6,
    reserveStart: 36,
    reserveMax: 48,
    reload: 2.4,
    pellets: 8,
    spread: 0.055,
    adsSpread: 0.04,
    recoil: 0.036,
    range: 30,
    adsFov: 58,
    sound: 'shotgun',
    body: 0x3a2f28,
    accent: 0xffb347,
    muzzleZ: -0.6,
    hipPos: [0.33, -0.32, -0.68],
    adsPos: [0, -0.13, -0.34],
    kick: 0.09,
  },
  sniper: {
    id: 'sniper',
    name: 'Longbow Rail-Sniper',
    short: 'SNP',
    slot: 'primary',
    kind: 'sniper',
    desc: 'Bolt-action railgun. One clean shot ends most fights.',
    auto: false,
    damage: 92,
    headMult: 2.2,
    rpm: 52,
    mag: 5,
    reserveStart: 20,
    reserveMax: 30,
    reload: 2.7,
    pellets: 1,
    spread: 0.032,
    adsSpread: 0.0006,
    recoil: 0.05,
    range: 170,
    adsFov: 20,
    scope: true,
    sound: 'sniper',
    body: 0x1e2a24,
    accent: 0x7dffb2,
    muzzleZ: -0.94,
    hipPos: [0.33, -0.3, -0.66],
    adsPos: [0, -0.2, -0.3],
    kick: 0.12,
  },
  pistol: {
    id: 'pistol',
    name: 'MK-II Heavy Pistol',
    short: 'PST',
    slot: 'secondary',
    kind: 'pistol',
    desc: 'Hard-hitting sidearm with a quick reload.',
    auto: false,
    damage: 27,
    headMult: 1.9,
    rpm: 330,
    mag: 12,
    reserveStart: 60,
    reserveMax: 84,
    reload: 1.3,
    pellets: 1,
    spread: 0.012,
    adsSpread: 0.005,
    recoil: 0.02,
    range: 60,
    adsFov: 62,
    sound: 'pistol',
    body: 0x34363d,
    accent: 0xff5d8f,
    muzzleZ: -0.38,
    hipPos: [0.31, -0.29, -0.6],
    adsPos: [0, -0.125, -0.32],
    kick: 0.06,
  },
  golden: {
    id: 'golden',
    name: 'Golden Gun',
    short: 'GLD',
    slot: 'special',
    kind: 'golden',
    desc: 'Rare arena spawn. One shot, one kill.',
    auto: false,
    damage: 400,
    headMult: 1,
    rpm: 115,
    mag: 6,
    reserveStart: 0,
    reserveMax: 0,
    reload: 2.2,
    pellets: 1,
    spread: 0.004,
    adsSpread: 0.001,
    recoil: 0.06,
    range: 140,
    adsFov: 55,
    sound: 'golden',
    body: 0xffc63a,
    accent: 0xfff2b0,
    gold: true,
    muzzleZ: -0.42,
    hipPos: [0.31, -0.28, -0.58],
    adsPos: [0, -0.12, -0.3],
    kick: 0.1,
  },
  ak: {
    id: 'ak', name: 'AK-47 Assault Rifle', short: 'AK', slot: 'primary', kind: 'assault',
    desc: 'Heavy-hitting assault rifle with high recoil and big magazine.',
    auto: true, damage: 26, headMult: 1.7, rpm: 600, mag: 30, reserveStart: 120, reserveMax: 180,
    reload: 2.1, pellets: 1, spread: 0.013, adsSpread: 0.005, recoil: 0.016, range: 95,
    adsFov: 50, sound: 'rifle', body: 0x3a2f22, accent: 0xffb347,
    muzzleZ: -0.7, hipPos: [0.33, -0.31, -0.72], adsPos: [0, -0.12, -0.34], kick: 0.06,
  },
  m4: {
    id: 'm4', name: 'M4A1 Carbine', short: 'M4', slot: 'primary', kind: 'assault',
    desc: 'Fast-firing, low-recoil carbine. Excellent all-rounder.',
    auto: true, damage: 19, headMult: 1.85, rpm: 720, mag: 30, reserveStart: 120, reserveMax: 180,
    reload: 1.7, pellets: 1, spread: 0.01, adsSpread: 0.0035, recoil: 0.01, range: 90,
    adsFov: 52, sound: 'rifle', body: 0x2a3040, accent: 0x63d2ff,
    muzzleZ: -0.68, hipPos: [0.33, -0.31, -0.72], adsPos: [0, -0.118, -0.34], kick: 0.05,
  },
  smg: {
    id: 'smg', name: 'MP5 Submachine Gun', short: 'SMG', slot: 'primary', kind: 'smg',
    desc: 'Blazing fire rate at close range. Burns ammo fast.',
    auto: true, damage: 14, headMult: 1.6, rpm: 900, mag: 30, reserveStart: 150, reserveMax: 210,
    reload: 1.5, pellets: 1, spread: 0.018, adsSpread: 0.01, recoil: 0.008, range: 55,
    adsFov: 60, sound: 'smg', body: 0x2a2f38, accent: 0x39ffb0,
    muzzleZ: -0.55, hipPos: [0.3, -0.28, -0.66], adsPos: [0, -0.12, -0.3], kick: 0.04,
  },
  vector: {
    id: 'vector', name: 'Vector SMG', short: 'VEC', slot: 'primary', kind: 'smg',
    desc: 'Ultra-high fire rate, tiny recoil, small magazine.',
    auto: true, damage: 12, headMult: 1.65, rpm: 1100, mag: 25, reserveStart: 125, reserveMax: 175,
    reload: 1.6, pellets: 1, spread: 0.016, adsSpread: 0.009, recoil: 0.006, range: 50,
    adsFov: 62, sound: 'smg', body: 0x1f2430, accent: 0xff3fa4,
    muzzleZ: -0.52, hipPos: [0.3, -0.28, -0.64], adsPos: [0, -0.12, -0.3], kick: 0.035,
  },
  lmg: {
    id: 'lmg', name: 'M249 LMG', short: 'LMG', slot: 'primary', kind: 'lmg',
    desc: 'Huge magazine, sustained fire. Slows you down.',
    auto: true, damage: 18, headMult: 1.5, rpm: 750, mag: 100, reserveStart: 200, reserveMax: 300,
    reload: 4.2, pellets: 1, spread: 0.022, adsSpread: 0.012, recoil: 0.014, range: 85,
    adsFov: 55, sound: 'lmg', body: 0x343a2f, accent: 0xffc23f,
    muzzleZ: -0.78, hipPos: [0.34, -0.33, -0.74], adsPos: [0, -0.13, -0.36], kick: 0.07,
  },
  pump: {
    id: 'pump', name: 'Pump Shotgun', short: 'PMP', slot: 'primary', kind: 'shotgun',
    desc: 'Slow pump-action. Devastating at point blank.',
    auto: false, damage: 12, headMult: 1.35, rpm: 60, mag: 8, reserveStart: 40, reserveMax: 56,
    reload: 2.6, pellets: 10, spread: 0.06, adsSpread: 0.045, recoil: 0.04, range: 28,
    adsFov: 58, sound: 'shotgun', body: 0x3a2f28, accent: 0xffb347,
    muzzleZ: -0.62, hipPos: [0.33, -0.32, -0.68], adsPos: [0, -0.13, -0.34], kick: 0.1,
  },
  marksman: {
    id: 'marksman', name: 'Marksman DMR', short: 'DMR', slot: 'primary', kind: 'marksman',
    desc: 'Semi-auto designated marksman rifle. Precise mid-range.',
    auto: false, damage: 48, headMult: 2.0, rpm: 220, mag: 10, reserveStart: 40, reserveMax: 60,
    reload: 2.2, pellets: 1, spread: 0.02, adsSpread: 0.002, recoil: 0.025, range: 130,
    adsFov: 32, scope: true, sound: 'marksman', body: 0x2a3428, accent: 0x7dffb2,
    muzzleZ: -0.72, hipPos: [0.33, -0.3, -0.66], adsPos: [0, -0.16, -0.32], kick: 0.07,
  },
  deagle: {
    id: 'deagle', name: 'Desert Eagle', short: 'DE', slot: 'secondary', kind: 'pistol',
    desc: 'Hand cannon. Massive damage, slow follow-up.',
    auto: false, damage: 46, headMult: 2.1, rpm: 180, mag: 7, reserveStart: 35, reserveMax: 49,
    reload: 1.6, pellets: 1, spread: 0.014, adsSpread: 0.006, recoil: 0.035, range: 70,
    adsFov: 60, sound: 'deagle', body: 0x3a3428, accent: 0xffd257,
    muzzleZ: -0.4, hipPos: [0.31, -0.29, -0.6], adsPos: [0, -0.125, -0.32], kick: 0.09,
  },
  rpg: {
    id: 'rpg', name: 'RPG Launcher', short: 'RPG', slot: 'primary', kind: 'launcher',
    desc: 'Explosive rocket. Slow, devastating splash damage.',
    auto: false, damage: 120, headMult: 1, rpm: 30, mag: 1, reserveStart: 3, reserveMax: 6,
    reload: 3.0, pellets: 1, spread: 0.005, adsSpread: 0.002, recoil: 0.06, range: 120,
    adsFov: 50, sound: 'rpg', body: 0x2a3a28, accent: 0xff7a1a,
    muzzleZ: -0.85, hipPos: [0.34, -0.3, -0.7], adsPos: [0, -0.14, -0.36], kick: 0.15,
  },
  launcher: {
    id: 'launcher', name: 'Grenade Launcher', short: 'GL', slot: 'primary', kind: 'launcher',
    desc: 'Lobs explosive rounds. Arcing trajectory.',
    auto: false, damage: 90, headMult: 1, rpm: 60, mag: 6, reserveStart: 12, reserveMax: 18,
    reload: 2.4, pellets: 1, spread: 0.01, adsSpread: 0.005, recoil: 0.04, range: 80,
    adsFov: 55, sound: 'rpg', body: 0x34302a, accent: 0xffb347,
    muzzleZ: -0.7, hipPos: [0.33, -0.3, -0.68], adsPos: [0, -0.13, -0.34], kick: 0.1,
  },
  tactical: {
    id: 'tactical', name: 'Tactical Gear', short: 'TAC', slot: 'secondary', kind: 'pistol',
    desc: 'Light sidearm with fast handling.',
    auto: false, damage: 22, headMult: 1.8, rpm: 400, mag: 15, reserveStart: 60, reserveMax: 90,
    reload: 1.2, pellets: 1, spread: 0.012, adsSpread: 0.005, recoil: 0.018, range: 55,
    adsFov: 64, sound: 'pistol', body: 0x2a2f3a, accent: 0x4db8ff,
    muzzleZ: -0.36, hipPos: [0.31, -0.29, -0.6], adsPos: [0, -0.125, -0.32], kick: 0.05,
  },
  pitviper: {
    id: 'pitviper', name: 'TTI Pit Viper (Wick Custom)', short: 'PV', slot: 'secondary', kind: 'pistol',
    desc: 'Ultra-fast tactical 9mm with zero-recoil double-tap precision.',
    auto: false, damage: 30, headMult: 2.5, rpm: 900, mag: 18, reserveStart: 90, reserveMax: 144,
    reload: 1.0, pellets: 1, spread: 0.008, adsSpread: 0.002, recoil: 0.006, range: 70,
    adsFov: 64, sound: 'pistol', body: 0x1a1f2a, accent: 0xc9a87a,
    muzzleZ: -0.38, hipPos: [0.31, -0.29, -0.6], adsPos: [0, -0.125, -0.32], kick: 0.04,
  },
  dragon: {
    id: 'dragon', name: "Dragon's Breath Benelli M4", short: 'DB', slot: 'primary', kind: 'shotgun',
    desc: 'Semi-auto incendiary shotgun firing burning pellets.',
    auto: false, damage: 11, headMult: 1.3, rpm: 120, mag: 6, reserveStart: 30, reserveMax: 48,
    reload: 2.2, pellets: 7, spread: 0.058, adsSpread: 0.042, recoil: 0.04, range: 30,
    adsFov: 58, sound: 'shotgun', body: 0x3a2f28, accent: 0xff7a1a,
    muzzleZ: -0.6, hipPos: [0.33, -0.32, -0.68], adsPos: [0, -0.13, -0.34], kick: 0.09,
  },
  m4a1s: {
    id: 'm4a1s', name: 'M4A1-S Cyber Carbine', short: 'M4S', slot: 'primary', kind: 'assault',
    desc: 'Suppressed black-ops carbine with tight spread and rapid reload.',
    auto: true, damage: 20, headMult: 1.9, rpm: 700, mag: 30, reserveStart: 120, reserveMax: 180,
    reload: 1.6, pellets: 1, spread: 0.009, adsSpread: 0.003, recoil: 0.009, range: 95,
    adsFov: 52, sound: 'rifle', body: 0x141820, accent: 0x39ffb0,
    muzzleZ: -0.68, hipPos: [0.33, -0.31, -0.72], adsPos: [0, -0.118, -0.34], kick: 0.05,
  },
  minigun: {
    id: 'minigun', name: 'M134 Vulcan Minigun', short: 'MIN', slot: 'primary', kind: 'lmg',
    desc: 'Heavy rotary gatling gun with spin-up and devastating fire rate.',
    auto: true, damage: 16, headMult: 1.5, rpm: 1800, mag: 200, reserveStart: 400, reserveMax: 600,
    reload: 4.5, pellets: 1, spread: 0.025, adsSpread: 0.015, recoil: 0.012, range: 80,
    adsFov: 55, sound: 'lmg', body: 0x2a2f33, accent: 0xffc23f,
    muzzleZ: -0.78, hipPos: [0.34, -0.33, -0.74], adsPos: [0, -0.13, -0.36], kick: 0.07,
  },
  rpg7v2: {
    id: 'rpg7v2', name: 'RPG-7V2 Launcher', short: 'RPG2', slot: 'primary', kind: 'launcher',
    desc: 'High-velocity rocket with smoke trail and splash damage.',
    auto: false, damage: 130, headMult: 1, rpm: 25, mag: 1, reserveStart: 4, reserveMax: 8,
    reload: 3.2, pellets: 1, spread: 0.004, adsSpread: 0.001, recoil: 0.07, range: 130,
    adsFov: 50, sound: 'rpg', body: 0x2a3a28, accent: 0xff7a1a,
    muzzleZ: -0.85, hipPos: [0.34, -0.3, -0.7], adsPos: [0, -0.14, -0.36], kick: 0.15,
  },
};

export const WEAPON_IDS = ['ar', 'shotgun', 'sniper', 'pistol', 'golden', 'ak', 'm4', 'smg', 'vector', 'lmg', 'pump', 'marksman', 'deagle', 'rpg', 'launcher', 'tactical', 'pitviper', 'dragon', 'm4a1s', 'minigun', 'rpg7v2'];

// Skins are bought with reward points earned from matches.
export const SKINS = [
  { id: 'standard', name: 'Standard Issue', cost: 0, body: null, accent: null, emissive: 0x000000, swatch: 'linear-gradient(135deg,#2c3340,#4a5566)' },
  { id: 'arctic', name: 'Arctic Camo', cost: 150, body: 0xdfe7ef, accent: 0x8fd4ff, emissive: 0x0a2030, swatch: 'linear-gradient(135deg,#e8eef5,#8fd4ff)' },
  { id: 'neon', name: 'Neon Pulse', cost: 300, body: 0x14161f, accent: 0x39ffb0, emissive: 0x0c3a2c, swatch: 'linear-gradient(135deg,#101820,#39ffb0)' },
  { id: 'inferno', name: 'Inferno', cost: 500, body: 0x2a1008, accent: 0xff7a1a, emissive: 0x3a1204, swatch: 'linear-gradient(135deg,#2a1008,#ff7a1a)' },
  { id: 'gold', name: 'Gold Standard', cost: 800, body: 0xd9a520, accent: 0xfff0a0, emissive: 0x3d2c00, swatch: 'linear-gradient(135deg,#b8860b,#ffe27a)' },
  { id: 'carbon', name: 'Carbon Black', cost: 650, body: 0x0b0d11, accent: 0x8b93a1, emissive: 0x000000, swatch: 'linear-gradient(135deg,#050608,#3a404a)' },
];

export function getSkin(id) {
  return SKINS.find((s) => s.id === id) || SKINS[0];
}

/**
 * Build a first-person viewmodel for a weapon.
 * Multi-part receiver, Picatinny rail with teeth, holographic red-dot sight with
 * glowing reticle, gloved hands and sleeves.
 * Returns { group, muzzle, eject, bodyMat, accentMat, dispose() }.
 */
export function buildViewModel(weaponId, skinId = 'standard') {
  const def = WEAPONS[weaponId] || WEAPONS.ar;
  const skin = getSkin(skinId);
  const group = new THREE.Group();

  const isGold = !!def.gold;
  const bodyColor = skin.body !== null && skin.body !== undefined ? skin.body : def.body;
  const accentColor = skin.accent !== null && skin.accent !== undefined ? skin.accent : def.accent;
  const useEmissive = isGold || !!skin.emissive;
  const emissiveHex = isGold ? 0x8a5a00 : skin.emissive;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: isGold ? 0.22 : 0.5,
    metalness: isGold ? 0.95 : 0.62,
    emissive: useEmissive ? emissiveHex : 0x000000,
    emissiveIntensity: isGold ? 0.55 : 0.28,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: isGold ? 0x8a6a1e : 0x11151c,
    roughness: 0.55,
    metalness: 0.6,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.55,
    roughness: 0.35,
    metalness: 0.3,
  });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.86, metalness: 0.05 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x39452f, roughness: 0.96, metalness: 0.0 });
  const glassMat = new THREE.MeshBasicMaterial({
    color: 0x8fdcff, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide,
  });
  const reticleMat = new THREE.MeshBasicMaterial({ color: 0xff3344, depthWrite: false, toneMapped: false });

  // Procedural PBR detail maps: brushed/painted metal, carbon fibre, knurled polymer, ripstop.
  try {
    const bodyTex = getGearTextures(isGold ? 'gunmetal' : 'paintedSteel');
    bodyMat.map = bodyTex.map;
    bodyMat.normalMap = bodyTex.normalMap;
    bodyMat.roughnessMap = bodyTex.roughnessMap;
    bodyMat.metalnessMap = bodyTex.metalnessMap;
    bodyMat.normalScale.set(0.45, 0.45);
    const darkTex = getGearTextures('carbon');
    darkMat.map = darkTex.map;
    darkMat.normalMap = darkTex.normalMap;
    darkMat.roughnessMap = darkTex.roughnessMap;
    darkMat.metalnessMap = darkTex.metalnessMap;
    darkMat.normalScale.set(0.6, 0.6);
    const gloveTex = getGearTextures('polymer');
    gloveMat.normalMap = gloveTex.normalMap;
    gloveMat.roughnessMap = gloveTex.roughnessMap;
    gloveMat.normalScale.set(0.8, 0.8);
    const sleeveTex = getGearTextures('ripstop');
    sleeveMat.map = sleeveTex.map;
    sleeveMat.normalMap = sleeveTex.normalMap;
    sleeveMat.roughnessMap = sleeveTex.roughnessMap;
    sleeveMat.normalScale.set(0.7, 0.7);
  } catch (err) { /* texture generation is optional detail */ }

  const allMats = [bodyMat, darkMat, accentMat, gloveMat, sleeveMat, glassMat, reticleMat];

  const P = (w, h, d, x, y, z, mat, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    group.add(m);
    return m;
  };

  // Picatinny rail with visible teeth, running from zNear (toward camera) to zFar
  const rail = (x, y, zNear, zFar, mat, width = 0.034) => {
    const len = Math.abs(zNear - zFar);
    const zm = (zNear + zFar) / 2;
    P(width, 0.012, len, x, y, zm, mat);
    const teeth = Math.max(3, Math.round(len / 0.045));
    for (let i = 0; i < teeth; i++) {
      const t = teeth === 1 ? 0.5 : i / (teeth - 1);
      const z = zNear + t * (zFar - zNear);
      P(width + 0.006, 0.011, 0.02, x, y + 0.011, z, mat);
    }
  };

  // Holographic red-dot sight: base, two posts, top bridge, glass, glowing reticle
  const redDot = (y, z, scale = 1) => {
    P(0.062 * scale, 0.014 * scale, 0.075 * scale, 0, y, z, darkMat);
    P(0.008 * scale, 0.058 * scale, 0.055 * scale, -0.034 * scale, y + 0.036 * scale, z, darkMat);
    P(0.008 * scale, 0.058 * scale, 0.055 * scale, 0.034 * scale, y + 0.036 * scale, z, darkMat);
    P(0.076 * scale, 0.009 * scale, 0.055 * scale, 0, y + 0.068 * scale, z, darkMat);
    P(0.07 * scale, 0.01 * scale, 0.02 * scale, 0, y + 0.062 * scale, z + 0.03 * scale, darkMat);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.058 * scale, 0.052 * scale), glassMat);
    glass.position.set(0, y + 0.036 * scale, z);
    group.add(glass);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0034 * scale, 8, 6), reticleMat);
    dot.position.set(0, y + 0.036 * scale, z + 0.003);
    group.add(dot);
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.024 * scale, 0.0016 * scale, 0.0016), reticleMat);
    hBar.position.set(0, y + 0.036 * scale, z + 0.002);
    group.add(hBar);
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.0016, 0.024 * scale, 0.0016), reticleMat);
    vBar.position.set(0, y + 0.036 * scale, z + 0.002);
    group.add(vBar);
  };

  // gloved hand (palm) + sleeve (forearm)
  const hand = (x, y, z, rx = 0, ry = 0, rz = 0) => {
    P(0.078, 0.088, 0.095, x, y, z, gloveMat, rx, ry, rz);
  };
  const sleeve = (x, y, z, rx = 0, ry = 0, rz = 0, len = 0.36) => {
    P(0.086, 0.09, len, x, y, z, sleeveMat, rx, ry, rz);
    // cuff ring at the wrist end
    P(0.092, 0.094, 0.035, x, y, z - len / 2 + 0.02, darkMat, rx, ry, rz);
  };

  if (def.id === 'ar') {
    // receiver, handguard, stock, barrel
    P(0.095, 0.115, 0.44, 0, 0, -0.1, bodyMat);
    P(0.038, 0.038, 0.36, 0, 0.022, -0.46, darkMat);
    P(0.075, 0.085, 0.24, 0, 0.005, -0.38, bodyMat);
    P(0.07, 0.1, 0.24, 0, -0.012, 0.2, darkMat);
    P(0.06, 0.15, 0.075, 0, -0.115, 0.07, darkMat, 0.28); // pistol grip
    P(0.055, 0.2, 0.085, 0, -0.14, -0.09, darkMat, -0.16); // magazine
    P(0.05, 0.03, 0.02, 0, 0.022, -0.635, accentMat); // muzzle brake
    P(0.1, 0.02, 0.14, 0, 0.02, -0.22, accentMat); // side accent strip
    P(0.03, 0.02, 0.24, 0, 0.088, -0.38, darkMat); // gas tube
    // rail + red dot
    rail(0, 0.072, 0.08, -0.6, darkMat);
    redDot(0.1, -0.14, 1);
    // charging handle
    P(0.12, 0.018, 0.03, 0, 0.045, 0.02, darkMat);
    // hands
    hand(0.008, -0.165, 0.095, 0.25, 0.06);
    sleeve(0.052, -0.275, 0.255, 0.55, 0.16, 0.08, 0.36);
    hand(-0.022, -0.078, -0.36, -0.15, 0.25);
    sleeve(-0.105, -0.2, -0.14, 0.95, 0.42, -0.15, 0.38);
  } else if (def.id === 'shotgun') {
    P(0.085, 0.1, 0.4, 0, 0, -0.08, bodyMat);
    P(0.06, 0.06, 0.46, 0, 0.024, -0.44, darkMat);
    P(0.07, 0.07, 0.2, 0, -0.04, -0.36, accentMat); // pump
    P(0.07, 0.11, 0.26, 0, -0.02, 0.21, bodyMat);
    P(0.062, 0.15, 0.075, 0, -0.115, 0.06, darkMat, 0.3);
    rail(0, 0.06, 0.08, -0.26, darkMat);
    redDot(0.086, -0.12, 0.9);
    // shell carrier
    P(0.088, 0.03, 0.16, 0, 0.02, 0.05, darkMat);
    P(0.045, 0.035, 0.02, 0, 0.012, -0.61, accentMat);
    hand(0.006, -0.16, 0.085, 0.28, 0.06);
    sleeve(0.05, -0.27, 0.245, 0.6, 0.16, 0.08, 0.36);
    hand(-0.015, -0.1, -0.36, -0.2, 0.2);
    sleeve(-0.1, -0.215, -0.15, 1.0, 0.42, -0.15, 0.38);
  } else if (def.id === 'sniper') {
    P(0.085, 0.105, 0.44, 0, 0, -0.06, bodyMat);
    P(0.032, 0.032, 0.7, 0, 0.025, -0.6, darkMat);
    P(0.045, 0.045, 0.1, 0, 0.025, -0.93, accentMat);
    P(0.075, 0.13, 0.3, 0, -0.03, 0.26, bodyMat);
    P(0.06, 0.15, 0.075, 0, -0.115, 0.06, darkMat, 0.3);
    // scope tube + rings + lenses
    P(0.06, 0.06, 0.3, 0, 0.115, -0.12, darkMat);
    P(0.07, 0.07, 0.04, 0, 0.115, -0.28, accentMat);
    P(0.07, 0.07, 0.04, 0, 0.115, 0.02, accentMat);
    P(0.072, 0.072, 0.02, 0, 0.115, -0.28, darkMat).visible = false;
    P(0.045, 0.07, 0.09, 0, -0.12, -0.04, darkMat, -0.12);
    // bolt handle
    P(0.12, 0.022, 0.022, 0.07, 0.03, 0.06, darkMat);
    P(0.03, 0.03, 0.03, 0.14, 0.03, 0.06, darkMat);
    rail(0, 0.062, 0.1, -0.4, darkMat);
    // bipod
    P(0.022, 0.16, 0.022, -0.06, -0.09, -0.55, darkMat, 0.3, 0, 0.4);
    P(0.022, 0.16, 0.022, 0.06, -0.09, -0.55, darkMat, 0.3, 0, -0.4);
    hand(0.006, -0.16, 0.085, 0.28, 0.06);
    sleeve(0.05, -0.27, 0.25, 0.58, 0.16, 0.08, 0.36);
    hand(-0.02, -0.075, -0.3, -0.15, 0.22);
    sleeve(-0.1, -0.205, -0.09, 0.95, 0.42, -0.15, 0.38);
  } else if (def.id === 'pistol' || def.id === 'golden') {
    const recoil = def.id === 'golden' ? 0 : 0;
    P(0.075, 0.09, 0.3, 0, 0.02, -0.09, bodyMat);
    P(0.042, 0.042, 0.09, 0, 0.022, -0.29, darkMat);
    P(0.066, 0.17, 0.085, 0, -0.095, 0.015, darkMat, 0.24);
    P(0.078, 0.026, 0.06, 0, 0.008, -0.18, accentMat);
    P(0.05, 0.02, 0.02, 0, 0.022, def.muzzleZ + 0.01, accentMat);
    // slide serrations
    for (let i = 0; i < 5; i++) {
      P(0.078, 0.055, 0.012, 0, 0.03, -0.02 + i * 0.024, darkMat);
    }
    // mini rail + compact red dot
    rail(0, 0.062, 0.02, -0.16, darkMat, 0.03);
    redDot(0.074, -0.1, 0.72);
    // gloved hands wrapped around grip
    hand(0.012, -0.13, 0.04, 0.24, 0.05);
    hand(-0.036, -0.145, 0.025, 0.24, -0.25);
    sleeve(0.06, -0.26, 0.235, 0.62, 0.2, 0.12, 0.36);
    sleeve(-0.075, -0.27, 0.22, 0.68, -0.32, -0.2, 0.34);
    if (recoil) P(0.01, 0.01, 0.01, 0, 0, 0, darkMat);
  }

  // Generic fallback viewmodel for any weapon without a bespoke layout.
  if (group.children.length === 0) {
    const isLong = (def.kind === 'lmg' || def.kind === 'marksman' || def.kind === 'launcher');
    const len = isLong ? 0.52 : 0.4;
    P(0.085, 0.1, len, 0, 0, -0.06, bodyMat);
    P(0.04, 0.04, 0.3 + (isLong ? 0.2 : 0), 0, 0.022, -0.42 - (isLong ? 0.12 : 0), darkMat);
    P(0.07, 0.1, 0.22, 0, -0.02, 0.2, bodyMat);
    P(0.06, 0.15, 0.07, 0, -0.115, 0.06, darkMat, 0.28);
    P(0.05, 0.18, 0.08, 0, -0.13, -0.08, darkMat, -0.12);
    P(0.045, 0.03, 0.02, 0, 0.022, def.muzzleZ + 0.01, accentMat);
    rail(0, 0.062, 0.06, -0.32, darkMat);
    redDot(0.08, -0.12, 0.85);
    hand(0.008, -0.16, 0.09, 0.26, 0.06);
    sleeve(0.052, -0.275, 0.25, 0.55, 0.16, 0.08, 0.36);
    hand(-0.02, -0.08, -0.32, -0.15, 0.22);
    sleeve(-0.105, -0.2, -0.12, 0.95, 0.42, -0.15, 0.38);
  }

  const muzzle = new THREE.Vector3(0, def.muzzleZ < -0.5 ? 0.024 : 0.022, def.muzzleZ);
  let eject;
  if (def.kind === 'assault') eject = new THREE.Vector3(0.062, 0.035, -0.06);
  else if (def.kind === 'shotgun') eject = new THREE.Vector3(0.058, 0.03, -0.08);
  else if (def.kind === 'sniper' || def.kind === 'marksman') eject = new THREE.Vector3(0.06, 0.045, -0.02);
  else if (def.kind === 'smg') eject = new THREE.Vector3(0.055, 0.04, -0.04);
  else if (def.kind === 'lmg') eject = new THREE.Vector3(0.065, 0.04, -0.06);
  else if (def.kind === 'launcher') eject = new THREE.Vector3(0.05, 0.04, -0.04);
  else eject = new THREE.Vector3(0.048, 0.052, -0.02);

  return {
    group,
    muzzle,
    eject,
    bodyMat,
    accentMat,
    dispose() {
      group.traverse((o) => {
        if (o.isMesh) o.geometry.dispose();
      });
      allMats.forEach((m) => m.dispose());
    },
  };
}
