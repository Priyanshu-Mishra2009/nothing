import * as THREE from 'three';

// Procedural PBR-ish texture factory. Everything is generated on 2D canvases in JS:
// no external image files, no broken URLs.

let _aniso = 4;
export function setAnisotropy(n) {
  if (Number.isFinite(n)) _aniso = Math.max(1, Math.min(8, n));
}

export const THEMES = {
  complex: {
    asphalt: 0x2c3037, concrete: 0x7b8087, brick: 0x7c4534, mortar: 0x8f8b81,
    barrier: 0x9298a0, crate: 0x8a6a3f, container: 0xdfe3e8, sand: 0x8c7c60,
    skyTop: 0x2a3a52, skyMid: 0x8a6a4a, skyLow: 0xc9a078, fogCol: 0xb89a7a, sun: 0xffd090,
  },
  neon: {
    asphalt: 0x15131f, concrete: 0x45425f, brick: 0x59356a, mortar: 0x8580a0,
    barrier: 0x514e70, crate: 0x6a5570, container: 0xdfe3e8, sand: 0x5c4e6a,
    skyTop: 0x05030f, skyMid: 0x261748, skyLow: 0x6a2f78, fogCol: 0x1c1334, sun: 0xffd7f0,
  },
  desert: {
    asphalt: 0x8a7450, concrete: 0xb39a70, brick: 0xa8865c, mortar: 0xd0bb95,
    barrier: 0xc2ab82, crate: 0xa08150, container: 0xe8e2d8, sand: 0xa08457,
    skyTop: 0x27476a, skyMid: 0xd7894a, skyLow: 0xf2c07a, fogCol: 0xc29a6a, sun: 0xffd9a0,
  },
  campus: {
    asphalt: 0x343a40, concrete: 0xa4a8ac, brick: 0x9a8a7a, mortar: 0xc8c4bc,
    barrier: 0xb0b4b8, crate: 0x9a7a4f, container: 0xdfe3e8, sand: 0x9a9280,
    skyTop: 0x2f5c94, skyMid: 0x7fa8cc, skyLow: 0xd6e2ea, fogCol: 0xb8c4cc, sun: 0xfff0d8,
  },
  overcast: {
    asphalt: 0x2a2d31, concrete: 0x767a7e, brick: 0x6c5a50, mortar: 0x8a8a88,
    barrier: 0x83888c, crate: 0x8a6a45, container: 0xc8ccd0, sand: 0x7a6f5c,
    skyTop: 0x4a525c, skyMid: 0x7c838a, skyLow: 0xaeb2b4, fogCol: 0x9aa0a4, sun: 0xd8dde2,
  },
};

// ---------- small helpers ----------
function mk(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
function toTex(canvas, srgb = false, repeat = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.anisotropy = _aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function hex(n) {
  return '#' + new THREE.Color(n).getHexString();
}
function mul(n, f) {
  return '#' + new THREE.Color(n).multiplyScalar(f).getHexString();
}

function grunge(ctx, r, w, h, count, lightA = 0.12, darkA = 0.16, maxR = 2.4) {
  for (let i = 0; i < count; i++) {
    const light = r() < 0.5;
    ctx.fillStyle = light
      ? `rgba(255,255,255,${(r() * lightA).toFixed(3)})`
      : `rgba(0,0,0,${(r() * darkA).toFixed(3)})`;
    const s = 0.6 + r() * maxR;
    ctx.fillRect(r() * w, r() * h, s, s);
  }
}

function cracks(ctx, r, w, h, count, color, maxWidth = 1.6) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    let px = r() * w;
    let py = r() * h;
    let ang = r() * Math.PI * 2;
    ctx.lineWidth = 0.6 + r() * maxWidth;
    ctx.beginPath();
    ctx.moveTo(px, py);
    const seg = 5 + Math.floor(r() * 10);
    for (let s = 0; s < seg; s++) {
      ang += (r() - 0.5) * 1.2;
      const st = 6 + r() * 18;
      px += Math.cos(ang) * st;
      py += Math.sin(ang) * st;
      ctx.lineTo(px, py);
      if (r() < 0.16) {
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(ang + 1.1) * 11, py + Math.sin(ang + 1.1) * 11);
        ctx.moveTo(px, py);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

function puddles(ctx, r, size, count, inner) {
  for (let i = 0; i < count; i++) {
    const cx = r() * size;
    const cy = r() * size;
    const rad = size * (0.055 + r() * 0.12);
    const squash = 0.45 + r() * 0.55;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, inner);
    g.addColorStop(0.68, inner);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, squash);
    ctx.translate(-cx, -cy);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// =====================================================================
// ASPHALT (wet cracked road with puddles in roughness map)
// =====================================================================
function asphalt(themeName, size = 512) {
  const T = THEMES[themeName];
  const r = rng(themeName.length * 977 + 13);
  const c = mk(size, size);
  const x = c.getContext('2d');
  x.fillStyle = hex(T.asphalt);
  x.fillRect(0, 0, size, size);

  // tonal patches
  for (let i = 0; i < 26; i++) {
    const cx = r() * size;
    const cy = r() * size;
    const rad = size * (0.1 + r() * 0.28);
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
    const light = r() < 0.5;
    g.addColorStop(0, light ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }

  // tar repair patches
  x.strokeStyle = 'rgba(8,9,12,0.5)';
  x.lineWidth = 5;
  for (let i = 0; i < 4; i++) {
    const px = r() * size;
    const py = r() * size;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + (r() - 0.5) * size * 0.5, py + (r() - 0.5) * size * 0.5);
    x.stroke();
  }

  // aggregate speckles
  grunge(x, r, size, size, 9000, 0.2, 0.3, 1.8);
  // fine gravel
  for (let i = 0; i < 1400; i++) {
    x.fillStyle = r() < 0.5 ? 'rgba(210,215,224,0.2)' : 'rgba(10,10,12,0.32)';
    const s = 0.8 + r() * 1.7;
    x.beginPath();
    x.arc(r() * size, r() * size, s, 0, Math.PI * 2);
    x.fill();
  }
  // wet darkening where puddles sit
  puddles(x, r, size, 9, 'rgba(5,7,11,0.55)');
  // cracks
  cracks(x, r, size, size, 12, 'rgba(5,6,8,0.6)', 1.6);
  // road paint worn lines (subtle)
  x.strokeStyle = 'rgba(210,190,70,0.16)';
  x.lineWidth = 7;
  x.setLineDash([26, 34]);
  x.beginPath();
  x.moveTo(0, size * 0.5);
  x.lineTo(size, size * 0.5);
  x.stroke();
  x.setLineDash([]);
  const map = toTex(c, true);

  // roughness: rough road, mirror-smooth puddle blobs
  const rc = mk(size, size);
  const rx = rc.getContext('2d');
  rx.fillStyle = 'rgb(214,214,214)';
  rx.fillRect(0, 0, size, size);
  grunge(rx, r, size, size, 5000, 0.4, 0.4, 2);
  puddles(rx, r, size, 10, 'rgba(12,12,12,1)');
  cracks(rx, r, size, size, 8, 'rgba(70,70,70,0.7)', 1.2);
  const roughnessMap = toTex(rc, false);

  // bump
  const bc = mk(size, size);
  const bx = bc.getContext('2d');
  bx.fillStyle = 'rgb(128,128,128)';
  bx.fillRect(0, 0, size, size);
  grunge(bx, r, size, size, 6000, 0.5, 0.5, 2.2);
  cracks(bx, r, size, size, 10, 'rgba(10,10,10,0.9)', 1.6);
  const bumpMap = toTex(bc, false);

  return { map, roughnessMap, bumpMap, metalnessMap: null };
}

// =====================================================================
// SAND / DIRT (desert ground)
// =====================================================================
function sand(themeName, size = 512) {
  const T = THEMES[themeName];
  const r = rng(themeName.length * 613 + 29);
  const c = mk(size, size);
  const x = c.getContext('2d');
  x.fillStyle = hex(T.sand);
  x.fillRect(0, 0, size, size);

  // wind ripples
  for (let y = 0; y < size; y += 2) {
    const a = 0.05 + 0.05 * Math.sin(y * 0.09 + Math.sin(y * 0.013) * 2);
    x.fillStyle = `rgba(${Math.sin(y * 0.09) > 0 ? '255,240,210' : '40,25,10'},${a.toFixed(3)})`;
    x.fillRect(0, y, size, 2);
  }
  // patches
  for (let i = 0; i < 30; i++) {
    const cx = r() * size;
    const cy = r() * size;
    const rad = size * (0.08 + r() * 0.22);
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, r() < 0.5 ? 'rgba(255,230,190,0.12)' : 'rgba(60,40,20,0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  // pebbles
  for (let i = 0; i < 900; i++) {
    x.fillStyle = r() < 0.5 ? 'rgba(60,45,28,0.4)' : 'rgba(230,210,170,0.35)';
    const s = 0.8 + r() * 2.2;
    x.beginPath();
    x.arc(r() * size, r() * size, s, 0, Math.PI * 2);
    x.fill();
  }
  // tyre tracks
  x.strokeStyle = 'rgba(70,52,30,0.25)';
  x.lineWidth = 12;
  for (let i = 0; i < 2; i++) {
    x.beginPath();
    const ox = size * (0.25 + i * 0.32);
    x.moveTo(ox, 0);
    x.bezierCurveTo(ox + 30, size * 0.33, ox - 30, size * 0.66, ox + 10, size);
    x.stroke();
  }
  grunge(x, r, size, size, 5000, 0.12, 0.16, 2);
  const map = toTex(c, true);

  const rc = mk(size, size);
  const rx = rc.getContext('2d');
  rx.fillStyle = 'rgb(238,238,238)';
  rx.fillRect(0, 0, size, size);
  grunge(rx, r, size, size, 3000, 0.3, 0.3, 2);
  const roughnessMap = toTex(rc, false);

  const bc = mk(size, size);
  const bx = bc.getContext('2d');
  bx.fillStyle = 'rgb(128,128,128)';
  bx.fillRect(0, 0, size, size);
  grunge(bx, r, size, size, 4000, 0.45, 0.45, 2.4);
  // ripple ridges in bump
  for (let y = 0; y < size; y += 4) {
    bx.fillStyle = `rgba(255,255,255,${(0.06 + 0.05 * Math.sin(y * 0.09)).toFixed(3)})`;
    bx.fillRect(0, y, size, 2);
  }
  const bumpMap = toTex(bc, false);
  return { map, roughnessMap, bumpMap, metalnessMap: null };
}

// =====================================================================
// CONCRETE
// =====================================================================
function concrete(themeName, size = 512) {
  const T = THEMES[themeName];
  const r = rng(themeName.length * 311 + 7);
  const c = mk(size, size);
  const x = c.getContext('2d');
  x.fillStyle = hex(T.concrete);
  x.fillRect(0, 0, size, size);

  // tonal blotches
  for (let i = 0; i < 36; i++) {
    const cx = r() * size;
    const cy = r() * size;
    const rad = size * (0.08 + r() * 0.24);
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, r() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }

  // formwork panel seams
  x.strokeStyle = 'rgba(16,16,20,0.42)';
  x.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    x.beginPath();
    x.moveTo(0, (size * i) / 4);
    x.lineTo(size, (size * i) / 4);
    x.stroke();
    x.beginPath();
    x.moveTo((size * i) / 4, 0);
    x.lineTo((size * i) / 4, size);
    x.stroke();
  }
  // tie holes
  for (let gy = 0; gy < 4; gy++) {
    for (let gx = 0; gx < 4; gx++) {
      const hx = (size / 4) * (gx + 0.5);
      const hy = (size / 4) * (gy + 0.5);
      x.fillStyle = 'rgba(12,12,16,0.5)';
      x.beginPath();
      x.arc(hx, hy, 2.6, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = 'rgba(255,255,255,0.08)';
      x.beginPath();
      x.arc(hx - 1, hy - 1, 1.2, 0, Math.PI * 2);
      x.fill();
    }
  }
  // water stains dripping from the top
  for (let i = 0; i < 16; i++) {
    const sx = r() * size;
    const sw = 3 + r() * 14;
    const sh = size * (0.15 + r() * 0.5);
    const g = x.createLinearGradient(0, 0, 0, sh);
    g.addColorStop(0, 'rgba(18,20,18,0.32)');
    g.addColorStop(1, 'rgba(18,20,18,0)');
    x.fillStyle = g;
    x.fillRect(sx, 0, sw, sh);
  }
  grunge(x, r, size, size, 6000, 0.1, 0.16, 2.2);
  cracks(x, r, size, size, 7, 'rgba(10,10,12,0.5)', 1.4);
  // bottom grime
  const bg = x.createLinearGradient(0, size * 0.82, 0, size);
  bg.addColorStop(0, 'rgba(0,0,0,0)');
  bg.addColorStop(1, 'rgba(0,0,0,0.28)');
  x.fillStyle = bg;
  x.fillRect(0, size * 0.82, size, size * 0.18);
  const map = toTex(c, true);

  // roughness
  const rc = mk(size, size);
  const rx = rc.getContext('2d');
  rx.fillStyle = 'rgb(226,226,226)';
  rx.fillRect(0, 0, size, size);
  grunge(rx, r, size, size, 4000, 0.3, 0.4, 2.2);
  cracks(rx, r, size, size, 6, 'rgba(90,90,90,0.6)', 1.2);
  // damp patches (more reflective)
  for (let i = 0; i < 8; i++) {
    const cx = r() * size;
    const cy = r() * size;
    const rad = size * (0.06 + r() * 0.1);
    const g = rx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, 'rgba(80,80,80,0.6)');
    g.addColorStop(1, 'rgba(80,80,80,0)');
    rx.fillStyle = g;
    rx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  const roughnessMap = toTex(rc, false);

  // bump: seams recessed, speckled
  const bc = mk(size, size);
  const bx = bc.getContext('2d');
  bx.fillStyle = 'rgb(140,140,140)';
  bx.fillRect(0, 0, size, size);
  grunge(bx, r, size, size, 5000, 0.5, 0.5, 2.2);
  bx.strokeStyle = 'rgba(20,20,20,0.9)';
  bx.lineWidth = 3;
  for (let i = 1; i < 4; i++) {
    bx.beginPath();
    bx.moveTo(0, (size * i) / 4);
    bx.lineTo(size, (size * i) / 4);
    bx.stroke();
    bx.beginPath();
    bx.moveTo((size * i) / 4, 0);
    bx.lineTo((size * i) / 4, size);
    bx.stroke();
  }
  cracks(bx, r, size, size, 6, 'rgba(10,10,10,0.9)', 1.4);
  const bumpMap = toTex(bc, false);
  return { map, roughnessMap, bumpMap, metalnessMap: null };
}

// =====================================================================
// BRICK (weathered industrial brick with mortar)
// =====================================================================
function brick(themeName, size = 512) {
  const T = THEMES[themeName];
  const r = rng(themeName.length * 457 + 3);
  const bw = 64;
  const bh = 32;
  const c = mk(size, size);
  const x = c.getContext('2d');
  x.fillStyle = hex(T.mortar);
  x.fillRect(0, 0, size, size);
  grunge(x, r, size, size, 5000, 0.14, 0.26, 2);

  const rc = mk(size, size);
  const rx = rc.getContext('2d');
  rx.fillStyle = 'rgb(232,232,232)';
  rx.fillRect(0, 0, size, size);

  const bc = mk(size, size);
  const bx = bc.getContext('2d');
  bx.fillStyle = 'rgb(50,50,50)';
  bx.fillRect(0, 0, size, size);

  const rows = size / bh;
  const cols = Math.ceil(size / bw) + 1;
  for (let row = 0; row < rows; row++) {
    const off = (row % 2) * (bw / 2);
    for (let ci = -1; ci < cols; ci++) {
      const px = ci * bw + off + 2;
      const py = row * bh + 2;
      const w = bw - 4;
      const h = bh - 4;
      const tone = 0.68 + r() * 0.55;
      const colStr = mul(T.brick, tone);
      x.fillStyle = colStr;
      x.fillRect(px, py, w, h);
      // brick bevel highlight + shadow
      x.fillStyle = 'rgba(255,255,255,0.07)';
      x.fillRect(px, py, w, 2);
      x.fillStyle = 'rgba(0,0,0,0.24)';
      x.fillRect(px, py + h - 2, w, 2);
      // interior mottling
      for (let k = 0; k < 5; k++) {
        x.fillStyle = r() < 0.5 ? `rgba(0,0,0,${(0.05 + r() * 0.12).toFixed(3)})` : `rgba(255,230,210,${(0.03 + r() * 0.07).toFixed(3)})`;
        x.fillRect(px + r() * (w - 10), py + r() * (h - 8), 4 + r() * 10, 2 + r() * 5);
      }
      // roughness per brick
      const rough = 160 + Math.floor(r() * 55);
      rx.fillStyle = `rgb(${rough},${rough},${rough})`;
      rx.fillRect(px, py, w, h);
      // bump raised brick with per-brick variance
      const lum = 170 + Math.floor(r() * 60);
      bx.fillStyle = `rgb(${lum},${lum},${lum})`;
      bx.fillRect(px, py, w, h);
      bx.fillStyle = 'rgba(0,0,0,0.5)';
      bx.fillRect(px, py + h, w, 3);
    }
  }

  // soot / grime overlay
  for (let i = 0; i < 22; i++) {
    const cx = r() * size;
    const cy = r() * size;
    const rad = size * (0.08 + r() * 0.25);
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, r() < 0.6 ? 'rgba(10,10,12,0.28)' : 'rgba(210,200,190,0.08)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  // efflorescence / dirt streaks from top
  for (let i = 0; i < 14; i++) {
    const sx = r() * size;
    const sw = 4 + r() * 16;
    const sh = size * (0.15 + r() * 0.5);
    const g = x.createLinearGradient(0, 0, 0, sh);
    g.addColorStop(0, 'rgba(12,12,14,0.34)');
    g.addColorStop(1, 'rgba(12,12,14,0)');
    x.fillStyle = g;
    x.fillRect(sx, 0, sw, sh);
  }
  grunge(x, r, size, size, 3500, 0.08, 0.14, 2);
  cracks(x, r, size, size, 4, 'rgba(8,8,10,0.55)', 1.2);
  const map = toTex(c, true);
  const roughnessMap = toTex(rc, false);
  const bumpMap = toTex(bc, false);
  return { map, roughnessMap, bumpMap, metalnessMap: null };
}

// =====================================================================
// CONTAINER (corrugated painted metal + rust; tinted by material color)
// =====================================================================
function container(themeName, size = 512) {
  const T = THEMES[themeName];
  const r = rng(themeName.length * 733 + 17);
  const c = mk(size, size);
  const x = c.getContext('2d');
  x.fillStyle = hex(T.container);
  x.fillRect(0, 0, size, size);

  const rc = mk(size, size);
  const rx = rc.getContext('2d');
  rx.fillStyle = 'rgb(84,84,84)';
  rx.fillRect(0, 0, size, size);

  const mc = mk(size, size);
  const mx = mc.getContext('2d');
  mx.fillStyle = 'rgb(232,232,232)';
  mx.fillRect(0, 0, size, size);

  const bc = mk(size, size);
  const bx = bc.getContext('2d');
  bx.fillStyle = 'rgb(128,128,128)';
  bx.fillRect(0, 0, size, size);

  // corrugation ribs
  const rib = 16;
  for (let px = 0; px < size; px += rib) {
    const g = x.createLinearGradient(px, 0, px + rib, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.38)');
    g.addColorStop(0.28, 'rgba(255,255,255,0.2)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.34)');
    g.addColorStop(0.74, 'rgba(0,0,0,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,0.38)');
    x.fillStyle = g;
    x.fillRect(px, 0, rib, size);

    const gb = bx.createLinearGradient(px, 0, px + rib, 0);
    gb.addColorStop(0, 'rgb(40,40,40)');
    gb.addColorStop(0.5, 'rgb(230,230,230)');
    gb.addColorStop(1, 'rgb(40,40,40)');
    bx.fillStyle = gb;
    bx.fillRect(px, 0, rib, size);
  }

  // horizontal structural beams top & bottom
  for (const by of [0, size - 44]) {
    const g = x.createLinearGradient(0, by, 0, by + 44);
    g.addColorStop(0, 'rgba(0,0,0,0.3)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.08)');
    g.addColorStop(1, 'rgba(0,0,0,0.36)');
    x.fillStyle = g;
    x.fillRect(0, by, size, 44);
  }

  // paint chips & scratches
  grunge(x, r, size, size, 3200, 0.16, 0.2, 2.8);
  x.strokeStyle = 'rgba(30,30,30,0.25)';
  x.lineWidth = 1.4;
  for (let i = 0; i < 26; i++) {
    const sx = r() * size;
    const sy = r() * size;
    x.beginPath();
    x.moveTo(sx, sy);
    x.lineTo(sx + (r() - 0.5) * 70, sy + (r() - 0.5) * 22);
    x.stroke();
  }

  // rust blotches (albedo + roughness + metalness dark)
  const rustBlob = (cx, cy, rad) => {
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, 'rgba(120,54,18,0.85)');
    g.addColorStop(0.5, 'rgba(94,46,20,0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.beginPath();
    x.arc(cx, cy, rad, 0, Math.PI * 2);
    x.fill();
    for (let k = 0; k < 8; k++) {
      x.fillStyle = `rgba(${130 + Math.floor(r() * 50)},${60 + Math.floor(r() * 30)},${18},${(0.3 + r() * 0.4).toFixed(3)})`;
      x.beginPath();
      x.arc(cx + (r() - 0.5) * rad * 1.5, cy + (r() - 0.5) * rad * 1.5, 1 + r() * 4, 0, Math.PI * 2);
      x.fill();
    }
    for (const ctx2 of [rx, mx]) {
      const g2 = ctx2.createRadialGradient(cx, cy, 0, cx, cy, rad);
      if (ctx2 === rx) {
        g2.addColorStop(0, 'rgba(224,224,224,0.95)');
        g2.addColorStop(0.6, 'rgba(200,200,200,0.6)');
      } else {
        g2.addColorStop(0, 'rgba(18,18,18,0.95)');
        g2.addColorStop(0.6, 'rgba(30,30,30,0.6)');
      }
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx2.fillStyle = g2;
      ctx2.beginPath();
      ctx2.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx2.fill();
    }
  };
  for (let i = 0; i < 7; i++) rustBlob(r() * size, r() * size, size * (0.05 + r() * 0.1));
  // rust along bottom edge
  for (let i = 0; i < 10; i++) rustBlob(r() * size, size * (0.82 + r() * 0.16), size * (0.04 + r() * 0.08));

  // rivets
  for (let px = rib * 0.5; px < size; px += 64) {
    for (const py of [22, size - 22]) {
      x.fillStyle = 'rgba(20,20,22,0.6)';
      x.beginPath();
      x.arc(px, py, 3, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = 'rgba(255,255,255,0.25)';
      x.beginPath();
      x.arc(px - 1, py - 1, 1.3, 0, Math.PI * 2);
      x.fill();
    }
  }

  const map = toTex(c, true);
  const roughnessMap = toTex(rc, false);
  const metalnessMap = toTex(mc, false);
  const bumpMap = toTex(bc, false);
  return { map, roughnessMap, bumpMap, metalnessMap };
}

// =====================================================================
// BARRIER (jersey concrete with hazard paint)
// =====================================================================
function barrier(themeName, size = 512) {
  const T = THEMES[themeName];
  const r = rng(themeName.length * 541 + 41);
  const c = mk(size, size);
  const x = c.getContext('2d');
  x.fillStyle = hex(T.barrier);
  x.fillRect(0, 0, size, size);

  // weathering
  for (let i = 0; i < 22; i++) {
    const cx = r() * size;
    const cy = r() * size;
    const rad = size * (0.06 + r() * 0.2);
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, r() < 0.6 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.08)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  // hazard diagonal stripes along the lower band
  const bandY = size * 0.68;
  const bandH = size * 0.2;
  x.save();
  x.beginPath();
  x.rect(0, bandY, size, bandH);
  x.clip();
  x.fillStyle = 'rgba(214,168,34,0.85)';
  x.fillRect(0, bandY, size, bandH);
  x.fillStyle = 'rgba(16,16,18,0.88)';
  for (let px = -size; px < size * 2; px += 64) {
    x.beginPath();
    x.moveTo(px, bandY + bandH);
    x.lineTo(px + 32, bandY + bandH);
    x.lineTo(px + 62, bandY);
    x.lineTo(px + 30, bandY);
    x.closePath();
    x.fill();
  }
  x.restore();
  // chipped paint + dirt over stripes
  grunge(x, r, size, size, 2600, 0.2, 0.26, 3);
  cracks(x, r, size, size, 5, 'rgba(12,12,14,0.5)', 1.4);
  // grime bottom
  const bg = x.createLinearGradient(0, size * 0.85, 0, size);
  bg.addColorStop(0, 'rgba(0,0,0,0)');
  bg.addColorStop(1, 'rgba(0,0,0,0.32)');
  x.fillStyle = bg;
  x.fillRect(0, size * 0.85, size, size * 0.15);
  const map = toTex(c, true);

  const rc = mk(size, size);
  const rx = rc.getContext('2d');
  rx.fillStyle = 'rgb(230,230,230)';
  rx.fillRect(0, 0, size, size);
  grunge(rx, r, size, size, 2600, 0.3, 0.4, 2.4);
  cracks(rx, r, size, size, 4, 'rgba(90,90,90,0.6)', 1.2);
  const roughnessMap = toTex(rc, false);

  const bc = mk(size, size);
  const bx = bc.getContext('2d');
  bx.fillStyle = 'rgb(135,135,135)';
  bx.fillRect(0, 0, size, size);
  grunge(bx, r, size, size, 3500, 0.5, 0.5, 2.4);
  cracks(bx, r, size, size, 5, 'rgba(15,15,15,0.9)', 1.4);
  const bumpMap = toTex(bc, false);
  return { map, roughnessMap, bumpMap, metalnessMap: null };
}

// =====================================================================
// CRATE (wooden planks with metal bands and stencils)
// =====================================================================
function crate(themeName, size = 512) {
  const T = THEMES[themeName];
  const r = rng(themeName.length * 389 + 31);
  const c = mk(size, size);
  const x = c.getContext('2d');
  x.fillStyle = mul(T.crate, 0.35);
  x.fillRect(0, 0, size, size);

  const rc = mk(size, size);
  const rx = rc.getContext('2d');
  rx.fillStyle = 'rgb(195,195,195)';
  rx.fillRect(0, 0, size, size);

  const bc = mk(size, size);
  const bx = bc.getContext('2d');
  bx.fillStyle = 'rgb(128,128,128)';
  bx.fillRect(0, 0, size, size);

  const plankH = 64;
  for (let row = 0; row < size / plankH; row++) {
    const py = row * plankH + 2;
    const h = plankH - 4;
    x.fillStyle = mul(T.crate, 0.78 + r() * 0.5);
    x.fillRect(0, py, size, h);
    // wood grain
    for (let g = 0; g < 26; g++) {
      x.strokeStyle = r() < 0.5 ? `rgba(40,24,10,${(0.08 + r() * 0.18).toFixed(3)})` : `rgba(255,235,200,${(0.04 + r() * 0.1).toFixed(3)})`;
      x.lineWidth = 0.8 + r() * 1.6;
      const gy = py + r() * h;
      x.beginPath();
      x.moveTo(0, gy);
      x.bezierCurveTo(size * 0.33, gy + (r() - 0.5) * 10, size * 0.66, gy + (r() - 0.5) * 10, size, gy + (r() - 0.5) * 6);
      x.stroke();
    }
    // plank edges
    x.fillStyle = 'rgba(0,0,0,0.4)';
    x.fillRect(0, py, size, 2);
    x.fillStyle = 'rgba(255,255,255,0.06)';
    x.fillRect(0, py + 2, size, 1.5);
    // roughness / bump
    const rough = 205 + Math.floor(r() * 30);
    rx.fillStyle = `rgb(${rough},${rough},${rough})`;
    rx.fillRect(0, py, size, h);
    bx.fillStyle = `rgb(${180 + Math.floor(r() * 40)},${180 + Math.floor(r() * 40)},${180 + Math.floor(r() * 40)})`;
    bx.fillRect(0, py, size, h);
    bx.fillStyle = 'rgba(0,0,0,0.85)';
    bx.fillRect(0, py, size, 3);
  }

  // metal corner bands
  x.fillStyle = 'rgba(34,38,44,0.95)';
  x.fillRect(0, 0, size, 16);
  x.fillRect(0, size - 16, size, 16);
  x.fillRect(0, 0, 16, size);
  x.fillRect(size - 16, 0, 16, size);
  // rivets on bands
  x.fillStyle = 'rgba(190,195,205,0.7)';
  for (let i = 24; i < size; i += 46) {
    x.beginPath(); x.arc(i, 8, 2.4, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.arc(i, size - 8, 2.4, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.arc(8, i, 2.4, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.arc(size - 8, i, 2.4, 0, Math.PI * 2); x.fill();
  }
  // stencil label
  x.save();
  x.translate(size / 2, size / 2);
  x.rotate(-0.05);
  x.font = '900 58px "Segoe UI", Arial, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillStyle = 'rgba(232,224,200,0.55)';
  x.fillText('VORTEX', 0, -18);
  x.font = '800 28px "Segoe UI", Arial, sans-serif';
  x.fillText('SUPPLY CO.', 0, 34);
  x.restore();
  grunge(x, r, size, size, 2600, 0.1, 0.2, 2.4);
  cracks(x, r, size, size, 3, 'rgba(20,12,6,0.45)', 1.2);

  const map = toTex(c, true);
  const roughnessMap = toTex(rc, false);
  const bumpMap = toTex(bc, false);
  return { map, roughnessMap, bumpMap, metalnessMap: null };
}

// =====================================================================
// Cached material texture access
// =====================================================================
const _cache = new Map();
export function getMaterialTextures(kind, theme) {
  const th = THEMES[theme] ? theme : 'complex';
  const key = `${kind}|${th}`;
  if (_cache.has(key)) return _cache.get(key);
  let set;
  switch (kind) {
    case 'asphalt': set = asphalt(th); break;
    case 'sand': set = sand(th); break;
    case 'brick': set = brick(th); break;
    case 'container': set = container(th); break;
    case 'barrier': set = barrier(th); break;
    case 'crate': set = crate(th); break;
    case 'concrete':
    default:
      set = concrete(th);
      break;
  }
  _cache.set(key, set);
  return set;
}

// =====================================================================
// Decals, sprites, sky, camo
// =====================================================================
let _holeTex = null;
export function getBulletHoleTexture() {
  if (_holeTex) return _holeTex;
  const size = 64;
  const c = mk(size, size);
  const x = c.getContext('2d');
  x.clearRect(0, 0, size, size);
  // chipped concrete ring
  const r = rng(99);
  x.fillStyle = 'rgba(40,40,42,0.55)';
  x.beginPath();
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const rad = 17 + r() * 9;
    const px = 32 + Math.cos(a) * rad;
    const py = 32 + Math.sin(a) * rad;
    if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
  }
  x.closePath();
  x.fill();
  // dark hole
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 14);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(0.55, 'rgba(6,6,8,0.95)');
  g.addColorStop(1, 'rgba(10,10,12,0)');
  x.fillStyle = g;
  x.beginPath();
  x.arc(32, 32, 14, 0, Math.PI * 2);
  x.fill();
  _holeTex = toTex(c, true, false);
  return _holeTex;
}

let _softDisc = null;
export function getSoftDiscTexture() {
  if (_softDisc) return _softDisc;
  const size = 128;
  const c = mk(size, size);
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.7)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, size, size);
  _softDisc = toTex(c, false, false);
  return _softDisc;
}

let _shaftTex = null;
export function getShaftTexture() {
  if (_shaftTex) return _shaftTex;
  const w = 64;
  const h = 256;
  const c = mk(w, h);
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
  // horizontal fade at the sides
  const g2 = x.createLinearGradient(0, 0, w, 0);
  g2.addColorStop(0, 'rgba(0,0,0,1)');
  g2.addColorStop(0.5, 'rgba(0,0,0,0)');
  g2.addColorStop(1, 'rgba(0,0,0,1)');
  x.globalCompositeOperation = 'destination-out';
  x.fillStyle = g2;
  x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'source-over';
  _shaftTex = toTex(c, false, false);
  return _shaftTex;
}

let _graffiti = null;
export function getGraffitiTextures() {
  if (_graffiti) return _graffiti;
  const r = rng(421);
  const make = (lines, c1, c2, style) => {
    const w = 512;
    const h = 256;
    const c = mk(w, h);
    const x = c.getContext('2d');
    x.clearRect(0, 0, w, h);
    // spray under-glow
    x.save();
    x.shadowColor = c1;
    x.shadowBlur = 26;
    x.font = '900 96px Impact, "Segoe UI", Arial, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.lineWidth = 12;
    x.strokeStyle = 'rgba(12,12,14,0.92)';
    x.strokeText(lines[0], w / 2, h * 0.42);
    x.fillStyle = c1;
    x.fillText(lines[0], w / 2, h * 0.42);
    x.font = '900 54px Impact, "Segoe UI", Arial, sans-serif';
    x.shadowBlur = 18;
    x.strokeText(lines[1], w / 2, h * 0.74);
    x.fillStyle = c2;
    x.fillText(lines[1], w / 2, h * 0.74);
    x.restore();
    if (style === 'drip') {
      x.fillStyle = c1;
      for (let i = 0; i < 22; i++) {
        const dx = 60 + r() * (w - 120);
        const dy = h * 0.42 + r() * 26;
        const len = 12 + r() * 46;
        x.globalAlpha = 0.55 + r() * 0.35;
        x.fillRect(dx, dy, 3 + r() * 3, len);
        x.beginPath();
        x.arc(dx + 2, dy + len, 2.5 + r() * 2, 0, Math.PI * 2);
        x.fill();
      }
      x.globalAlpha = 1;
    } else if (style === 'skull') {
      x.save();
      x.translate(w / 2, h * 0.4);
      x.strokeStyle = c1;
      x.lineWidth = 8;
      x.shadowColor = c1;
      x.shadowBlur = 18;
      x.beginPath();
      x.arc(0, -6, 54, 0, Math.PI * 2);
      x.stroke();
      x.fillStyle = 'rgba(10,10,12,0.9)';
      x.beginPath(); x.arc(-22, -12, 12, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.arc(22, -12, 12, 0, Math.PI * 2); x.fill();
      x.restore();
    }
    // overspray speckle
    for (let i = 0; i < 220; i++) {
      x.fillStyle = r() < 0.5 ? c1 : c2;
      x.globalAlpha = r() * 0.25;
      const s = 1 + r() * 3;
      x.fillRect(r() * w, r() * h, s, s);
    }
    x.globalAlpha = 1;
    return toTex(c, true, false);
  };
  _graffiti = [
    make(['ZERO HOUR', 'VORTEX OPS'], '#b6ff3c', '#35d6ff', 'drip'),
    make(['NO MERCY', 'SECTOR 7'], '#ff3fa4', '#ffc23f', 'drip'),
    make(['RUN', 'OR DIE'], '#ffb347', '#ff5d5d', 'skull'),
  ];
  return _graffiti;
}

let _skyCache = new Map();
export function getSkyTexture(themeName) {
  const th = THEMES[themeName] ? themeName : 'complex';
  if (_skyCache.has(th)) return _skyCache.get(th);
  const T = THEMES[th];
  const w = 1024;
  const h = 512;
  const c = mk(w, h);
  const x = c.getContext('2d');
  const r = rng(th.length * 71 + 5);
  // sky gradient: top -> horizon -> dark ground below horizon
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, hex(T.skyTop));
  g.addColorStop(0.42, hex(T.skyMid));
  g.addColorStop(0.6, hex(T.skyLow));
  g.addColorStop(0.66, hex(T.fogCol));
  g.addColorStop(1, '#05070a');
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);

  // sun glow
  const sx = w * 0.68;
  const sy = h * 0.4;
  const sg = x.createRadialGradient(sx, sy, 0, sx, sy, 190);
  sg.addColorStop(0, 'rgba(255,250,235,0.95)');
  sg.addColorStop(0.12, 'rgba(255,235,200,0.65)');
  sg.addColorStop(0.45, 'rgba(255,210,160,0.16)');
  sg.addColorStop(1, 'rgba(255,200,150,0)');
  x.fillStyle = sg;
  x.fillRect(sx - 190, sy - 190, 380, 380);

  // soft cloud banks
  for (let i = 0; i < 26; i++) {
    const cx = r() * w;
    const cy = h * (0.18 + r() * 0.34);
    const rad = 60 + r() * 160;
    const cg = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
    const bright = r() < 0.6;
    cg.addColorStop(0, bright ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.16)');
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = cg;
    x.fillRect(cx - rad, cy - rad * 0.4, rad * 2, rad * 0.8);
  }
  const tex = toTex(c, true, false);
  _skyCache.set(th, tex);
  return tex;
}

let _camoCache = null;
export function getCamoTexture() {
  if (_camoCache) return _camoCache;
  const size = 256;
  const c = mk(size, size);
  const x = c.getContext('2d');
  const r = rng(777);
  const cols = ['#4b5a3a', '#6a6b45', '#2f3626', '#8a7a55', '#3d4a33'];
  x.fillStyle = cols[0];
  x.fillRect(0, 0, size, size);
  for (let i = 0; i < 90; i++) {
    x.fillStyle = cols[1 + Math.floor(r() * (cols.length - 1))];
    const cx = r() * size;
    const cy = r() * size;
    const rad = 10 + r() * 26;
    x.beginPath();
    const lobes = 6 + Math.floor(r() * 4);
    for (let k = 0; k <= lobes; k++) {
      const a = (k / lobes) * Math.PI * 2;
      const rr = rad * (0.6 + r() * 0.6);
      const px = cx + Math.cos(a) * rr;
      const py = cy + Math.sin(a) * rr * 0.7;
      if (k === 0) x.moveTo(px, py); else x.lineTo(px, py);
    }
    x.closePath();
    x.fill();
  }
  grunge(x, r, size, size, 1200, 0.1, 0.18, 2);
  _camoCache = toTex(c, true, true);
  return _camoCache;
}

// =====================================================================
// Cached procedural PBR sets for weapons & gear
// brushed gunmetal, carbon fibre, knurled polymer, ripstop fabric,
// worn painted steel. Each set: map, normalMap, roughnessMap, metalnessMap.
// =====================================================================
const _gearCache = new Map();

function heightToNormal(hc, strength = 2.2) {
  const w = hc.width;
  const h = hc.height;
  const src = hc.getContext('2d').getImageData(0, 0, w, h).data;
  const out = mk(w, h);
  const octx = out.getContext('2d');
  const img = octx.createImageData(w, h);
  const d = img.data;
  const at = (x, y) => src[(((y % h) + h) % h * w + (((x % w) + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      d[i] = ((-dx / l) * 0.5 + 0.5) * 255;
      d[i + 1] = ((-dy / l) * 0.5 + 0.5) * 255;
      d[i + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      d[i + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  return out;
}

export function getGearTextures(kind = 'gunmetal') {
  if (_gearCache.has(kind)) return _gearCache.get(kind);
  const S = 256;
  const seedBase = { gunmetal: 101, carbon: 211, polymer: 307, ripstop: 401, paintedSteel: 503 }[kind] || 101;
  const r = rng(seedBase);
  const alb = mk(S, S);
  const rgh = mk(S, S);
  const met = mk(S, S);
  const hgt = mk(S, S);
  const ax = alb.getContext('2d');
  const rx = rgh.getContext('2d');
  const mx = met.getContext('2d');
  const hx = hgt.getContext('2d');
  // neutral albedo so the material tint still controls the final colour
  ax.fillStyle = '#e2e2e2'; ax.fillRect(0, 0, S, S);
  rx.fillStyle = 'rgb(90,90,90)'; rx.fillRect(0, 0, S, S);
  mx.fillStyle = 'rgb(230,230,230)'; mx.fillRect(0, 0, S, S);
  hx.fillStyle = '#808080'; hx.fillRect(0, 0, S, S);

  const line = (ctx, a, b, c, d, style, w) => {
    ctx.strokeStyle = style; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke();
  };

  if (kind === 'gunmetal') {
    // brushed metal: fine horizontal streaks
    for (let i = 0; i < 420; i++) {
      const y = r() * S;
      const x = r() * S;
      const len = 20 + r() * 90;
      const shade = 0.82 + r() * 0.2;
      const col = `rgba(${Math.round(255 * shade)},${Math.round(255 * shade)},${Math.round(255 * shade)},0.5)`;
      line(ax, x, y, x + len, y, col, 1);
      const g = Math.round(55 + r() * 80);
      line(rx, x, y, x + len, y, `rgba(${g},${g},${g},0.6)`, 1);
      const hv = Math.round(100 + r() * 80);
      line(hx, x, y, x + len, y, `rgba(${hv},${hv},${hv},0.55)`, 1);
    }
    grunge(rx, r, S, S, 900, 0.08, 0.14, 2);
  } else if (kind === 'carbon') {
    // 2x2 twill weave
    const cell = 16;
    for (let y = 0; y < S; y += cell) {
      for (let x = 0; x < S; x += cell) {
        const diag = ((x / cell + y / cell) % 4) < 2;
        ax.fillStyle = diag ? '#bdbdbd' : '#8f8f8f';
        ax.fillRect(x, y, cell, cell);
        rx.fillStyle = diag ? 'rgb(72,72,72)' : 'rgb(128,128,128)';
        rx.fillRect(x, y, cell, cell);
        mx.fillStyle = diag ? 'rgb(120,120,120)' : 'rgb(60,60,60)';
        mx.fillRect(x, y, cell, cell);
        hx.fillStyle = diag ? '#b0b0b0' : '#606060';
        hx.fillRect(x, y, cell, cell);
      }
    }
    for (let i = 0; i < S; i += cell) {
      line(hx, 0, i, S, i, 'rgba(40,40,40,0.5)', 1);
      line(hx, i, 0, i, S, 'rgba(200,200,200,0.25)', 1);
    }
  } else if (kind === 'polymer') {
    // knurled grip: raised diamond pattern
    const step = 10;
    for (let y = -S; y < S * 2; y += step) {
      line(ax, 0, y, S, y + S, 'rgba(255,255,255,0.22)', 2);
      line(ax, 0, y, S, y - S, 'rgba(0,0,0,0.22)', 2);
      line(rx, 0, y, S, y + S, 'rgba(40,40,40,0.5)', 2);
      line(rx, 0, y, S, y - S, 'rgba(190,190,190,0.5)', 2);
      line(hx, 0, y, S, y + S, 'rgba(255,255,255,0.7)', 2);
      line(hx, 0, y + 3, S, y + 3 - S, 'rgba(0,0,0,0.7)', 2);
    }
    mx.fillStyle = 'rgb(20,20,20)';
    mx.fillRect(0, 0, S, S);
    grunge(ax, r, S, S, 700, 0.06, 0.12, 2);
  } else if (kind === 'ripstop') {
    // grid of reinforced threads over woven cloth
    for (let i = 0; i < 2600; i++) {
      const x = r() * S, y = r() * S;
      const gg = Math.round(140 + r() * 70);
      ax.fillStyle = `rgba(${gg},${gg},${gg},0.25)`;
      ax.fillRect(x, y, 2, 1);
      const rr = Math.round(150 + r() * 70);
      rx.fillStyle = `rgba(${rr},${rr},${rr},0.35)`;
      rx.fillRect(x, y, 2, 1);
    }
    const step = 32;
    for (let i = 0; i <= S; i += step) {
      line(ax, i, 0, i, S, 'rgba(255,255,255,0.35)', 2);
      line(ax, 0, i, S, i, 'rgba(255,255,255,0.35)', 2);
      line(hx, i, 0, i, S, 'rgba(255,255,255,0.85)', 2);
      line(hx, 0, i, S, i, 'rgba(255,255,255,0.85)', 2);
    }
    mx.fillStyle = 'rgb(8,8,8)';
    mx.fillRect(0, 0, S, S);
  } else {
    // paintedSteel: paint coat with edge wear, scratches and exposed metal
    rx.fillStyle = 'rgb(108,108,108)'; rx.fillRect(0, 0, S, S);
    for (let i = 0; i < 120; i++) {
      const x = r() * S, y = r() * S, w = 8 + r() * 50, h = 2 + r() * 10;
      ax.fillStyle = `rgba(255,255,255,${(0.06 + r() * 0.12).toFixed(2)})`;
      ax.fillRect(x, y, w, h);
      rx.fillStyle = `rgba(${70 + r() * 50 | 0},${70 + r() * 50 | 0},${70 + r() * 50 | 0},0.35)`;
      rx.fillRect(x, y, w, h);
    }
    for (let i = 0; i < 34; i++) {
      // chips: bright bare metal with low roughness
      const x = r() * S, y = r() * S, rad = 2 + r() * 7;
      ax.fillStyle = `rgba(60,60,60,${(0.5 + r() * 0.3).toFixed(2)})`;
      ax.beginPath(); ax.ellipse(x, y, rad, rad * (0.4 + r() * 0.5), r() * 3, 0, Math.PI * 2); ax.fill();
      rx.fillStyle = 'rgb(40,40,40)';
      rx.beginPath(); rx.ellipse(x, y, rad, rad * 0.6, r() * 3, 0, Math.PI * 2); rx.fill();
      hx.fillStyle = 'rgb(50,50,50)';
      hx.beginPath(); hx.ellipse(x, y, rad, rad * 0.6, r() * 3, 0, Math.PI * 2); hx.fill();
    }
    for (let i = 0; i < 70; i++) {
      const x = r() * S, y = r() * S, len = 20 + r() * 70, a = r() * Math.PI;
      const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
      line(ax, x, y, ex, ey, 'rgba(40,40,40,0.35)', 1);
      line(rx, x, y, ex, ey, 'rgb(45,45,45)', 1);
      line(hx, x, y, ex, ey, 'rgb(90,90,90)', 1);
    }
  }

  const set = {
    map: toTex(alb, true),
    normalMap: toTex(heightToNormal(hgt), false),
    roughnessMap: toTex(rgh, false),
    metalnessMap: toTex(met, false),
  };
  _gearCache.set(kind, set);
  return set;
}
