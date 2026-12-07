// Small opaque botanical surfaces. Shared vertices and smooth normals keep the
// whole clump cheap; back faces are actual geometry, never alpha cut-outs.
import { allParts } from '../../kit.mjs';

export const add = (a, b) => a.map((v, k) => v + b[k]);
export const sub = (a, b) => a.map((v, k) => v - b[k]);
export const mul = (a, s) => a.map((v) => v * s);
export const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (v) => mul(v, 1 / (Math.hypot(...v) || 1));
const tau = Math.PI * 2;

export function bounds(p) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p[i + k]); max[k] = Math.max(max[k], p[i + k]);
  }
  return { min, max };
}

export function surface(material, positions, uvs, indices, twoSided = false) {
  const normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map((n) => n * 3);
    const n = cross(sub(positions.slice(b, b + 3), positions.slice(a, a + 3)), sub(positions.slice(c, c + 3), positions.slice(a, a + 3)));
    for (const j of [a, b, c]) for (let k = 0; k < 3; k++) normals[j + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const n = unit(normals.slice(i, i + 3));
    for (let k = 0; k < 3; k++) normals[i + k] = n[k];
  }
  if (twoSided) {
    const count = positions.length / 3, front = indices.slice();
    positions.push(...positions); uvs.push(...uvs); normals.push(...normals.map((n) => -n));
    for (let i = 0; i < front.length; i += 3) indices.push(front[i] + count, front[i + 2] + count, front[i + 1] + count);
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

export function frame(normal) {
  const n = unit(normal), x = unit(cross(Math.abs(n[1]) > 0.96 ? [0, 0, 1] : [0, 1, 0], n));
  return { n, x, y: unit(cross(n, x)) };
}

// Outline coordinates are length, half-width. The centre sits above the rim,
// producing a soft central fold which also carries the vein texture.
export function leaf(material, from, to, width, style = 'oval', curl = 0.05, sideHint = null) {
  const direction = unit(sub(to, from));
  let side = sideHint ? unit(sideHint) : unit(cross([0, 1, 0], direction));
  if (Math.hypot(...side) < 0.1) side = [1, 0, 0];
  let normal = unit(cross(direction, side));
  if (normal[1] < 0) { side = mul(side, -1); normal = mul(normal, -1); }
  const shapes = {
    oval: [[0, 0], [0.2, 0.72], [0.52, 1], [0.83, 0.75], [1, 0]],
    heart: [[0, 0], [0.16, 0.88], [0.38, 1], [0.72, 0.65], [1, 0]],
    lance: [[0, 0], [0.26, 0.72], [0.53, 1], [0.8, 0.58], [1, 0]],
    needle: [[0, 0], [0.2, 0.84], [0.66, 0.8], [1, 0]],
    tiny: [[0, 0], [0.5, 1], [1, 0]],
    serrate: [[0, 0], [0.2, 0.6], [0.33, 1], [0.46, 0.76], [0.6, 1], [0.8, 0.65], [1, 0]],
    cut: [[0, 0], [0.22, 0.6], [0.32, 1], [0.42, 0.4], [0.59, 0.95], [0.68, 0.42], [0.84, 0.7], [1, 0]],
  };
  const profile = shapes[style] || shapes.oval;
  const outline = [...profile.map(([t, w]) => [t, -w]), ...profile.slice(1, -1).reverse().map(([t, w]) => [t, w])];
  const center = add(mix(from, to, 0.5), mul(normal, width * (0.15 + curl)));
  const p = [...center], u = [0.5, 0.5], indices = [];
  for (const [t, w] of outline) {
    const at = add(add(mix(from, to, t), mul(side, w * width * 0.5)), mul(normal, Math.sin(t * Math.PI) * width * curl));
    p.push(...at); u.push(0.5 + w * 0.5, t);
  }
  for (let i = 0; i < outline.length; i++) indices.push(0, i + 1, (i + 1) % outline.length + 1);
  return surface(material, p, u, indices, true);
}

export function stem(material, points, radius, sides = 5, taper = 0.65) {
  const p = [], u = [], indices = [];
  for (let j = 0; j < points.length; j++) {
    const d = unit(sub(points[Math.min(points.length - 1, j + 1)], points[Math.max(0, j - 1)]));
    const f = frame(d), r = radius * (1 - (1 - taper) * j / (points.length - 1));
    for (let i = 0; i < sides; i++) {
      const a = i * tau / sides, at = add(points[j], add(mul(f.x, Math.cos(a) * r), mul(f.y, Math.sin(a) * r)));
      p.push(...at); u.push(i / sides, j / (points.length - 1));
    }
  }
  for (let j = 0; j < points.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + (i + 1) % sides, c = (j + 1) * sides + (i + 1) % sides, d = (j + 1) * sides + i;
    indices.push(a, b, c, a, c, d);
  }
  return surface(material, p, u, indices);
}

export function bud(material, at, radii, normal = [0, 1, 0], sides = 7) {
  const f = frame(normal), p = [], u = [], indices = [];
  const points = [[0, -1], [0.86, -0.45], [1, 0.23], [0.58, 0.82], [0, 1]];
  for (let j = 0; j < points.length; j++) for (let i = 0; i < sides; i++) {
    const a = i * tau / sides, q = add(add(mul(f.x, Math.cos(a) * points[j][0] * radii[0]), mul(f.y, Math.sin(a) * points[j][0] * radii[1])), mul(f.n, points[j][1] * radii[2]));
    p.push(...add(at, q)); u.push(i / sides, j / (points.length - 1));
  }
  for (let j = 0; j < points.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + (i + 1) % sides, c = (j + 1) * sides + (i + 1) % sides, d = (j + 1) * sides + i;
    indices.push(a, b, c, a, c, d);
  }
  return surface(material, p, u, indices);
}

export function roundLeaf(material, at, radius, normal = [0.1, 0.9, 0.3], phase = 0) {
  const f = frame(normal), p = [...add(at, mul(f.n, radius * 0.15))], u = [0.5, 0.5], indices = [], sides = 12;
  for (let i = 0; i < sides; i++) {
    const a = i * tau / sides + phase, r = radius * (1 + Math.sin(a * 5) * 0.03);
    p.push(...add(at, add(mul(f.x, Math.cos(a) * r), mul(f.y, Math.sin(a) * r))));
    u.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
  }
  for (let i = 0; i < sides; i++) indices.push(0, i + 1, (i + 1) % sides + 1);
  return surface(material, p, u, indices, true);
}

export function petal(material, at, normal, angle, radius, width, cup = 0.3, pointed = false) {
  const f = frame(normal), direction = add(mul(f.x, Math.cos(angle)), mul(f.y, Math.sin(angle)));
  const side = add(mul(f.x, -Math.sin(angle)), mul(f.y, Math.cos(angle)));
  const profile = pointed ? [[0.08, 0.06], [0.35, 0.5], [0.62, 1], [0.83, 0.64], [1, 0]] : [[0.03, 0.1], [0.28, 0.83], [0.64, 1], [0.9, 0.72], [1, 0]];
  const outline = [...profile.map(([t, w]) => [t, -w]), ...profile.slice(1, -1).reverse().map(([t, w]) => [t, w])];
  const place = (t, w, fold = 0) => add(at, add(add(mul(direction, t * radius), mul(side, w * width * 0.5)), mul(f.n, radius * (cup * t * t + fold))));
  const p = [...place(0.5, 0, 0.06)], u = [0.5, 0.5], indices = [];
  for (const [t, w] of outline) { p.push(...place(t, w)); u.push(0.5 + w * 0.5, 1 - t); }
  for (let i = 0; i < outline.length; i++) indices.push(0, i + 1, (i + 1) % outline.length + 1);
  return surface(material, p, u, indices, true);
}

export function cup(material, at, normal, radius, length, kind = 'trumpet', phase = 0) {
  const f = frame(normal), p = [], u = [], indices = [], sides = 20;
  const profile = kind === 'star' ? [[0, 0.1], [0.52, 0.15], [0.83, 0.45], [1, 1]] : [[0, 0.16], [0.4, 0.24], [0.76, 0.56], [1, 1]];
  for (let j = 0; j < profile.length; j++) for (let i = 0; i < sides; i++) {
    const a = i * tau / sides + phase, scallop = j === profile.length - 1 ? (kind === 'star' ? 0.66 + Math.cos((a - phase) * 5) * 0.34 : 0.92 + Math.cos((a - phase) * 5) * 0.08) : 1;
    const r = radius * profile[j][1] * scallop;
    p.push(...add(at, add(add(mul(f.x, Math.cos(a) * r), mul(f.y, Math.sin(a) * r)), mul(f.n, profile[j][0] * length))));
    u.push(i / sides, j / (profile.length - 1));
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + (i + 1) % sides, c = (j + 1) * sides + (i + 1) % sides, d = (j + 1) * sides + i;
    indices.push(a, b, c, a, c, d);
  }
  const base = p.length / 3;
  p.push(...at); u.push(0.5, 0);
  for (let i = 0; i < sides; i++) indices.push(base, (i + 1) % sides, i);
  return surface(material, p, u, indices, true);
}

export function fit(parts, row) {
  const b = bounds(parts.flatMap((p) => p.positions)), size = [row.w, row.h, row.d];
  const scale = size.map((v, k) => v / (b.max[k] - b.min[k]));
  const offset = [(b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - offset[k]) * scale[k];
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(p.positions);
  }
}
