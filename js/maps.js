import * as THREE from 'three';

// ---------- small builders for box-based arenas ----------
const B = (x, z, w, d, h, y = 0, color = null, extra = null) => ({ x, z, w, d, h, y, color, ...(extra || {}) });

const edgeWalls = (h, color) => [
  B(0, -30.5, 62, 1, h, 0, color),
  B(0, 30.5, 62, 1, h, 0, color),
  B(-30.5, 0, 1, 62, h, 0, color),
  B(30.5, 0, 1, 62, h, 0, color),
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

// ---------- shared pickups / golden spawn ----------
// (defined inline per map below)

// =====================================================================
// ARENA 1 — ABANDONED COMPLEX
// =====================================================================
const complexBoxes = [
  ...edgeWalls(7, 0x333c47),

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

const complexMap = {
  id: 'complex',
  name: 'Abandoned Complex',
  tag: 'CQB Warehouse',
  desc: 'A decaying industrial block. A central room houses the Golden Gun, stacked crates give cover, and two sniper towers watch opposite corners.',
  sky: 0x0a0d12,
  fog: [0x0a0d12, 32, 100],
  ground: 0x2b323c,
  light: { hemi: 0xcfe0f0, hemiGround: 0x2a313c, hemiI: 1.45, sun: 0xe8f1fa, sunI: 2.0 },
  accent: '#9fb6c9',
  boxes: complexBoxes,
  pickups: [
    { x: -15, z: -15, type: 'health' },
    { x: 15, z: 14, type: 'health' },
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
  B(29.6, 0, 0.3, 58, 0.35, 7.5, 0x0b2a22, { glow: 0x39ffb0 }),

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

const neonMap = {
  id: 'neon',
  name: 'Neon Cyber-Street',
  tag: 'Long Lanes',
  desc: 'A rain-slick neon boulevard with side alleys, glowing barriers and a raised catwalk that overlooks the whole street.',
  sky: 0x05030c,
  fog: [0x080514, 30, 92],
  ground: 0x120f1e,
  light: { hemi: 0xb9a8ff, hemiGround: 0x141024, hemiI: 0.95, sun: 0xffd7f0, sunI: 1.25 },
  accent: '#39ffb0',
  boxes: neonBoxes,
  pickups: [
    { x: -25, z: 0, type: 'health' },
    { x: 25, z: 0, type: 'health' },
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

const desertMap = {
  id: 'desert',
  name: 'Desert Outpost',
  tag: 'Open Sightlines',
  desc: 'A dusty military outpost. A small bunker, low compound walls and a tall watchtower with a long stair ramp.',
  sky: 0x241a12,
  fog: [0x3a2a1c, 40, 115],
  ground: 0x7d643e,
  light: { hemi: 0xffe2b0, hemiGround: 0x4a3a24, hemiI: 1.0, sun: 0xffd9a0, sunI: 1.7 },
  accent: '#ffb347',
  boxes: desertBoxes,
  pickups: [
    { x: -9, z: -9, type: 'health' },
    { x: 2, z: 9, type: 'health' },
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

export const MAP_DEFS = {
  complex: complexMap,
  neon: neonMap,
  desert: desertMap,
};

export const MAP_IDS = ['complex', 'neon', 'desert'];

// =====================================================================
// World builder: meshes + collision boxes + navigation grid
// =====================================================================
export function buildNav(def) {
  const size = 28;
  const cell = 2;
  const half = 28;
  const walkable = new Uint8Array(size * size);
  const blocked = (cx, cz) => {
    if (Math.abs(cx) > half || Math.abs(cz) > half) return true;
    for (const b of def.boxes) {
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
      // pick the lowest f (small grid, linear scan is fine)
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
          if (dx && dz && (!isWalk(cx + dx, cz) || !isWalk(cx, cz + dz))) continue; // no corner cutting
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
    // rebuild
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
    // string-pull: drop intermediate nodes when the straight line is clear
    const lineClear = (a, b) => {
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      const n = Math.max(1, Math.ceil(d / 0.5));
      for (let i = 1; i < n; i++) {
        const x = a.x + (dx * i) / n;
        const z = a.z + (dz * i) / n;
        const cc = cellOf(x, z);
        // allow the end points' own cells even if they were snapped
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
    return out.slice(1); // first node is roughly where we already are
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

/**
 * Build Three.js geometry for a map and return collision data.
 */
export function buildWorld(def, scene) {
  const group = new THREE.Group();
  const colliders = [];
  const meshes = [];
  const materials = new Map();

  scene.background = new THREE.Color(def.sky);
  scene.fog = new THREE.Fog(def.fog[0], def.fog[1], def.fog[2]);

  const matFor = (color, glow) => {
    const key = `${color}_${glow || 0}`;
    if (materials.has(key)) return materials.get(key);
    const m = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.82,
      metalness: 0.08,
      emissive: glow ? glow : 0x000000,
      emissiveIntensity: glow ? 1.35 : 0.0,
    });
    materials.set(key, m);
    return m;
  };

  // ground slab (top at y = 0)
  const groundMat = new THREE.MeshStandardMaterial({ color: def.ground, roughness: 0.95, metalness: 0.02 });
  materials.set('ground', groundMat);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(70, 1, 70), groundMat);
  floor.position.set(0, -0.5, 0);
  floor.userData.world = true;
  group.add(floor);
  meshes.push(floor);

  // a faint grid on the ground so motion reads well
  const grid = new THREE.GridHelper(60, 30, 0x5c6b80, 0x2c3746);
  grid.position.y = 0.012;
  if (grid.material) {
    grid.material.transparent = true;
    grid.material.opacity = 0.22;
    grid.material.depthWrite = false;
  }
  group.add(grid);

  for (const b of def.boxes) {
    const color = b.color || 0x444c58;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), matFor(color, b.glow));
    mesh.position.set(b.x, b.y + b.h / 2, b.z);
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

  scene.add(group);

  return {
    def,
    group,
    colliders,
    meshes,
    nav: buildNav(def),
    dispose() {
      scene.remove(group);
      group.traverse((o) => {
        if (o.isMesh) o.geometry.dispose();
      });
      materials.forEach((m) => m.dispose());
    },
  };
}
