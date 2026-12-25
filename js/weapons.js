import * as THREE from 'three';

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
};

export const WEAPON_IDS = ['ar', 'shotgun', 'sniper', 'pistol', 'golden'];

// Skins are bought with reward points earned from matches.
export const SKINS = [
  { id: 'standard', name: 'Standard Issue', cost: 0, body: null, accent: null, emissive: 0x000000, swatch: 'linear-gradient(135deg,#2c3340,#4a5566)' },
  { id: 'arctic', name: 'Arctic Camo', cost: 150, body: 0xdfe7ef, accent: 0x8fd4ff, emissive: 0x0a2030, swatch: 'linear-gradient(135deg,#e8eef5,#8fd4ff)' },
  { id: 'neon', name: 'Neon Pulse', cost: 300, body: 0x14161f, accent: 0x39ffb0, emissive: 0x0c3a2c, swatch: 'linear-gradient(135deg,#101820,#39ffb0)' },
  { id: 'inferno', name: 'Inferno', cost: 500, body: 0x2a1008, accent: 0xff7a1a, emissive: 0x3a1204, swatch: 'linear-gradient(135deg,#2a1008,#ff7a1a)' },
  { id: 'gold', name: 'Gold Standard', cost: 800, body: 0xd9a520, accent: 0xfff0a0, emissive: 0x3d2c00, swatch: 'linear-gradient(135deg,#b8860b,#ffe27a)' },
];

export function getSkin(id) {
  return SKINS.find((s) => s.id === id) || SKINS[0];
}

function part(group, w, h, d, x, y, z, mat, rx = 0, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (rx) m.rotation.x = rx;
  if (ry) m.rotation.y = ry;
  group.add(m);
  return m;
}

/**
 * Build a first-person viewmodel for a weapon.
 * Returns { group, muzzle, bodyMat, accentMat, dispose() }.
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
    roughness: isGold ? 0.22 : 0.55,
    metalness: isGold ? 0.95 : 0.55,
    emissive: useEmissive ? emissiveHex : 0x000000,
    emissiveIntensity: isGold ? 0.55 : 0.28,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: isGold ? 0x8a6a1e : 0x11151c,
    roughness: 0.6,
    metalness: 0.5,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.9,
    roughness: 0.35,
    metalness: 0.3,
  });

  if (def.id === 'ar') {
    part(group, 0.095, 0.115, 0.44, 0, 0, -0.1, bodyMat);
    part(group, 0.038, 0.038, 0.36, 0, 0.022, -0.46, darkMat);
    part(group, 0.075, 0.085, 0.24, 0, 0.005, -0.38, bodyMat);
    part(group, 0.07, 0.1, 0.24, 0, -0.012, 0.2, darkMat);
    part(group, 0.06, 0.15, 0.075, 0, -0.115, 0.07, darkMat, 0.28);
    part(group, 0.055, 0.2, 0.085, 0, -0.14, -0.09, darkMat, -0.16);
    part(group, 0.032, 0.04, 0.1, 0, 0.082, -0.12, accentMat);
    part(group, 0.05, 0.03, 0.02, 0, 0.022, -0.635, accentMat);
    part(group, 0.1, 0.02, 0.14, 0, 0.02, -0.22, accentMat);
  } else if (def.id === 'shotgun') {
    part(group, 0.085, 0.1, 0.4, 0, 0, -0.08, bodyMat);
    part(group, 0.06, 0.06, 0.46, 0, 0.024, -0.44, darkMat);
    part(group, 0.07, 0.07, 0.2, 0, -0.04, -0.36, accentMat);
    part(group, 0.07, 0.11, 0.26, 0, -0.02, 0.21, bodyMat);
    part(group, 0.062, 0.15, 0.075, 0, -0.115, 0.06, darkMat, 0.3);
    part(group, 0.03, 0.035, 0.06, 0, 0.085, -0.1, accentMat);
  } else if (def.id === 'sniper') {
    part(group, 0.085, 0.105, 0.44, 0, 0, -0.06, bodyMat);
    part(group, 0.032, 0.032, 0.7, 0, 0.025, -0.6, darkMat);
    part(group, 0.045, 0.045, 0.1, 0, 0.025, -0.93, accentMat);
    part(group, 0.075, 0.13, 0.3, 0, -0.03, 0.26, bodyMat);
    part(group, 0.06, 0.15, 0.075, 0, -0.115, 0.06, darkMat, 0.3);
    part(group, 0.06, 0.06, 0.3, 0, 0.115, -0.12, darkMat);
    part(group, 0.07, 0.07, 0.04, 0, 0.115, -0.28, accentMat);
    part(group, 0.07, 0.07, 0.04, 0, 0.115, 0.02, accentMat);
    part(group, 0.045, 0.07, 0.09, 0, -0.12, -0.04, darkMat, -0.12);
  } else if (def.id === 'pistol') {
    part(group, 0.075, 0.09, 0.32, 0, 0.02, -0.1, bodyMat);
    part(group, 0.04, 0.04, 0.1, 0, 0.022, -0.31, darkMat);
    part(group, 0.065, 0.17, 0.085, 0, -0.1, 0.02, darkMat, 0.24);
    part(group, 0.05, 0.02, 0.18, 0, 0.072, -0.1, accentMat);
    part(group, 0.078, 0.025, 0.06, 0, 0.01, -0.2, accentMat);
  } else if (def.id === 'golden') {
    part(group, 0.08, 0.095, 0.36, 0, 0.02, -0.1, bodyMat);
    part(group, 0.045, 0.045, 0.16, 0, 0.024, -0.35, bodyMat);
    part(group, 0.068, 0.19, 0.09, 0, -0.11, 0.02, darkMat, 0.22);
    part(group, 0.055, 0.022, 0.22, 0, 0.078, -0.1, accentMat);
    part(group, 0.082, 0.03, 0.08, 0, 0.005, -0.21, accentMat);
    part(group, 0.05, 0.02, 0.02, 0, 0.024, -0.44, accentMat);
  }

  const muzzle = new THREE.Vector3(0, 0.024, def.muzzleZ);
  const allMats = [bodyMat, darkMat, accentMat];

  return {
    group,
    muzzle,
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
