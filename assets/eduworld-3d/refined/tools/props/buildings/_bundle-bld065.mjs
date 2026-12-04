// SKY-21..24: compact refinements of the four landmark silhouettes.  The
// deliberately simple structural solids keep the original stepped, boat,
// loop and bow profiles legible at town distance while the shared materials
// give the bundle one Korean neighbourhood finish.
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

// A low-poly tapered rectangular solid is enough for the leaning towers and
// legs, and avoids turning the landmark into a generic vertical box.
function tapered(mat, bottom, top, wb, db, wt, dt) {
  const [bx, by, bz] = bottom, [tx, ty, tz] = top;
  const P = [
    [bx - wb / 2, by, bz - db / 2], [bx + wb / 2, by, bz - db / 2],
    [bx + wb / 2, by, bz + db / 2], [bx - wb / 2, by, bz + db / 2],
    [tx - wt / 2, ty, tz - dt / 2], [tx + wt / 2, ty, tz - dt / 2],
    [tx + wt / 2, ty, tz + dt / 2], [tx - wt / 2, ty, tz + dt / 2],
  ];
  const faces = [
    [[0, 3, 2, 1], [0, -1, 0]], [[4, 5, 6, 7], [0, 1, 0]],
    [[0, 1, 5, 4], [0, 0, -1]], [[3, 7, 6, 2], [0, 0, 1]],
    [[1, 2, 6, 5], [1, 0, 0]], [[0, 4, 7, 3], [-1, 0, 0]],
  ];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const [face, normal] of faces) {
    const start = positions.length / 3;
    for (const i of face) { positions.push(...P[i]); normals.push(...normal); uvs.push(P[i][0], P[i][1]); }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  const part = { material: mat, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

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

function ovalCylinder(material, cx, cy, cz, rx, rz, length, segments = 32) {
  const p = cylinder(material, cx, cy, cz, 1, length, { seg: segments, res: 3.6 });
  for (let i = 0; i < p.positions.length; i += 3) {
    p.positions[i] = cx + (p.positions[i] - cx) * rx;
    p.positions[i + 2] = cz + (p.positions[i + 2] - cz) * rz;
    const nx = p.normals[i], nz = p.normals[i + 2], n = Math.hypot(nx / rx, nz / rz) || 1;
    p.normals[i] = (nx / rx) / n;
    p.normals[i + 2] = (nz / rz) / n;
  }
  p.box = bounds(p.positions);
  return p;
}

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

function towerPoint(tower, y) {
  const f = Math.max(0, Math.min(1, (y - 0.16) / 14.0));
  return [tower.bx + (tower.tx - tower.bx) * f, tower.bz + (tower.tz - tower.bz) * f,
    tower.db + (tower.dt - tower.db) * f];
}

function build22(row, mat) {
  base(mat, row);
  const towers = [
    { bx: -4.00, bz: -0.62, tx: -3.62, tz: -0.15, wb: 2.12, wt: 1.84, db: 1.62, dt: 1.30 },
    { bx: 0.00, bz: -0.38, tx: 0.08, tz: 0.12, wb: 2.40, wt: 2.04, db: 1.72, dt: 1.34 },
    { bx: 4.00, bz: -0.72, tx: 3.63, tz: -0.20, wb: 2.12, wt: 1.84, db: 1.62, dt: 1.30 },
  ];
  towers.forEach((t, ti) => {
    tapered(M.wall, [t.bx, 0.16, t.bz], [t.tx, 14.16, t.tz], t.wb, t.db, t.wt, t.dt);
    for (let floor = 0; floor < 7; floor++) {
      const y = 1.12 + floor * 1.80, [x, z, d] = towerPoint(t, y);
      const width = ti === 1 ? 1.62 : 1.42;
      box(M.glass, x, y, z + d / 2 + 0.022, width, 0.62, 0.04, { uv: 1.1 });
      box(M.cream, x, y - 0.36, z + d / 2 + 0.035, width + 0.08, 0.045, 0.055);
      box(M.cream, x, y + 0.36, z + d / 2 + 0.035, width + 0.08, 0.045, 0.055);
    }
    const [x, z, d] = towerPoint(t, 8.2);
    box(M.metal, x + (ti - 1) * 0.35, 8.2, z - d / 2 - 0.025, 0.45, 0.34, 0.04);
  });
  // The shallow curved-looking sky park is a rounded boat, not a new roof.
  soft(M.cream, 0, 14.39, -0.46, 14.20, 0.48, 4.28, 0.42);
  soft(M.roof, 0, 14.67, -0.46, 13.60, 0.14, 3.48, 0.34);
  box(M.cream, 0, 14.78, -0.46, 12.80, 0.07, 0.24);
  // A transparent entry vestibule bridges the setback between the central
  // tower and the specified street-side door.
  box(M.glass, 0, 1.18, 1.34, 1.48, 2.04, 1.70);
  for (const x of [-0.78, 0.78]) box(M.cream, x, 1.18, 1.34, 0.07, 2.10, 1.72);
  door(row, mat, '마리나 베이 샌즈', { width: 1.00, signWidth: 1.86 });
  acUnit(mat, -5.05, 1.20, 0.18);
  plant(mat, -5.45, 2.36, 0.16, 1.0);
  bench(mat, 5.30, 2.30, 0.16, 1.0);
  for (const x of [-5.55, 5.55]) box(M.metal, x, 0.86, 0.98, 0.06, 1.40, 0.06);
  for (const x of [-5.65, 5.65]) {
    box(M.cream, x, 14.7725, -0.45, 0.34, 0.065, 0.34);
    box(M.dark, x, 14.8075, -0.45, 0.40, 0.015, 0.40);
  }
  streetBin(mat, 6.35, -2.65);
}

function legFront(t, y) {
  const f = Math.max(0, Math.min(1, (y - 0.16) / (t.topY - 0.16)));
  return [t.bx + (t.tx - t.bx) * f, t.bz + (t.tz - t.bz) * f, t.db + (t.dt - t.db) * f];
}

function build23(row, mat) {
  base(mat, row);
  const left = { bx: -3.15, bz: -1.40, tx: -1.95, tz: -0.80, db: 2.78, dt: 2.55, topY: 22.97 };
  const right = { bx: 3.15, bz: 1.38, tx: 1.95, tz: 0.78, db: 2.72, dt: 2.50, topY: 22.97 };
  tapered(M.wall, [left.bx, 0.16, left.bz], [left.tx, left.topY, left.tz], 2.72, left.db, 2.56, left.dt);
  tapered(M.wall, [right.bx, 0.16, right.bz], [right.tx, right.topY, right.tz], 2.72, right.db, 2.56, right.dt);
  for (const [t, side] of [[left, -1], [right, 1]]) {
    for (let floor = 0; floor < 9; floor++) {
      const y = 1.15 + floor * 2.02, [x, z, d] = legFront(t, y);
      box(M.glass, x, y, z + d / 2 + 0.024, 1.98, 0.68, 0.04, { uv: 1.1 });
      box(M.cream, x, y - 0.40, z + d / 2 + 0.042, 2.08, 0.05, 0.06);
      for (const dx of [-0.92, 0.92]) box(M.cream, x + dx, y, z + d / 2 + 0.045, 0.05, 0.76, 0.055);
    }
    const [x0, z0, d0] = legFront(t, 0.75), [x1, z1, d1] = legFront(t, 18.0);
    beam(M.cream, [x0 - 1.12, 0.52, z0 + d0 / 2 + 0.06], [x1 - 1.05, 18.0, z1 + d1 / 2 + 0.06], 0.042, 0.06);
    beam(M.cream, [x0 + 1.12, 0.52, z0 + d0 / 2 + 0.06], [x1 + 1.05, 18.0, z1 + d1 / 2 + 0.06], 0.042, 0.06);
    const [serviceX, serviceZ, serviceD] = legFront(t, 4.0);
    box(M.metal, serviceX + side * 0.90, 4.0, serviceZ + serviceD / 2 + 0.09, 0.06, 0.45, 0.14);
  }
  // The high bridge closes the original CCTV loop and leaves the large centre void.
  tapered(M.wall, [0, 18.55, 0], [0, 22.96, 0], 6.55, 4.22, 6.22, 3.84);
  for (const x of [-2.35, -1.18, 0, 1.18, 2.35]) {
    box(M.glass, x, 20.62, 2.14, 0.82, 2.15, 0.045, { uv: 0.9 });
    box(M.cream, x, 20.62, 2.18, 0.055, 2.26, 0.055);
  }
  // The original's roof-side diagonal accents are slim, separate members on
  // the front face of the bridge, rather than a solid replacement canopy.
  for (let i = 0; i < 7; i++) {
    const x0 = -3.00 + i * 0.98, x1 = x0 + (i % 2 ? -0.62 : 0.62);
    beam(M.cream, [x0, 18.86, 2.17], [x1, 22.82, 1.96], 0.052, 0.062);
  }
  box(M.cream, 0, 22.9891, 0, 6.25, 0.074, 3.86);
  // The right-side catalog entrance is reached through a short glass lobby
  // attached directly to the nearest tower face.
  box(M.glass, 3.25, 1.18, 2.97, 1.55, 2.04, 0.47);
  for (const x of [2.44, 4.06]) box(M.cream, x, 1.18, 2.97, 0.07, 2.10, 0.49);
  door(row, mat, 'CCTV 본사', { width: 1.02, signWidth: 1.60 });
  frontLabel(M.sign, 0, 21.82, 2.18, 2.10, 0.40);
  acUnit(mat, 2.20, 1.35, 2.75);
  box(M.metal, -2.10, 1.16, -0.02, 0.055, 2.0, 0.055);
  for (const y of [0.60, 1.34, 2.08]) box(M.metal, -2.10, y, -0.02, 0.15, 0.045, 0.08);
  plant(mat, 2.42, 3.28, 0.16, 0.88);
  bench(mat, -2.55, 3.16, 0.16, 0.92);
  for (const x of [-2.68, 2.68]) {
    box(M.cream, x, 22.81, -1.72, 0.34, 0.282, 0.38);
    box(M.dark, x, 22.96, -1.72, 0.40, 0.018, 0.43);
  }
  streetBin(mat, -4.78, -2.72);
}

function build24(row, mat) {
  base(mat, row);
  // The source is a single narrow, bowed glass sail.  An elliptical shell
  // retains its long curved face rather than breaking it into flat towers.
  ovalCylinder(M.wall, 0, 11.68, 0, 4.60, 1.70, 23.04, 32);
  for (let floor = 0; floor < 7; floor++) {
    const y = 1.35 + floor * 3.18;
    for (let col = -3; col <= 3; col++) {
      const x = col * 0.96, z = 1.70 * Math.sqrt(Math.max(0, 1 - (x / 4.60) ** 2));
      box(M.glass, x, y, z + 0.032, 0.70, 1.36, 0.035, { uv: 1.1 });
      for (const dx of [-0.365, 0.365]) box(M.cream, x + dx, y, z + 0.058, 0.035, 1.44, 0.04);
      box(M.cream, x, y - 0.72, z + 0.058, 0.75, 0.04, 0.04);
    }
  }
  // A few clean ribbon joints follow the bow on the otherwise uninterrupted back.
  for (const x of [-3.45, -2.30, -1.15, 0, 1.15, 2.30, 3.45]) {
    const z = -1.70 * Math.sqrt(Math.max(0, 1 - (x / 4.60) ** 2));
    box(M.cream, x, 11.65, z - 0.028, 0.035, 22.60, 0.045);
  }
  // Rear bow trusses stay separate from the curved glazed wall.
  for (const side of [-1, 1]) {
    const edge = side * 4.55, z = -0.40;
    box(M.cream, edge, 11.50, z, 0.11, 22.30, 0.11);
    for (let bay = 0; bay < 6; bay++) {
      const low = 0.40 + bay * 3.70, high = low + 3.70;
      beam(M.cream, [edge - side * 0.27, low, z], [edge + side * 0.27, high, z], 0.075, 0.075);
      beam(M.cream, [edge + side * 0.27, low, z + 0.01], [edge - side * 0.27, high, z + 0.01], 0.075, 0.075);
    }
    const xA = side * 3.75, xB = side * 4.48;
    const back = (x) => -1.70 * Math.sqrt(Math.max(0, 1 - (x / 4.60) ** 2)) - 0.045;
    for (let bay = 0; bay < 6; bay++) {
      const low = 0.36 + bay * 3.72, high = low + 3.72;
      beam(M.cream, [xA, low, back(xA)], [xB, high, back(xB)], 0.055, 0.06);
      beam(M.cream, [xB, low, back(xB)], [xA, high, back(xA)], 0.055, 0.06);
    }
  }
  // Make the top finish echo the original narrow oval roof garden.
  ovalCylinder(M.cream, 0, 23.08, 0, 4.55, 1.62, 0.24, 32);
  ovalCylinder(M.roof, 0, 23.1825, 0, 4.15, 1.35, 0.035, 32);
  // A small glass foyer projects from the curved front to the catalog door.
  box(M.glass, 0, 1.18, 2.08, 1.58, 2.04, 1.10);
  for (const x of [-0.83, 0.83]) box(M.cream, x, 1.18, 2.08, 0.07, 2.10, 1.12);
  door(row, mat, '더 보우', { width: 1.03, signWidth: 1.58 });
  acUnit(mat, 4.35, 1.25, 0.62);
  box(M.metal, -4.40, 2.0, -0.24, 0.06, 3.4, 0.06);
  for (const y of [0.68, 1.50, 2.30]) box(M.metal, -4.40, y, -0.24, 0.16, 0.045, 0.08);
  plant(mat, 3.90, 2.65, 0.16, 0.9);
  bench(mat, -3.78, 2.63, 0.16, 0.92);
  streetBin(mat, 4.48, -2.65);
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
  if (number === 21) build21(row, mat);
  else if (number === 22) build22(row, mat);
  else if (number === 23) build23(row, mat);
  else build24(row, mat);
  return { materials, textures, bake: { strength: 0.15 } };
}
