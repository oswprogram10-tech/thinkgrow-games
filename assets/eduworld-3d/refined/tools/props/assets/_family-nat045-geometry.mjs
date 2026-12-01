// Small closed botanical meshes: no alpha cards, hidden ground, or placeholder bounds.
import { allParts } from '../../kit.mjs';

export const TAU = Math.PI * 2;
export const add = (a, b) => a.map((v, k) => v + b[k]);
export const mul = (a, n) => a.map(v => v * n);
export const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));

export function random(key) {
  let seed = 2166136261;
  for (const letter of key) seed = Math.imul(seed ^ letter.charCodeAt(0), 16777619);
  return () => {
    seed += 0x6D2B79F5;
    let n = Math.imul(seed ^ seed >>> 15, seed | 1);
    n ^= n + Math.imul(n ^ n >>> 7, n | 61);
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}

function bounds(part) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]);
    max[k] = Math.max(max[k], part.positions[i + k]);
  }
  part.box = { min, max };
}

function mesh(material, positions, indices, uvs) {
  const normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map(v => v * 3);
    const n = cross([0, 1, 2].map(k => positions[b + k] - positions[a + k]), [0, 1, 2].map(k => positions[c + k] - positions[a + k]));
    for (const vertex of [a, b, c]) for (let k = 0; k < 3; k++) normals[vertex + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  const part = { material, positions, indices, uvs, normals };
  bounds(part); allParts().push(part); return part;
}

export function frame(normal) {
  const n = unit(normal), u = unit(cross([0, 0, 1], n));
  return [u, cross(n, u), n];
}

// 20 points: a plump, gently arched leaf, with a real closed underside.
export function leaf(material, base, angle, length, rise, width, { shape = 'lance', flesh = 0.13, arch = 0.012 } = {}) {
  const radial = [Math.cos(angle), 0, Math.sin(angle)], side = [-radial[2], 0, radial[0]];
  const P = [...base], U = [0.5, 0], I = [], segments = 6;
  const profile = shape === 'bead' ? [0.85, 1, 0.77] : shape === 'spoon' ? [0.41, 0.90, 1] : shape === 'triangle' ? [0.91, 0.90, 0.50] : [0.65, 1, 0.60];
  for (const [j, t] of [0.19, 0.51, 0.81].entries()) for (let k = 0; k < segments; k++) {
    const a = k / segments * TAU, half = width / 2 * profile[j];
    const center = add(base, add(mul(radial, t * length), [0, rise * t + arch * Math.sin(Math.PI * t), 0]));
    P.push(...add(center, add(mul(side, Math.cos(a) * half), [0, Math.sin(a) * width * flesh * profile[j], 0])));
    U.push(0.5 + Math.cos(a) * 0.46, t);
  }
  const end = P.length / 3;
  P.push(...add(base, add(mul(radial, length), [0, rise, 0]))); U.push(0.5, 1);
  for (let k = 0; k < segments; k++) {
    const next = (k + 1) % segments;
    I.push(0, 1 + next, 1 + k);
    for (let j = 0; j < 2; j++) {
      const a = 1 + j * segments + k, b = 1 + j * segments + next;
      I.push(a, b, a + segments, b, b + segments, a + segments);
    }
    I.push(13 + k, 13 + next, end);
  }
  for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
  return mesh(material, P, I, U);
}

// A four-sided stem keeps the budget in the leaves and flowers.
export function stem(material, path, radius, endRadius = radius * 0.64) {
  const axis = unit(add(path.at(-1), mul(path[0], -1)));
  const u = unit(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), v = cross(axis, u);
  const P = [], U = [], I = [], segments = 4;
  for (let j = 0; j < path.length; j++) for (let k = 0; k < segments; k++) {
    const a = k / segments * TAU, r = radius + (endRadius - radius) * j / (path.length - 1);
    P.push(...add(path[j], add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r)))); U.push(k / segments, j / (path.length - 1));
  }
  for (let j = 0; j < path.length - 1; j++) for (let k = 0; k < segments; k++) {
    const a = j * segments + k, b = j * segments + (k + 1) % segments;
    I.push(a, b, a + segments, b, b + segments, a + segments);
  }
  const last = (path.length - 1) * segments;
  I.push(0, 2, 1, 0, 3, 2, last, last + 1, last + 2, last, last + 2, last + 3);
  return mesh(material, P, I, U);
}

// 14 points: buds and soft pollen buttons with a dotted shared texture.
export function bud(material, center, radius, height = radius, normal = [0, 1, 0]) {
  const [u, v, n] = frame(normal), P = [...add(center, mul(n, height))], U = [0.5, 0.5], I = [], segments = 6;
  for (const level of [0.42, -0.42]) for (let k = 0; k < segments; k++) {
    const a = k / segments * TAU;
    P.push(...add(center, add(add(mul(u, Math.cos(a) * radius), mul(v, Math.sin(a) * radius)), mul(n, level * height))));
    U.push(0.5 + Math.cos(a) * 0.46, 0.5 + Math.sin(a) * 0.46);
  }
  P.push(...add(center, mul(n, -height))); U.push(0.5, 0.5);
  for (let k = 0; k < segments; k++) {
    const a = 1 + k, b = 1 + (k + 1) % segments;
    I.push(0, a, b, a, a + segments, b, b, a + segments, b + segments, a + segments, 13, b + segments);
  }
  return mesh(material, P, I, U);
}

// A scalloped outline, not a flower painted on a disc. Both sides retain the species colour.
export function flower(material, center, normal, radius, petals, { star = false, daisy = false, phase = 0, cup = 0.10 } = {}) {
  const [u, v, n] = frame(normal), rim = petals * 6, P = [...add(center, mul(n, radius * 0.055))], U = [0.5, 0.5], I = [];
  const outline = daisy ? [0.17, 0.80, 0.98, 1, 0.98, 0.80] : star ? [0.25, 0.55, 0.83, 1, 0.83, 0.55] : [0.22, 0.65, 0.96, 1, 0.96, 0.65];
  for (let ring = 0; ring < 2; ring++) for (let k = 0; k < rim; k++) {
    const angle = phase + k / rim * TAU, edge = outline[k % 6];
    const r = radius * edge;
    const lift = radius * (cup * edge * edge - (ring === 1 ? 0.055 : 0));
    P.push(...add(center, add(add(mul(u, Math.cos(angle) * r), mul(v, Math.sin(angle) * r)), mul(n, lift))));
    U.push(0.5 + Math.cos(angle) * r / radius * 0.47, 0.5 + Math.sin(angle) * r / radius * 0.47);
  }
  const bottom = P.length / 3;
  P.push(...add(center, mul(n, -radius * 0.06))); U.push(0.5, 0.5);
  for (let k = 0; k < rim; k++) {
    const a = 1 + k, b = 1 + (k + 1) % rim;
    I.push(0, a, b, a, a + rim, b, b, a + rim, b + rim);
    I.push(bottom, b + rim, a + rim);
  }
  const part = mesh(material, P, I, U);
  // Thin rim triangles must not pull the upper petal normals sideways and turn white flowers grey.
  part.normals.splice(0, 3, ...n);
  for (let ring = 0; ring < 2; ring++) for (let k = 0; k < rim; k++) {
    const angle = phase + k / rim * TAU, radial = add(mul(u, Math.cos(angle)), mul(v, Math.sin(angle)));
    const smooth = unit(add(mul(n, ring === 0 ? 1 : -1), mul(radial, -cup * outline[k % 6] * 1.4)));
    part.normals.splice((1 + ring * rim + k) * 3, 3, ...smooth);
  }
  part.normals.splice(bottom * 3, 3, ...mul(n, -1));
  return part;
}

export function fit(row, start) {
  const parts = allParts().slice(start);
  const lo = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k]))), hi = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (hi[k] - lo[k]));
  const origin = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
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
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2900) throw Error(`${row.short}: ${points} points exceeds the working budget of 2900`);
}
