import * as THREE from 'three';
import { getCamoTexture } from './textures.js';

export const DIFFICULTIES = {
  rookie: {
    id: 'rookie', label: 'Rookie', desc: 'Slow reactions, loose aim, light damage.',
    accuracy: 0.4, reaction: 0.55, damage: 7, speed: 2.8, fireRate: 2.1, health: 80, preferRange: 15,
  },
  veteran: {
    id: 'veteran', label: 'Veteran', desc: 'Steady aim, strafes and uses cover.',
    accuracy: 0.57, reaction: 0.32, damage: 10, speed: 3.4, fireRate: 2.8, health: 100, preferRange: 13,
  },
  nightmare: {
    id: 'nightmare', label: 'Nightmare', desc: 'Fast, precise and relentless.',
    accuracy: 0.74, reaction: 0.18, damage: 14, speed: 4.05, fireRate: 3.5, health: 125, preferRange: 11,
  },
};

// The 20 Sigma Codes — shared by the lobby rotator, deploy splash, taunts,
// killstreak banners, clutch callouts and the post-match screen.
export const TAGLINES = [
  "I don't chase. I attract.",
  "Born to stand alone, built to dominate.",
  "Fear the player who has nothing to lose.",
  "Silent moves. Loud victories.",
  "Legends don't need introductions.",
  "I play by my own rules.",
  "No luck. Just skill.",
  "You see a game. I see a battlefield.",
  "I don't compete. I eliminate competition.",
  "Respect is earned, not requested.",
  "My silence is your warning.",
  "One life. Infinite possibilities.",
  "I came. I saw. I conquered.",
  "Never underestimate a quiet player.",
  "The harder the battle, the sweeter the victory.",
  "I fear no enemy, and I trust no lobby.",
  "Your best is my warm-up.",
  "I don't need a team to become a legend.",
  "Play smart. Strike hard. Leave no regrets.",
  "Game over? Not for me. I'm just getting started.",
];

// 6 Cinema-Villain bot archetypes. `taunts` are 0-based indexes into TAGLINES.
export const VILLAINS = {
  anarchist: {
    id: 'anarchist', name: 'THE ANARCHIST', short: 'ANARCHIST', emoji: '🃏', title: 'Agent of Chaos',
    color: '#b06bff', ui: 0xb06bff,
    desc: 'Purple and crimson tactical coat. Erratic strafing, jump-dodges and relentless grenade pressure.',
    taunts: [2, 5, 19],
    hpMult: 0.95, speedMult: 1.08, damageMult: 0.95, fireRateMult: 1.05, accuracyMult: 0.88,
    traits: { strafeFast: true, jumpDodge: true, grenades: true, spread: 1.28, burst: 0, coverThreshold: 0.28, push: 0.55 },
  },
  titan: {
    id: 'titan', name: 'THE TITAN', short: 'TITAN', emoji: '🎭', title: 'Armored Juggernaut',
    color: '#9dff3c', ui: 0x9dff3c,
    desc: 'Heavy juggernaut mask and glowing venom tubes. Slow, relentless push with close-range suppression.',
    taunts: [1, 9, 14],
    hpMult: 1.65, speedMult: 0.72, damageMult: 1.32, fireRateMult: 1.35, accuracyMult: 0.86,
    traits: { strafeFast: false, jumpDodge: false, grenades: false, spread: 1.12, pellets: 2, burst: 0, coverThreshold: 0.0, push: 1.0 },
  },
  shadow: {
    id: 'shadow', name: 'THE SHADOW LORD', short: 'SHADOW LORD', emoji: '🗡️', title: 'Sith Obsidian',
    color: '#ff3344', ui: 0xff3344,
    desc: 'Matte-black cape, obsidian helmet and crimson visor. Calm flanking with deadly mid-range bursts.',
    taunts: [4, 10, 12],
    hpMult: 1.05, speedMult: 1.04, damageMult: 1.15, fireRateMult: 0.9, accuracyMult: 1.24,
    traits: { strafeFast: false, jumpDodge: false, grenades: false, spread: 0.82, burst: 3, burstGap: 0.14, coverThreshold: 0.25, push: 0.6, flank: true },
  },
  heisenberg: {
    id: 'heisenberg', name: 'HEISENBERG', short: 'HEISENBERG', emoji: '🧪', title: 'The Chemist',
    color: '#f2c21a', ui: 0xf2c21a,
    desc: 'Black porkpie hat, tinted glasses and a hazmat-yellow vest. Calculated cover-to-cover ambushes.',
    taunts: [3, 6, 13],
    hpMult: 1.0, speedMult: 0.9, damageMult: 1.05, fireRateMult: 1.0, accuracyMult: 1.18,
    traits: { strafeFast: false, jumpDodge: false, grenades: false, spread: 0.9, burst: 2, burstGap: 0.18, coverHunter: true, coverThreshold: 0.72, push: 0.32 },
  },
  terminator: {
    id: 'terminator', name: 'THE TERMINATOR', short: 'TERMINATOR', emoji: '🤖', title: 'Cyberdyne T-800',
    color: '#ff5a3c', ui: 0xff5a3c,
    desc: 'Chrome endoskeleton frame, leather jacket and burning red optics. Unstoppable heavy bursts.',
    taunts: [7, 11, 16],
    hpMult: 1.35, speedMult: 0.95, damageMult: 1.1, fireRateMult: 1.15, accuracyMult: 0.96,
    traits: { strafeFast: false, jumpDodge: false, grenades: false, spread: 0.95, burst: 4, burstGap: 0.09, coverThreshold: 0.0, push: 0.85 },
  },
  assassin: {
    id: 'assassin', name: 'THE HIGH TABLE ASSASSIN', short: 'HIGH TABLE', emoji: '🎯', title: 'High Table Executioner',
    color: '#e6c37a', ui: 0xe6c37a,
    desc: 'Tailored black suit, crimson tie and pinpoint aim. Evasive, precise and always at a tactical angle.',
    taunts: [0, 8, 15],
    hpMult: 1.12, speedMult: 1.02, damageMult: 1.2, fireRateMult: 1.05, accuracyMult: 1.35,
    traits: { strafeFast: true, jumpDodge: false, grenades: false, spread: 0.7, burst: 2, burstGap: 0.12, coverThreshold: 0.3, push: 0.55, flank: true, evasive: true },
  },
};
export const VILLAIN_IDS = Object.keys(VILLAINS);

export const BOT_NAMES = [
  'VIPER', 'GHOST', 'RAVEN', 'ONYX', 'HAVOC', 'NOVA',
  'RAZOR', 'ECHO', 'RIFT', 'BLAZE', 'TALON', 'SPECTRE',
];

const BOT_RADIUS = 0.45;
const EYE_Y = 1.55;

const _eye = new THREE.Vector3();
const _target = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _tmp = new THREE.Vector3();

let botGeoCache = null;
function getGeo() {
  if (botGeoCache) return botGeoCache;
  const thigh = new THREE.BoxGeometry(0.19, 0.42, 0.21);
  const shin = new THREE.BoxGeometry(0.16, 0.42, 0.18);
  const boot = new THREE.BoxGeometry(0.18, 0.12, 0.3);
  const pelvis = new THREE.BoxGeometry(0.48, 0.26, 0.3);
  const torso = new THREE.BoxGeometry(0.6, 0.6, 0.36);
  const vest = new THREE.BoxGeometry(0.66, 0.44, 0.44);
  const pouch = new THREE.BoxGeometry(0.15, 0.16, 0.1);
  const pack = new THREE.BoxGeometry(0.42, 0.44, 0.22);
  const shoulder = new THREE.BoxGeometry(0.2, 0.12, 0.26);
  const head = new THREE.BoxGeometry(0.27, 0.27, 0.27);
  const visor = new THREE.BoxGeometry(0.24, 0.075, 0.05);
  const upperArm = new THREE.BoxGeometry(0.15, 0.34, 0.16);
  const foreArm = new THREE.BoxGeometry(0.13, 0.32, 0.14);
  const glove = new THREE.BoxGeometry(0.14, 0.14, 0.15);
  const gunBody = new THREE.BoxGeometry(0.075, 0.11, 0.55);
  const gunStock = new THREE.BoxGeometry(0.06, 0.13, 0.22);
  const gunBarrel = new THREE.BoxGeometry(0.03, 0.03, 0.3);
  const gunGuard = new THREE.BoxGeometry(0.06, 0.07, 0.2);
  const gunMag = new THREE.BoxGeometry(0.05, 0.17, 0.08);
  const gunOptic = new THREE.BoxGeometry(0.04, 0.05, 0.09);
  // low-poly helmet dome
  const helmet = new THREE.SphereGeometry(0.19, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const helmetRim = new THREE.CylinderGeometry(0.195, 0.205, 0.045, 12);
  // villain accessories
  const coat = new THREE.BoxGeometry(0.62, 0.62, 0.12);
  const tube = new THREE.CylinderGeometry(0.035, 0.035, 0.46, 8);
  const hatBrim = new THREE.CylinderGeometry(0.27, 0.27, 0.028, 16);
  const hatCrown = new THREE.CylinderGeometry(0.15, 0.17, 0.2, 14);
  const cape = new THREE.BoxGeometry(0.7, 0.95, 0.045);
  const mask = new THREE.BoxGeometry(0.25, 0.17, 0.1);
  const rose = new THREE.SphereGeometry(0.055, 8, 6);
  const bowtie = new THREE.BoxGeometry(0.18, 0.055, 0.04);
  const lens = new THREE.BoxGeometry(0.105, 0.07, 0.03);
  const hair = new THREE.BoxGeometry(0.29, 0.07, 0.29);
  const bigShoulder = new THREE.BoxGeometry(0.24, 0.18, 0.32);
  const minigunBarrel = new THREE.CylinderGeometry(0.055, 0.055, 0.5, 8);
  botGeoCache = {
    thigh, shin, boot, pelvis, torso, vest, pouch, pack, shoulder, head, visor,
    upperArm, foreArm, glove, gunBody, gunStock, gunBarrel, gunGuard, gunMag, gunOptic,
    helmet, helmetRim,
    coat, tube, hatBrim, hatCrown, cape, mask, rose, bowtie, lens, hair, bigShoulder, minigunBarrel,
  };
  return botGeoCache;
}

const PALETTES = {
  anarchist: { armor: 0x5b2a86, vest: 0x9b1b30, dark: 0x1a0f24, helmet: 0x2b1638, visor: 0x7dff5e, visorEm: 0x35ff5a, metal: 0.06, rough: 0.82 },
  titan: { armor: 0x3c4047, vest: 0x23262b, dark: 0x15171a, helmet: 0x4b5058, visor: 0x9dff3c, visorEm: 0x6dff1a, metal: 0.45, rough: 0.6 },
  shadow: { armor: 0x0e0f12, vest: 0x07080a, dark: 0x08080a, helmet: 0x0b0b0e, visor: 0xff2030, visorEm: 0xff0a1e, metal: 0.3, rough: 0.55 },
  heisenberg: { armor: 0x2b2d31, vest: 0xe0b51a, dark: 0x121316, helmet: 0x1b1c20, visor: 0x15242c, visorEm: 0x0b2a38, metal: 0.12, rough: 0.78 },
  terminator: { armor: 0x70767f, vest: 0x15161a, dark: 0x191b1f, helmet: 0x80868f, visor: 0xff3020, visorEm: 0xff1a08, metal: 0.8, rough: 0.38 },
  assassin: { armor: 0x14151a, vest: 0x0d0e12, dark: 0x08090b, helmet: 0x1c1a18, visor: 0x0d0d10, visorEm: 0x000000, metal: 0.2, rough: 0.66 },
};

export class Bot {
  constructor(id, name, diff, scene, team = 1, archetypeId = null) {
    this.id = id;
    this.name = name;
    this.diff = diff;
    this.team = team;
    this.archetypeId = VILLAINS[archetypeId] ? archetypeId : VILLAIN_IDS[id % VILLAIN_IDS.length];
    this.villain = VILLAINS[this.archetypeId];
    this.traits = this.villain.traits || {};
    this.maxHp = Math.round(diff.health * (this.villain.hpMult || 1));
    this.hp = this.maxHp;

    this.pos = new THREE.Vector3();
    this.yaw = 0;
    this.dead = true;
    this.respawnTimer = 0;
    this.dying = false;
    this.deathT = 0;
    this.fallDir = 1;

    // behaviour
    this.state = 'roam';
    this.path = [];
    this.pathIdx = 0;
    this.repathTimer = 0;
    this.los = false;
    this.prevLos = false;
    this.losTimer = 0;
    this.reactTimer = 0;
    this.fireTimer = 0;
    this.reloadTimer = 0;
    this.ammo = 30;
    this.magSize = 30;
    this.sniper = false;

    this.strafeDir = 1;
    this.strafeTimer = 0;
    this.coverTarget = null;
    this.coverTimer = 0;
    this.coverHold = 0;
    this.ambushT = 1.5 + Math.random() * 2;
    this.lastKnown = new THREE.Vector3();
    this.hasLastKnown = false;
    this.searchT = 0;
    this.walkPhase = 0;
    this.hitFlash = 0;
    this.flinch = 0;
    this.moving = false;
    this.firedRecently = 0;
    this.kills = 0;
    this.deaths = 0;
    this.playerHitT = -99;

    // archetype combat timers
    this.burstLeft = 0;
    this.burstT = 0;
    this.grenadeTimer = 2.5 + Math.random() * 3;
    this.jumpT = 1 + Math.random() * 2;
    this.jumpY = 0;
    this.jumpVel = 0;

    this._buildMesh(scene);
  }

  _buildMesh(scene) {
    const g = getGeo();
    const group = new THREE.Group();
    const v = this.villain;
    const pal = PALETTES[this.archetypeId] || PALETTES.anarchist;

    const camoMap = getCamoTexture();
    const armorMat = new THREE.MeshStandardMaterial({
      color: pal.armor, map: this.archetypeId === 'heisenberg' || this.archetypeId === 'shadow' ? null : camoMap,
      roughness: pal.rough, metalness: pal.metal, emissive: 0x000000, emissiveIntensity: 0,
    });
    const vestMat = new THREE.MeshStandardMaterial({ color: pal.vest, roughness: 0.8, metalness: Math.min(0.4, pal.metal + 0.05) });
    const darkMat = new THREE.MeshStandardMaterial({ color: pal.dark, roughness: 0.82, metalness: 0.12 });
    const helmetMat = new THREE.MeshStandardMaterial({ color: pal.helmet, roughness: pal.rough, metalness: pal.metal });
    const visorMat = new THREE.MeshStandardMaterial({
      color: pal.visor, emissive: pal.visorEm, emissiveIntensity: 1.9, roughness: 0.3,
    });
    const gunMat = new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.5, metalness: 0.65 });
    const accentMat = new THREE.MeshStandardMaterial({
      color: v.ui, emissive: v.ui, emissiveIntensity: 1.25, roughness: 0.35, metalness: 0.2,
    });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x9aa2ad, roughness: 0.28, metalness: 0.92 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc99b7a, roughness: 0.78, metalness: 0.02 });
    this.mats = { armorMat, vestMat, darkMat, helmetMat, visorMat, gunMat, accentMat, metalMat, skinMat };

    const add = (parent, geo, mat, x, y, z, part) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (part) m.userData.part = part;
      m.castShadow = true;
      parent.add(m);
      return m;
    };

    // ---- body rig (root at feet, forward = +z) ----
    const body = new THREE.Group();
    group.add(body);

    // legs (pivot groups at hips)
    const legL = new THREE.Group();
    legL.position.set(-0.16, 0.92, 0);
    body.add(legL);
    add(legL, g.thigh, armorMat, 0, -0.21, 0);
    const shinL = new THREE.Group();
    shinL.position.set(0, -0.42, 0);
    legL.add(shinL);
    add(shinL, g.shin, armorMat, 0, -0.21, 0);
    add(shinL, g.boot, darkMat, 0, -0.46, 0.05);

    const legR = new THREE.Group();
    legR.position.set(0.16, 0.92, 0);
    body.add(legR);
    add(legR, g.thigh, armorMat, 0, -0.21, 0);
    const shinR = new THREE.Group();
    shinR.position.set(0, -0.42, 0);
    legR.add(shinR);
    add(shinR, g.shin, armorMat, 0, -0.21, 0);
    add(shinR, g.boot, darkMat, 0, -0.46, 0.05);

    // pelvis + belt
    add(body, g.pelvis, armorMat, 0, 0.98, 0);
    add(body, g.vest, darkMat, 0, 1.05, 0).scale.set(1.04, 0.28, 0.82);

    // torso group (for hit flinch lean)
    const torso = new THREE.Group();
    torso.position.set(0, 1.06, 0);
    body.add(torso);

    add(torso, g.torso, armorMat, 0, 0.3, 0);
    add(torso, g.vest, vestMat, 0, 0.32, 0);
    // chest pouches
    add(torso, g.pouch, darkMat, -0.2, 0.26, 0.24);
    add(torso, g.pouch, darkMat, 0, 0.26, 0.24);
    add(torso, g.pouch, darkMat, 0.2, 0.26, 0.24);
    // backpack
    add(torso, g.pack, darkMat, 0, 0.34, -0.29);
    // shoulder pads
    add(torso, g.shoulder, vestMat, -0.37, 0.53, 0);
    add(torso, g.shoulder, vestMat, 0.37, 0.53, 0);

    // head (all parts marked 'head' for headshots)
    const head = new THREE.Group();
    head.position.set(0, 0.68, 0);
    torso.add(head);
    add(head, g.head, this.archetypeId === 'assassin' ? skinMat : darkMat, 0, 0.02, 0, 'head');
    add(head, g.helmet, helmetMat, 0, 0.075, 0, 'head');
    add(head, g.helmetRim, helmetMat, 0, 0.035, 0, 'head');
    const visorMesh = add(head, g.visor, visorMat, 0, 0.02, 0.145, 'head');

    // arms
    const armL = new THREE.Group();
    armL.position.set(-0.39, 0.49, 0.02);
    torso.add(armL);
    add(armL, g.upperArm, armorMat, 0, -0.17, 0);
    const foreL = new THREE.Group();
    foreL.position.set(0, -0.34, 0);
    armL.add(foreL);
    add(foreL, g.foreArm, armorMat, 0, -0.16, 0);
    add(foreL, g.glove, darkMat, 0, -0.35, 0);

    const armR = new THREE.Group();
    armR.position.set(0.39, 0.49, 0.02);
    torso.add(armR);
    add(armR, g.upperArm, armorMat, 0, -0.17, 0);
    const foreR = new THREE.Group();
    foreR.position.set(0, -0.34, 0);
    armR.add(foreR);
    add(foreR, g.foreArm, armorMat, 0, -0.16, 0);
    add(foreR, g.glove, darkMat, 0, -0.35, 0);

    // rifle held across the chest
    const gunG = new THREE.Group();
    gunG.position.set(0.18, 0.24, 0.34);
    torso.add(gunG);
    add(gunG, g.gunBody, gunMat, 0, 0, 0);
    add(gunG, g.gunStock, gunMat, 0, -0.01, -0.34);
    add(gunG, g.gunBarrel, gunMat, 0, 0.01, 0.42);
    add(gunG, g.gunGuard, darkMat, 0, -0.01, 0.24);
    add(gunG, g.gunMag, darkMat, 0, -0.13, 0.03);
    add(gunG, g.gunOptic, darkMat, 0, 0.085, 0.02);

    // ---- archetype-specific armor and accessories ----
    if (this.archetypeId === 'anarchist') {
      // long purple coat tails + crimson lapels + green hair
      const tailL = add(body, g.coat, vestMat, 0, 0.72, -0.17);
      tailL.scale.set(0.95, 1.0, 1.0);
      tailL.rotation.x = 0.08;
      add(body, g.coat, vestMat, -0.2, 0.72, -0.16).scale.set(0.42, 1.0, 1.0);
      add(body, g.coat, vestMat, 0.2, 0.72, -0.16).scale.set(0.42, 1.0, 1.0);
      add(torso, g.vest, armorMat, 0, 0.56, 0.02).scale.set(0.74, 0.3, 0.9);
      add(torso, g.pouch, accentMat, -0.22, 0.36, 0.25).scale.set(0.7, 0.7, 0.5);
      add(head, g.hair, accentMat, 0, 0.2, -0.02, 'head').scale.set(1.02, 1.1, 1.02);
      add(head, g.visor, visorMat, 0, -0.075, 0.15, 'head').scale.set(0.75, 0.5, 0.8);
    } else if (this.archetypeId === 'titan') {
      // juggernaut bulk, mask and glowing venom tubes
      add(torso, g.bigShoulder, vestMat, -0.4, 0.54, 0);
      add(torso, g.bigShoulder, vestMat, 0.4, 0.54, 0);
      add(torso, g.vest, armorMat, 0, 0.36, 0.06).scale.set(0.92, 0.86, 0.9);
      add(head, g.mask, darkMat, 0, -0.05, 0.145, 'head');
      add(head, g.mask, metalMat, 0, 0.03, 0.16, 'head').scale.set(0.82, 0.42, 0.8);
      const tubeL = add(torso, g.tube, accentMat, -0.33, 0.38, -0.26);
      tubeL.rotation.z = -0.22;
      const tubeR = add(torso, g.tube, accentMat, 0.33, 0.38, -0.26);
      tubeR.rotation.z = 0.22;
      const tubeB = add(torso, g.tube, accentMat, 0, 0.36, -0.34);
      tubeB.rotation.x = 0.1;
      add(gunG, g.minigunBarrel, metalMat, 0, 0.01, 0.48).rotation.x = Math.PI / 2;
      add(gunG, g.minigunBarrel, metalMat, 0.035, 0.01, 0.48).rotation.x = Math.PI / 2;
      group.scale.setScalar(1.07);
    } else if (this.archetypeId === 'shadow') {
      // matte black cape, obsidian helmet and crimson visor
      const capeMesh = add(body, g.cape, darkMat, 0, 0.96, -0.24);
      capeMesh.rotation.x = 0.1;
      add(torso, g.helmetRim, helmetMat, 0, 0.6, 0).scale.set(1.26, 1.2, 1.26);
      const dome = add(head, g.helmet, helmetMat, 0, 0.08, 0, 'head');
      dome.scale.set(1.12, 1.21, 1.12);
      add(head, g.mask, darkMat, 0, -0.045, 0.14, 'head').scale.set(1.0, 0.72, 0.8);
      visorMesh.scale.set(1.08, 0.82, 1.0);
      visorMesh.position.y = 0.045;
      add(torso, g.vest, darkMat, 0, 0.61, 0).scale.set(1.12, 0.24, 1.1);
      this.visorMat = visorMat;
      // extend the rifle into a dark precision blade-rifle
      add(gunG, g.gunBarrel, metalMat, 0, 0.01, 0.58).scale.set(0.8, 0.8, 1.5);
    } else if (this.archetypeId === 'heisenberg') {
      // black porkpie hat, tinted glasses, goatee
      add(head, g.hatBrim, darkMat, 0, 0.175, 0, 'head');
      add(head, g.hatCrown, darkMat, 0, 0.27, 0, 'head');
      const lensL = add(head, g.lens, visorMat, -0.075, 0.03, 0.15, 'head');
      const lensR = add(head, g.lens, visorMat, 0.075, 0.03, 0.15, 'head');
      lensL.scale.set(1, 1, 1); lensR.scale.set(1, 1, 1);
      add(head, g.mask, darkMat, 0, -0.095, 0.135, 'head').scale.set(0.55, 0.32, 0.5);
      // hazmat-yellow vest panels
      add(torso, g.pouch, accentMat, -0.24, 0.34, 0.225).scale.set(0.8, 1.5, 0.6);
      add(torso, g.pouch, accentMat, 0.24, 0.34, 0.225).scale.set(0.8, 1.5, 0.6);
    } else if (this.archetypeId === 'terminator') {
      // chrome endoskeleton limbs, leather jacket, burning red optics
      add(armL, g.upperArm, metalMat, 0, -0.17, 0).scale.set(0.86, 1.0, 0.86);
      add(armR, g.upperArm, metalMat, 0, -0.17, 0).scale.set(0.86, 1.0, 0.86);
      add(torso, g.vest, darkMat, 0, 0.62, 0).scale.set(1.05, 0.34, 1.06);
      add(head, g.mask, metalMat, 0, -0.015, 0.135, 'head').scale.set(0.85, 0.9, 0.6);
      add(head, g.lens, visorMat, -0.07, 0.045, 0.15, 'head');
      add(head, g.lens, visorMat, 0.07, 0.045, 0.15, 'head');
      add(gunG, g.minigunBarrel, metalMat, 0, 0.01, 0.46).rotation.x = Math.PI / 2;
    } else if (this.archetypeId === 'assassin') {
      // tailored black suit, white shirt, crimson tie, tinted glasses
      add(torso, g.vest, armorMat, 0, 0.52, 0.03).scale.set(0.72, 0.42, 0.92);
      add(torso, g.pouch, skinMat, 0, 0.44, 0.232).scale.set(0.62, 0.95, 0.35);
      add(torso, g.bowtie, accentMat, 0, 0.45, 0.252).scale.set(0.28, 1.15, 0.42);
      add(torso, g.pouch, accentMat, -0.2, 0.34, 0.235).scale.set(0.6, 0.22, 0.42);
      add(torso, g.rose, accentMat, 0.2, 0.5, 0.245).scale.set(0.7, 0.7, 0.55);
      visorMesh.visible = false;
      add(head, g.lens, darkMat, -0.07, 0.045, 0.15, 'head');
      add(head, g.lens, darkMat, 0.07, 0.045, 0.15, 'head');
      // compact high-table carbine with suppressor
      add(gunG, g.minigunBarrel, darkMat, 0, 0.01, 0.5).rotation.x = Math.PI / 2;
    }

    // Limbs take reduced damage (0.72x); head keeps its headshot multiplier.
    for (const limb of [legL, legR, shinL, shinR, armL, armR, foreL, foreR]) {
      limb.traverse((o) => {
        if (o.isMesh && o.userData.part !== 'head') o.userData.part = 'limb';
      });
    }

    group.traverse((o) => {
      if (o.isMesh) {
        o.userData.botId = this.id;
        if (!o.userData.part) o.userData.part = 'body';
        o.castShadow = true;
      }
    });

    this.rig = { body, torso, head, legL, legR, shinL, shinR, armL, armR, foreL, foreR, gunG };
    this._resetPose();

    // floating overhead villain nameplate + health bar
    this._buildNameplate(group);

    group.visible = false;
    group.userData.botId = this.id;
    scene.add(group);
    this.mesh = group;
    this.scene = scene;
  }

  _buildNameplate(group) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false });
    const spr = new THREE.Sprite(mat);
    spr.scale.set(2.7, 0.675, 1);
    spr.position.set(0, 2.55, 0);
    spr.renderOrder = 20;
    group.add(spr);
    this.plate = { canvas, tex, mat, spr, lastHp: -1 };
    this._drawNameplate();
  }

  _drawNameplate() {
    const p = this.plate;
    if (!p) return;
    const { canvas, tex } = p;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const v = this.villain;
    const friendly = this.team === 0;
    const accent = friendly ? '#4db8ff' : v.color;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // glass pill background
    const r = 22;
    ctx.beginPath();
    ctx.moveTo(10 + r, 8);
    ctx.lineTo(502 - r, 8);
    ctx.quadraticCurveTo(502, 8, 502, 8 + r);
    ctx.lineTo(502, 92 - r);
    ctx.quadraticCurveTo(502, 92, 502 - r, 92);
    ctx.lineTo(10 + r, 92);
    ctx.quadraticCurveTo(10, 92, 10, 92 - r);
    ctx.lineTo(10, 8 + r);
    ctx.quadraticCurveTo(10, 8, 10 + r, 8);
    ctx.closePath();
    ctx.fillStyle = 'rgba(4, 7, 12, 0.74)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = accent;
    ctx.stroke();
    // villain emoji + name
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.font = '34px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    ctx.fillText(v.emoji, 48, 50);
    ctx.font = '900 34px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#f2f6fb';
    const label = (friendly ? this.name : v.name).toUpperCase();
    ctx.fillText(label.length > 19 ? label.slice(0, 18) + '…' : label, 270, 50);
    // health bar
    const bx = 34, by = 100, bw = 444, bh = 16;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(bx, by, bw, bh);
    const frac = Math.max(0, Math.min(1, this.hp / this.maxHp));
    ctx.fillStyle = frac > 0.5 ? accent : frac > 0.25 ? '#ffb347' : '#ff3b4e';
    ctx.fillRect(bx, by, bw * frac, bh);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);
    tex.needsUpdate = true;
    p.lastHp = this.hp;
  }

  _resetPose() {
    const r = this.rig;
    r.body.position.set(0, 0, 0);
    r.body.rotation.set(0, 0, 0);
    r.torso.rotation.set(0, 0, 0);
    r.head.rotation.set(0, 0, 0);
    r.legL.rotation.set(0, 0, 0);
    r.legR.rotation.set(0, 0, 0);
    r.shinL.rotation.set(0, 0, 0);
    r.shinR.rotation.set(0, 0, 0);
    r.armL.rotation.set(-0.9, 0, 0.22);
    r.armR.rotation.set(-0.8, 0, -0.22);
    r.foreL.rotation.set(-0.85, 0, 0);
    r.foreR.rotation.set(-0.9, 0, 0);
    r.gunG.position.set(0.18, 0.24, 0.34);
  }

  spawn(pos) {
    this.pos.copy(pos);
    this.pos.y = 0;
    this.hp = this.maxHp;
    this.dead = false;
    this.dying = false;
    this.deathT = 0;
    this.state = 'roam';
    this.path = [];
    this.pathIdx = 0;
    this.repathTimer = 0;
    this.los = false;
    this.prevLos = false;
    this.losTimer = 0;
    this.reactTimer = this.diff.reaction;
    this.fireTimer = 0.4 + Math.random() * 0.6;
    this.reloadTimer = 0;
    this.ammo = this.magSize;
    this.coverTarget = null;
    this.coverTimer = 0;
    this.coverHold = 0;
    this.ambushT = 1.5 + Math.random() * 2;
    this.strafeTimer = 0;
    this.strafeDir = Math.random() < 0.5 ? 1 : -1;
    this.hitFlash = 0;
    this.flinch = 0;
    this.walkPhase = Math.random() * 6;
    this.firedRecently = 0;
    this.playerHitT = -99;
    this.respawnTimer = 0;
    this.hasLastKnown = false;
    this.searchT = 0;
    this.burstLeft = 0;
    this.burstT = 0;
    this.grenadeTimer = 2.5 + Math.random() * 3;
    this.jumpT = 1 + Math.random() * 2;
    this.jumpY = 0;
    this.jumpVel = 0;
    this._resetPose();
    this.rig.gunG.scale.z = this.sniper ? 1.35 : 1;
    this.mesh.visible = true;
    this.mesh.rotation.set(0, this.yaw, 0);
    this.mesh.position.set(this.pos.x, 0, this.pos.z);
    this.mats.armorMat.emissive.setHex(0x000000);
    this.mats.armorMat.emissiveIntensity = 0;
    if (this.plate) {
      this.plate.spr.visible = true;
      this._drawNameplate();
    }
  }

  die() {
    if (this.dead) return;
    this.dead = true;
    this.dying = true;
    this.deaths = (this.deaths || 0) + 1;
    this.deathT = 0;
    this.fallDir = Math.random() < 0.5 ? 1 : -1;
    this.respawnTimer = 3.2;
    this.path = [];
    this.coverTarget = null;
    this.burstLeft = 0;
    this.jumpY = 0;
    this.jumpVel = 0;
    if (this.plate) this.plate.spr.visible = false;
  }

  _updateDeath(dt) {
    if (!this.dying) return;
    this.deathT += dt;
    const k = Math.min(1, this.deathT / 0.62);
    const e = 1 - Math.pow(1 - k, 2);
    const r = this.rig;
    // collapse backward/forward around the feet
    this.mesh.rotation.x = this.fallDir * e * 1.42;
    this.mesh.rotation.z = (1 - e) * 0.12 * this.fallDir;
    this.mesh.position.set(this.pos.x, 0.1 * e, this.pos.z);
    // limbs go slack
    r.legL.rotation.x = -0.35 * e;
    r.legR.rotation.x = 0.25 * e;
    r.armL.rotation.z = 0.22 + 1.15 * e;
    r.armR.rotation.z = -0.22 - 1.0 * e;
    r.armL.rotation.x = -0.9 + 0.5 * e;
    r.armR.rotation.x = -0.8 + 0.4 * e;
    r.head.rotation.x = 0.35 * e;
    r.torso.rotation.x = 0.15 * e;
    // sink into the ground and disappear just before respawn
    if (this.deathT > 1.9) {
      const sink = this.deathT - 1.9;
      this.mesh.position.y = 0.1 * e - sink * 0.45;
      if (sink > 0.55) this.mesh.visible = false;
    }
  }

  /** Returns true when the bot died from this hit. */
  takeDamage(amount, fromPos) {
    if (this.dead) return false;
    this.hp -= amount;
    this.hitFlash = 0.14;
    this.flinch = Math.min(0.26, this.flinch + 0.14 + amount * 0.001);
    this.reactTimer = Math.min(this.reactTimer, 0.05);
    if (this.plate && this.hp !== this.plate.lastHp) this._drawNameplate();
    if (fromPos) {
      const dx = fromPos.x - this.pos.x;
      const dz = fromPos.z - this.pos.z;
      if (dx * dx + dz * dz > 0.01) this.yaw = Math.atan2(dx, dz);
    }
    if (this.hp <= 0) {
      this.hp = 0;
      this.die();
      return true;
    }
    return false;
  }

  /**
   * @param {number} dt
   * @param {Game} game
   */
  update(dt, game) {
    if (this.dead) {
      this.respawnTimer -= dt;
      this._updateDeath(dt);
      return;
    }

    const player = game.player;
    const nav = game.world.nav;
    const v = this.villain;
    const tr = this.traits;

    // ---- choose a target based on team ----
    let targetPos = null;
    let targetEyeY = 1.45;
    let targetAlive = false;
    let targetBot = null;
    let targetIsPlayer = false;
    if (this.team === 0) {
      // friendly: nearest enemy bot
      let bestD = Infinity;
      for (const b of game.bots) {
        if (b === this || b.dead || b.team === this.team) continue;
        const d = Math.hypot(b.pos.x - this.pos.x, b.pos.z - this.pos.z);
        if (d < bestD) { bestD = d; targetBot = b; }
      }
      if (targetBot) { targetPos = targetBot.pos; targetEyeY = EYE_Y; targetAlive = !targetBot.dead; }
    } else {
      // enemy: nearest player or friendly bot
      let bestD = Infinity;
      if (player.alive) {
        const d = Math.hypot(player.pos.x - this.pos.x, player.pos.z - this.pos.z);
        bestD = d; targetIsPlayer = true; targetPos = player.pos; targetEyeY = player.crouching ? 1.05 : 1.45; targetAlive = true;
      }
      for (const b of game.bots) {
        if (b.dead || b.team !== 0) continue;
        const d = Math.hypot(b.pos.x - this.pos.x, b.pos.z - this.pos.z);
        if (d < bestD) { bestD = d; targetIsPlayer = false; targetBot = b; targetPos = b.pos; targetEyeY = EYE_Y; targetAlive = true; }
      }
      if (!targetPos && player.alive) { targetIsPlayer = true; targetPos = player.pos; targetEyeY = player.crouching ? 1.05 : 1.45; targetAlive = true; }
    }
    if (!targetPos) { targetPos = player.pos; targetEyeY = 1.45; targetAlive = player.alive; }
    this.currentTargetBot = targetBot;
    this.currentTargetIsPlayer = targetIsPlayer;

    if (this.hitFlash > 0) {
      this.hitFlash -= dt;
      const k = Math.max(0, this.hitFlash / 0.14);
      this.mats.armorMat.emissive.setHex(0xff3030);
      this.mats.armorMat.emissiveIntensity = k * 1.6;
    } else if (this.mats.armorMat.emissiveIntensity !== 0) {
      this.mats.armorMat.emissive.setHex(0x000000);
      this.mats.armorMat.emissiveIntensity = 0;
    }
    if (this.flinch > 0) this.flinch = Math.max(0, this.flinch - dt);
    if (this.firedRecently > 0) this.firedRecently -= dt;

    // ---- perception ----
    _eye.set(this.pos.x, EYE_Y, this.pos.z);
    _target.set(targetPos.x, targetPos.y + targetEyeY, targetPos.z);
    const dx = targetPos.x - this.pos.x;
    const dz = targetPos.z - this.pos.z;
    const dist = Math.hypot(dx, dz) || 0.001;

    this.losTimer -= dt;
    if (this.losTimer <= 0) {
      this.losTimer = 0.11 + Math.random() * 0.06;
      this.los = targetAlive && dist < 70 && game.hasLOS(_eye, _target);
    }
    if (!targetAlive) this.los = false;
    if (this.los) {
      this.lastKnown.copy(targetPos);
      this.hasLastKnown = true;
      this.searchT = 4.2;
    }
    if (this.los && !this.prevLos) {
      this.reactTimer = this.diff.reaction;
      if (this.team === 1 && game.botTaunt) game.botTaunt(this, 'spot');
    }
    this.prevLos = this.los;
    // AI state labels: detect / attack / reload / cover / chase / search / patrol
    if (this.los && this.reactTimer > 0) this.state = 'detect';
    if (this.reloadTimer > 0) this.state = 'reload';
    else if (this.state === 'search') this.searchT -= dt;
    this.reactTimer = Math.max(0, this.reactTimer - dt);

    // ---- weapon timers ----
    this.fireTimer -= dt;
    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) this.ammo = this.magSize;
    }
    if (this.ammo <= 0 && this.reloadTimer <= 0) {
      this.reloadTimer = this.sniper ? 2.8 : 1.9 + Math.random() * 0.4;
    }

    // burst fire (Shadow Lord / Heisenberg / Terminator / Don)
    if (this.burstLeft > 0) {
      this.state = 'attack';
      this.burstT -= dt;
      if (this.burstT <= 0) {
        if (this.los && this.reactTimer <= 0 && this.reloadTimer <= 0 && dist < 55) {
          this.burstLeft--;
          this._shoot(game, _eye, _target, dist, dx, dz, true);
          this.burstT = tr.burstGap || 0.14;
        } else {
          this.burstLeft = 0;
        }
      }
    }

    if (this.burstLeft <= 0 && this.los && this.reactTimer <= 0 && this.fireTimer <= 0 && this.reloadTimer <= 0 && dist < 55) {
      this.state = 'attack';
      this._shoot(game, _eye, _target, dist, dx, dz, false);
    }

    // ---- archetype gadgets ----
    if (tr.grenades && this.team === 1 && this.los && dist > 5 && dist < 26) {
      this.grenadeTimer -= dt;
      if (this.grenadeTimer <= 0) {
        this.grenadeTimer = 4 + Math.random() * 3;
        if (game.spawnBotGrenade) game.spawnBotGrenade(this, targetPos);
      }
    }
    if (tr.jumpDodge) {
      this.jumpT -= dt;
      if (this.jumpT <= 0 && this.jumpY <= 0) {
        this.jumpT = 1.2 + Math.random() * 1.9;
        if (this.los || this.hp < this.maxHp * 0.7) {
          this.jumpVel = 3.8;
          this.jumpY = 0.01;
        }
      }
    }
    if (this.jumpY > 0 || this.jumpVel > 0) {
      this.jumpVel -= 11 * dt;
      this.jumpY += this.jumpVel * dt;
      if (this.jumpY <= 0) { this.jumpY = 0; this.jumpVel = 0; }
    }

    // ---- movement decisions ----
    let moveX = 0;
    let moveZ = 0;
    const wanted = Math.min(5, game.wantedLevel || 0);
    let speed = this.diff.speed * (v.speedMult || 1) * (1 + wanted * 0.045);
    const hurt = this.hp < this.maxHp * (tr.coverThreshold ?? 0.32) || this.reloadTimer > 0;

    // Heisenberg-style cover-to-cover ambush
    if (tr.coverHunter) {
      if (this.state === 'cover' && this.coverHold > 0) {
        this.coverHold -= dt;
        if (this.coverHold <= 0 && !hurt) { this.state = 'roam'; this.coverTarget = null; this.coverTimer = 0; }
      } else {
        this.ambushT -= dt;
        if (this.ambushT <= 0 && this.state !== 'cover') {
          this.ambushT = 2.4 + Math.random() * 2;
          this.coverHold = 1.4 + Math.random() * 0.9;
          this.coverTimer = 0;
          this.coverTarget = null;
          this.state = 'cover';
        }
      }
    }
    const inCoverState = this.state === 'cover' || hurt;

    if (inCoverState && !this.sniper) {
      this.state = 'cover';
      this.coverTimer -= dt;
      if (this.coverTimer <= 0 || !this.coverTarget) {
        this.coverTimer = 1.4 + Math.random() * 0.4;
        const threat = targetPos || player.pos;
        const cover = game.findCover(this.pos, threat);
        this.coverTarget = cover;
        this.path = cover ? nav.findPath(this.pos, cover) : [];
        this.pathIdx = 0;
      }
      const wp = this._nextWaypoint();
      if (wp) {
        moveX = wp.x - this.pos.x;
        moveZ = wp.z - this.pos.z;
        speed *= 1.1;
      } else if (this.los && this.coverHold <= 0) {
        this.coverTarget = null;
        this.coverTimer = 0;
        if (!hurt) this.state = 'roam';
      }
    } else if (this.los) {
      this.state = 'combat';
      this.strafeTimer -= dt;
      if (this.strafeTimer <= 0) {
        this.strafeTimer = tr.strafeFast ? 0.18 + Math.random() * 0.36 : 0.45 + Math.random() * 0.85;
        this.strafeDir = Math.random() < 0.5 ? 1 : -1;
      }
      const nx = dx / dist;
      const nz = dz / dist;
      moveX += -nz * this.strafeDir;
      moveZ += nx * this.strafeDir;
      const push = tr.push ?? 0.9;
      const prefer = (v.preferRange ?? this.diff.preferRange);
      const retreatMin = push >= 0.8 ? 2.4 : tr.coverHunter ? 7.5 : 4.2;
      if (tr.flank) {
        // calm wide flanking arc around the target
        const flankBias = dist > prefer ? 1.0 : 0.35;
        moveX += nx * flankBias;
        moveZ += nz * flankBias;
      } else if (dist > prefer + 4) {
        moveX += nx * push * 1.1;
        moveZ += nz * push * 1.1;
      } else if (dist < retreatMin) {
        moveX -= nx * (tr.coverHunter ? 1.1 : push);
        moveZ -= nz * (tr.coverHunter ? 1.1 : push);
      }
      if (tr.coverHunter && dist < prefer - 4) {
        moveX -= nx * 0.6;
        moveZ -= nz * 0.6;
      }
    } else {
      if (this.state !== 'search' && (this.searchT > 0 || this.hasLastKnown)) {
        if (this.hasLastKnown && this.searchT > 0) this.state = 'search';
      }
      if (this.state !== 'search') this.state = this.moving ? 'chase' : 'patrol';
      this.repathTimer -= dt;
      if (this.repathTimer <= 0 || this.path.length === 0) {
        this.repathTimer = 0.7 + Math.random() * 0.5;
        const searching = this.state === 'search' && this.hasLastKnown && this.searchT > 0;
        const goal = this.team === 0 ? player.pos : searching ? this.lastKnown : (targetPos || player.pos);
        this.path = nav.findPath(this.pos, goal);
        this.pathIdx = 0;
        if (this.state === 'search' && searching) {
          const dd = Math.hypot(this.pos.x - this.lastKnown.x, this.pos.z - this.lastKnown.z);
          if (dd < 1.4) this.searchT = 0;
        }
      }
      const wp = this._nextWaypoint();
      if (wp) {
        moveX = wp.x - this.pos.x;
        moveZ = wp.z - this.pos.z;
      }
    }

    // ---- apply movement ----
    const mLen = Math.hypot(moveX, moveZ);
    this.moving = mLen > 0.05;
    if (this.moving) {
      moveX /= mLen;
      moveZ /= mLen;
      const step = speed * dt;
      const moved = game.moveBot(this, moveX * step, moveZ * step);
      this.walkPhase += speed * dt * 2.4;
      if (!moved) {
        if (!game.moveBot(this, -moveZ * step * this.strafeDir, moveX * step * this.strafeDir)) {
          this.strafeDir = -this.strafeDir;
          this.repathTimer = Math.min(this.repathTimer, 0.15);
          this.path = [];
          this.coverTarget = null;
        }
      }
    }

    // ---- facing ----
    let targetYaw = this.yaw;
    if (this.los || this.state === 'combat') {
      targetYaw = Math.atan2(dx, dz);
    } else if (this.moving) {
      targetYaw = Math.atan2(moveX, moveZ);
    }
    let diffYaw = targetYaw - this.yaw;
    while (diffYaw > Math.PI) diffYaw -= Math.PI * 2;
    while (diffYaw < -Math.PI) diffYaw += Math.PI * 2;
    this.yaw += diffYaw * Math.min(1, 9 * dt);

    // ---- mesh sync + procedural animation ----
    const r = this.rig;
    const bob = this.moving ? Math.abs(Math.sin(this.walkPhase)) * 0.045 : Math.sin(game.time * 1.8 + this.id) * 0.008;
    const swing = this.moving ? Math.sin(this.walkPhase) * 0.62 : 0;
    r.body.position.y = bob;
    r.legL.rotation.x = swing;
    r.legR.rotation.x = -swing;
    r.shinL.rotation.x = this.moving ? Math.max(0, -swing) * 0.7 : 0;
    r.shinR.rotation.x = this.moving ? Math.max(0, swing) * 0.7 : 0;
    r.armL.rotation.x = -0.9 + swing * 0.07;
    r.armR.rotation.x = -0.8 - swing * 0.07;
    // upright rifle while moving, shouldered when engaging
    const aim = this.los && this.reactTimer <= 0 ? 1 : 0;
    r.gunG.position.z = 0.34 + aim * 0.08;
    r.gunG.position.y = 0.24 + aim * 0.04;
    // hit flinch: torso/head jerk back
    const fl = this.flinch > 0 ? this.flinch / 0.26 : 0;
    r.torso.rotation.x = -0.38 * fl;
    r.torso.rotation.z = Math.sin(this.flinch * 60) * 0.14 * fl;
    r.head.rotation.x = -0.2 * fl;
    r.head.rotation.y = this.los ? Math.sin(game.time * 1.2 + this.id) * 0.08 : 0;

    this.mesh.position.set(this.pos.x, this.jumpY, this.pos.z);
    this.mesh.rotation.y = this.yaw;
  }

  _nextWaypoint() {
    while (this.pathIdx < this.path.length) {
      const wp = this.path[this.pathIdx];
      const d = Math.hypot(wp.x - this.pos.x, wp.z - this.pos.z);
      if (d < 0.75) {
        this.pathIdx++;
        continue;
      }
      return wp;
    }
    return null;
  }

  _shoot(game, eye, target, dist, dx, dz, isBurst = false) {
    const sniper = this.sniper;
    const v = this.villain;
    const tr = this.traits;
    const rate = this.diff.fireRate * (v.fireRateMult || 1);
    if (!isBurst) {
      this.fireTimer = (sniper ? 2.5 + Math.random() * 0.8 : (1 / rate) * (0.85 + Math.random() * 0.35));
      if (tr.burst && tr.burst > 1) {
        this.burstLeft = tr.burst - 1;
        this.burstT = tr.burstGap || 0.14;
      }
    }
    this.ammo--;
    this.firedRecently = 1.6;
    // recoil kick on the rifle pose
    this.flinch = Math.min(0.26, this.flinch + (sniper ? 0.18 : 0.06));

    _dir.copy(target).sub(eye).normalize();
    const acc = Math.min(0.94, this.diff.accuracy * (v.accuracyMult || 1));
    let spreadBase = (1 - acc) * (sniper ? 0.07 : 0.16) * (tr.spread || 1);
    if (tr.pellets) spreadBase *= 1.5;
    _dir.x += (Math.random() * 2 - 1) * spreadBase;
    _dir.y += (Math.random() * 2 - 1) * spreadBase * 0.55;
    _dir.z += (Math.random() * 2 - 1) * spreadBase;
    _dir.normalize();

    const maxDist = sniper ? 150 : 70;
    const wallDist = game.raycastWorld(eye, _dir, maxDist);

    _tmp.copy(target).sub(eye);
    const along = _tmp.dot(_dir);
    let hit = false;
    let endPoint = null;
    let nearMiss = false;
    const hitRadius = tr.pellets ? 0.78 : 0.62;
    if (along > 0) {
      _tmp.copy(_dir).multiplyScalar(along).add(eye);
      const miss = _tmp.distanceTo(target);
      if (miss < hitRadius && along < wallDist) hit = true;
      else if (miss < 1.7 && along < wallDist) nearMiss = true;
    }
    if (hit) {
      endPoint = target;
    } else {
      const d = Math.min(wallDist, maxDist);
      endPoint = _tmp.copy(_dir).multiplyScalar(d).add(eye);
    }

    const spatial = game.spatialOf ? game.spatialOf(this.pos) : null;
    game.audio.enemyShot(dist, sniper, spatial);
    if (!hit && nearMiss && this.currentTargetIsPlayer && game.audio.whiz) {
      const pan = spatial ? Math.max(-1, Math.min(1, spatial.x / Math.max(1, dist))) : 0;
      game.audio.whiz(pan, Math.max(1, endPoint.distanceTo(target)));
    }
    const tracerCol = this.archetypeId === 'shadow' ? 0xff3344 : this.archetypeId === 'titan' ? 0x9dff3c : this.archetypeId === 'anarchist' ? 0xb06bff : sniper ? 0xffd257 : 0xff6b6b;
    game.tracer(eye, endPoint, tracerCol, sniper ? 0.09 : 0.055);

    if (hit) {
      const wanted = Math.min(5, game.wantedLevel || 0);
      const dmg = (sniper ? this.diff.damage * 3.0 : this.diff.damage) * (v.damageMult || 1) * (tr.pellets ? 1.55 : 1) * (1 + wanted * 0.06);
      if (this.currentTargetIsPlayer) {
        game.damagePlayer(dmg, this.pos, this.name);
        if (game.botTaunt) game.botTaunt(this, 'hit');
      } else if (this.currentTargetBot) game.damageBot(this.currentTargetBot, dmg, this.pos, this.team);
    }
  }

  dispose() {
    if (this.scene) this.scene.remove(this.mesh);
    Object.values(this.mats).forEach((m) => { if (m && m.dispose) m.dispose(); });
    if (this.plate) {
      if (this.plate.tex) this.plate.tex.dispose();
      if (this.plate.mat) this.plate.mat.dispose();
    }
  }
}

export { BOT_RADIUS };
