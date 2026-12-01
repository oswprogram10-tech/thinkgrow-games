import { allParts, roundedBox, box, decal, transform } from '../../kit.mjs';

export { transform };

export function mesh(material, positions, normals, uvs, indices, extra = {}) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  const p = { material, positions, normals, uvs, indices, box: { min, max }, ...extra };
  allParts().push(p); return p;
}

// Weld identical bevel vertices. Quiet shared surface textures do not need separate face UV seams.
export function rb(m, x, y, z, w, h, d, r = 0.008, res = 10) {
  if (r < 0.020 && res === 10) return smallBevel(m, x, y, z, w, h, d, r);
  const p = roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res, uv: 0.6 });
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
}

// Tiny handles, rims and teeth use a compact chamfer with smooth shoulder normals: 24 shared points.
function smallBevel(m, x, y, z, w, h, d, radius) {
  const half = [w / 2, h / 2, d / 2], r = Math.max(0.0001, Math.min(radius, ...half.map(v => v * 0.8)));
  const P = [], N = [], U = [], I = [], lookup = new Map();
  const key = (s, a) => s.join(',') + ':' + a;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const signs = [sx, sy, sz];
    for (let a = 0; a < 3; a++) {
      const p = signs.map((s, k) => s * (half[k] - (k === a ? 0 : r)));
      const n = signs.map((s, k) => s * (k === a ? 1 : 0.16)), len = Math.hypot(...n);
      lookup.set(key(signs, a), P.length / 3);
      P.push(x + p[0], y + p[1], z + p[2]); N.push(...n.map(v => v / len));
      U.push((p[(a + 1) % 3] + [x, y, z][(a + 1) % 3]) / 0.6, (p[(a + 2) % 3] + [x, y, z][(a + 2) % 3]) / 0.6);
    }
  }
  const face = (ids, n) => {
    const a = P.slice(ids[0] * 3, ids[0] * 3 + 3), b = P.slice(ids[1] * 3, ids[1] * 3 + 3), c = P.slice(ids[2] * 3, ids[2] * 3 + 3);
    const u = b.map((v, k) => v - a[k]), v = c.map((v, k) => v - a[k]);
    const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (cross.reduce((s, v, k) => s + v * n[k], 0) < 0) ids.reverse();
    for (let j = 1; j < ids.length - 1; j++) I.push(ids[0], ids[j], ids[j + 1]);
  };
  for (let a = 0; a < 3; a++) for (const sign of [-1, 1]) {
    const b = (a + 1) % 3, c = (a + 2) % 3, n = [0, 0, 0]; n[a] = sign;
    face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sb, sc]) => {
      const s = [0, 0, 0]; s[a] = sign; s[b] = sb; s[c] = sc; return lookup.get(key(s, a));
    }), n);
  }
  for (const [a, b, c] of [[0, 1, 2], [0, 2, 1], [1, 2, 0]]) for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
    const s0 = [0, 0, 0]; s0[a] = sa; s0[b] = sb; s0[c] = -1;
    const s1 = [...s0]; s1[c] = 1; const n = [0, 0, 0]; n[a] = sa; n[b] = sb;
    face([lookup.get(key(s0, a)), lookup.get(key(s0, b)), lookup.get(key(s1, b)), lookup.get(key(s1, a))], n);
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const s = [sx, sy, sz]; face([0, 1, 2].map(a => lookup.get(key(s, a))), s);
  }
  return mesh(m, P, N, U, I);
}

export const slab = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.4 });

export function cyl(m, x, y, z, radius, length, axis = 'y', seg = 12, bevel = 0, stretch = 1) {
  const b = Math.min(bevel, length * 0.45, radius * 0.4), half = length / 2;
  const profile = b ? [[radius - b, -half, 0.707, -0.707], [radius, -half + b, 1, 0],
    [radius, half - b, 1, 0], [radius - b, half, 0.707, 0.707]]
    : [[radius, -half, 1, 0], [radius, half, 1, 0]];
  const P = [], N = [], U = [], I = [];
  const place = (a, h, c) => axis === 'x' ? [h, a * stretch, c] : axis === 'z' ? [a, c * stretch, h] : [a, h, c];
  const normal = (a, h, c) => {
    const v = axis === 'x' ? [h, a / stretch, c] : axis === 'z' ? [a, c / stretch, h] : [a, h, c];
    const l = Math.hypot(...v); return v.map(n => n / l);
  };
  const add = (r, h, nr, nh, s) => {
    const a = s * Math.PI * 2 / seg, c = Math.cos(a), sn = Math.sin(a), p = place(r * c, h, r * sn);
    P.push(x + p[0], y + p[1], z + p[2]); N.push(...normal(nr * c, nh, nr * sn));
    U.push(s / seg, h / 0.5 + 0.5);
  };
  const tri = (a, b0, c) => I.push(...(axis === 'y' ? [a, c, b0] : [a, b0, c]));
  for (const [r, h, nr, nh] of profile) for (let s = 0; s < seg; s++) add(r, h, nr, nh, s);
  for (let j = 0; j < profile.length - 1; j++) for (let s = 0; s < seg; s++) {
    const a = j * seg + s, b0 = j * seg + (s + 1) % seg, c = b0 + seg, d = a + seg;
    tri(a, b0, c); tri(a, c, d);
  }
  for (const sign of [-1, 1]) {
    const base = P.length / 3;
    for (let s = 0; s < seg; s++) add(radius - b, sign * half, 0, sign, s);
    const p = place(0, sign * half, 0); P.push(x + p[0], y + p[1], z + p[2]);
    N.push(...normal(0, sign, 0)); U.push(0.5, 0.5);
    for (let s = 0; s < seg; s++) {
      if (sign > 0) tri(base + seg, base + s, base + (s + 1) % seg);
      else tri(base + seg, base + (s + 1) % seg, base + s);
    }
  }
  return mesh(m, P, N, U, I);
}

export function rod(m, a, b, r = 0.012, seg = 6) {
  const d = b.map((v, k) => v - a[k]), length = Math.hypot(...d), c = a.map((v, k) => (v + b[k]) / 2);
  const p = cyl(m, 0, 0, 0, r, length, 'y', seg);
  // Rotate the y axis onto the segment, including segments whose x and z both change.
  return transform(p, { rotZ: Math.atan2(-d[0], d[1]) * 180 / Math.PI,
    rotX: Math.asin(d[2] / length) * 180 / Math.PI, move: c });
}

export function quad(m, vertices, normal, crop) {
  let U = [0, 1, 1, 1, 1, 0, 0, 0];
  if (crop) U = U.map((v, i) => (crop[i % 2] + v * crop[2 + i % 2]) / 512);
  return mesh(m, vertices.flat(), Array.from({ length: 4 }, () => normal).flat(), U, [0, 1, 2, 0, 2, 3], { decal: true });
}

export function sticker(m, x, y, z, w, h, facing, crop) {
  const p = decal(m, x, y, z, w, h, facing);
  if (crop) for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (crop[0] + p.uvs[i] * crop[2]) / 512;
    p.uvs[i + 1] = (crop[1] + p.uvs[i + 1] * crop[3]) / 512;
  }
  return p;
}

export function bolt(m, x, y, z, facing = '+z', r = 0.009) {
  const f = { '+z': [[1, 0, 0], [0, 1, 0], [0, 0, 1]], '-z': [[-1, 0, 0], [0, 1, 0], [0, 0, -1]],
    '+x': [[0, 0, -1], [0, 1, 0], [1, 0, 0]], '-x': [[0, 0, 1], [0, 1, 0], [-1, 0, 0]],
    up: [[1, 0, 0], [0, 0, -1], [0, 1, 0]] }[facing];
  const P = [x, y, z], N = [...f[2]], U = [0.5, 0.5], I = [];
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, co = Math.cos(a), si = Math.sin(a);
    P.push(...[x, y, z].map((v, k) => v + r * (f[0][k] * co + f[1][k] * si)));
    N.push(...f[2]); U.push(0.5 + co * 0.5, 0.5 + si * 0.5);
    I.push(0, i + 1, (i + 1) % 6 + 1);
  }
  return mesh(m, P, N, U, I, { decal: true });
}

export function cab(m, cx) {
  const y0 = 0.97, y1 = 1.75, x0 = cx - 0.364, x1 = cx + 0.364;
  const a = [x0, y0, -0.473], b = [x1, y0, -0.473], c = [x1, y1, -0.283], d = [x0, y1, -0.283];
  const e = [x0, y0, 0.343], f = [x1, y0, 0.343], g = [x1, y1, 0.263], h = [x0, y1, 0.263];
  for (const [v, n] of [[[b, a, d, c], [0, 0.2367, -0.9716]], [[e, f, g, h], [0, 0.102, 0.9948]],
    [[f, b, c, g], [1, 0, 0]], [[a, e, h, d], [-1, 0, 0]], [[d, h, g, c], [0, 1, 0]], [[a, b, f, e], [0, -1, 0]]]) {
    const p = quad(m, v, n); delete p.decal;
  }
}

export function track(m, x) {
  const P = [], N = [], U = [], I = [], points = [];
  for (let j = 0; j <= 6; j++) {
    const a = j * Math.PI / 6;
    points.push([0.2 + 0.2 * Math.cos(a), 1.075 + 0.2 * Math.sin(a)]);
  }
  for (let j = 0; j <= 6; j++) {
    const a = Math.PI + j * Math.PI / 6;
    points.push([0.2 + 0.2 * Math.cos(a), -0.345 + 0.2 * Math.sin(a)]);
  }
  const n = points.length;
  for (let j = 0; j < n; j++) {
    const a = points[j], b = points[(j + 1) % n], dy = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dy, dz);
    const v = [[x - 0.125, ...a], [x + 0.125, ...a], [x + 0.125, ...b], [x - 0.125, ...b]], base = P.length / 3;
    P.push(...v.flat()); N.push(...Array.from({ length: 4 }, () => [0, dz / l, -dy / l]).flat());
    U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
  for (const sign of [-1, 1]) {
    const base = P.length / 3; P.push(x + sign * 0.125, 0.2, 0.365); N.push(sign, 0, 0); U.push(0.5, 0.5);
    for (const [y, z] of points) { P.push(x + sign * 0.125, y, z); N.push(sign, 0, 0); U.push((z + 0.545) / 1.82, y / 0.4); }
    for (let j = 0; j < n; j++) I.push(...(sign > 0 ? [base, base + 1 + j, base + 1 + (j + 1) % n] : [base, base + 1 + (j + 1) % n, base + 1 + j]));
  }
  return mesh(m, P, N, U, I);
}

export function fit(row) {
  const parts = allParts(), actual = parts.filter(p => !p.decal);
  const lo = [0, 1, 2].map(k => Math.min(...actual.map(p => p.box.min[k])));
  const hi = [0, 1, 2].map(k => Math.max(...actual.map(p => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (hi[k] - lo[k]));
  const origin = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), l = Math.hypot(...n);
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / l;
    }
    p.box = { min: p.box.min.map((v, k) => (v - origin[k]) * scale[k]), max: p.box.max.map((v, k) => (v - origin[k]) * scale[k]) };
  }
  const count = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (count > 6000) throw Error(`prp158 exceeds 6000 points: ${count}`);
}
