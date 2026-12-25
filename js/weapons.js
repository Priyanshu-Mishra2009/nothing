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
  const reticleMat = new THREE.MeshBasicMaterial({ color: 0xff3344, depthWrite: false });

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

  const muzzle = new THREE.Vector3(0, def.muzzleZ < -0.5 ? 0.024 : 0.022, def.muzzleZ);
  let eject;
  if (def.kind === 'assault') eject = new THREE.Vector3(0.062, 0.035, -0.06);
  else if (def.kind === 'shotgun') eject = new THREE.Vector3(0.058, 0.03, -0.08);
  else if (def.kind === 'sniper') eject = new THREE.Vector3(0.06, 0.045, -0.02);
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
