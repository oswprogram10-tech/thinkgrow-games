import { allParts, roundedBox, cylinder, transform, decal } from '../../kit.mjs';
import { CUTS } from './_bundle-prp097-materials.mjs';

export const simple = { seg: 1, res: 10, uv: 0.6 };
export const soft = (m, x, y, z, w, h, d, r = 0.005, opts = {}) => roundedBox(m, x, y, z, w, h, d, r, { ...simple, ...opts });

export function bounds(part) {
  part.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    part.box.min[k] = Math.min(part.box.min[k], part.positions[i + k]);
    part.box.max[k] = Math.max(part.box.max[k], part.positions[i + k]);
  }
  return part;
}

export function beam(m, a, b, width = 0.012, depth = width, opts = {}) {
  const delta = a.map((v, k) => b[k] - v), len = Math.hypot(...delta);
  const part = soft(m, 0, 0, 0, width, len, depth, Math.min(width, depth) * 0.3, opts);
  transform(part, { rotX: Math.atan2(delta[2], Math.hypot(delta[0], delta[1])) * 180 / Math.PI, rotZ: -Math.atan2(delta[0], delta[1]) * 180 / Math.PI, move: a.map((v, k) => (v + b[k]) / 2) });
  return part;
}

// Low polygon curved wire, used for hanger hooks and the under-table carrying grip.
export function wire(m, points, radius = 0.003, sides = 6) {
  const part = { material: m, positions: [], normals: [], uvs: [], indices: [] };
  const { positions: P, normals: N, uvs: U, indices: I } = part;
  for (let j = 0; j < points.length; j++) {
    const a = points[Math.max(0, j - 1)], b = points[Math.min(points.length - 1, j + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    for (let i = 0; i < sides; i++) {
      const theta = i * Math.PI * 2 / sides, c = Math.cos(theta), s = Math.sin(theta), n = [-dy / len * c, dx / len * c, s];
      P.push(...points[j].map((v, k) => v + n[k] * radius)); N.push(...n); U.push(i / sides, j / (points.length - 1));
    }
  }
  for (let j = 0; j < points.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + (i + 1) % sides, c = b + sides, d = a + sides;
    I.push(a, b, c, a, c, d);
  }
  for (const end of [0, points.length - 1]) {
    const center = P.length / 3; P.push(...points[end]);
    const a = points[end ? end - 1 : 0], b = points[end ? end : 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = end ? 1 : -1;
    N.push(s * (b[0] - a[0]) / l, s * (b[1] - a[1]) / l, 0); U.push(0.5, 0.5);
    for (let i = 0; i < sides; i++) {
      const a = end * sides + i, b = end * sides + (i + 1) % sides;
      I.push(...(end ? [center, a, b] : [center, b, a]));
    }
  }
  allParts().push(bounds(part)); return part;
}

function triangles(outline) {
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inside = (p, a, b, c) => cross(a, b, p) >= -1e-10 && cross(b, c, p) >= -1e-10 && cross(c, a, p) >= -1e-10;
  const left = outline.map((_, i) => i), out = [];
  while (left.length > 3) {
    let found = false;
    for (let k = 0; k < left.length; k++) {
      const a = left[(k + left.length - 1) % left.length], b = left[k], c = left[(k + 1) % left.length];
      if (cross(outline[a], outline[b], outline[c]) <= 1e-10 || left.some(i => i !== a && i !== b && i !== c && inside(outline[i], outline[a], outline[b], outline[c]))) continue;
      out.push(a, b, c); left.splice(k, 1); found = true; break;
    }
    if (!found) throw new Error('prp097: cannot triangulate cloth outline');
  }
  return out.concat(left);
}

// A bevelled, closed cloth silhouette keeps sleeves and neck openings legible with few points.
export function panel(m, x, y, z, outline, depth = 0.02, bevel = 0.0025) {
  let area = 0; for (let i = 0; i < outline.length; i++) { const a = outline[i], b = outline[(i + 1) % outline.length]; area += a[0] * b[1] - a[1] * b[0]; }
  if (area < 0) outline = outline.toReversed();
  const span = Math.max(...outline.map(p => Math.hypot(...p))), inset = 1 - bevel / span, n = outline.length;
  const part = { material: m, positions: [], normals: [], uvs: [], indices: [] }, { positions: P, normals: N, uvs: U, indices: I } = part;
  const rings = [[inset, -depth / 2, -0.8], [1, -depth / 2 + bevel, 0], [1, depth / 2 - bevel, 0], [inset, depth / 2, 0.8]];
  for (const [scale, dz, nz] of rings) for (let i = 0; i < n; i++) {
    const a = outline[(i + n - 1) % n], b = outline[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const normal = [dy / len, -dx / len, nz], nl = Math.hypot(...normal);
    P.push(x + outline[i][0] * scale, y + outline[i][1] * scale, z + dz); N.push(...normal.map(v => v / nl)); U.push(outline[i][0] / 0.3 + 0.5, outline[i][1] / 0.3 + 0.5);
  }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) {
    const a = r * n + i, b = r * n + (i + 1) % n, c = b + n, d = a + n; I.push(a, b, c, a, c, d);
  }
  const tri = triangles(outline);
  for (const side of [-1, 1]) {
    const base = P.length / 3;
    for (const p of outline) { P.push(x + p[0] * inset, y + p[1] * inset, z + side * depth / 2); N.push(0, 0, side); U.push(p[0] / 0.3 + 0.5, p[1] / 0.3 + 0.5); }
    for (let i = 0; i < tri.length; i += 3) I.push(...(side > 0 ? [tri[i], tri[i + 1], tri[i + 2]] : [tri[i], tri[i + 2], tri[i + 1]]).map(v => v + base));
  }
  allParts().push(bounds(part)); return part;
}

export function disc(m, x, y, z, radius = 0.008, axis = 'z', length = 0.003) {
  return cylinder(m, x, y, z, radius, length, { axis, seg: 8, res: 10 });
}

export function print(m, cell, x, y, z, w, h, facing = '+z') {
  const part = decal(m, x, y, z, w, h, facing);
  const [sx, sy, sw, sh] = CUTS[cell];
  part.uvs = part.uvs.map((v, i) => i % 2 ? (sy + 1 + v * (sh - 2)) / 512 : (sx + 1 + v * (sw - 2)) / 512);
  return part;
}

// Include the thin printed faces in the fit; real geometry stays centered and rests exactly on y = 0.
export function fit(row) {
  const parts = allParts();
  for (const part of parts) bounds(part);
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k]))), max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const size = [row.w, row.h, row.d], origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2], scale = size.map((v, k) => v / (max[k] - min[k]));
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - origin[k]) * scale[k];
      const normal = part.normals.slice(i, i + 3).map((v, k) => v / scale[k]), len = Math.hypot(...normal) || 1;
      for (let k = 0; k < 3; k++) part.normals[i + k] = normal[k] / len;
    }
    bounds(part);
  }
}
