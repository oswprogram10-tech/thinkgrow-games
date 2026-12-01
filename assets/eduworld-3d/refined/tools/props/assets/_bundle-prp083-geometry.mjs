import { roundedBox, cylinder, decal, allParts, transform } from '../../kit.mjs';
import { M, PRINT } from './_bundle-prp083-materials.mjs';

export function soft(m, x, y, z, w, h, d, r = 0.006, opts = {}) {
  const p = roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 2, uv: 0.65, ...opts });
  // The kit repeats identical bevel vertices for adjacent planar UV faces.
  // Their monochrome material textures allow those vertices to share a UV.
  // Preserve all normals and triangles while keeping the bundle below 6k.
  const map = new Map(), P = [], N = [], U = [], remap = [];
  for (let i = 0; i < p.positions.length / 3; i++) {
    const xyz = p.positions.slice(i * 3, i * 3 + 3), normal = p.normals.slice(i * 3, i * 3 + 3);
    const key = [...xyz, ...normal].map(v => v.toFixed(8)).join(',');
    if (!map.has(key)) {
      map.set(key, P.length / 3);
      P.push(...xyz); N.push(...normal); U.push(...p.uvs.slice(i * 2, i * 2 + 2));
    }
    remap.push(map.get(key));
  }
  p.positions = P; p.normals = N; p.uvs = U; p.indices = p.indices.map(i => remap[i]);
  if (m === M.WOOD || m === M.LID) {
    for (let i = 0; i < p.uvs.length; i += 2) [p.uvs[i], p.uvs[i + 1]] = [p.uvs[i + 1], p.uvs[i]];
  }
  return p;
}
export const pin = (m, x, y, z, r, length, axis = 'y', seg = 10) => cylinder(m, x, y, z, r, length, { axis, seg, res: 2 });

export function print(id, x, y, z, w, h, facing = '+z') {
  const p = decal(M.ATLAS, x, y, z, w, h, facing);
  // A half pixel inset keeps adjacent atlas cells out of mipmapped labels.
  const u = (id % 4 * 128 + 0.5) / 512, v = (Math.floor(id / 4) * 64 + 0.5) / 512;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = u + p.uvs[i] * 127 / 512;
    p.uvs[i + 1] = v + p.uvs[i + 1] * 63 / 512;
  }
  return p;
}

// A small smooth lathe keeps hollow bowls, cups and rolled rims inexpensive.
export function lathe(material, x, y, z, profile, seg = 12) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < profile.length; j++) {
    const [r, h] = profile[j], before = profile[Math.max(0, j - 1)], after = profile[Math.min(profile.length - 1, j + 1)];
    const dr = after[0] - before[0], dy = after[1] - before[1], len = Math.hypot(dr, dy) || 1;
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      P.push(x + r * c, y + h, z + r * s);
      N.push(c * dy / len, -dr / len, s * dy / len);
      U.push(i / seg, h / 0.2);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    I.push(a, b + 1, a + 1, a, b, b + 1);
  }
  const p = { material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) };
  allParts().push(p);
  return p;
}

function bounds(P) {
  return { min: [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k))) };
}

export function bowl(mat, x, y, z, r = 0.071, h = 0.057) {
  return lathe(mat, x, y, z, [[0, 0], [r * 0.47, 0], [r * 0.53, h * 0.12], [r * 0.92, h * 0.7], [r, h * 0.94], [r * 0.98, h], [r * 0.88, h * 0.94], [r * 0.72, h * 0.42], [r * 0.42, h * 0.2], [0, h * 0.2]]);
}

export function dishes(x, y, z, r = 0.085, count = 3, mat = M.SKY) {
  for (let i = 0; i < count; i++) {
    lathe(i === count - 1 ? mat : M.CERAMIC, x, y + i * 0.012, z, [[0, 0], [r * 0.6, 0], [r * 0.96, 0.008], [r, 0.014], [r * 0.93, 0.019], [r * 0.6, 0.009], [0, 0.009]], 12);
  }
}

export function jar(x, y, z, mat = M.MINT, label = PRINT.RICE, h = 0.17, r = 0.063) {
  lathe(mat, x, y, z, [[0, 0], [r * 0.85, 0], [r, 0.009], [r, h - 0.032], [r * 0.86, h - 0.022], [r * 0.86, h - 0.013], [0, h - 0.013]], 12);
  lathe(M.LID, x, y + h - 0.022, z, [[0, 0], [r * 0.9, 0], [r * 1.025, 0.005], [r * 1.025, 0.017], [r * 0.95, 0.023], [0, 0.023]], 12);
  print(label, x, y + h * 0.46, z + r + 0.0003, r * 1.3, r * 0.65);
}

export function mug(x, y, z, mat = M.PEACH, r = 0.048, h = 0.09) {
  lathe(mat, x, y, z, [[0, 0], [r * 0.87, 0], [r, 0.009], [r, h - 0.005], [r * 0.93, h], [r * 0.82, h - 0.005], [r * 0.82, 0.014], [0, 0.014]], 12);
  // A curved three-piece handle leaves the cup genuinely open.
  for (const dy of [-0.022, 0.022]) soft(mat, x + r * 1.18, y + h * 0.52 + dy, z, r * 0.65, 0.016, 0.018, 0.007);
  soft(mat, x + r * 1.48, y + h * 0.52, z, 0.017, 0.055, 0.018, 0.008);
}

// Rounded rectangular storage baskets: eight rings rather than five dense boxes.
export function basket(x, y, z, w, d, h) {
  const rings = [[0.42, 0.42, 0], [0.48, 0.48, 0.012], [0.5, 0.5, h - 0.009], [0.49, 0.49, h], [0.45, 0.45, h], [0.44, 0.44, 0.022], [0.38, 0.38, 0.014]];
  const P = [], N = [], U = [], I = [], n = 12;
  for (let j = 0; j < rings.length; j++) {
    const [fw, fd, yy] = rings[j], inward = j >= 4;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), exp = 0.28;
      const xx = Math.sign(c) * Math.abs(c) ** exp * w * fw, zz = Math.sign(s) * Math.abs(s) ** exp * d * fd;
      P.push(x + xx, y + yy, z + zz);
      const len = Math.hypot(c / w, s / d), sign = inward ? -1 : 1;
      N.push(sign * c / w / len, j === 3 ? 0.8 : j === 0 || j === 6 ? 0.4 : 0, sign * s / d / len);
      U.push(i / n, yy / h);
    }
  }
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i, next = j * n + (i + 1) % n, b = a + n, bn = next + n;
    I.push(a, bn, next, a, b, bn);
  }
  for (let i = 1; i < n - 1; i++) I.push(6 * n, 6 * n + i + 1, 6 * n + i);
  const p = { material: M.BUTTER, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) };
  allParts().push(p);
  print(PRINT.BASKET, x, y + h * 0.47, z + d * 0.496, w * 0.82, h * 0.62);
  print(PRINT.HANDLE, x, y + h * 0.79, z + d * 0.5 + 0.0003, w * 0.35, h * 0.23);
  return p;
}

export function towel(x, y, z, w = 0.23, d = 0.17, layers = 2) {
  for (let i = 0; i < layers; i++) soft(M.CLOTH, x + (i % 2) * 0.004, y + 0.01 + i * 0.02, z, w, 0.02, d, 0.008);
  print(PRINT.TOWEL, x, y + layers * 0.02 + 0.0004, z, w * 0.97, d * 0.94, 'up');
  print(PRINT.SEAM, x, y + 0.015, z + d / 2 + 0.0002, w * 0.94, 0.015);
}

export function beam(mat, x, a, b, width, thickness, radius = 0.004) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const p = soft(mat, x, 0, 0, width, len, thickness, radius, { res: 0.3 });
  return transform(p, { rotX: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, move: [0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2] });
}

export function exactEnvelope(row) {
  const parts = allParts(), before = bounds(parts.flatMap(p => p.positions));
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (before.max[k] - before.min[k]));
  const mid = before.min.map((v, k) => (v + before.max[k]) / 2);
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - (k === 1 ? before.min[k] : mid[k])) * scale[k];
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), len = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / len;
    }
    p.box = bounds(p.positions);
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error('prp083 point budget exceeded: ' + points);
}
