// SKY-21..24 bundle entry. SKY-21 is the accepted stepped tower; the measured
// restorations of SKY-22..24 and their shared textures live in landmarks.mjs.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, plasterTexture, glassTexture, paintTexture, metalTexture, labelTexture, roofTexture } from '../../style.mjs';
import makeRestoredLandmark from './_bundle-bld065-landmarks.mjs';

const linear = (values) => [...values.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const rgb = (name) => linear(PALETTE[name]);

const M = { wall: 0, glass: 1, cream: 2, metal: 3, sign: 4, roof: 5, dark: 6, warm: 7 };
const bounds = (positions) => {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
};
const soft = (mat, x, y, z, w, h, d, r = 0.035) => roundedBox(mat, x, y, z, w, h, d,
  Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002), { seg: 1, res: 0.42 });

function beam(mat, a, b, thickness = 0.035, depth = thickness) {
  const delta = b.map((v, k) => v - a[k]);
  const length = Math.hypot(...delta), center = a.map((v, k) => (v + b[k]) / 2);
  const unit = delta.map((v) => v / (length || 1));
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const x = (() => { const q = cross(unit, Math.abs(unit[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]); const n = Math.hypot(...q) || 1; return q.map((v) => v / n); })();
  const z = cross(x, unit);
  const p = box(mat, ...center, thickness, length, depth);
  for (let i = 0; i < p.positions.length; i += 3) {
    const v = p.positions.slice(i, i + 3).map((v, k) => v - center[k]);
    const n = p.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      p.positions[i + k] = center[k] + v[0] * x[k] + v[1] * unit[k] + v[2] * z[k];
      p.normals[i + k] = n[0] * x[k] + n[1] * unit[k] + n[2] * z[k];
    }
  }
  p.box = bounds(p.positions);
  return p;
}

function frontLabel(mat, x, y, z, w, h) { return decal(mat, x, y, z, w, h, '+z'); }

function plant(mat, x, z, floor = 0.16, scale = 1) {
  cylinder(mat.pot, x, floor + 0.12 * scale, z, 0.14 * scale, 0.24 * scale, { seg: 8, res: 0.1 });
  cylinder(mat.cream, x, floor + 0.245 * scale, z, 0.15 * scale, 0.025 * scale, { seg: 8, res: 0.1 });
  cylinder(mat.dark, x, floor + 0.26 * scale, z, 0.12 * scale, 0.012 * scale, { seg: 8, res: 0.1 });
  for (let i = 0; i < 3; i++) {
    const dx = (i - 1) * 0.08 * scale;
    beam(mat.roof, [x, floor + 0.27 * scale, z], [x + dx, floor + (0.52 + i * 0.05) * scale, z + dx * 0.35], 0.014 * scale);
    soft(mat.roof, x + dx, floor + (0.50 + i * 0.05) * scale, z + dx * 0.35, 0.18 * scale, 0.10 * scale, 0.13 * scale, 0.025 * scale);
  }
}

function bench(mat, x, z, floor = 0.16, width = 1.1) {
  for (const dx of [-width * 0.35, width * 0.35]) for (const dz of [-0.10, 0.10]) {
    box(mat.metal, x + dx, floor + 0.20, z + dz, 0.045, 0.40, 0.045);
  }
  for (const dz of [-0.11, 0, 0.11]) box(mat.warm, x, floor + 0.43, z + dz, width, 0.055, 0.08, { uv: 0.7 });
  for (const dx of [-width * 0.35, width * 0.35]) box(mat.metal, x + dx, floor + 0.62, z - 0.13, 0.04, 0.40, 0.04);
  for (const y of [0.63, 0.76]) box(mat.warm, x, floor + y, z - 0.14, width, 0.075, 0.03, { uv: 0.7 });
}

function acUnit(mat, x, y, z, facing = '+z') {
  box(mat.cream, x, y, z, 0.55, 0.36, 0.22);
  box(mat.metal, x, y, z + (facing === '+z' ? 0.116 : -0.116), 0.39, 0.22, 0.018);
  cylinder(mat.dark, x, y, z + (facing === '+z' ? 0.13 : -0.13), 0.105, 0.022, { axis: 'z', seg: 10, res: 0.1 });
  for (let i = -2; i <= 2; i++) box(mat.metal, x + i * 0.06, y, z + (facing === '+z' ? 0.144 : -0.144), 0.018, 0.20, 0.01);
}

function streetBin(mat, x, z, floor = 0.16) {
  soft(M.dark, x, floor + 0.28, z, 0.34, 0.54, 0.31, 0.025);
  box(M.cream, x, floor + 0.565, z, 0.38, 0.045, 0.34);
  box(M.dark, x, floor + 0.42, z + 0.163, 0.17, 0.052, 0.015);
  box(M.metal, x, floor + 0.62, z, 0.22, 0.035, 0.09);
}

function door(row, mat, name, opts = {}) {
  const x = row.entrance.x, z = row.entrance.z, width = opts.width || 0.95;
  // All four supplied entrances face +z. The outer door plane is exactly on
  // the catalog trigger plane, with a small recessed threshold behind it.
  box(M.glass, x, 1.03, z - 0.035, width, 1.78, 0.07);
  for (const dx of [-1, 1]) box(M.cream, x + dx * (width / 2 + 0.075), 1.08, z - 0.02, 0.12, 2.05, 0.12);
  box(M.cream, x, 2.08, z - 0.02, width + 0.22, 0.13, 0.12);
  box(M.metal, x, 1.02, z + 0.01, width * 0.72, 0.035, 0.03);
  box(M.metal, x + 0.15, 1.08, z + 0.012, 0.025, 0.34, 0.035);
  box(M.cream, x, 0.19, z - 0.10, width + 0.38, 0.12, 0.34);
  box(M.warm, x, 0.265, z + 0.03, width + 0.16, 0.018, 0.30);
  box(M.cream, x, 2.22, z + 0.12, width + 0.35, 0.09, 0.48);
  frontLabel(M.sign, x, 2.46, z + 0.37, opts.signWidth || 1.62, 0.31);
  for (const dx of [-1, 1]) {
    box(M.metal, x + dx * (width / 2 + 0.19), 1.84, z + 0.07, 0.09, 0.19, 0.05);
    box(M.warm, x + dx * (width / 2 + 0.19), 1.84, z + 0.105, 0.058, 0.11, 0.015);
  }
  // A simple number plate remains readable as a small street detail.
  box(M.metal, x + width / 2 + 0.19, 1.42, z + 0.072, 0.24, 0.17, 0.022);
  for (const dx of [-0.06, 0, 0.06]) box(M.dark, x + width / 2 + 0.19 + dx, 1.42, z + 0.085, 0.027, 0.075, 0.008);
  return { x, z, name };
}

function sharedMaterials(name) {
  const base = name.includes('CCTV') ? PALETTE.teal : PALETTE.mint;
  return Promise.all([
    plasterTexture(base, { size: 128, seed: 650 }),
    glassTexture({ tint: [94, 157, 173], curtain: [224, 235, 228], size: 128, seed: 651 }),
    paintTexture(PALETTE.cream, { size: 128, seed: 652, chips: 0.985 }),
    metalTexture(PALETTE.steel, { size: 64, seed: 653 }),
    labelTexture([
      { text: name, size: name.length > 8 ? 29 : 36, color: '#385a68' },
      { text: '마천루로 12-3', size: 16, color: '#647b78' },
    ], {
      width: 420, height: 110, paper: '#f8f4e8', border: '#78b2b0', out: [256, 72],
    }),
    roofTexture([132, 171, 133], { size: 128, rows: 8, seed: 654 }),
  ]);
}

function base(mat, row) { box(M.cream, 0, 0.08, 0, row.w, 0.16, row.d); }

function build21(row, mat) {
  base(mat, row);
  const tiers = [
    [-0.70, 0.765, 4.10, 4.20], [0.50, -0.40, 4.60, 4.60], [-0.20, 0.70, 5.10, 3.80], [0.80, 0.20, 4.10, 4.20],
    [-0.90, -0.50, 4.60, 4.60], [0.40, 0.80, 5.10, 3.80], [0.90, -0.40, 4.10, 4.20], [-0.50, -0.80, 4.60, 4.60],
    [0.00, 0.40, 5.10, 3.80], [-0.90, 0.30, 4.10, 4.20], [0.70, -0.70, 4.60, 4.60], [-0.30, 0.80, 5.10, 3.80],
    [0.80, 0.10, 4.10, 4.20], [-0.40, -0.50, 4.60, 4.60],
  ];
  tiers.forEach(([cx, cz, w, d], i) => {
    const low = 0.16 + i * 1.80, cy = low + 0.85;
    box(M.wall, cx, cy, cz, w, 1.70, d, { uv: 2.2 });
    box(M.cream, cx, low + 1.695, cz, w + 0.10, 0.10, d + 0.10, { uv: 2.2 });
    const front = cz + d / 2 + 0.018;
    const windowW = Math.min(3.05, w * 0.68);
    box(M.glass, cx, cy + 0.06, front, windowW, 0.78, 0.035, { uv: 1.2 });
    for (const s of [-1, 1]) box(M.cream, cx + s * (windowW / 2 - 0.055), cy + 0.06, front + 0.026, 0.045, 0.88, 0.045);
    box(M.cream, cx, cy - 0.38, front + 0.025, windowW + 0.04, 0.045, 0.045);
    // Alternating side windows make the offset floors readable from the rear.
    if (i % 2 === 0) box(M.glass, cx - w / 2 - 0.018, cy + 0.05, cz, 0.035, 0.75, Math.min(2.25, d * 0.55));
  });
  box(M.wall, 0, 24.70, 0, 2.30, 1.00, 2.30);
  box(M.cream, 0, 25.31, 0, 2.55, 0.10, 2.55);
  door(row, mat, '56 레너드 스트리트', { width: 0.86, signWidth: 1.68 });
  acUnit(mat, -1.75, 1.28, 2.70);
  box(M.metal, 2.18, 2.20, 2.36, 0.055, 2.0, 0.055);
  for (const y of [0.62, 1.42, 2.20]) box(M.metal, 2.18, y, 2.36, 0.16, 0.045, 0.09);
  cylinder(M.metal, -0.90, 25.08, -0.32, 0.16, 0.28, { seg: 10, res: 0.1 });
  cylinder(M.metal, 0.90, 25.08, 0.32, 0.13, 0.28, { seg: 10, res: 0.1 });
  plant(mat, -2.70, 2.78, 0.16, 0.9);
  bench(mat, 2.32, 2.70, 0.16, 0.95);
  streetBin(mat, 3.10, -2.85);
}

export default async function make(row) {
  const number = Number(row.short.match(/sky-(\d+)/)?.[1]);
  const names = { 21: '56 레너드 스트리트', 22: '마리나 베이 샌즈', 23: 'CCTV 본사', 24: '더 보우' };
  if (!names[number]) throw Error(`Unexpected bld065 landmark ${row.short}`);
  // Preserve the accepted SKY-21 geometry and materials byte for byte.
  if (number !== 21) return makeRestoredLandmark(row);
  const textures = await sharedMaterials(names[number]);
  const materials = [
    { name: 'Pastel landmark plaster', texture: 0 },
    { name: 'Clean opaque aqua glazing', texture: 1 },
    { name: 'Warm ivory trim', texture: 2 },
    { name: 'Brushed steel fittings', texture: 3 },
    { name: 'Korean landmark nameboard', texture: 4 },
    { name: 'Muted rooftop planting', texture: 5 },
    { name: 'Deep window shadow', color: linear(PALETTE.navy) },
    { name: 'Warm wood and door light', color: linear(PALETTE.butter) },
    { name: 'Terracotta pots', color: linear(PALETTE.clay) },
  ];
  const mat = { pot: 8, cream: M.cream, metal: M.metal, warm: M.warm, roof: M.roof, dark: M.dark };
  build21(row, mat);
  return { materials, textures, bake: { strength: 0.15 } };
}
