// Small closed, opaque leaf solids: no alpha cards and no hidden ground geometry.
import { allParts } from '../../kit.mjs';

export const TAU = Math.PI * 2;
export const add = (a, b) => a.map((v, k) => v + b[k]);
export const sub = (a, b) => a.map((v, k) => v - b[k]);
export const mul = (a, s) => a.map(v => v * s);
export const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);

export function random(key) {
  let seed = 2166136261;
  for (const c of key) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return () => {
    seed += 0x6d2b79f5;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function store(material, positions, normals, uvs, indices) {
  // Match winding to the supplied outward normals, including curved undersides.
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3);
    const pa = positions.slice(a * 3, a * 3 + 3);
    const pb = positions.slice(b * 3, b * 3 + 3);
    const pc = positions.slice(c * 3, c * 3 + 3);
    const n = add(add(normals.slice(a * 3, a * 3 + 3), normals.slice(b * 3, b * 3 + 3)), normals.slice(c * 3, c * 3 + 3));
    if (dot(cross(sub(pb, pa), sub(pc, pa)), n) < 0) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

function tileUv(tile, u, v) { return [(tile + .055 + .89 * u) / 4, .025 + .95 * v]; }

export function blade(root, angle, height, reach, width, material, {
  droop = .4, bend = 0, twist = 0, rolled = false, tile = 0, young = false,
} = {}) {
  const P = [], N = [], U = [], I = [];
  const times = [0, .16, .36, .59, .78, .92, 1];
  const widths = young ? [.30, .90, 1, .81, .49, .20, .022] : [.25, .88, 1, .85, .54, .23, .022];
  const profile = rolled ? [[-1, 0, 0], [.5, .87, .75], [.5, -.87, .75]] : [[-1, 0, 0], [0, 1, .5], [1, 0, 1], [0, -1, .5]];
  const sides = profile.length;
  const point = t => {
    const a = angle + bend * t;
    return add(root, [Math.sin(a) * reach * t ** 1.24, height * (2 * t - t * t - droop * t ** 4), Math.cos(a) * reach * t ** 1.24]);
  };
  for (let j = 0; j < times.length; j++) {
    const t = times[j], center = point(t), tangent = unit(sub(point(Math.min(1, t + .001)), point(Math.max(0, t - .001))));
    const a = angle + bend * t + twist * t * t;
    const side = unit([Math.cos(a), 0, -Math.sin(a)]), top = unit(cross(tangent, side));
    const half = width * widths[j] / 2, thick = half * (rolled ? .76 : .17);
    for (const [sx, sy, u] of profile) {
      P.push(...add(center, add(mul(side, sx * half), mul(top, sy * thick))));
      // Broad leaves have a softly convex lit face rather than a hard cardboard fold.
      N.push(...unit(add(mul(side, sx * (rolled ? 1 : .35)), mul(top, rolled ? sy : sy || .74))));
      U.push(...tileUv(tile, u, 1 - t));
    }
    if (j) for (let k = 0; k < sides; k++) {
      const a = (j - 1) * sides + k, b = (j - 1) * sides + (k + 1) % sides, c = j * sides + (k + 1) % sides, d = j * sides + k;
      I.push(a, b, c, a, c, d);
    }
  }
  for (let k = 1; k < sides - 1; k++) {
    I.push(0, k + 1, k);
    const end = (times.length - 1) * sides;
    I.push(end, end + k, end + k + 1);
  }
  return store(material, P, N, U, I);
}

export function stem(path, radius, material = 5, sides = 4, taper = .58) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < path.length; j++) {
    const t = j / (path.length - 1), tangent = unit(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const side = unit(cross(tangent, Math.abs(tangent[1]) < .9 ? [0, 1, 0] : [1, 0, 0]));
    const other = unit(cross(tangent, side)), r = radius * (1 + (taper - 1) * t);
    for (let k = 0; k < sides; k++) {
      const a = k / sides * TAU, n = add(mul(side, Math.cos(a)), mul(other, Math.sin(a)));
      P.push(...add(path[j], mul(n, r))); N.push(...n); U.push(...tileUv(3, k / sides, t));
      if (j) {
        const a = (j - 1) * sides + k, b = (j - 1) * sides + (k + 1) % sides, c = j * sides + (k + 1) % sides, d = j * sides + k;
        I.push(a, b, c, a, c, d);
      }
    }
  }
  for (let k = 1; k < sides - 1; k++) {
    I.push(0, k + 1, k);
    const end = (path.length - 1) * sides; I.push(end, end + k, end + k + 1);
  }
  return store(material, P, N, U, I);
}

export function seedHead(base, tip, radius, material = 4) {
  const P = [], N = [], U = [], I = [], axis = unit(sub(tip, base));
  const side = unit(cross(axis, Math.abs(axis[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), other = unit(cross(axis, side));
  const sides = 5, ts = [0, .27, .72, 1], widths = [.12, .87, 1, .08];
  for (let j = 0; j < ts.length; j++) for (let k = 0; k < sides; k++) {
    const a = k / sides * TAU, n = add(mul(side, Math.cos(a)), mul(other, Math.sin(a)));
    P.push(...add(add(base, mul(sub(tip, base), ts[j])), mul(n, radius * widths[j])));
    N.push(...unit(add(n, mul(axis, (ts[j] - .5) * .4))));
    U.push(...tileUv(3, k / sides, ts[j]));
    if (j) {
      const a = (j - 1) * sides + k, b = (j - 1) * sides + (k + 1) % sides, c = j * sides + (k + 1) % sides, d = j * sides + k;
      I.push(a, b, c, a, c, d);
    }
  }
  I.push(0, 2, 1, 0, 3, 2, 0, 4, 3, 15, 16, 17, 15, 17, 18, 15, 18, 19);
  return store(material, P, N, U, I);
}

export function fit(row, first) {
  const parts = allParts().slice(first), all = parts.flatMap(p => p.positions), box = bounds(all);
  const scale = [row.w, row.h, row.d].map((v, k) => v / (box.max[k] - box.min[k]));
  const center = [(box.min[0] + box.max[0]) / 2, box.min[1], (box.min[2] + box.max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
      const n = unit([0, 1, 2].map(k => p.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(p.positions);
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw Error(`nat060 geometry budget exceeded: ${points}`);
}
