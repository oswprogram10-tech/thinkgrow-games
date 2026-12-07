// Opaque, rounded botanical surfaces. Every leaf/petal includes its underside and edge.
import { allParts } from '../../kit.mjs';

export const TAU = Math.PI * 2;
export const add = (a, b) => a.map((v, k) => v + b[k]);
export const mul = (a, n) => a.map(v => v * n);
export const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
export function random(key) {
  let seed = 2166136261;
  for (const c of key) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return () => {
    seed += 0x6D2B79F5;
    let n = Math.imul(seed ^ seed >>> 15, seed | 1);
    n ^= n + Math.imul(n ^ n >>> 7, n | 61);
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}
function bounds(part) {
  const min = [Infinity, Infinity, Infinity], max = min.map(() => -Infinity);
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]);
    max[k] = Math.max(max[k], part.positions[i + k]);
  }
  part.box = { min, max };
}
function mesh(material, positions, indices, uvs) {
  const normals = positions.map(() => 0);
  for (let j = 0; j < indices.length; j += 3) {
    const [a, b, c] = indices.slice(j, j + 3).map(i => i * 3);
    const n = cross([0, 1, 2].map(k => positions[b + k] - positions[a + k]), [0, 1, 2].map(k => positions[c + k] - positions[a + k]));
    for (const i of [a, b, c]) for (let k = 0; k < 3; k++) normals[i + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const n = unit(normals.slice(i, i + 3));
    for (let k = 0; k < 3; k++) normals[i + k] = n[k];
  }
  const part = { material, positions, indices, uvs, normals };
  bounds(part); allParts().push(part); return part;
}

export function ribbon(material, path, side, normal, width, options = {}) {
  const { steps = 4, profile = 0.65, cup = 0.006, thickness = 0.002, wave = 0, atlas } = options;
  const P = [], U = [], I = [], count = (steps + 1) * 3;
  for (const shell of [1, -1]) for (let j = 0; j <= steps; j++) {
    // Place extra outline samples near the petal's nose, avoiding a long triangular tip.
    const fraction = j / steps, t = profile < 0.7 ? Math.sin(fraction * Math.PI / 2) : fraction;
    const shape = 0.018 + Math.pow(Math.sin(Math.PI * t), profile);
    for (let c = 0; c < 3; c++) {
      const s = c - 1;
      const bend = cup * (1 - s * s) * Math.sin(Math.PI * t) + wave * s * Math.sin(t * TAU * 2.5) * Math.sin(Math.PI * t);
      const at = add(add(path(t), mul(side, width * s * shape / 2)), mul(normal, bend + shell * thickness / 2));
      P.push(...at);
      const uv = [0.04 + c * 0.46, 0.03 + t * 0.94];
      U.push(...(atlas ? [atlas[0] + uv[0] * atlas[2], atlas[1] + uv[1] * atlas[3]] : uv));
    }
  }
  for (let j = 0; j < steps; j++) for (let c = 0; c < 2; c++) {
    const a = j * 3 + c, b = a + 3;
    I.push(a, b, a + 1, a + 1, b, b + 1);
    I.push(a + count, a + 1 + count, b + count, a + 1 + count, b + 1 + count, b + count);
  }
  const rim = [0, 1, 2];
  for (let j = 1; j <= steps; j++) rim.push(j * 3 + 2);
  rim.push(steps * 3 + 1, steps * 3);
  for (let j = steps - 1; j > 0; j--) rim.push(j * 3);
  for (let j = 0; j < rim.length; j++) {
    const a = rim[j], b = rim[(j + 1) % rim.length];
    I.push(a, b, b + count, a, b + count, a + count);
  }
  return mesh(material, P, I, U);
}
export function tube(material, path, radius = 0.008, endRadius = radius * 0.75, segments = 5) {
  const P = [], U = [], I = [];
  const axis = unit(add(path.at(-1), mul(path[0], -1)));
  const u = unit(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), v = cross(axis, u);
  for (let j = 0; j < path.length; j++) for (let k = 0; k < segments; k++) {
    const a = k / segments * TAU, r = radius + (endRadius - radius) * j / (path.length - 1);
    P.push(...add(path[j], add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r))));
    U.push(k / segments, j / (path.length - 1));
  }
  for (let j = 0; j < path.length - 1; j++) for (let k = 0; k < segments; k++) {
    const a = j * segments + k, b = j * segments + (k + 1) % segments;
    I.push(a, b, a + segments, b, b + segments, a + segments);
  }
  const last = (path.length - 1) * segments;
  for (let k = 1; k < segments - 1; k++) I.push(0, k + 1, k, last, last + k, last + k + 1);
  return mesh(material, P, I, U);
}
export function bud(material, center, radii, segments = 6) {
  const P = [...add(center, [0, radii[1], 0])], U = [0.5, 0], I = [];
  for (const lat of [Math.PI / 3, Math.PI * 2 / 3]) for (let k = 0; k < segments; k++) {
    const a = k / segments * TAU;
    P.push(center[0] + Math.sin(lat) * Math.cos(a) * radii[0], center[1] + Math.cos(lat) * radii[1], center[2] + Math.sin(lat) * Math.sin(a) * radii[2]);
    U.push(k / segments, lat / Math.PI);
  }
  const bottom = P.length / 3;
  P.push(...add(center, [0, -radii[1], 0])); U.push(0.5, 1);
  for (let k = 0; k < segments; k++) {
    const a = 1 + k, b = 1 + (k + 1) % segments;
    I.push(0, b, a, a, b, a + segments, b, b + segments, a + segments, a + segments, b + segments, bottom);
  }
  return mesh(material, P, I, U);
}
export function frame(normal) {
  const n = unit(normal), u = unit(cross(Math.abs(n[2]) < 0.92 ? [0, 0, 1] : [0, 1, 0], n));
  return [u, cross(n, u), n];
}
export function petal(material, center, normal, angle, length, width, options = {}) {
  const [u, v, n] = frame(normal), radial = add(mul(u, Math.cos(angle)), mul(v, Math.sin(angle)));
  const { lift = 0.018, curl = 0, ...rest } = options;
  return ribbon(material, t => add(center, add(mul(radial, length * t), mul(n, lift * t * t + curl * Math.sin(Math.PI * t)))), cross(n, radial), n, width, { cup: width * 0.11, ...rest });
}
export function leaf(base, angle, reach, rise, width, material = 0, options = {}) {
  const direction = [Math.cos(angle), 0, Math.sin(angle)], side = cross([0, 1, 0], direction);
  return ribbon(material, t => add(base, add(mul(direction, reach * (t - 0.08 * t * t)), [0, rise * t + 0.10 * Math.sin(Math.PI * t), 0])), side, [0, 1, 0], width, { steps: 5, profile: 0.8, cup: width * 0.12, ...options });
}
export function heart(material, center, angle, length, width) {
  const direction = [Math.cos(angle), 0, Math.sin(angle)], side = [-direction[2], 0, direction[0]];
  const P = [], U = [], I = [], segments = 16, count = segments + 1;
  for (const shell of [1, -1]) {
    P.push(...add(center, [0, shell * 0.002 + 0.018, 0])); U.push(0.5, 0.45);
    for (let j = 0; j < segments; j++) {
      const a = j / segments * TAU, x = Math.sin(a) ** 3;
      const z = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17;
      P.push(...add(center, add(mul(side, x * width / 2), add(mul(direction, z * length), [0, shell * 0.002 - z * 0.018, 0]))));
      U.push(0.5 + x * 0.46, 0.4 + z * 0.55);
    }
  }
  for (let j = 0; j < segments; j++) {
    const a = j + 1, b = (j + 1) % segments + 1;
    I.push(0, a, b, count, b + count, a + count, a, a + count, b, b, a + count, b + count);
  }
  return mesh(material, P, I, U);
}
export function fit(row, start) {
  const parts = allParts().slice(start);
  const lo = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const hi = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (hi[k] - lo[k]));
  const origin = [(hi[0] + lo[0]) / 2, lo[1], (hi[2] + lo[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) {
        part.positions[i + k] = (part.positions[i + k] - origin[k]) * scale[k];
        part.normals[i + k] = n[k];
      }
    }
    bounds(part);
  }
  const points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 2500) throw Error(`${row.short}: ${points} points exceeds 2500`);
}
