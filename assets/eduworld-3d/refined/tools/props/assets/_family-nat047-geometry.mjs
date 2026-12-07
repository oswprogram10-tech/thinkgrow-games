// Closed, softly curved botanical pieces; no alpha planes or artificial ground geometry.
import { allParts } from '../../kit.mjs';

export const TAU = Math.PI * 2;
export const add = (a, b) => a.map((v, k) => v + b[k]);
export const mul = (a, s) => a.map(v => v * s);
export const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));

export function random(key) {
  let state = 2166136261;
  for (const ch of key) state = Math.imul(state ^ ch.charCodeAt(0), 16777619);
  return () => {
    state += 0x6D2B79F5;
    let n = Math.imul(state ^ state >>> 15, state | 1);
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
    for (const at of [a, b, c]) for (let k = 0; k < 3; k++) normals[at + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const n = unit(normals.slice(i, i + 3));
    for (let k = 0; k < 3; k++) normals[i + k] = n[k];
  }
  const part = { material, positions, indices, uvs, normals };
  bounds(part); allParts().push(part); return part;
}

function frame(normal) {
  const n = unit(normal), u = unit(cross(Math.abs(n[2]) < 0.90 ? [0, 0, 1] : [1, 0, 0], n));
  return [u, cross(n, u), n];
}

// 12 points for a fern pinna / needle, 20 for a larger curved blade.
export function leaf(material, base, angle, length, rise, width, { shape = 'lance', arch = length * 0.10, small = false, roll = 0 } = {}) {
  const radial = [Math.cos(angle), 0, Math.sin(angle)], side = [-radial[2], 0, radial[0]];
  const P = [...base], U = [0.5, 0], I = [], segments = small ? 5 : 6;
  const steps = small ? [0.27, 0.72] : [0.20, 0.53, 0.81];
  const profiles = { spoon: [0.44, 0.95, 0.93], oval: [0.80, 1, 0.78], strap: [0.81, 1, 0.86], lance: [0.65, 1, 0.59], needle: [0.95, 0.77, 0.43] };
  const profile = profiles[shape];
  for (const [j, t] of steps.entries()) for (let k = 0; k < segments; k++) {
    const a = k / segments * TAU, half = width * 0.5 * profile[small ? j * 2 : j];
    const center = add(base, add(mul(radial, t * length), [0, rise * t + arch * Math.sin(t * Math.PI), 0]));
    const lateral = Math.cos(a) * half, thick = Math.sin(a) * width * (shape === 'needle' ? 0.25 : 0.10) + lateral * roll;
    P.push(...add(center, add(mul(side, lateral), [0, thick, 0])));
    U.push(0.5 + Math.cos(a) * 0.46, t);
  }
  const end = P.length / 3;
  P.push(...add(base, add(mul(radial, length), [0, rise, 0]))); U.push(0.5, 1);
  for (let k = 0; k < segments; k++) {
    const next = (k + 1) % segments;
    I.push(0, 1 + k, 1 + next);
    for (let j = 0; j < steps.length - 1; j++) {
      const a = 1 + j * segments + k, b = 1 + j * segments + next;
      I.push(a, a + segments, b, b, a + segments, b + segments);
    }
    const last = 1 + (steps.length - 1) * segments;
    I.push(end, last + next, last + k);
  }
  return mesh(material, P, I, U);
}

export function stem(material, path, radius, endRadius = radius * 0.65) {
  const [u, v] = frame(add(path.at(-1), mul(path[0], -1))), P = [], U = [], I = [], seg = 4;
  for (let j = 0; j < path.length; j++) for (let k = 0; k < seg; k++) {
    const a = k / seg * TAU, r = radius + (endRadius - radius) * j / (path.length - 1);
    P.push(...add(path[j], add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r)))); U.push(k / seg, j / (path.length - 1));
  }
  for (let j = 0; j < path.length - 1; j++) for (let k = 0; k < seg; k++) {
    const a = j * seg + k, b = j * seg + (k + 1) % seg;
    I.push(a, b, a + seg, b, b + seg, a + seg);
  }
  const last = (path.length - 1) * seg;
  I.push(0, 2, 1, 0, 3, 2, last, last + 1, last + 2, last, last + 2, last + 3);
  return mesh(material, P, I, U);
}

// Smooth pollen / buds (14 points) and rounder, subtly lobed foliage hummocks (42).
export function bud(material, center, radius, height = radius, normal = [0, 1, 0], { cushion = false, aspect = 1 } = {}) {
  const [u, v, n] = frame(normal), P = [...add(center, mul(n, height))], U = [0.5, 0.5], I = [];
  const seg = cushion ? 10 : 6, levels = cushion ? [0.84, 0.45, -0.45, -0.84] : [0.42, -0.42];
  for (const level of levels) for (let k = 0; k < seg; k++) {
    const a = k / seg * TAU, r = Math.sqrt(1 - level * level) * radius * (cushion ? 0.97 + 0.06 * Math.sin(a * 3 + 0.4) : 1);
    P.push(...add(center, add(add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r * aspect)), mul(n, level * height))));
    U.push(0.5 + Math.cos(a) * 0.47, 0.5 + Math.sin(a) * 0.47);
  }
  const bottom = P.length / 3;
  P.push(...add(center, mul(n, -height))); U.push(0.5, 0.5);
  for (let k = 0; k < seg; k++) {
    const next = (k + 1) % seg;
    I.push(0, 1 + k, 1 + next);
    for (let j = 0; j < levels.length - 1; j++) {
      const a = 1 + j * seg + k, b = 1 + j * seg + next;
      I.push(a, a + seg, b, b, a + seg, b + seg);
    }
    const last = 1 + (levels.length - 1) * seg;
    I.push(bottom, last + next, last + k);
  }
  return mesh(material, P, I, U);
}

function corolla(material, center, normal, outline, radius, cup = 0.13) {
  const [u, v, n] = frame(normal), P = [...add(center, mul(n, -radius * 0.04))], U = [0.5, 0.5], I = [], count = outline.length;
  for (const underside of [false, true]) for (const [x, y] of outline) {
    const r = Math.hypot(x, y), lift = radius * (cup * r - (underside ? 0.055 : 0));
    P.push(...add(center, add(add(mul(u, radius * x), mul(v, radius * y)), mul(n, lift))));
    U.push(0.5 + x * 0.45, 0.5 + y * 0.45);
  }
  const bottom = P.length / 3;
  P.push(...add(center, mul(n, -radius * 0.095))); U.push(0.5, 0.5);
  for (let k = 0; k < count; k++) {
    const a = 1 + k, b = 1 + (k + 1) % count;
    I.push(0, a, b, a, a + count, b, b, a + count, b + count, bottom, b + count, a + count);
  }
  return mesh(material, P, I, U);
}

export function flower(material, center, normal, radius, petals = 5, { star = false, daisy = false, phase = 0, cup = 0.13, lip = false } = {}) {
  const outline = lip ? [
    [0, -0.26], [-0.18, -0.70], [-0.55, -0.76], [-0.75, -0.53], [-0.67, -0.16], [-0.35, 0.02],
    [-0.72, 0.16], [-1, 0.36], [-0.96, 0.65], [-0.70, 0.82], [-0.40, 0.63], [-0.28, 0.95],
    [0, 1.06], [0.28, 0.95], [0.40, 0.63], [0.70, 0.82], [0.96, 0.65], [1, 0.36],
    [0.72, 0.16], [0.35, 0.02], [0.67, -0.16], [0.75, -0.53], [0.55, -0.76], [0.18, -0.70]
  ].reverse() : Array.from({ length: petals * 4 }, (_, k) => {
    const a = phase + k / (petals * 4) * TAU, p = k % 4;
    const r = p === 0 ? (daisy ? 0.22 : star ? 0.23 : 0.42) : p === 2 ? 1 : star ? 0.73 : 0.88;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  return corolla(material, center, normal, outline, radius, cup);
}

// Broad kidney leaves have a petiole notch, a softly domed top, and a closed green back.
export function kidney(material, base, angle, length, width, rise) {
  const outline = [[0, 0.18], [0.25, 0], [0.63, 0.03], [0.94, 0.27], [1, 0.60], [0.78, 0.89], [0.38, 1], [0, 1.03], [-0.38, 1], [-0.78, 0.89], [-1, 0.60], [-0.94, 0.27], [-0.63, 0.03], [-0.25, 0]];
  const radial = [Math.cos(angle), 0, Math.sin(angle)], side = [-radial[2], 0, radial[0]], P = [], U = [], I = [], count = outline.length;
  const place = (x, t, y) => add(base, add(add(mul(radial, length * t), mul(side, width * x / 2)), [0, rise * t + y, 0]));
  P.push(...place(0, 0.56, width * 0.14)); U.push(0.5, 0.56);
  for (const bottom of [false, true]) for (const [x, t] of outline) {
    P.push(...place(x, t, bottom ? -width * 0.025 : 0)); U.push(0.5 + x * 0.46, t * 0.92);
  }
  const bottom = P.length / 3;
  P.push(...place(0, 0.56, -width * 0.065)); U.push(0.5, 0.56);
  for (let k = 0; k < count; k++) {
    const a = 1 + k, b = 1 + (k + 1) % count;
    I.push(0, a, b, a, a + count, b, b, a + count, b + count, bottom, b + count, a + count);
  }
  return mesh(material, P, I, U);
}

export function fit(row, start) {
  const parts = allParts().slice(start);
  const lo = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k]))), hi = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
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
  if (points > 3000) throw Error(`${row.short}: ${points} points exceeds 3000`);
}
