import { allParts, roundedBox, decal } from '../../kit.mjs';
import { boundsOf } from './_bundle-prp212-source.mjs';

export const TAU = 2 * Math.PI;
const normalise = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
export function mesh(material, positions, normals, uvs, indices, detail = false) {
  const p = { material, positions, normals, uvs, indices, box: boundsOf(positions), ...(detail ? { detail: true } : {}) };
  allParts().push(p); return p;
}

export function softBox(mat, centre, size, radius = .006, seg = 1) {
  return roundedBox(mat, ...centre, size[0], size[1], size[2], radius, { seg, res: 2, uv: .18 });
}

export function softDisc(mat, c, segments = 28) {
  const [cx, cy, cz] = c.centre, [w, h, d] = c.size, b = Math.min(.004, h * .22);
  const profile = [[0, -h / 2, 0, -1], [.97, -h / 2, 0, -1], [.992, -h / 2 + b * .3, .45, -.9],
    [1, -h / 2 + b, 1, 0], [1, h / 2 - b, 1, 0], [.992, h / 2 - b * .3, .45, .9], [.97, h / 2, 0, 1], [0, h / 2, 0, 1]];
  const P = [], N = [], U = [], I = [];
  for (const [r, y, nr, ny] of profile) for (let i = 0; i <= segments; i++) {
    const a = i / segments * TAU, x = Math.cos(a), z = Math.sin(a);
    P.push(cx + r * w / 2 * x, cy + y, cz + r * d / 2 * z);
    N.push(...normalise([nr * x, ny, nr * z])); U.push(r * x / 2 + .5, r * z / 2 + .5);
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1;
    I.push(a, b + 1, a + 1, a, b, b + 1);
  }
  return mesh(mat, P, N, U, I);
}

// Smooth normals, but keep the original exact arm paths, joints, straps, and star outlines.
export function sourceMesh(c, material, smooth = true) {
  const P = [], N = [], U = [], I = [], map = new Map(), remap = [];
  for (let i = 0; i < c.positions.length; i++) {
    const p = c.positions[i], n = c.normals[i];
    const key = p.map(v => v.toFixed(6)).join(',') + (smooth ? '' : ':' + n.map(v => v.toFixed(4)).join(','));
    if (!map.has(key)) {
      map.set(key, P.length / 3); P.push(...p); N.push(0, 0, 0); U.push(p[0] / .18, p[1] / .18);
    }
    const id = map.get(key); remap.push(id);
    for (let k = 0; k < 3; k++) N[id * 3 + k] += n[k];
  }
  for (let i = 0; i < N.length; i += 3) N.splice(i, 3, ...normalise(N.slice(i, i + 3)));
  I.push(...c.indices.map(i => remap[i]));
  return mesh(material, P, N, U, I);
}

// Even ring/segment counts keep each analytic replacement at its source bounds exactly.
export function oval(material, centre, size, segments = 16, rings = 8, detail = false) {
  const P = [], N = [], U = [], I = [];
  for (let y = 0; y <= rings; y++) for (let x = 0; x <= segments; x++) {
    const a = x / segments * TAU, b = y / rings * Math.PI;
    const v = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
    P.push(...v.map((c, k) => centre[k] + c * size[k] / 2));
    N.push(...normalise(v.map((c, k) => c / size[k]))); U.push(x / segments, y / rings);
  }
  for (let y = 0; y < rings; y++) for (let x = 0; x < segments; x++) {
    const a = y * (segments + 1) + x, b = a + segments + 1;
    I.push(a, a + 1, b + 1, a, b + 1, b);
  }
  return mesh(material, P, N, U, I, detail);
}

export function tube(material, points, radius = .0015, sides = 5, detail = true) {
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i < points.length; i++) {
    const before = points[Math.max(0, i - 1)], after = points[Math.min(points.length - 1, i + 1)];
    const t = normalise(after.map((v, k) => v - before[k]));
    const a = normalise(Math.abs(t[2]) < .9 ? [t[1], -t[0], 0] : [0, t[2], -t[1]]);
    const b = [t[1] * a[2] - t[2] * a[1], t[2] * a[0] - t[0] * a[2], t[0] * a[1] - t[1] * a[0]];
    for (let s = 0; s < sides; s++) {
      const angle = s / sides * TAU, normal = a.map((v, k) => v * Math.cos(angle) + b[k] * Math.sin(angle));
      P.push(...points[i].map((v, k) => v + radius * normal[k])); N.push(...normal); U.push(s / sides, i / points.length);
    }
  }
  for (let i = 0; i < points.length - 1; i++) for (let s = 0; s < sides; s++) {
    const a = i * sides + s, b = i * sides + (s + 1) % sides;
    I.push(a, b, b + sides, a, b + sides, a + sides);
  }
  return mesh(material, P, N, U, I, detail);
}

export function patch(material, centre, size, tile, facing = '+z') {
  const p = decal(material, ...centre, size[0], size[1], facing);
  const col = tile % 4, row = Math.floor(tile / 4), u0 = col / 4, u1 = (col + 1) / 4;
  // Narrow labels sample the printed strip, so Korean glyphs fill their actual label height.
  const narrow = [2, 4, 5, 6, 10, 12, 13, 14].includes(tile);
  const v0 = (row * 128 + (narrow ? 37 : 0)) / 512, v1 = (row * 128 + (narrow ? 88 : 128)) / 512;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0]; return p;
}

export function surface(c, x, y, lift = .0015, back = false) {
  const [cx, cy, cz] = c.centre, [w, h, d] = c.size;
  const q = Math.max(0, 1 - ((x - cx) / (w / 2)) ** 2 - ((y - cy) / (h / 2)) ** 2);
  return [x, y, cz + (back ? -1 : 1) * (d / 2 * Math.sqrt(q) + lift)];
}

export function surfaceLine(mat, c, from, to, radius = .0012, back = false, samples = 12) {
  return tube(mat, Array.from({ length: samples }, (_, i) => {
    const t = i / (samples - 1);
    return surface(c, from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, .001, back);
  }), radius);
}

export function ring(mat, c, y, radius = .0015, factor = .97, segments = 24) {
  const f = Math.sqrt(Math.max(0, 1 - ((y - c.centre[1]) / (c.size[1] / 2)) ** 2)) * factor;
  return tube(mat, Array.from({ length: segments + 1 }, (_, i) => {
    const a = i / segments * TAU;
    return [c.centre[0] + c.size[0] / 2 * f * Math.cos(a), y, c.centre[2] + c.size[2] / 2 * f * Math.sin(a)];
  }), radius);
}

export function fitCatalog(row) {
  const ps = allParts(), b = boundsOf(ps.flatMap(p => p.positions));
  const want = [row.w, row.h, row.d], scale = want.map((v, k) => v / (b.max[k] - b.min[k]));
  const mid = b.min.map((v, k) => k === 1 ? v : (v + b.max[k]) / 2);
  for (const p of ps) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - mid[k]) * scale[k];
      const n = normalise(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = boundsOf(p.positions);
  }
  if (scale.some(v => Math.abs(1 - v) > .025)) throw Error('Details changed the mascot silhouette: ' + scale.join(','));
  const points = ps.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`prp212 point budget: ${points} > 6000`);
  return { points, scale };
}
