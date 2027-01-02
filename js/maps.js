import * as THREE from 'three';
import { getMaterialTextures, getSkyTexture, getGraffitiTextures, getShaftTexture } from './textures.js';

// ---------- small builders for box-based arenas ----------
const B = (x, z, w, d, h, y = 0, color = null, extra = null) => ({ x, z, w, d, h, y, color, ...(extra || {}) });

const edgeWalls = (h, color, half = 30.5) => [
  B(0, -half, half * 2 + 1, 1, h, 0, color),
  B(0, half, half * 2 + 1, 1, h, 0, color),
  B(-half, 0, 1, half * 2 + 1, h, 0, color),
  B(half, 0, 1, half * 2 + 1, h, 0, color),
];

/**
 * Steps that rise along a direction.
 * dir: 'n' (-z), 's' (+z), 'e' (+x), 'w' (-x). (x, z) is the foot of the stairs.
 */
function stairs(x, z, dir, steps, stepH, stepD, width, color, y = 0) {
  const out = [];
  for (let i = 0; i < steps; i++) {
    const off = stepD * (i + 0.5);
    const h = stepH * (i + 1);
    if (dir === 'e') out.push(B(x + off, z, stepD, width, h, y, color));
    else if (dir === 'w') out.push(B(x - off, z, stepD, width, h, y, color));
    else if (dir === 's') out.push(B(x, z + off, width, stepD, h, y, color));
    else out.push(B(x, z - off, width, stepD, h, y, color));
  }
  return out;
}

// ---------- props (decorative meshes that also block movement + nav) ----------
const P = (x, z, type, ry = 0) => ({ x, z, type, ry });
const PROP_DIMS = {
  container: { w: 6.0, d: 2.4, h: 2.6 },
  car: { w: 4.4, d: 1.9, h: 1.55 },
  barrel: { w: 0.72, d: 0.72, h: 1.15 },
  crate: { w: 1.3, d: 1.3, h: 1.2 },
  lamp: { w: 0.44, d: 0.44, h: 6.2 },
  tree: { w: 1.6, d: 1.6, h: 4.6 },
  bush: { w: 1.2, d: 1.2, h: 0.8 },
  loot: { w: 1.4, d: 1.0, h: 1.0 },
  sandbags: { w: 2.6, d: 1.0, h: 1.0 },
};
function propBox(p) {
  const m = PROP_DIMS[p.type] || PROP_DIMS.barrel;
  const swap = Math.abs(Math.sin(p.ry || 0)) > 0.7;
  const w = swap ? m.d : m.w;
  const d = swap ? m.w : m.d;
  return B(p.x, p.z, w, d, m.h, 0, null, { prop: p.type, ry: p.ry || 0 });
}

// =====================================================================
// ARENA 1 — ABANDONED COMPLEX
// =====================================================================
const complexBoxes = [
  ...edgeWalls(7.4, 0x333c47),

  // central room (10 x 10) with four door gaps
  B(-3.5, -5, 3.0, 0.6, 4, 0, 0x4a5462),
  B(3.5, -5, 3.0, 0.6, 4, 0, 0x4a5462),
  B(-3.5, 5, 3.0, 0.6, 4, 0, 0x4a5462),
  B(3.5, 5, 3.0, 0.6, 4, 0, 0x4a5462),
  B(5, -3.5, 0.6, 3.0, 4, 0, 0x4a5462),
  B(5, 3.5, 0.6, 3.0, 4, 0, 0x4a5462),
  B(-5, -3.5, 0.6, 3.0, 4, 0, 0x4a5462),
  B(-5, 3.5, 0.6, 3.0, 4, 0, 0x4a5462),
  // room crates
  B(-3.2, 3.2, 1.3, 1.3, 1.3, 0, 0x5c6675),
  B(3.2, -3.2, 1.3, 1.3, 1.3, 0, 0x5c6675),

  // cover crates in the yard
  B(-13, -9, 2.4, 2.4, 1.9, 0, 0x5b6575),
  B(-15.2, -8.2, 1.6, 1.6, 1.2, 0, 0x4f5967),
  B(13, -10, 2.6, 2.0, 2.1, 0, 0x5b6575),
  B(15, 8, 2.2, 2.2, 1.6, 0, 0x4f5967),
  B(-13, 10, 2.6, 2.6, 2.2, 0, 0x5b6575),
  B(8, 14, 2.0, 2.0, 1.4, 0, 0x4f5967),
  B(-8, 15, 2.4, 1.8, 2.0, 0, 0x5b6575),
  B(17, 0, 2.0, 2.8, 1.7, 0, 0x4f5967),
  B(-18, 0, 2.2, 2.2, 2.0, 0, 0x5b6575),
  B(10, -3, 1.6, 1.6, 1.1, 0, 0x4f5967),

  // low yard barriers
  B(0, -16, 10, 0.7, 1.5, 0, 0x454f5d),
  B(0, 16, 10, 0.7, 1.5, 0, 0x454f5d),

  // ---- sniper tower A at (-21, 20) ----
  B(-21, 20, 5, 5, 0.4, 2.8, 0x55606f),
  B(-23, 18, 0.5, 0.5, 2.8, 0, 0x3d4652),
  B(-19, 18, 0.5, 0.5, 2.8, 0, 0x3d4652),
  B(-23, 22, 0.5, 0.5, 2.8, 0, 0x3d4652),
  B(-19, 22, 0.5, 0.5, 2.8, 0, 0x3d4652),
  ...stairs(-21, 11.9, 's', 8, 0.35, 0.7, 2.6, 0x4a5462),
  B(-18.65, 20, 0.25, 5, 0.9, 3.2, 0x6a7686),
  B(-23.35, 20, 0.25, 5, 0.9, 3.2, 0x6a7686),
  B(-21, 22.35, 4.8, 0.25, 0.9, 3.2, 0x6a7686),
  B(-23.0, 17.65, 0.9, 0.25, 0.9, 3.2, 0x6a7686),
  B(-19.0, 17.65, 0.9, 0.25, 0.9, 3.2, 0x6a7686),

  // ---- sniper tower B at (21, -20) ----
  B(21, -20, 5, 5, 0.4, 2.8, 0x55606f),
  B(19, -22, 0.5, 0.5, 2.8, 0, 0x3d4652),
  B(23, -22, 0.5, 0.5, 2.8, 0, 0x3d4652),
  B(19, -18, 0.5, 0.5, 2.8, 0, 0x3d4652),
  B(23, -18, 0.5, 0.5, 2.8, 0, 0x3d4652),
  ...stairs(21, -11.9, 'n', 8, 0.35, 0.7, 2.6, 0x4a5462),
  B(18.65, -20, 0.25, 5, 0.9, 3.2, 0x6a7686),
  B(23.35, -20, 0.25, 5, 0.9, 3.2, 0x6a7686),
  B(21, -22.35, 4.8, 0.25, 0.9, 3.2, 0x6a7686),
  B(23.0, -17.65, 0.9, 0.25, 0.9, 3.2, 0x6a7686),
  B(19.0, -17.65, 0.9, 0.25, 0.9, 3.2, 0x6a7686),
];

const complexProps = [
  P(-19, -19, 'container'),
  P(-24, -6, 'tree', 0.4),
  P(22, 14, 'tree', 1.1),
  P(-6, 24, 'tree', 0.7),
  P(12, -22, 'bush'),
  P(-14, 6, 'bush'),
  P(8, 18, 'loot'),
  P(-20, 2, 'loot'),
  P(18, 12, 'container', Math.PI / 2),
  P(7, -25.6, 'car', 0),
  P(-8, 25.6, 'car', 0),
  P(-10.7, 10.5, 'barrel'),
  P(-10.1, 11.3, 'barrel'),
  P(10.6, -9.5, 'barrel'),
  P(10.0, -10.4, 'barrel'),
  P(-25.5, 8, 'lamp'),
  P(25.5, -8, 'lamp'),
];

const complexMap = {
  id: 'complex',
  name: '🏭 Abandoned Complex',
  tag: 'CQB Warehouse',
  desc: 'A decaying industrial block with wet cracked asphalt. A central room houses the Golden Gun, rusted containers give cover, and two sniper towers watch opposite corners.',
  theme: 'complex',
  sky: 0x3a4a5a,
  fog: [0xb89a7a, 32, 100],
  fogDensity: 0.012,
  ground: 0x2b323c,
  light: { hemi: 0xffe8c8, hemiGround: 0x3a3128, hemiI: 1.2, sun: 0xffd090, sunI: 2.6 },
  sunPos: [26, 44, 18],
  accent: '#9fb6c9',
  boxes: complexBoxes,
  props: complexProps,
  puddles: [
    { x: -6, z: 12, rx: 3.4, rz: 2.0 },
    { x: 16, z: -6, rx: 2.6, rz: 1.8 },
    { x: 2, z: -14, rx: 3.0, rz: 1.5 },
    { x: -16, z: 3, rx: 2.4, rz: 1.6 },
    { x: 10, z: 20, rx: 2.6, rz: 1.5 },
  ],
  pickups: [
    { x: -15, z: -15, type: 'health' },
    { x: 15, z: 14, type: 'health' },
    { x: 11, z: -22, type: 'armor' },
    { x: -24, z: 6, type: 'armor' },
    { x: -2, z: -20, type: 'ammo' },
    { x: 2, z: 20, type: 'ammo' },
    { x: 24, z: 8, type: 'ammo' },
    { x: -21, z: 20, y: 3.2, type: 'ammo' },
    { x: 21, z: -20, y: 3.2, type: 'health' },
  ],
  spawns: [
    { x: -26, z: -26 }, { x: -26, z: 26 }, { x: 26, z: -26 }, { x: 26, z: 26 },
    { x: -26, z: 0 }, { x: 26, z: 0 }, { x: 0, z: -26 }, { x: 0, z: 26 },
  ],
  golden: { x: 0, z: 0, y: 0 },
};

// =====================================================================
// ARENA 2 — NEON CYBER-STREET
// =====================================================================
const neonBoxes = [
  ...edgeWalls(9, 0x111730),
  // neon trim around the arena rim
  B(0, -29.6, 58, 0.3, 0.35, 7.5, 0x0b2a22, { glow: 0x39ffb0 }),
  B(0, 29.6, 58, 0.3, 0.35, 7.5, 0x2a0b24, { glow: 0xff3fa4 }),
  B(-29.6, 0, 0.3, 58, 0.35, 7.5, 0x2a0b24, { glow: 0xff3fa4 }),
  B(29.6, 0, 0.3, 58, 0.35, 7.5, 0x2a0b22, { glow: 0x39ffb0 }),

  // building blocks north side of the street
  B(-19, -16, 10, 9, 7, 0, 0x1b2444),
  B(-19, -11.4, 8, 0.25, 0.5, 4.4, 0x0b2a22, { glow: 0x39ffb0 }),
  B(-6, -16, 9, 9, 9, 0, 0x231a3d),
  B(-6, -11.4, 6, 0.25, 0.4, 6.2, 0x2a0b24, { glow: 0xff3fa4 }),
  B(9, -16, 12, 9, 6, 0, 0x152a3a),
  B(9, -11.4, 9, 0.25, 0.4, 3.6, 0x0b2a22, { glow: 0x39ffb0 }),

  // building blocks south side
  B(-18, 16, 10, 9, 8, 0, 0x1d1a3f),
  B(-18, 11.4, 7, 0.25, 0.45, 5.6, 0x2a0b24, { glow: 0xff3fa4 }),
  B(-4, 16.5, 9, 8, 7, 0, 0x162a2c),
  B(-4, 12.4, 6, 0.25, 0.4, 4.8, 0x0b2a22, { glow: 0x39ffb0 }),
  B(12, 16, 12, 9, 9, 0, 0x241d3f),
  B(12, 11.4, 8, 0.25, 0.4, 6.3, 0x2a240b, { glow: 0xffc23f }),

  // street barriers with glowing tops
  B(-9, -3, 5, 0.5, 1.3, 0, 0x0e2a2a, { glow: 0x39ffb0 }),
  B(9, 3, 5, 0.5, 1.3, 0, 0x2a0e24, { glow: 0xff3fa4 }),
  B(-16, 4, 0.5, 4, 1.3, 0, 0x2a240e, { glow: 0xffc23f }),
  B(16, -4, 0.5, 4, 1.3, 0, 0x0e2a2a, { glow: 0x39ffb0 }),
  B(0, -4.4, 4, 0.5, 1.2, 0, 0x2a0e24, { glow: 0xff3fa4 }),
  B(0, 4.4, 4, 0.5, 1.2, 0, 0x0e2a2a, { glow: 0x39ffb0 }),
  B(-4, 7, 1.6, 1.6, 1.8, 0, 0x232b52),
  B(5, -7, 1.6, 1.6, 1.8, 0, 0x232b52),
  B(22, 4, 2.2, 2.2, 2.0, 0, 0x1e2747),
  B(-24, -5, 2.2, 2.2, 2.0, 0, 0x1e2747),

  // elevated catwalk (top at 3.2)
  B(0, -8.3, 22, 2.4, 0.4, 2.8, 0x1a2244),
  B(-10, -8.3, 0.4, 0.4, 2.8, 0, 0x121a33),
  B(0, -8.3, 0.4, 0.4, 2.8, 0, 0x121a33),
  B(10, -8.3, 0.4, 0.4, 2.8, 0, 0x121a33),
  B(-10.9, -8.3, 0.25, 2.4, 0.85, 3.2, 0x0e2a2a, { glow: 0x39ffb0 }),
  B(10.9, -8.3, 0.25, 2.4, 0.85, 3.2, 0x0e2a2a, { glow: 0x39ffb0 }),
  ...stairs(9.2, -1.5, 'n', 8, 0.35, 0.7, 2.2, 0x1a2244),
];

const neonProps = [
  P(-6, 8.8, 'car', 0),
  P(7, -8.8, 'car', 0),
  P(0, 9.0, 'container', 0),
  P(-19.5, 10.3, 'barrel'),
  P(-18.8, 10.9, 'barrel'),
  P(20, -10.3, 'barrel'),
  P(19.3, -10.9, 'barrel'),
  P(14, 1.5, 'lamp'),
  P(-14, -1.5, 'lamp'),
];

const neonMap = {
  id: 'neon',
  name: '🌃 Neon Cyber-Street',
  tag: 'Long Lanes',
  desc: 'A rain-slick neon boulevard with side alleys, glowing barriers, wrecked cars and a raised catwalk that overlooks the whole street.',
  theme: 'neon',
  sky: 0x120c24,
  fog: [0x1c1334, 30, 92],
  fogDensity: 0.016,
  ground: 0x120f1e,
  light: { hemi: 0xb9a8ff, hemiGround: 0x141024, hemiI: 0.9, sun: 0xffd7f0, sunI: 1.5 },
  sunPos: [22, 40, -16],
  accent: '#39ffb0',
  boxes: neonBoxes,
  props: neonProps,
  puddles: [
    { x: 0, z: 1.4, rx: 3.0, rz: 1.8 },
    { x: -7.5, z: -0.5, rx: 2.4, rz: 1.5 },
    { x: 8, z: 5.0, rx: 2.6, rz: 1.6 },
    { x: 18, z: 2, rx: 2.6, rz: 1.4 },
    { x: -18, z: -2, rx: 2.2, rz: 1.4 },
    { x: -11, z: 6.5, rx: 2.0, rz: 1.2 },
  ],
  pickups: [
    { x: -25, z: 0, type: 'health' },
    { x: 25, z: 0, type: 'health' },
    { x: -22, z: 6, type: 'armor' },
    { x: 22, z: -6, type: 'armor' },
    { x: -12, z: 8.6, type: 'ammo' },
    { x: 12, z: -8.8, type: 'ammo' },
    { x: 0, z: -8.3, y: 3.2, type: 'health' },
    { x: -22, z: -8, type: 'ammo' },
    { x: 22, z: 9, type: 'ammo' },
  ],
  spawns: [
    { x: -27, z: -3 }, { x: -27, z: 3 }, { x: 27, z: -3 }, { x: 27, z: 3 },
    { x: -13, z: 1 }, { x: 13, z: -1 }, { x: -4, z: 1.5 }, { x: 4, z: -1.5 },
  ],
  golden: { x: 0, z: 0, y: 0 },
};

// =====================================================================
// ARENA 3 — DESERT OUTPOST
// =====================================================================
const desertBoxes = [
  ...edgeWalls(6.5, 0x8a7048),

  // bunker at (-9, -9)
  B(-11.6, -13.5, 3.2, 0.6, 3.4, 0, 0x9c8259),
  B(-6.4, -13.5, 3.2, 0.6, 3.4, 0, 0x9c8259),
  B(-11.6, -4.5, 3.2, 0.6, 3.4, 0, 0x9c8259),
  B(-6.4, -4.5, 3.2, 0.6, 3.4, 0, 0x9c8259),
  B(-13.5, -11.6, 0.6, 3.2, 3.4, 0, 0x9c8259),
  B(-13.5, -6.4, 0.6, 3.2, 3.4, 0, 0x9c8259),
  B(-4.5, -11.6, 0.6, 3.2, 3.4, 0, 0x9c8259),
  B(-4.5, -6.4, 0.6, 3.2, 3.4, 0, 0x9c8259),

  // outpost low walls
  B(6, -6, 10, 0.7, 2.2, 0, 0xa2875b),
  B(-2, 6, 10, 0.7, 2.2, 0, 0xa2875b),
  B(12, -0.5, 0.7, 6, 2.2, 0, 0xa2875b),
  B(-16, 4, 0.7, 8, 2.2, 0, 0xa2875b),
  B(20, 4, 0.7, 8, 2.2, 0, 0xa2875b),
  B(-4, -18, 8, 0.7, 2.2, 0, 0xa2875b),
  B(8, 11, 8, 0.7, 2.2, 0, 0xa2875b),

  // boulders and crates
  B(-18, -16, 3.2, 2.8, 2.4, 0, 0x6f5a3c),
  B(-15, -19.5, 2.2, 2.2, 1.6, 0, 0x6f5a3c),
  B(16, -14, 3.4, 2.6, 2.0, 0, 0x6f5a3c),
  B(23, -8, 2.4, 2.4, 1.8, 0, 0x6f5a3c),
  B(-22, 8, 2.4, 2.4, 2.0, 0, 0x6f5a3c),
  B(0, 14, 2.6, 2.6, 1.8, 0, 0x6f5a3c),
  B(2, -10, 1.6, 1.6, 1.6, 0, 0x8a7048),
  B(-16, -4, 1.8, 1.8, 1.8, 0, 0x8a7048),
  B(14, 6.5, 1.8, 1.8, 1.8, 0, 0x8a7048),
  B(-22, -4, 2.0, 2.0, 1.5, 0, 0x6f5a3c),

  // ---- watchtower at (18, 18), top at 4.6 ----
  B(18, 18, 6, 6, 0.4, 4.2, 0x9c8259),
  B(15.5, 15.5, 0.5, 0.5, 4.2, 0, 0x7d6742),
  B(20.5, 15.5, 0.5, 0.5, 4.2, 0, 0x7d6742),
  B(15.5, 20.5, 0.5, 0.5, 4.2, 0, 0x7d6742),
  B(20.5, 20.5, 0.5, 0.5, 4.2, 0, 0x7d6742),
  ...stairs(4.725, 18, 'e', 12, 0.35, 0.85, 3, 0x8a7048),
  B(20.85, 18, 0.25, 6, 0.9, 4.6, 0xb0936a),
  B(18, 20.85, 6, 0.25, 0.9, 4.6, 0xb0936a),
  B(18, 15.15, 6, 0.25, 0.9, 4.6, 0xb0936a),
  B(15.15, 20.25, 0.25, 1.5, 0.9, 4.6, 0xb0936a),
  B(15.15, 15.75, 0.25, 1.5, 0.9, 4.6, 0xb0936a),
];

const desertProps = [
  P(-13, 21, 'car', 0),
  P(-20, -12, 'tree', 0.6),
  P(16, 6, 'tree', 1.3),
  P(-8, 18, 'bush'),
  P(10, -16, 'loot'),
  P(15, -22, 'container', 0),
  P(7, -8.5, 'barrel'),
  P(7.8, -9.1, 'barrel'),
  P(-6, 10.6, 'barrel'),
  P(-5.2, 11.3, 'barrel'),
  P(-6, -16, 'lamp'),
  P(14, 10, 'lamp'),
];

const desertMap = {
  id: 'desert',
  name: '🏜️ Desert Outpost',
  tag: 'Open Sightlines',
  desc: 'A dusty military outpost. A small bunker, shipping container, low compound walls and a tall watchtower with a long stair ramp.',
  theme: 'desert',
  sky: 0x8a5a34,
  fog: [0xc29a6a, 40, 115],
  fogDensity: 0.009,
  ground: 0x7d643e,
  light: { hemi: 0xffe2b0, hemiGround: 0x4a3a24, hemiI: 0.95, sun: 0xffd9a0, sunI: 2.1 },
  sunPos: [-24, 38, 14],
  accent: '#ffb347',
  boxes: desertBoxes,
  props: desertProps,
  puddles: [
    { x: 0, z: -13, rx: 2.4, rz: 1.4 },
    { x: 9, z: 4, rx: 2.0, rz: 1.2 },
  ],
  pickups: [
    { x: -9, z: -9, type: 'health' },
    { x: 2, z: 9, type: 'health' },
    { x: -2, z: -15, type: 'armor' },
    { x: 13, z: 8, type: 'armor' },
    { x: -22, z: -12, type: 'ammo' },
    { x: 20, z: -18, type: 'ammo' },
    { x: 18, z: 18, y: 4.6, type: 'health' },
    { x: -18, z: 9, type: 'ammo' },
  ],
  spawns: [
    { x: -24, z: -24 }, { x: 24, z: -24 }, { x: -24, z: 24 }, { x: 24, z: 24 },
    { x: 0, z: -24 }, { x: 0, z: 24 }, { x: 26, z: 0 }, { x: -26, z: -8 },
  ],
  golden: { x: 2, z: 0, y: 0 },
};

// =====================================================================
// ARENA 4 — VARANASI: BHU CAMPUS (Heritage Lanes)
// =====================================================================
const bhuBoxes = [
  ...edgeWalls(7.4, 0x6b3f2a, 60.5),
  // central temple spire landmark
  B(0, 0, 4.6, 4.6, 2.2, 0, 0x9c5a3a),
  B(0, 0, 2.4, 2.4, 16, 2.2, 0xc9a87a),
  B(0, 0, 3.0, 3.0, 1.6, 0, 0x8a4a2a),
  // central roundabout low wall
  B(0, 0, 12, 0.6, 1.1, 0, 0x8a4a2a),
  B(0, 0, 0.6, 12, 1.1, 0, 0x8a4a2a),
  // academic blocks (symmetrical)
  B(-16, -12, 9, 7, 5, 0, 0x9c5a4a),
  B(16, -12, 9, 7, 5, 0, 0x9c5a4a),
  B(-16, 12, 9, 7, 5, 0, 0x9c5a4a),
  B(16, 12, 9, 7, 5, 0, 0x9c5a4a),
  // colonnade pillars
  B(-11, -8, 0.6, 0.6, 3.4, 0, 0xb09070),
  B(-9, -8, 0.6, 0.6, 3.4, 0, 0xb09070),
  B(9, -8, 0.6, 0.6, 3.4, 0, 0xb09070),
  B(11, -8, 0.6, 0.6, 3.4, 0, 0xb09070),
  // grand entry gates
  B(0, -27.5, 14, 1.2, 7.2, 0, 0x8a4a2a),
  B(-6, -27.5, 1.6, 1.6, 7.2, 0, 0x6b3f2a),
  B(6, -27.5, 1.6, 1.6, 7.2, 0, 0x6b3f2a),
  // cover walls / hedges
  B(-8, 0, 4, 0.7, 1.6, 0, 0x5a6a3a),
  B(8, 0, 4, 0.7, 1.6, 0, 0x5a6a3a),
  B(0, -14, 6, 0.7, 1.5, 0, 0x5a6a3a),
  B(0, 14, 6, 0.7, 1.5, 0, 0x5a6a3a),
  B(-22, 0, 0.7, 8, 2.0, 0, 0x9c5a4a),
  B(22, 0, 0.7, 8, 2.0, 0, 0x9c5a4a),
  // boulders / crates
  B(-20, -20, 2.4, 2.0, 1.8, 0, 0x7a5a3a),
  B(20, 20, 2.4, 2.0, 1.8, 0, 0x7a5a3a),
  B(-12, 18, 1.8, 1.8, 1.4, 0, 0x7a5a3a),
  B(12, -18, 1.8, 1.8, 1.4, 0, 0x7a5a3a),
];

const bhuProps = [
  P(-24, -24, 'tree', 0.3),
  P(24, -24, 'tree', 1.0),
  P(-24, 24, 'tree', 0.7),
  P(24, 24, 'tree', 1.4),
  P(-6, -20, 'tree', 0.2),
  P(6, -20, 'tree', 0.9),
  P(-4, 21, 'bush'),
  P(4, 21, 'bush'),
  P(-10, 4, 'lamp'),
  P(10, -4, 'lamp'),
  P(0, 8, 'loot'),
  P(-18, 0, 'barrel'),
  P(18, 0, 'barrel'),
  P(14, 14, 'container', Math.PI / 2),
];

const bhuMap = {
  id: 'bhu',
  name: '🏛️ Varanasi — BHU Vishwanath Temple Grounds',
  tag: 'Temple Grounds',
  desc: 'A fictionalized temple-grounds arena: multi-tier sandstone and marble corridors, a tall shikhara spire, pillared walkways, courtyards and elevated sniper ledges.',
  theme: 'desert',
  sky: 0xd9a87a,
  fog: [0xc9a87a, 24, 130],
  fogDensity: 0.011,
  ground: 0x9a7a5a,
  light: { hemi: 0xffe6c2, hemiGround: 0x4a3a24, hemiI: 1.1, sun: 0xffd27a, sunI: 2.4 },
  sunPos: [28, 46, 16],
  accent: '#d9a87a',
  boxes: bhuBoxes,
  props: bhuProps,
  puddles: [
    { x: -6, z: 6, rx: 2.4, rz: 1.6 },
    { x: 6, z: -6, rx: 2.4, rz: 1.6 },
  ],
  pickups: [
    { x: -16, z: -12, type: 'health' },
    { x: 16, z: 12, type: 'health' },
    { x: -8, z: 8, type: 'armor' },
    { x: 8, z: -8, type: 'armor' },
    { x: -20, z: 0, type: 'ammo' },
    { x: 20, z: 0, type: 'ammo' },
    { x: 0, z: -20, type: 'ammo' },
    { x: 0, z: 20, type: 'health' },
  ],
  spawns: [
    { x: -26, z: -26 }, { x: 26, z: -26 }, { x: -26, z: 26 }, { x: 26, z: 26 },
    { x: -12, z: 0 }, { x: 12, z: 0 }, { x: 0, z: -12 }, { x: 0, z: 12 },
  ],
  golden: { x: 0, z: 0, y: 0 },
};

// =====================================================================
// ARENA 5 — VARANASI: GANGA GHATS (Riverfront Tiers)
// =====================================================================
const ghatsBoxes = [
  ...edgeWalls(6.5, 0x7a6a5a, 60.5),
  // upper terrace havelis
  B(-18, -20, 11, 7, 4.2, 0, 0xb09070),
  B(18, -20, 11, 7, 4.2, 0, 0xb09070),
  // chhatris (domed kiosks)
  B(-9, -10, 2.6, 2.6, 3.0, 0, 0xa08060),
  B(9, -10, 2.6, 2.6, 3.0, 0, 0xa08060),
  B(-9, -10, 3.0, 0.6, 0.8, 3.0, 0xa08060),
  B(9, -10, 0.6, 3.0, 0.8, 3.0, 0xa08060),
  // stepped ghats descending toward river (+z)
  ...stairs(0, -2, 's', 6, 0.32, 1.1, 14, 0x8a7a6a),
  // lower riverfront wall
  B(0, 22, 30, 0.8, 1.6, 0, 0x7a6a5a),
  // moored boats (cover)
  B(-13, 16, 4.2, 1.9, 1.2, 0, 0x6a4a2a),
  B(13, 18, 4.2, 1.9, 1.2, 0, 0x6a4a2a),
  B(-4, 24, 4.0, 1.8, 1.1, 0, 0x6a4a2a),
  B(6, 24, 4.0, 1.8, 1.1, 0, 0x6a4a2a),
  // narrow gully choke points
  B(-5, 4, 0.6, 9, 2.6, 0, 0x8a7a6a),
  B(5, 8, 0.6, 9, 2.6, 0, 0x8a7a6a),
  // pavilions
  B(-20, 4, 6, 6, 3.2, 0, 0xb09070),
  B(20, 4, 6, 6, 3.2, 0, 0xb09070),
  // cover crates
  B(-14, -4, 1.8, 1.8, 1.4, 0, 0x7a6a5a),
  B(14, -4, 1.8, 1.8, 1.4, 0, 0x7a6a5a),
  B(-2, 14, 2.0, 2.0, 1.5, 0, 0x7a6a5a),
  B(2, 14, 2.0, 2.0, 1.5, 0, 0x7a6a5a),
];

const ghatsProps = [
  P(-24, -24, 'tree', 0.4),
  P(24, -24, 'tree', 1.1),
  P(-12, -22, 'lamp'),
  P(12, -22, 'lamp'),
  P(-20, 12, 'barrel'),
  P(20, 12, 'barrel'),
  P(0, -14, 'loot'),
  P(-6, 18, 'bush'),
  P(6, 18, 'bush'),
  P(16, -16, 'container', 0),
];

const ghatsMap = {
  id: 'ghats',
  name: '🪔 Varanasi — Dashashwamedh Ghat',
  tag: 'Riverfront Tiers',
  desc: 'A fictionalized riverfront arena: tiered stone ghats, animated Ganga water, moored boats, sandstone havelis, chhatris and narrow gully choke points.',
  theme: 'desert',
  sky: 0xd9a87a,
  fog: [0xc9a87a, 20, 120],
  fogDensity: 0.012,
  ground: 0x8a7a6a,
  light: { hemi: 0xffe6c2, hemiGround: 0x4a3a24, hemiI: 1.05, sun: 0xffd27a, sunI: 2.2 },
  sunPos: [24, 42, 20],
  accent: '#c9a87a',
  boxes: ghatsBoxes,
  props: ghatsProps,
  puddles: [
    { x: 0, z: 18, rx: 8.0, rz: 4.0 },
    { x: -8, z: 10, rx: 2.0, rz: 1.4 },
    { x: 8, z: 12, rx: 2.0, rz: 1.4 },
  ],
  pickups: [
    { x: -18, z: -20, type: 'health' },
    { x: 18, z: -20, type: 'health' },
    { x: -9, z: -10, type: 'armor' },
    { x: 9, z: -10, type: 'armor' },
    { x: -13, z: 16, type: 'ammo' },
    { x: 13, z: 18, type: 'ammo' },
    { x: 0, z: 8, type: 'ammo' },
    { x: 0, z: 24, type: 'health' },
  ],
  spawns: [
    { x: -26, z: -26 }, { x: 26, z: -26 }, { x: -26, z: 26 }, { x: 26, z: 26 },
    { x: -12, z: 0 }, { x: 12, z: 0 }, { x: 0, z: -18 }, { x: 0, z: 18 },
  ],
  golden: { x: 0, z: 14, y: 0 },
};

// =====================================================================
// ARENA 6 — VARANASI: MANIKARNIKA BURNING GHAT
// =====================================================================
const burningBoxes = [
  ...edgeWalls(6.5, 0x7a6a5a, 60.5),
  // upper terrace havelis
  B(-18, -20, 11, 7, 4.2, 0, 0xb09070),
  B(18, -20, 11, 7, 4.2, 0, 0xb09070),
  // chhatris (domed kiosks)
  B(-9, -10, 2.6, 2.6, 3.0, 0, 0xa08060),
  B(9, -10, 2.6, 2.6, 3.0, 0, 0xa08060),
  B(-9, -10, 3.0, 0.6, 0.8, 3.0, 0xa08060),
  B(9, -10, 0.6, 3.0, 0.8, 3.0, 0xa08060),
  // stepped ghats descending toward river (+z)
  ...stairs(0, -2, 's', 6, 0.32, 1.1, 14, 0x8a7a6a),
  // lower riverfront wall
  B(0, 22, 30, 0.8, 1.6, 0, 0x7a6a5a),
  // moored boats (cover)
  B(-13, 16, 4.2, 1.9, 1.2, 0, 0x6a4a2a),
  B(13, 18, 4.2, 1.9, 1.2, 0, 0x6a4a2a),
  B(-4, 24, 4.0, 1.8, 1.1, 0, 0x6a4a2a),
  B(6, 24, 4.0, 1.8, 1.1, 0, 0x6a4a2a),
  // narrow gully choke points
  B(-5, 4, 0.6, 9, 2.6, 0, 0x8a7a6a),
  B(5, 8, 0.6, 9, 2.6, 0, 0x8a7a6a),
  // pavilions
  B(-20, 4, 6, 6, 3.2, 0, 0xb09070),
  B(20, 4, 6, 6, 3.2, 0, 0xb09070),
  // cover crates
  B(-14, -4, 1.8, 1.8, 1.4, 0, 0x7a6a5a),
  B(14, -4, 1.8, 1.8, 1.4, 0, 0x7a6a5a),
  B(-2, 14, 2.0, 2.0, 1.5, 0, 0x7a6a5a),
  B(2, 14, 2.0, 2.0, 1.5, 0, 0x7a6a5a),
  // pyre platforms along the riverfront
  B(-16, 16, 3.6, 3.2, 0.7, 0, 0x5a3a2a),
  B(-4, 20, 3.6, 3.2, 0.7, 0, 0x5a3a2a),
  B(6, 16, 3.6, 3.2, 0.7, 0, 0x5a3a2a),
  B(16, 20, 3.6, 3.2, 0.7, 0, 0x5a3a2a),
  // firewood stacks
  B(-16, 16, 1.2, 2.6, 0.9, 0.7, 0x4a2a1a),
  B(-4, 20, 1.2, 2.6, 0.9, 0.7, 0x4a2a1a),
  B(6, 16, 1.2, 2.6, 0.9, 0.7, 0x4a2a1a),
  B(16, 20, 1.2, 2.6, 0.9, 0.7, 0x4a2a1a),
];

const burningProps = [
  P(-24, -24, 'tree', 0.4),
  P(24, -24, 'tree', 1.1),
  P(-12, -22, 'lamp'),
  P(12, -22, 'lamp'),
  P(-20, 12, 'barrel'),
  P(20, 12, 'barrel'),
  P(0, -14, 'loot'),
  P(-6, 18, 'bush'),
  P(6, 18, 'bush'),
  P(16, -16, 'container', 0),
  P(-8, 14, 'crate'),
  P(8, 18, 'crate'),
];

const burningMap = {
  id: 'burning',
  name: '🔥 Varanasi — Manikarnika Burning Ghat',
  tag: 'Burning Ghats',
  desc: 'A fictionalized burning-ghat arena: tiered stone ghats, sacred pyres, animated Ganga water, sandstone havelis and narrow gully choke points.',
  theme: 'desert',
  sky: 0xd9a87a,
  fog: [0xc9a87a, 20, 120],
  fogDensity: 0.012,
  ground: 0x8a7a6a,
  light: { hemi: 0xffe6c2, hemiGround: 0x4a3a24, hemiI: 1.05, sun: 0xffd27a, sunI: 2.2 },
  sunPos: [24, 42, 20],
  accent: '#c97a5a',
  boxes: burningBoxes,
  props: burningProps,
  fires: [
    { x: -16, z: 16 }, { x: -4, z: 20 }, { x: 6, z: 16 }, { x: 16, z: 20 },
  ],
  puddles: [
    { x: 0, z: 18, rx: 8.0, rz: 4.0 },
    { x: -8, z: 10, rx: 2.0, rz: 1.4 },
    { x: 8, z: 12, rx: 2.0, rz: 1.4 },
  ],
  pickups: [
    { x: -18, z: -20, type: 'health' },
    { x: 18, z: -20, type: 'health' },
    { x: -9, z: -10, type: 'armor' },
    { x: 9, z: -10, type: 'armor' },
    { x: -13, z: 16, type: 'ammo' },
    { x: 13, z: 18, type: 'ammo' },
    { x: 0, z: 8, type: 'ammo' },
    { x: 0, z: 24, type: 'health' },
  ],
  spawns: [
    { x: -26, z: -26 }, { x: 26, z: -26 }, { x: -26, z: 26 }, { x: 26, z: 26 },
    { x: -12, z: 0 }, { x: 12, z: 0 }, { x: 0, z: -18 }, { x: 0, z: 18 },
  ],
  golden: { x: 0, z: 14, y: 0 },
};

// =====================================================================
// ARENA 7 — KASHI VISHWANATH CORRIDOR (Varanasi)
// =====================================================================
const kashiBoxes = [
  ...edgeWalls(8.6, 0x8a6a4a),
  // long pillared corridor (x axis), ornate columns at z = +-5
  ...[-21, -15, -9, -3, 3, 9, 15, 21].flatMap((x) => [
    B(x, -5, 0.9, 0.9, 5.0, 0, 0x9c6a4a),
    B(x, 5, 0.9, 0.9, 5.0, 0, 0x9c6a4a),
    B(x, -5, 1.25, 1.25, 0.5, 0, 0xc9a05a),
    B(x, 5, 1.25, 1.25, 0.5, 0, 0xc9a05a),
    B(x, 0, 1.0, 11.0, 0.85, 5.0, 0x8a5a3a),
    B(x, -5, 1.2, 1.2, 0.35, 4.65, 0xc9a05a),
    B(x, 5, 1.2, 1.2, 0.35, 4.65, 0xc9a05a),
  ]),
  // low parapets creating side aisles
  B(-12, -10, 30, 0.8, 1.15, 0, 0x7a5a40),
  B(12, -10, 30, 0.8, 1.15, 0, 0x7a5a40),
  B(-12, 10, 30, 0.8, 1.15, 0, 0x7a5a40),
  B(12, 10, 30, 0.8, 1.15, 0, 0x7a5a40),
  // ghat steps rising to the sanctum at the east end
  ...stairs(17, 0, 'e', 6, 0.3, 0.95, 15, 0x8a6a4a),
  B(24.5, 0, 5.0, 13.0, 2.2, 0, 0x7a4a2a),
  B(24.5, 0, 3.0, 3.0, 5.0, 2.2, 0xc9a05a),
  B(24.5, 0, 0.6, 0.6, 1.6, 7.2, 0xe8c878),
  B(24.5, -5.5, 0.7, 0.7, 3.6, 2.2, 0xb08050),
  B(24.5, 5.5, 0.7, 0.7, 3.6, 2.2, 0xb08050),
  // west entry gate
  B(-26, -7, 1.6, 1.6, 7.0, 0, 0x7a4a2a),
  B(-26, 7, 1.6, 1.6, 7.0, 0, 0x7a4a2a),
  B(-26, 0, 1.0, 15.5, 1.2, 6.2, 0x8a5a3a),
  // stone cover blocks and shrine plinths
  B(-19, 1.5, 1.8, 1.8, 1.3, 0, 0x8a6a4a),
  B(-13, -2.0, 1.8, 1.8, 1.2, 0, 0x8a6a4a),
  B(-5, 2.2, 2.0, 1.6, 1.4, 0, 0x8a6a4a),
  B(5, -2.2, 2.0, 1.6, 1.4, 0, 0x8a6a4a),
  B(13, 2.0, 1.8, 1.8, 1.3, 0, 0x8a6a4a),
  B(-17, -13, 2.6, 2.2, 2.0, 0, 0x7a5a40),
  B(17, 13, 2.6, 2.2, 2.0, 0, 0x7a5a40),
  B(-8, 14, 2.2, 2.2, 1.6, 0, 0x7a5a40),
  B(8, -14, 2.2, 2.2, 1.6, 0, 0x7a5a40),
  B(-22, 13, 1.8, 1.8, 1.3, 0, 0x8a6a4a),
  B(22, -13, 1.8, 1.8, 1.3, 0, 0x8a6a4a),
];

const kashiProps = [
  P(-24, -16, 'lamp'),
  P(24, 16, 'lamp'),
  P(-14, 16, 'tree', 0.4),
  P(14, -16, 'tree', 1.1),
  P(-27, 14, 'barrel'),
  P(27, -14, 'barrel'),
  P(-10, -9, 'loot'),
  P(10, 9, 'crate'),
  P(-16, -2.5, 'crate'),
  P(16, 2.5, 'crate'),
];

// brass diya / lantern positions for the warm bloom decor in buildWorld
const kashiDiyas = [
  { x: -26, y: 0, z: -6.6 }, { x: -26, y: 0, z: 6.6 },
  { x: -18, y: 0, z: -4.4 }, { x: -6, y: 0, z: 4.4 },
  { x: 6, y: 0, z: -4.4 }, { x: 18, y: 0, z: 4.4 },
  { x: 22, y: 0.9, z: -4.6 }, { x: 22, y: 0.9, z: 4.6 },
  { x: 24.5, y: 2.2, z: -5.5 }, { x: 24.5, y: 2.2, z: 5.5 },
  { x: -10, y: 0, z: -12 }, { x: 10, y: 0, z: 12 },
];

const kashiMap = {
  id: 'kashi',
  name: '🕉️ Kashi Vishwanath Corridor',
  tag: 'Sacred Corridor',
  desc: 'Carved Chunar sandstone corridor with ornate pillars, ghat steps, a golden sanctum spire, glowing brass diyas and marigold garlands. Tight tactical sightlines and side aisles.',
  theme: 'desert',
  sky: 0xd9a070,
  fog: [0xc9986a, 18, 105],
  fogDensity: 0.013,
  ground: 0x9a7a5a,
  light: { hemi: 0xffe0b8, hemiGround: 0x4a3320, hemiI: 1.05, sun: 0xffc47a, sunI: 2.2 },
  sunPos: [-20, 36, 22],
  accent: '#e8b45a',
  boxes: kashiBoxes,
  props: kashiProps,
  diyas: kashiDiyas,
  puddles: [
    { x: -6, z: 0, rx: 2.2, rz: 1.2 },
    { x: 10, z: -1.5, rx: 2.0, rz: 1.2 },
    { x: -18, z: 8, rx: 1.8, rz: 1.3 },
  ],
  pickups: [
    { x: -14, z: 13, type: 'health' },
    { x: 14, z: -13, type: 'health' },
    { x: 25.5, z: -7.5, type: 'armor' },
    { x: -24, z: 0, type: 'armor' },
    { x: 0, z: 8, type: 'ammo' },
    { x: 0, z: -8, type: 'ammo' },
    { x: -24, z: 14, type: 'ammo' },
    { x: 24, z: 14, type: 'health' },
  ],
  spawns: [
    { x: -27, z: -26 }, { x: 27, z: -26 }, { x: -27, z: 26 }, { x: 27, z: 26 },
    { x: -28, z: 0 }, { x: -20, z: 8 }, { x: 28, z: 8 }, { x: 28, z: -8 },
  ],
  golden: { x: 21, z: 0, y: 0.9 },
};

// =====================================================================
// ARENA 8 — NIET GREATER NOIDA CAMPUS
// =====================================================================
const nietBoxes = [
  ...edgeWalls(9.2, 0x9a9ea2),
  // academic block A (north) — glass and ACP clad
  B(-12, -21, 24, 8, 11, 0, 0xb4bcc6),
  B(-12, -16.6, 20, 0.4, 3.2, 4.0, 0x2a3a4a),
  B(-12, -16.6, 20, 0.4, 3.2, 8.0, 0x2a3a4a),
  B(-12, -16.4, 8, 1.6, 3.4, 0, 0x9aa2ac),
  B(-12, -19.5, 12, 0.7, 4.2, 0, 0xd8dde2),
  // academic block B (south) — glass and ACP clad
  B(12, 21, 24, 8, 10, 0, 0xc0b8ac),
  B(12, 16.6, 20, 0.4, 3.0, 3.8, 0x2a3a4a),
  B(12, 16.6, 20, 0.4, 3.0, 7.4, 0x2a3a4a),
  B(12, 16.4, 8, 1.6, 3.2, 0, 0xa8a098),
  B(12, 19.5, 12, 0.7, 4.0, 0, 0xe0d8cc),
  // academic block C (east wing)
  B(25, 0, 8, 16, 9, 0, 0xaab2bc),
  B(20.9, 0, 0.4, 12, 3.0, 3.6, 0x2a3a4a),
  B(20.9, 0, 0.4, 12, 2.6, 6.8, 0x2a3a4a),
  // security gate and sign pylon (west)
  B(-26, -5, 1.8, 1.8, 6.5, 0, 0x8a8e92),
  B(-26, 5, 1.8, 1.8, 6.5, 0, 0x8a8e92),
  B(-26, -9, 1.8, 5.2, 1.1, 0, 0x8a8e92),
  B(-26, 9, 1.8, 5.2, 1.1, 0, 0x8a8e92),
  B(-26, 0, 1.0, 12, 1.0, 5.9, 0x7a7e82),
  // landscaped courtyard planters
  B(-8, 6, 7, 2.2, 0.7, 0, 0x6a6e62),
  B(8, -6, 7, 2.2, 0.7, 0, 0x6a6e62),
  B(0, 0, 6, 2.0, 0.7, 0, 0x6a6e62),
  B(-14, 0, 2.0, 2.0, 1.3, 0, 0x9a9ea2),
  B(14, 0, 2.0, 2.0, 1.3, 0, 0x9a9ea2),
  // walkway columns
  B(-6, -9, 0.7, 0.7, 4.2, 0, 0xc8c4bc),
  B(6, -9, 0.7, 0.7, 4.2, 0, 0xc8c4bc),
  B(-6, 9, 0.7, 0.7, 4.2, 0, 0xc8c4bc),
  B(6, 9, 0.7, 0.7, 4.2, 0, 0xc8c4bc),
  B(0, -9, 12, 1.6, 0.4, 4.2, 0xc8c4bc),
  B(0, 9, 12, 1.6, 0.4, 4.2, 0xc8c4bc),
  // campus cover walls / benches
  B(-16, -10, 5, 0.8, 1.4, 0, 0xb0b4b8),
  B(16, 10, 5, 0.8, 1.4, 0, 0xb0b4b8),
  B(-4, 14, 5, 0.8, 1.4, 0, 0xb0b4b8),
  B(4, -14, 5, 0.8, 1.4, 0, 0xb0b4b8),
  B(-18, 14, 2.0, 2.0, 1.6, 0, 0x9a9ea2),
  B(18, -14, 2.0, 2.0, 1.6, 0, 0x9a9ea2),
];

const nietProps = [
  P(-22, -18, 'tree', 0.3), P(-22, 18, 'tree', 1.0),
  P(14, -12, 'tree', 0.6), P(-12, 12, 'tree', 1.3),
  P(-8, 6, 'bush'), P(8, -6, 'bush'), P(0, 0, 'bush'),
  P(-15, 5, 'lamp'), P(15, -5, 'lamp'),
  P(-20, -8, 'barrel'), P(19, 8, 'barrel'),
  P(4, 5, 'loot'), P(-5, -5, 'crate'),
  P(-12, -14, 'car', 0), P(18, 15, 'car', Math.PI / 2),
];

const nietMap = {
  id: 'niet',
  name: '🎓 NIET Greater Noida Campus',
  tag: 'Campus Tour',
  desc: 'Modern engineering campus: glass-and-ACP academic blocks, covered walkways, landscaped courtyards, palms, the security gate and a parked car. Interior corners and planters give tactical cover.',
  theme: 'campus',
  sky: 0x86b0d6,
  fog: [0xb8c4cc, 34, 120],
  fogDensity: 0.008,
  ground: 0x4a5056,
  light: { hemi: 0xdce8f4, hemiGround: 0x50524e, hemiI: 1.15, sun: 0xfff0d8, sunI: 2.5 },
  sunPos: [24, 46, -18],
  accent: '#7fb4e8',
  boxes: nietBoxes,
  props: nietProps,
  signs: [
    { x: -26, y: 4.9, z: 0, ry: Math.PI / 2 },
    { x: -12, y: 5.6, z: -16.55, ry: 0 },
    { x: 12, y: 5.4, z: 16.55, ry: Math.PI },
  ],
  puddles: [
    { x: 2, z: 4, rx: 2.4, rz: 1.5 },
    { x: -10, z: -4, rx: 2.0, rz: 1.3 },
    { x: 10, z: 4, rx: 2.0, rz: 1.3 },
  ],
  pickups: [
    { x: -13, z: -14, type: 'health' },
    { x: 13, z: 14, type: 'health' },
    { x: -20, z: 0, type: 'armor' },
    { x: 5, z: 0, type: 'armor' },
    { x: 0, z: 12, type: 'ammo' },
    { x: 0, z: -12, type: 'ammo' },
    { x: -22, z: -12, type: 'ammo' },
    { x: 22, z: 12, type: 'health' },
  ],
  spawns: [
    { x: -24, z: -24 }, { x: 24, z: 24 }, { x: -10, z: 24 }, { x: 10, z: -24 },
    { x: -28, z: 12 }, { x: 0, z: 24 }, { x: 0, z: -24 }, { x: 28, z: -10 },
  ],
  golden: { x: 0, z: 4, y: 0 },
};

// =====================================================================
// ARENA 9 — OVERCAST TACTICAL RANGE & WAREHOUSE
// =====================================================================
const rangeBoxes = [
  ...edgeWalls(7.4, 0x6a6e72),
  // killhouse plywood walls (centre)
  B(-8, -6, 10, 0.3, 2.4, 0, 0x9a7a4f),
  B(-3, -1, 0.3, 10, 2.4, 0, 0x9a7a4f),
  B(5, -4, 0.3, 8, 2.4, 0, 0x9a7a4f),
  B(1, 1.5, 8, 0.3, 2.4, 0, 0x9a7a4f),
  B(-8, 5, 6, 0.3, 2.4, 0, 0x9a7a4f),
  B(10, 4, 0.3, 9, 2.4, 0, 0x9a7a4f),
  B(4, 9.0, 12, 0.3, 2.4, 0, 0x9a7a4f),
  // weathered poured-concrete training rooms (west)
  B(-20, -14, 12, 0.5, 4.0, 0, 0x767a7e),
  B(-26, -9, 0.5, 10, 4.0, 0, 0x767a7e),
  B(-20, -4, 12, 0.5, 4.0, 0, 0x767a7e),
  B(-16.5, -9, 0.5, 6, 4.0, 0, 0x767a7e),
  B(-29, -4, 10, 0.5, 4.0, 0, 0x767a7e),
  // warehouse skeleton (east)
  B(20, -14, 12, 0.5, 4.2, 0, 0x6e7276),
  B(26, -9, 0.5, 10, 4.2, 0, 0x6e7276),
  B(20, -4, 12, 0.5, 4.2, 0, 0x6e7276),
  B(16, -9, 0.5, 6, 4.2, 0, 0x6e7276),
  // concrete barriers and low cover along the range lane
  B(-10, 14, 8, 0.8, 1.3, 0, 0x83888c),
  B(12, 14, 8, 0.8, 1.3, 0, 0x83888c),
  B(0, -14, 8, 0.8, 1.3, 0, 0x83888c),
  B(-20, 6, 2.2, 2.2, 1.6, 0, 0x767a7e),
  B(20, 8, 2.2, 2.2, 1.6, 0, 0x767a7e),
  B(-6, 20, 10, 0.8, 1.6, 0, 0x6a6e72),
  B(8, -20, 10, 0.8, 1.6, 0, 0x6a6e72),
  B(24, 16, 2.0, 2.0, 1.4, 0, 0x767a7e),
  B(-24, 16, 2.0, 2.0, 1.4, 0, 0x767a7e),
];

const rangeProps = [
  P(-20, -20, 'container', 0),
  P(20, 4, 'container', Math.PI / 2),
  P(-8, -22, 'container', Math.PI / 2),
  P(-24, 10, 'barrel'), P(-23.2, 10.6, 'barrel'),
  P(24, -20, 'barrel'), P(23.2, -20.6, 'barrel'),
  P(14, -18, 'loot'),
  P(-14, 20, 'crate'), P(16, 20, 'crate'),
  P(-28, -6, 'lamp'), P(28, 10, 'lamp'),
  P(0, 20, 'sandbags'), P(-10, 14, 'sandbags'), P(12, 14, 'sandbags'),
  P(2, -14, 'sandbags'), P(-18, 0, 'sandbags'), P(18, 0, 'sandbags'),
];

const rangeMap = {
  id: 'range',
  name: '🎯 Overcast Tactical Range & Warehouse',
  tag: 'Killhouse',
  desc: 'Overcast training range: plywood killhouse lanes, poured-concrete rooms, sandbag stacks, rusted containers and wet reflective perimeter asphalt. Short, sharp firefights.',
  theme: 'overcast',
  sky: 0x7c838a,
  fog: [0x9aa0a4, 26, 100],
  fogDensity: 0.014,
  ground: 0x2a2d31,
  light: { hemi: 0xd0d6dc, hemiGround: 0x3a3c3e, hemiI: 1.15, sun: 0xd8dde2, sunI: 1.9 },
  sunPos: [18, 40, 22],
  accent: '#e8783a',
  boxes: rangeBoxes,
  props: rangeProps,
  puddles: [
    { x: 0, z: 4, rx: 3.2, rz: 2.0 },
    { x: -12, z: 10, rx: 2.6, rz: 1.6 },
    { x: 12, z: -10, rx: 2.8, rz: 1.8 },
    { x: 24, z: -2, rx: 2.2, rz: 1.4 },
    { x: -26, z: 16, rx: 2.4, rz: 1.4 },
  ],
  pickups: [
    { x: -20, z: -9, type: 'health' },
    { x: 20, z: -9, type: 'health' },
    { x: 0, z: 20, type: 'armor' },
    { x: 0, z: -20, type: 'armor' },
    { x: -14, z: 0, type: 'ammo' },
    { x: 14, z: 2, type: 'ammo' },
    { x: 26, z: 14, type: 'ammo' },
    { x: -26, z: 14, type: 'health' },
  ],
  spawns: [
    { x: -28, z: -28 }, { x: 28, z: -28 }, { x: -28, z: 28 }, { x: 28, z: 28 },
    { x: -12, z: 24 }, { x: 12, z: -24 }, { x: 28, z: 0 }, { x: -28, z: 0 },
  ],
  golden: { x: 0, z: 4, y: 0 },
};

export const MAP_DEFS = {
  complex: complexMap,
  neon: neonMap,
  desert: desertMap,
  bhu: bhuMap,
  ghats: ghatsMap,
  burning: burningMap,
  kashi: kashiMap,
  niet: nietMap,
  range: rangeMap,
  // Prompt 3 campus zones (aliased onto existing arenas for i3-safe loads)
  shoothouse: { ...complexMap, id: 'shoothouse', name: 'Shoot House' },
  outrange: { ...rangeMap, id: 'outrange', name: 'Outdoor Range' },
  nighttrain: { ...nietMap, id: 'nighttrain', name: 'Night Training Area' },
  mockvillage: { ...kashiMap, id: 'mockvillage', name: 'Urban Mock Village' },
  finalexam: { ...nietMap, id: 'finalexam', name: 'Final Exam Building' },
};

export const MAP_IDS = ['complex', 'neon', 'desert', 'bhu', 'ghats', 'burning', 'kashi', 'niet', 'range', 'shoothouse', 'outrange', 'nighttrain', 'mockvillage', 'finalexam'];

// =====================================================================
// World builder: meshes + collision boxes + navigation grid
// =====================================================================
export function buildNav(def, blockers = def.boxes) {
  const size = 28;
  const cell = 2;
  const half = 28;
  const walkable = new Uint8Array(size * size);
  const blocked = (cx, cz) => {
    if (Math.abs(cx) > half || Math.abs(cz) > half) return true;
    for (const b of blockers) {
      if (b.y < 1.5 && b.y + b.h > 0.4) {
        if (Math.abs(cx - b.x) < b.w / 2 + 0.95 && Math.abs(cz - b.z) < b.d / 2 + 0.95) return true;
      }
    }
    return false;
  };
  for (let iz = 0; iz < size; iz++) {
    for (let ix = 0; ix < size; ix++) {
      const cx = -half + cell * (ix + 0.5);
      const cz = -half + cell * (iz + 0.5);
      if (!blocked(cx, cz)) walkable[iz * size + ix] = 1;
    }
  }

  const center = (ix, iz) => ({ x: -half + cell * (ix + 0.5), z: -half + cell * (iz + 0.5) });
  const cellOf = (x, z) => {
    const ix = Math.floor((x + half) / cell);
    const iz = Math.floor((z + half) / cell);
    if (ix < 0 || iz < 0 || ix >= size || iz >= size) return { ix: -1, iz: -1 };
    return { ix, iz };
  };
  const isWalk = (ix, iz) => ix >= 0 && iz >= 0 && ix < size && iz < size && walkable[iz * size + ix] === 1;
  const nearestWalk = (x, z) => {
    const c = cellOf(x, z);
    if (isWalk(c.ix, c.iz)) return c;
    let best = null;
    let bestD = Infinity;
    for (let iz = 0; iz < size; iz++) {
      for (let ix = 0; ix < size; ix++) {
        if (!walkable[iz * size + ix]) continue;
        const p = center(ix, iz);
        const d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z);
        if (d < bestD) { bestD = d; best = { ix, iz }; }
      }
    }
    return best;
  };

  // 8-direction A*
  const findPath = (from, to) => {
    const s = nearestWalk(from.x, from.z);
    const t = nearestWalk(to.x, to.z);
    if (!s || !t) return [];
    const startI = s.iz * size + s.ix;
    const goalI = t.iz * size + t.ix;
    if (startI === goalI) {
      const c = center(t.ix, t.iz);
      return [{ x: c.x, z: c.z }];
    }
    const open = [startI];
    const g = new Float32Array(size * size).fill(Infinity);
    const f = new Float32Array(size * size).fill(Infinity);
    const came = new Int32Array(size * size).fill(-1);
    const closed = new Uint8Array(size * size);
    g[startI] = 0;
    f[startI] = 0;
    while (open.length) {
      let bi = 0;
      for (let i = 1; i < open.length; i++) if (f[open[i]] < f[open[bi]]) bi = i;
      const cur = open[bi];
      open[bi] = open[open.length - 1];
      open.pop();
      if (cur === goalI) break;
      if (closed[cur]) continue;
      closed[cur] = 1;
      const cx = cur % size;
      const cz = (cur / size) | 0;
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dz) continue;
          const nx = cx + dx;
          const nz = cz + dz;
          if (!isWalk(nx, nz)) continue;
          if (dx && dz && (!isWalk(cx + dx, cz) || !isWalk(cx, cz + dz))) continue;
          const ni = nz * size + nx;
          if (closed[ni]) continue;
          const step = dx && dz ? 1.4142 : 1;
          const ng = g[cur] + step;
          if (ng < g[ni]) {
            g[ni] = ng;
            const tx = t.ix - nx;
            const tz = t.iz - nz;
            f[ni] = ng + Math.sqrt(tx * tx + tz * tz);
            came[ni] = cur;
            open.push(ni);
          }
        }
      }
    }
    if (came[goalI] === -1) return [];
    const cells = [];
    let c = goalI;
    let guard = 0;
    while (c !== -1 && guard++ < 4000) {
      cells.push(c);
      if (c === startI) break;
      c = came[c];
    }
    cells.reverse();
    const pts = cells.map((ci) => center(ci % size, (ci / size) | 0));
    const lineClear = (a, b) => {
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      const n = Math.max(1, Math.ceil(d / 0.5));
      for (let i = 1; i < n; i++) {
        const x = a.x + (dx * i) / n;
        const z = a.z + (dz * i) / n;
        const cc = cellOf(x, z);
        if (!isWalk(cc.ix, cc.iz)) return false;
      }
      return true;
    };
    const out = [];
    let i = 0;
    out.push(pts[0]);
    while (i < pts.length - 1) {
      let j = pts.length - 1;
      while (j > i + 1 && !lineClear(pts[i], pts[j])) j--;
      out.push(pts[j]);
      i = j;
    }
    return out.slice(1);
  };

  return {
    size,
    cell,
    half,
    walkable,
    isWalk,
    center,
    cellOf,
    nearestWalk,
    findPath,
    randomWalkable() {
      for (let k = 0; k < 80; k++) {
        const ix = Math.floor(Math.random() * size);
        const iz = Math.floor(Math.random() * size);
        if (walkable[iz * size + ix]) return center(ix, iz);
      }
      return { x: 0, z: 0 };
    },
  };
}

// ---------- texture UV helpers ----------
function tileUV(geo, s) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * s, uv.getY(i) * s);
  uv.needsUpdate = true;
  return geo;
}

// BoxGeometry face order: +x, -x, +y, -y, +z, -z (4 verts each)
function tileBoxUV(geo, w, h, d, scale = 0.5) {
  const uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    const su = dims[f][0] * scale;
    const sv = dims[f][1] * scale;
    for (let i = 0; i < 4; i++) {
      const idx = f * 4 + i;
      uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

function propBoxes(def) {
  return (def.props || []).map(propBox);
}

function boxKind(b) {
  if (b.glow) return 'neon';
  if (b.w >= 60 || b.d >= 60) return 'building';
  if (b.y > 0 || b.h <= 0.5) return 'concrete';
  if (b.h >= 3 && b.w >= 4 && b.d >= 4) return 'building';
  if ((b.w >= 4.5 || b.d >= 4.5) && b.h <= 2.4) return 'barrier';
  const small = b.w <= 3.6 && b.d <= 3.6;
  if (small && b.h >= 1.8 && b.h <= 3.0 && Math.max(b.w, b.d) >= 2.0) return 'container';
  if (small && b.h <= 2.4 && b.w >= 1.2 && b.d >= 1.2) return 'crate';
  return 'concrete';
}

const CONTAINER_TINTS = [0x9a5632, 0x2f6a72, 0x7a6a2f, 0x3a5a8a, 0x8a3a3a, 0x4a6a3a];
function tintFor(b, theme) {
  const base = new THREE.Color(b.color || 0x808080);
  const tint = base.clone().lerp(new THREE.Color(0xffffff), 0.55);
  return tint.getHex();
}

function buildEnvironment(renderer, def) {
  const envScene = new THREE.Scene();
  const skyGeo = new THREE.SphereGeometry(50, 24, 16);
  const skyMat = new THREE.MeshBasicMaterial({ map: getSkyTexture(def.theme), side: THREE.BackSide });
  envScene.add(new THREE.Mesh(skyGeo, skyMat));
  const sunGeo = new THREE.SphereGeometry(4, 12, 8);
  const sunMat = new THREE.MeshBasicMaterial({ color: def.light.sun });
  const sun = new THREE.Mesh(sunGeo, sunMat);
  sun.position.copy(new THREE.Vector3(26, 44, 18).normalize().multiplyScalar(38));
  envScene.add(sun);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.03);
  pmrem.dispose();
  skyGeo.dispose();
  skyMat.dispose();
  sunGeo.dispose();
  sunMat.dispose();
  return rt;
}

/**
 * Build Three.js geometry for a map and return collision data.
 */
export function buildWorld(def, scene, renderer = null) {
  const group = new THREE.Group();
  const colliders = [];
  const meshes = [];
  const ownedMats = [];
  const ownedTextures = [];
  const puddleMats = [];
  const mapMats = new Map();
  const theme = def.theme || 'complex';

  scene.background = new THREE.Color(def.sky);
  scene.fog = new THREE.FogExp2(def.fog ? def.fog[0] : 0x36465a, def.fogDensity || 0.013);

  // image-based lighting from a procedural sky
  let envRT = null;
  if (renderer) {
    envRT = buildEnvironment(renderer, def);
    scene.environment = envRT.texture;
  }

  // sky dome
  const skyGeo = new THREE.SphereGeometry(180, 24, 14);
  const skyMat = new THREE.MeshBasicMaterial({ map: getSkyTexture(theme), side: THREE.BackSide, fog: false, depthWrite: false });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.renderOrder = -10;
  group.add(sky);
  ownedMats.push(skyMat);

  const matFor = (kind, tint = 0xffffff, opts = {}) => {
    const key = `${kind}|${tint}|${opts.glow || 0}|${opts.bumpScale || 0}`;
    if (mapMats.has(key)) return mapMats.get(key);
    const tx = getMaterialTextures(kind, theme);
    const mat = new THREE.MeshLambertMaterial({
      map: tx.map,
      roughnessMap: tx.roughnessMap || null,
      bumpMap: tx.bumpMap || null,
      metalnessMap: tx.metalnessMap || null,
      bumpScale: opts.bumpScale ?? 0.9,
      roughness: opts.roughness ?? 1.0,
      metalness: opts.metalness ?? (kind === 'container' ? 1.0 : 0.04),
      color: tint,
      emissive: opts.glow || 0x000000,
      emissiveIntensity: opts.glow ? 1.8 : 0,
      envMapIntensity: opts.env ?? 0.85,
    });
    mapMats.set(key, mat);
    ownedMats.push(mat);
    return mat;
  };

  // ---------------- ground ----------------
  const groundKind = theme === 'desert' ? 'sand' : 'asphalt';
  const gTx = getMaterialTextures(groundKind, theme);
  const groundMat = new THREE.MeshLambertMaterial({
    map: gTx.map,
    roughnessMap: gTx.roughnessMap,
    bumpMap: gTx.bumpMap,
    bumpScale: theme === 'desert' ? 1.1 : 0.55,
    roughness: 1.0,
    metalness: 0.04,
    color: 0xffffff,
    envMapIntensity: theme === 'neon' ? 1.15 : 0.75,
  });
  ownedMats.push(groundMat);
  const groundGeo = tileUV(new THREE.PlaneGeometry(70, 70), 14);
  const floor = new THREE.Mesh(groundGeo, groundMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 0);
  floor.receiveShadow = true;
  floor.userData.world = true;
  group.add(floor);
  meshes.push(floor);

  // ---------------- boxes ----------------
  const bGeoCache = new Map();
  for (const b of def.boxes) {
    const kind = boxKind(b);
    let mesh;
    if (kind === 'neon') {
      let mat = mapMats.get(`neon|${b.glow}`);
      if (!mat) {
        mat = new THREE.MeshLambertMaterial({
          color: 0x0a0d12, roughness: 0.35, metalness: 0.4,
          emissive: b.glow, emissiveIntensity: 2.1,
        });
        mapMats.set(`neon|${b.glow}`, mat);
        ownedMats.push(mat);
      }
      mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mat);
    } else {
      const k = kind === 'building' ? (theme === 'complex' ? 'brick' : 'concrete') : kind;
      const tint = kind === 'container' ? CONTAINER_TINTS[Math.floor(Math.abs(b.x * 7 + b.z * 13)) % CONTAINER_TINTS.length] : tintFor(b, theme);
      const mat = matFor(k, tint, { bumpScale: k === 'brick' ? 1.3 : k === 'barrier' ? 0.8 : 0.9 });
      const geoKey = `${k}|${b.w.toFixed(2)}|${b.h.toFixed(2)}|${b.d.toFixed(2)}`;
      let geo = bGeoCache.get(geoKey);
      if (!geo) {
        geo = tileBoxUV(new THREE.BoxGeometry(b.w, b.h, b.d), b.w, b.h, b.d, k === 'building' ? 0.3 : k === 'barrier' ? 0.42 : 0.5);
        bGeoCache.set(geoKey, geo);
      }
      mesh = new THREE.Mesh(geo, mat);
    }
    mesh.position.set(b.x, b.y + b.h / 2, b.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.world = true;
    group.add(mesh);
    meshes.push(mesh);
    colliders.push(
      new THREE.Box3(
        new THREE.Vector3(b.x - b.w / 2, b.y, b.z - b.d / 2),
        new THREE.Vector3(b.x + b.w / 2, b.y + b.h, b.z + b.d / 2)
      )
    );
  }

  // ---------------- warehouse decoration on perimeter walls ----------------
  const glassDarkMat = new THREE.MeshLambertMaterial({
    color: 0x0a1118, roughness: 0.12, metalness: 0.85, envMapIntensity: 1.3,
  });
  const glassLitMat = new THREE.MeshLambertMaterial({
    color: 0x2a1c08, roughness: 0.2, metalness: 0.5,
    emissive: theme === 'neon' ? 0xff3fa4 : theme === 'desert' ? 0xffc070 : 0xffb24a,
    emissiveIntensity: 1.5,
  });
  ownedMats.push(glassDarkMat, glassLitMat);
  const winGeo = new THREE.PlaneGeometry(2.4, 1.3);
  const ledgeMat = matFor(theme === 'complex' ? 'brick' : 'concrete', tintFor({ color: def.boxes[0].color }, theme), {});
  const ledges = [];
  const edgeH = def.boxes[0] && def.boxes[0].h > 4 ? def.boxes[0].h : 7;
  let winIdx = 0;
  const wallFaces = [
    { axis: 'z', sign: -1, ry: 0 },
    { axis: 'z', sign: 1, ry: Math.PI },
    { axis: 'x', sign: -1, ry: Math.PI / 2 },
    { axis: 'x', sign: 1, ry: -Math.PI / 2 },
  ];
  const rows = edgeH >= 8 ? [3.2, 5.4, 7.5] : edgeH >= 6.5 ? [3.2, 5.3] : [3.2];
  for (const wf of wallFaces) {
    for (const y of rows) {
      if (y > edgeH - 1.0) continue;
      for (let t = -24; t <= 24; t += 4.4) {
        const lit = ((winIdx * 2654435761) >>> 0) % 7 === 0;
        const m = new THREE.Mesh(winGeo, lit ? glassLitMat : glassDarkMat);
        if (wf.axis === 'z') {
          m.position.set(t, y, wf.sign * 29.47);
        } else {
          m.position.set(wf.sign * 29.47, y, t);
        }
        m.rotation.y = wf.ry;
        group.add(m);
        winIdx++;
      }
      // ledge above this window row
      const ledge = new THREE.Mesh(
        wf.axis === 'z'
          ? tileBoxUV(new THREE.BoxGeometry(58, 0.2, 0.5), 58, 0.2, 0.5, 0.4)
          : tileBoxUV(new THREE.BoxGeometry(0.5, 0.2, 58), 0.5, 0.2, 58, 0.4),
        ledgeMat
      );
      if (wf.axis === 'z') ledge.position.set(0, y + 0.86, wf.sign * 29.72);
      else ledge.position.set(wf.sign * 29.72, y + 0.86, 0);
      ledge.castShadow = true;
      ledge.receiveShadow = true;
      group.add(ledge);
      ledges.push(ledge);
    }
  }
  // roof parapet trim above the perimeter walls
  for (const wf of wallFaces) {
    const parapet = new THREE.Mesh(
      wf.axis === 'z'
        ? tileBoxUV(new THREE.BoxGeometry(62.6, 0.4, 1.6), 62.6, 0.4, 1.6, 0.3)
        : tileBoxUV(new THREE.BoxGeometry(1.6, 0.4, 62.6), 1.6, 0.4, 62.6, 0.3),
      ledgeMat
    );
    if (wf.axis === 'z') parapet.position.set(0, edgeH + 0.2, wf.sign * 30.5);
    else parapet.position.set(wf.sign * 30.5, edgeH + 0.2, 0);
    parapet.castShadow = true;
    group.add(parapet);
    ledges.push(parapet);
  }

  // ---------------- props (containers, cars, barrels, crates, lamps) ----------------
  const lampHeadMat = new THREE.MeshLambertMaterial({
    color: 0x30281c, emissive: 0xffd9a0, emissiveIntensity: 2.4, roughness: 0.4,
  });
  const lampPoleMat = new THREE.MeshLambertMaterial({ color: 0x1b2028, roughness: 0.5, metalness: 0.8 });
  const darkMetalMat = new THREE.MeshLambertMaterial({ color: 0x101216, roughness: 0.55, metalness: 0.6 });
  const glassCarMat = new THREE.MeshLambertMaterial({ color: 0x05080c, roughness: 0.15, metalness: 0.9, envMapIntensity: 1.4 });
  ownedMats.push(lampHeadMat, lampPoleMat, darkMetalMat, glassCarMat);
  const barrelGeo = new THREE.CylinderGeometry(0.36, 0.36, 1.15, 16);
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.26, 14);
  wheelGeo.rotateX(Math.PI / 2);

  const propMats = (p) => {
    const salt = Math.abs(Math.floor(p.x * 31 + p.z * 17));
    return CONTAINER_TINTS[salt % CONTAINER_TINTS.length];
  };

  for (const p of def.props || []) {
    const pg = new THREE.Group();
    pg.position.set(p.x, 0, p.z);
    pg.rotation.y = p.ry || 0;

    if (p.type === 'container') {
      const tint = propMats(p);
      const geo = tileBoxUV(new THREE.BoxGeometry(6.0, 2.6, 2.4), 6.0, 2.6, 2.4, 0.42);
      const m = new THREE.Mesh(geo, matFor('container', tint, {}));
      m.position.y = 1.3;
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData.world = true;
      pg.add(m);
      meshes.push(m);
      // door lock bars on the ends
      for (const sx of [-3.02, 3.02]) {
        for (const z of [-0.5, 0.5]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.2, 0.08), darkMetalMat);
          bar.position.set(sx, 1.3, z);
          bar.castShadow = true;
          pg.add(bar);
        }
      }
    } else if (p.type === 'car') {
      const bodyMat = new THREE.MeshLambertMaterial({
        color: propMats(p), roughness: 0.72, metalness: 0.55,
        map: getMaterialTextures('container', theme).map,
        bumpMap: getMaterialTextures('container', theme).bumpMap,
        bumpScale: 0.5,
      });
      ownedMats.push(bodyMat);
      const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.62, 1.8), bodyMat);
      body.position.y = 0.62;
      body.castShadow = true;
      body.receiveShadow = true;
      body.userData.world = true;
      pg.add(body);
      meshes.push(body);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.58, 1.58), bodyMat);
      cabin.position.set(-0.15, 1.2, 0);
      cabin.castShadow = true;
      cabin.receiveShadow = true;
      pg.add(cabin);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.08, 1.46), bodyMat);
      roof.position.set(-0.15, 1.5, 0);
      roof.castShadow = true;
      pg.add(roof);
      const win1 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.4, 1.62), glassCarMat);
      win1.position.set(-0.15, 1.22, 0);
      pg.add(win1);
      // hood + trunk ridges
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 1.6), bodyMat);
      hood.position.set(1.45, 0.97, 0);
      hood.castShadow = true;
      pg.add(hood);
      // bumpers
      for (const bx of [-2.14, 2.14]) {
        const bump = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 1.84), darkMetalMat);
        bump.position.set(bx, 0.46, 0);
        pg.add(bump);
      }
      // wheels (one missing => wreck)
      const wheelPos = [[-1.35, 0.86], [1.35, 0.86], [-1.35, -0.86], [1.35, -0.86]];
      wheelPos.forEach(([wx, wz], i) => {
        if (i === 3) return;
        const wheel = new THREE.Mesh(wheelGeo, darkMetalMat);
        wheel.position.set(wx, 0.34, wz);
        wheel.castShadow = true;
        pg.add(wheel);
      });
    } else if (p.type === 'barrel') {
      const tint = propMats(p);
      const m = new THREE.Mesh(barrelGeo, matFor('container', tint, {}));
      m.position.y = 0.575;
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData.world = true;
      pg.add(m);
      meshes.push(m);
      for (const ry of [0.34, 0.82]) {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.385, 0.385, 0.07, 16), darkMetalMat);
        ring.position.y = ry;
        pg.add(ring);
      }
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.04, 16), darkMetalMat);
      lid.position.y = 1.16;
      pg.add(lid);
    } else if (p.type === 'crate') {
      const geo = tileBoxUV(new THREE.BoxGeometry(1.3, 1.2, 1.3), 1.3, 1.2, 1.3, 0.75);
      const m = new THREE.Mesh(geo, matFor('crate', tintFor({ color: 0xffffff }, theme), {}));
      m.position.y = 0.6;
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData.world = true;
      pg.add(m);
      meshes.push(m);
    } else if (p.type === 'lamp') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.42, 12), darkMetalMat);
      base.position.y = 0.21;
      base.castShadow = true;
      pg.add(base);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 5.6, 10), lampPoleMat);
      pole.position.y = 3.2;
      pole.castShadow = true;
      pg.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.0), lampPoleMat);
      arm.position.set(0, 6.0, 0.46);
      pg.add(arm);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.62), lampHeadMat);
      head.position.set(0, 5.93, 0.94);
      pg.add(head);
    } else if (p.type === 'tree') {
      const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5a3f24, roughness: 0.9, metalness: 0.05 });
      const leafMat = new THREE.MeshLambertMaterial({ color: 0x2f5a2f, roughness: 0.85, metalness: 0.02 });
      ownedMats.push(trunkMat, leafMat);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 3.2, 8), trunkMat);
      trunk.position.y = 1.6;
      trunk.castShadow = true;
      pg.add(trunk);
      for (let i = 0; i < 3; i++) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(1.5 - i * 0.35, 1.6, 8), leafMat);
        cone.position.y = 2.6 + i * 1.1;
        cone.castShadow = true;
        pg.add(cone);
      }
    } else if (p.type === 'bush') {
      const bushMat = new THREE.MeshLambertMaterial({ color: 0x3a5a30, roughness: 0.9, metalness: 0.02 });
      ownedMats.push(bushMat);
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), bushMat);
      bush.position.y = 0.45;
      bush.scale.set(1, 0.7, 1);
      bush.castShadow = true;
      pg.add(bush);
    } else if (p.type === 'sandbags') {
      const burlapMat = new THREE.MeshLambertMaterial({ color: 0x8a7a5a, roughness: 0.96, metalness: 0.02 });
      ownedMats.push(burlapMat);
      const bagGeo = new THREE.BoxGeometry(0.72, 0.3, 0.46);
      const bags = new THREE.InstancedMesh(bagGeo, burlapMat, 12);
      const m4 = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const sc = new THREE.Vector3(1, 1, 1);
      let idx = 0;
      for (let row = 0; row < 3; row++) {
        const n = row === 2 ? 2 : 4;
        for (let i = 0; i < n; i++) {
          const off = (i - (n - 1) / 2) * 0.74 + (row % 2 ? 0.18 : 0);
          q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (row % 2 ? -1 : 1) * 0.08 * (i % 2 ? 1 : -1));
          m4.compose(new THREE.Vector3(off, 0.15 + row * 0.28, (idx % 3 - 1) * 0.06), q, sc);
          bags.setMatrixAt(idx, m4);
          idx++;
        }
      }
      bags.castShadow = true;
      bags.receiveShadow = true;
      bags.userData.world = true;
      pg.add(bags);
    } else if (p.type === 'loot') {
      const lootMat = new THREE.MeshLambertMaterial({ color: 0x8a6a2f, roughness: 0.6, metalness: 0.4, emissive: 0xffb347, emissiveIntensity: 0.4 });
      ownedMats.push(lootMat);
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 0.9), lootMat);
      box.position.y = 0.45;
      box.castShadow = true;
      pg.add(box);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.1, 0.95), lootMat);
      lid.position.y = 0.95;
      pg.add(lid);
    }
    group.add(pg);
  }

  // prop colliders
  const bMap = new Map();
  for (const b of def.boxes) bMap.set(`${b.x}|${b.z}|${b.w}|${b.d}`, b);
  for (const b of propBoxes(def)) {
    bMap.set(`${b.x}|${b.z}|${b.w}|${b.d}`, b);
    colliders.push(
      new THREE.Box3(
        new THREE.Vector3(b.x - b.w / 2, b.y, b.z - b.d / 2),
        new THREE.Vector3(b.x + b.w / 2, b.y + b.h, b.z + b.d / 2)
      )
    );
  }
  const blockers = Array.from(bMap.values());
  const nav = buildNav(def, blockers);

  // ---------------- puddles (wet reflections, controlled by SWAS) ----------------
  const puddleMat = new THREE.MeshLambertMaterial({
    color: 0x0a0f16, roughness: 0.06, metalness: 0.65,
    transparent: true, opacity: 0.8, envMapIntensity: 1.6, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  ownedMats.push(puddleMat);
  puddleMats.push(puddleMat);
  const puddleGeo = new THREE.CircleGeometry(1, 22);
  for (const pd of def.puddles || []) {
    const m = new THREE.Mesh(puddleGeo, puddleMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(pd.x, 0.02, pd.z);
    m.scale.set(pd.rx, pd.rz, 1);
    m.renderOrder = 1;
    group.add(m);
  }

  // ---------------- animated river water (Dashashwamedh Ghat) ----------------
  let waterMat = null;
  if (def.id === 'ghats' || def.id === 'burning') {
    waterMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uDeep: { value: new THREE.Color(0x123c4a) },
        uShallow: { value: new THREE.Color(0xd9a05a) },
        uGold: { value: new THREE.Color(0xffd27a) },
      },
      vertexShader: [
        'uniform float uTime;',
        'varying vec2 vUv;',
        'varying float vWave;',
        'void main() {',
        '  vUv = uv;',
        '  vec3 p = position;',
        '  float w = sin(p.x * 0.55 + uTime * 1.3) * 0.055 + sin(p.y * 0.8 - uTime * 0.9) * 0.04;',
        '  p.z += w;',
        '  vWave = w;',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);',
        '}',
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime;',
        'uniform vec3 uDeep;',
        'uniform vec3 uShallow;',
        'uniform vec3 uGold;',
        'varying vec2 vUv;',
        'varying float vWave;',
        'void main() {',
        '  vec2 uv = vUv;',
        '  float ripple = sin(uv.x * 44.0 + uTime * 2.2) * 0.5 + 0.5;',
        '  float shimmer = sin((uv.x + uv.y) * 26.0 - uTime * 1.7) * 0.5 + 0.5;',
        '  vec3 col = mix(uDeep, uShallow, 0.25 + 0.35 * ripple * uv.y);',
        '  col += uGold * shimmer * 0.22 * (1.0 - uv.y);',
        '  col += vec3(0.5, 0.75, 0.8) * (vWave * 2.4);',
        '  gl_FragColor = vec4(col, 0.88);',
        '}',
      ].join('\n'),
    });
    ownedMats.push(waterMat);
    const waterGeo = new THREE.PlaneGeometry(60, 20, 48, 16);
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, 0.045, 20);
    water.renderOrder = 1;
    water.onBeforeRender = () => { waterMat.uniforms.uTime.value = performance.now() * 0.001; };
    group.add(water);
  }

  // ---------------- graffiti decals on perimeter walls ----------------
  const gTex = getGraffitiTextures();
  const gSpots = [
    { x: -9, z: -29.46, ry: 0 }, { x: 14, z: -29.46, ry: 0 },
    { x: -5, z: 29.46, ry: Math.PI }, { x: 17, z: 29.46, ry: Math.PI },
    { x: -29.46, z: -6, ry: Math.PI / 2 }, { x: -29.46, z: 14, ry: Math.PI / 2 },
    { x: 29.46, z: -14, ry: -Math.PI / 2 }, { x: 29.46, z: 6, ry: -Math.PI / 2 },
  ];
  const gGeo = new THREE.PlaneGeometry(4.4, 2.2);
  gSpots.forEach((s, i) => {
    const mat = new THREE.MeshBasicMaterial({
      map: gTex[i % gTex.length], transparent: true, depthWrite: false, opacity: 0.92,
    });
    ownedMats.push(mat);
    const m = new THREE.Mesh(gGeo, mat);
    m.position.set(s.x, 1.55, s.z);
    m.rotation.y = s.ry;
    m.renderOrder = 2;
    group.add(m);
  });

  // ---------------- Varanasi history panels on perimeter walls ----------------
  if (def.id === 'bhu' || def.id === 'ghats' || def.id === 'burning') {
    const historyLines = [
      ['VARANASI', 'One of the world\'s oldest living cities, on the Ganga.'],
      ['MANIKARNIKA', 'Sacred burning ghat where funeral pyres never go dark.'],
      ['DASHASHWAMEDH', 'Famous ghat for the nightly Ganga Aarti ceremony.'],
      ['BHU', 'Banaras Hindu University, founded in 1916.'],
    ];
    const hGeo = new THREE.PlaneGeometry(6.2, 2.6);
    const hSpots = [
      { x: -16, z: -29.46, ry: 0 },
      { x: 16, z: -29.46, ry: 0 },
      { x: -29.46, z: -8, ry: Math.PI / 2 },
      { x: 29.46, z: 8, ry: -Math.PI / 2 },
    ];
    hSpots.forEach((s, i) => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#c9a87a';
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = '#6b3f2a';
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, 492, 236);
      ctx.fillStyle = '#3a2416';
      ctx.textAlign = 'center';
      ctx.font = 'bold 46px serif';
      ctx.fillText(historyLines[i][0], 256, 108);
      ctx.font = '22px serif';
      const words = historyLines[i][1].split(' ');
      let line = '';
      let y = 156;
      for (const w of words) {
        const test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width > 450 && line) {
          ctx.fillText(line, 256, y);
          line = w;
          y += 28;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, 256, y);
      const tex = new THREE.CanvasTexture(canvas);
      ownedTextures.push(tex);
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: false });
      ownedMats.push(mat);
      const m = new THREE.Mesh(hGeo, mat);
      m.position.set(s.x, 2.3, s.z);
      m.rotation.y = s.ry;
      m.renderOrder = 2;
      group.add(m);
    });
  }

  // ---------------- volumetric-style sun shafts ----------------
  const shaftTex = getShaftTexture();
  const shaftMat = new THREE.MeshBasicMaterial({
    map: shaftTex, color: def.light.sun, transparent: true, opacity: 0.16,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
  });
  ownedMats.push(shaftMat);
  const shaftGeo = new THREE.PlaneGeometry(9, 36);
  const shaftDefs = [
    { x: -16, z: -8, ry: 0.4 }, { x: 12, z: 10, ry: 1.1 },
    { x: -8, z: 16, ry: 2.2 }, { x: 18, z: -14, ry: 0.8 },
  ];
  for (const sd of shaftDefs) {
    for (let k = 0; k < 2; k++) {
      const m = new THREE.Mesh(shaftGeo, shaftMat);
      m.position.set(sd.x, 17, sd.z);
      m.rotation.set(0.34, sd.ry + k * (Math.PI / 2), 0.42);
      m.renderOrder = 3;
      group.add(m);
    }
  }

  // ---------------- Kashi Vishwanath Corridor decor: diyas and marigold garlands ----------------
  const flickerLights = [];
  if (def.id === 'kashi') {
    const brassMat = new THREE.MeshLambertMaterial({ color: 0xc99a3a, roughness: 0.35, metalness: 0.85, emissive: 0x3a2408, emissiveIntensity: 0.6 });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
    ownedMats.push(brassMat, flameMat);
    const bowlGeo = new THREE.CylinderGeometry(0.16, 0.1, 0.1, 12);
    const flameGeo = new THREE.ConeGeometry(0.05, 0.16, 8);
    const lightGeo = new THREE.SphereGeometry(0.03, 6, 4);
    const diyas = def.diyas || [];
    diyas.forEach((d, i) => {
      const bowl = new THREE.Mesh(bowlGeo, brassMat);
      bowl.position.set(d.x, d.y + 0.06, d.z);
      bowl.castShadow = true;
      group.add(bowl);
      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.set(d.x, d.y + 0.21, d.z);
      group.add(flame);
      if (i < 7) {
        const pl = new THREE.PointLight(0xffb24a, 5.5, 11, 2);
        pl.position.set(d.x, d.y + 0.75, d.z);
        group.add(pl);
        flickerLights.push({ light: pl, base: 5.5, phase: i * 1.7 });
      }
    });
    // marigold garlands draped across the corridor between pillar tops
    const beadGeo = new THREE.SphereGeometry(0.075, 6, 5);
    const orange = new THREE.MeshLambertMaterial({ color: 0xf08a1a, roughness: 0.75, emissive: 0x5a2600, emissiveIntensity: 0.45 });
    const yellow = new THREE.MeshLambertMaterial({ color: 0xf2c21a, roughness: 0.75, emissive: 0x5a4200, emissiveIntensity: 0.4 });
    const green = new THREE.MeshLambertMaterial({ color: 0x3a6a2a, roughness: 0.9 });
    ownedMats.push(orange, yellow, green);
    const gxs = [-21, -15, -9, -3, 3, 9, 15, 21];
    const per = 26;
    const count = gxs.length * per;
    const beadsO = new THREE.InstancedMesh(beadGeo, orange, count);
    const beadsY = new THREE.InstancedMesh(beadGeo, yellow, count);
    const m4 = new THREE.Matrix4();
    let oi = 0;
    let yi = 0;
    for (const gx of gxs) {
      for (let i = 0; i < per; i++) {
        const t = i / (per - 1);
        const z = -5 + 10 * t;
        const sag = Math.sin(Math.PI * t) * 0.95;
        const y = 4.55 - sag;
        m4.makeTranslation(gx + Math.sin(i * 2.1) * 0.08, y, z);
        if (i % 2 === 0) beadsO.setMatrixAt(oi++, m4);
        else beadsY.setMatrixAt(yi++, m4);
      }
    }
    beadsO.count = oi;
    beadsY.count = yi;
    beadsO.castShadow = false;
    beadsY.castShadow = false;
    group.add(beadsO, beadsY);
    // flicker driver (one tiny invisible mesh ticks all diya lights)
    const tick = new THREE.Mesh(lightGeo, flameMat);
    tick.visible = false;
    tick.onBeforeRender = () => {
      const t = performance.now() * 0.001;
      for (const f of flickerLights) {
        f.light.intensity = f.base * (0.86 + 0.14 * Math.sin(t * 7.3 + f.phase) + 0.06 * Math.sin(t * 13.1 + f.phase * 2));
      }
    };
    group.add(tick);
  }

  // ---------------- NIET Greater Noida campus signage ----------------
  if (def.id === 'niet' && Array.isArray(def.signs)) {
    def.signs.forEach((s, i) => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 160;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#12325a';
      ctx.fillRect(0, 0, 512, 160);
      ctx.strokeStyle = '#e8b23a';
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, 496, 144);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = 'bold 62px "Segoe UI", Arial, sans-serif';
      ctx.fillText('NIET', 256, 76);
      ctx.fillStyle = '#e8b23a';
      ctx.font = '600 24px "Segoe UI", Arial, sans-serif';
      ctx.fillText('GREATER NOIDA · CAMPUS', 256, 120);
      const tex = new THREE.CanvasTexture(canvas);
      ownedTextures.push(tex);
      const mat = new THREE.MeshBasicMaterial({ map: tex });
      ownedMats.push(mat);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 2.6), mat);
      m.position.set(s.x, s.y, s.z);
      m.rotation.y = s.ry;
      m.renderOrder = 2;
      group.add(m);
    });
  }

  scene.add(group);

  return {
    def,
    group,
    colliders,
    meshes,
    nav,
    puddleMats,
    waterMat,
    setPuddleIntensity(k) {
      const v = Math.max(0, Math.min(1, k));
      for (const m of puddleMats) {
        m.opacity = 0.22 + 0.66 * v;
        m.roughness = 0.3 - 0.25 * v;
        m.envMapIntensity = 0.7 + 1.3 * v;
      }
    },
    dispose() {
      scene.remove(group);
      group.traverse((o) => {
        if (o.isMesh && o.geometry) o.geometry.dispose();
      });
      ownedMats.forEach((m) => m.dispose());
      ownedTextures.forEach((t) => t.dispose());
      if (envRT) {
        envRT.dispose();
        if (scene.environment === envRT.texture) scene.environment = null;
      }
    },
  };
}
