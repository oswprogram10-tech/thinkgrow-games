// Small, closed, smoothly shaded grass geometry. No cutout cards or transparent surfaces.
import { allParts } from '../../kit.mjs';

const plus = (a, b) => a.map((v, k) => v + b[k]);
const minus = (a, b) => a.map((v, k) => v - b[k]);
const times = (a, s) => a.map((v) => v * s);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => times(a, 1 / (Math.hypot(...a) || 1));
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function mesh(material, positions, uvs, indices) {
  const normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const ids = indices.slice(i, i + 3), p = ids.map((v) => positions.slice(v * 3, v * 3 + 3));
    const n = cross(minus(p[1], p[0]), minus(p[2], p[0]));
    for (const v of ids) for (let k = 0; k < 3; k++) normals[v * 3 + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

function joinRings(indices, count, sides) {
  for (let j = 0; j < count - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + (i + 1) % sides;
    indices.push(a, b, a + sides, b, b + sides, a + sides);
  }
}

function cap(indices, count, sides, first, last) {
  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides, end = (count - 1) * sides;
    indices.push(first, next, i, last, end + i, end + next);
  }
}

// A bent blade has a folded, lenticular cross-section and a gently tapered rounded tip.
// Thirty points per leaf keep the silhouette substantial at the family-wide draw budget.
export function blade(material, root, angle, reach, height, drop, width, { bend = 0, fold = 0.14, lean = 0 } = {}) {
  const radial = [Math.cos(angle), 0, Math.sin(angle)], side = [-radial[2], 0, radial[0]];
  const p0 = root, p1 = plus(root, plus(times(radial, reach * 0.05 + lean), [0, height * 0.64, 0]));
  const p2 = plus(root, plus(plus(times(radial, reach * 0.61), times(side, bend)), [0, height * 1.25, 0]));
  const p3 = plus(root, plus(plus(times(radial, reach), times(side, bend * 0.55)), [0, height * drop, 0]));
  const at = (t) => p0.map((v, k) => (1 - t) ** 3 * v + 3 * (1 - t) ** 2 * t * p1[k] + 3 * (1 - t) * t * t * p2[k] + t ** 3 * p3[k]);
  const ts = [0, 0.14, 0.31, 0.50, 0.70, 0.87, 0.97], P = [], U = [], I = [];
  for (const t of ts) {
    const p = at(t), tangent = unit(minus(at(Math.min(1, t + 0.008)), at(Math.max(0, t - 0.008))));
    const down = unit(cross(tangent, side));
    const half = width * 0.5 * (0.40 + 0.86 * Math.sin(Math.PI * t ** 0.74)) * (1 - t ** 5);
    for (const [s, f, u] of [[1, 0, 1], [0, 0.045, 0.5], [-1, 0, 0], [0, -fold, 0.5]]) {
      P.push(...plus(p, plus(times(side, half * s), times(down, half * f))));
      U.push(u, 1 - t);
    }
  }
  joinRings(I, ts.length, 4);
  const start = P.length / 3; P.push(...p0); U.push(0.5, 1);
  const end = P.length / 3; P.push(...p3); U.push(0.5, 0);
  cap(I, ts.length, 4, start, end);
  return mesh(material, P, U, I);
}

// Four or five sides are sufficient for the slender culms; the normals soften the corners.
export function tube(material, points, radius, { sides = 4, taper = 0.64 } = {}) {
  const P = [], U = [], I = [];
  points.forEach((p, j) => {
    const tangent = unit(minus(points[Math.min(j + 1, points.length - 1)], points[Math.max(0, j - 1)]));
    const u = unit(cross(tangent, Math.abs(tangent[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), v = cross(tangent, u);
    const r = radius * (1 + (taper - 1) * j / (points.length - 1));
    for (let s = 0; s < sides; s++) {
      const a = s / sides * Math.PI * 2;
      P.push(...plus(p, plus(times(u, Math.cos(a) * r), times(v, Math.sin(a) * r))));
      U.push(s / sides, 1 - j / (points.length - 1));
    }
  });
  joinRings(I, points.length, sides);
  const start = P.length / 3; P.push(...points[0]); U.push(0.5, 1);
  const end = P.length / 3; P.push(...points.at(-1)); U.push(0.5, 0);
  cap(I, points.length, sides, start, end);
  return mesh(material, P, U, I);
}

// A rounded seed or compact spike, with a real closed silhouette and husk UVs.
export function grain(material, bottom, top, radius, { sides = 4, depth = 0.8 } = {}) {
  const tangent = unit(minus(top, bottom));
  const u = unit(cross(tangent, Math.abs(tangent[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), v = cross(tangent, u);
  const P = [], U = [], I = [];
  for (const [t, r] of [[0.20, 0.72], [0.49, 1], [0.78, 0.70]]) {
    const p = mix(bottom, top, t);
    for (let s = 0; s < sides; s++) {
      const a = s / sides * Math.PI * 2;
      P.push(...plus(p, plus(times(u, Math.cos(a) * radius * r), times(v, Math.sin(a) * radius * r * depth))));
      U.push(s / sides, 1 - t);
    }
  }
  joinRings(I, 3, sides);
  const start = P.length / 3; P.push(...bottom); U.push(0.5, 1);
  const end = P.length / 3; P.push(...top); U.push(0.5, 0);
  cap(I, 3, sides, start, end);
  return mesh(material, P, U, I);
}

// Fit the actual vertices, including the seed tips, exactly to the catalog. Transform normals too.
export function fit(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.box.min[k]); max[k] = Math.max(max[k], part.box.max[k]);
  }
  const size = [row.w, row.h, row.d], scale = size.map((v, k) => v / (max[k] - min[k]));
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - origin[k]) * scale[k];
      part.normals.splice(i, 3, ...unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k])));
    }
    part.box = bounds(part.positions);
  }
  const points = parts.reduce((n, part) => n + part.positions.length / 3, 0);
  if (points > 4000) throw Error(`nat018: ${row.short}: ${points} points exceeds 4000`);
}
