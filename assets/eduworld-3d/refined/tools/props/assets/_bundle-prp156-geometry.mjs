import { allParts, roundedBox, box, decal, transform } from '../../kit.mjs';

export const rb = (m, x, y, z, w, h, d, r = 0.008) => {
  const p = roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10, uv: 0.6 });
  // Bevel corners repeat across the kit's six face grids. The quiet, shared paint maps allow
  // those identical position/normal pairs to share a point, retaining the same rounded surface.
  const seen = new Map(), remap = [], P = [], N = [], U = [];
  for (let i = 0; i < p.positions.length; i += 3) {
    const key = [...p.positions.slice(i, i + 3), ...p.normals.slice(i, i + 3)].map(v => v.toFixed(8)).join(',');
    let at = seen.get(key);
    if (at === undefined) {
      at = P.length / 3; seen.set(key, at); P.push(...p.positions.slice(i, i + 3));
      N.push(...p.normals.slice(i, i + 3)); U.push(...p.uvs.slice(i / 3 * 2, i / 3 * 2 + 2));
    }
    remap.push(at);
  }
  p.positions = P; p.normals = N; p.uvs = U; p.indices = p.indices.map(i => remap[i]);
  return p;
};
export const slab = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.4 });
export { transform };

function mesh(material, positions, normals, uvs, indices) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

// Small, indexed cylinders: four rings describe the rounded shoulder, with separate flat end caps.
export function cyl(m, x, y, z, radius, length, axis = 'y', seg = 12, bevel = 0, stretch = 1) {
  const b = Math.min(bevel, length * 0.45, radius * 0.4), half = length / 2;
  const profile = b ? [[radius - b, -half, 0.707, -0.707], [radius, -half + b, 1, 0],
    [radius, half - b, 1, 0], [radius - b, half, 0.707, 0.707]]
    : [[radius, -half, 1, 0], [radius, half, 1, 0]];
  const P = [], N = [], U = [], I = [];
  const place = (a, h, c) => axis === 'x' ? [h, a * stretch, c] : axis === 'z' ? [a, c * stretch, h] : [a, h, c];
  const normal = (a, h, c) => {
    const v = axis === 'x' ? [h, a / stretch, c] : axis === 'z' ? [a, c / stretch, h] : [a, h, c];
    const n = Math.hypot(...v); return v.map(t => t / n);
  };
  const add = (r, h, nr, nh, s) => {
    const a = s * Math.PI * 2 / seg, c = Math.cos(a), sn = Math.sin(a), p = place(r * c, h, r * sn);
    P.push(x + p[0], y + p[1], z + p[2]); N.push(...normal(nr * c, nh, nr * sn));
    U.push(s / seg, h / 0.5 + 0.5);
  };
  const tri = (a, b, c) => I.push(...(axis === 'y' ? [a, c, b] : [a, b, c]));
  for (const [r, h, nr, nh] of profile) for (let s = 0; s < seg; s++) add(r, h, nr, nh, s);
  for (let j = 0; j < profile.length - 1; j++) for (let s = 0; s < seg; s++) {
    const a = j * seg + s, b0 = j * seg + (s + 1) % seg, c = b0 + seg, d = a + seg;
    tri(a, b0, c); tri(a, c, d);
  }
  for (const sign of [-1, 1]) {
    const base = P.length / 3, r = radius - b;
    for (let s = 0; s < seg; s++) add(r, sign * half, 0, sign, s);
    const p = place(0, sign * half, 0); P.push(x + p[0], y + p[1], z + p[2]);
    N.push(...normal(0, sign, 0)); U.push(0.5, 0.5);
    for (let s = 0; s < seg; s++) {
      const a = base + s, b0 = base + (s + 1) % seg, c = base + seg;
      if (sign > 0) tri(c, a, b0); else tri(c, b0, a);
    }
  }
  return mesh(m, P, N, U, I);
}

export function ring(m, x, y, z, radius, tube = 0.012, axis = 'z', seg = 24, sides = 5) {
  const P = [], N = [], U = [], I = [];
  const place = (a, b, c) => axis === 'x' ? [c, a, b] : axis === 'y' ? [a, c, b] : [a, b, c];
  for (let s = 0; s < seg; s++) for (let j = 0; j < sides; j++) {
    const a = s * 2 * Math.PI / seg, b = j * 2 * Math.PI / sides;
    const p = place((radius + tube * Math.cos(b)) * Math.cos(a), (radius + tube * Math.cos(b)) * Math.sin(a), tube * Math.sin(b));
    const n = place(Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b));
    P.push(x + p[0], y + p[1], z + p[2]); N.push(...n); U.push(s / seg, j / sides);
  }
  for (let s = 0; s < seg; s++) for (let j = 0; j < sides; j++) {
    const a = s * sides + j, b = ((s + 1) % seg) * sides + j;
    const c = ((s + 1) % seg) * sides + (j + 1) % sides, d = s * sides + (j + 1) % sides;
    I.push(...(axis === 'y' ? [a, c, b, a, d, c] : [a, b, c, a, c, d]));
  }
  return mesh(m, P, N, U, I);
}

export function rod(m, a, b, r = 0.012, seg = 8) {
  const d = b.map((t, k) => t - a[k]), length = Math.hypot(...d), c = a.map((t, k) => (t + b[k]) / 2);
  const p = cyl(m, 0, 0, 0, r, length, 'y', seg);
  return transform(p, { rotZ: Math.atan2(-d[0], d[1]) * 180 / Math.PI,
    rotX: Math.asin(d[2] / length) * 180 / Math.PI, move: c });
}

// crop = x,y,width,height in a shared 512-square label sheet.
export function sticker(m, x, y, z, w, h, facing, crop) {
  const p = decal(m, x, y, z, w, h, facing);
  if (crop) for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (crop[0] + p.uvs[i] * crop[2]) / 512;
    p.uvs[i + 1] = (crop[1] + p.uvs[i + 1] * crop[3]) / 512;
  }
  return p;
}

export function fit(row) {
  const parts = allParts(), real = parts.filter(p => !p.decal);
  const lo = [0, 1, 2].map(k => Math.min(...real.map(p => p.box.min[k])));
  const hi = [0, 1, 2].map(k => Math.max(...real.map(p => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((t, k) => t / (hi[k] - lo[k]));
  const origin = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), l = Math.hypot(...n);
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / l;
    }
    p.box = { min: p.box.min.map((v, k) => (v - origin[k]) * scale[k]),
      max: p.box.max.map((v, k) => (v - origin[k]) * scale[k]) };
  }
  const points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`prp156 point budget exceeded: ${points}`);
}
