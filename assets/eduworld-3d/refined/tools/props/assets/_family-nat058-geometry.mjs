// Closed, low point botanical meshes. Silhouettes belong to geometry, never alpha cards.
import { allParts } from '../../kit.mjs';

export const TAU = Math.PI * 2;
export const add = (a, b) => a.map((v, k) => v + b[k]);
export const sub = (a, b) => a.map((v, k) => v - b[k]);
export const mul = (a, s) => a.map(v => v * s);
export const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));

export function random(seed) {
  let state = 2166136261;
  for (const c of seed) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ state >>> 15, state | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}
function mesh(material, positions, uvs, indices, normals) {
  if (!normals) {
    normals = positions.map(() => 0);
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = indices.slice(i, i + 3).map(v => v * 3);
      const normal = cross(sub(positions.slice(b, b + 3), positions.slice(a, a + 3)), sub(positions.slice(c, c + 3), positions.slice(a, a + 3)));
      for (const j of [a, b, c]) for (let k = 0; k < 3; k++) normals[j + k] += normal[k];
    }
    for (let i = 0; i < normals.length; i += 3) {
      const normal = unit(normals.slice(i, i + 3));
      for (let k = 0; k < 3; k++) normals[i + k] = normal[k];
    }
  }
  const part = { material, positions, uvs, indices, normals, box: bounds(positions) };
  allParts().push(part);
  return part;
}
export const uv = (tile, u, v) => [(tile % 2 + .04 + .92 * u) / 2, (Math.floor(tile / 2) + .04 + .92 * v) / 2];

function frame(axis) {
  const normal = unit(axis), right = unit(cross(Math.abs(normal[1]) > .95 ? [0, 0, 1] : [0, 1, 0], normal));
  return { normal, right, up: cross(normal, right) };
}
export function pathPoint(points, t) {
  const f = Math.max(0, Math.min(.999999, t)) * (points.length - 1), i = Math.floor(f);
  return mix(points[i], points[i + 1], f - i);
}

// Continuous tapered canes have shared rings and soft normals, with a six-sided cross section.
export function cane(points, radius, material = 2, tipRatio = .28) {
  const P = [], N = [], U = [], I = [], sides = 6;
  for (let j = 0; j < points.length; j++) {
    const tangent = sub(points[Math.min(j + 1, points.length - 1)], points[Math.max(0, j - 1)]);
    const { right, up } = frame(tangent), r = radius * (1 - (1 - tipRatio) * j / (points.length - 1));
    for (let i = 0; i < sides; i++) {
      const a = i / sides * TAU, n = add(mul(right, Math.cos(a)), mul(up, Math.sin(a)));
      P.push(...add(points[j], mul(n, r))); N.push(...n); U.push(...uv(2, i / sides, j / (points.length - 1)));
    }
  }
  for (let j = 0; j < points.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + (i + 1) % sides;
    I.push(a, b, b + sides, a, b + sides, a + sides);
  }
  for (let i = 1; i < sides - 1; i++) {
    I.push(0, i + 1, i);
    const j = (points.length - 1) * sides;
    I.push(j, j + i, j + i + 1);
  }
  return mesh(material, P, U, I, N);
}

// A cupped, solid leaf with a rolled edge and a separate softly shaded underside.
export function leaf(base, length, width, yaw, tilt, shape = 'oval', material = 0) {
  const forward = [Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const normal = unit(cross(forward, right));
  const outline = [], count = shape === 'heart' ? 12 : shape === 'lobed' ? 14 : 10;
  for (let i = 0; i < count; i++) {
    const a = i / count * TAU;
    let x = Math.sin(a) * width / 2, t = (1 + Math.cos(a)) / 2;
    if (shape === 'heart') {
      x = Math.pow(Math.sin(a), 3) * width / 2;
      t = (5 - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))) / 22;
    } else if (shape === 'lobed') {
      const r = .76 + .24 * Math.cos(a * 3);
      x *= r; t = (1 + Math.cos(a) * r) / 2;
    } else if (shape === 'lance') x *= .70 + .30 * Math.sin(a / 2);
    else if (shape === 'toothed') x *= i % 2 ? .91 : 1.04;
    outline.push([x, t]);
  }
  // The heart formula runs in the opposite direction around its basal notch.
  if (shape === 'heart') outline.reverse();
  const P = [], N = [], U = [], I = [];
  const at = (x, t, bulge) => add(base, add(mul(forward, t * length), add(mul(right, x), mul(normal, bulge))));
  for (const sign of [1, -1]) {
    P.push(...at(0, .50, width * (sign > 0 ? .16 : -.065)));
    N.push(...mul(normal, sign)); U.push(...uv(shape === 'lobed' || shape === 'heart' ? 1 : 0, .5, .5));
    for (const [x, t] of outline) {
      const curl = length * .045 * t * t;
      P.push(...at(x, t, curl + sign * .0018));
      N.push(...unit(add(mul(normal, sign * .88), add(mul(right, x / width * .75), mul(forward, (t - .5) * .28)))));
      U.push(...uv(shape === 'lobed' || shape === 'heart' ? 1 : 0, .5 + x / width, t));
    }
  }
  const bottom = count + 1;
  for (let i = 0; i < count; i++) {
    const a = 1 + i, b = 1 + (i + 1) % count;
    I.push(0, a, b, bottom, bottom + b, bottom + a, a, bottom + a, bottom + b, a, bottom + b, b);
  }
  return mesh(material, P, U, I, N);
}

// A compact flower has an actual lobed outline, recessed centre and closed back.
export function blossom(c, axis, radius, lobes = 5, material = 3, rotation = 0, roundness = .52) {
  const { normal, right, up } = frame(axis), steps = radius >= .055 ? 5 : 3, n = lobes * steps;
  const P = [...add(c, mul(normal, -radius * .13)), ...add(c, mul(normal, -radius * .31))];
  const N = [...normal, ...mul(normal, -1)], U = [...uv(3, .5, .5), ...uv(3, .5, .5)], I = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rotation;
    const r = radius * (steps === 5 ? [roundness, .86, 1, 1, .86][i % steps] : i % steps === 0 ? roundness : 1);
    const radial = add(mul(right, Math.cos(a)), mul(up, Math.sin(a)));
    P.push(...add(c, add(mul(radial, r), mul(normal, radius * (i % steps === 0 ? -.05 : .12)))));
    N.push(...unit(add(normal, mul(radial, .32))));
    U.push(...uv(3, .5 + Math.cos(a) * r / radius * .46, .5 + Math.sin(a) * r / radius * .46));
  }
  for (let i = 0; i < n; i++) { const a = 2 + i, b = 2 + (i + 1) % n; I.push(0, a, b, 1, b, a); }
  return mesh(material, P, U, I, N);
}

export function puff(c, radii, material, segments = 7) {
  const P = [c[0], c[1] + radii[1], c[2]], N = [0, 1, 0], U = [...uv(3, .5, 1)], I = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < segments; i++) {
    const a = i / segments * TAU, t = (j + 1) / 4 * Math.PI, r = Math.sin(t), y = Math.cos(t);
    P.push(...add(c, [radii[0] * Math.cos(a) * r, radii[1] * y, radii[2] * Math.sin(a) * r]));
    N.push(...unit([Math.cos(a) * r / radii[0], y / radii[1], Math.sin(a) * r / radii[2]]));
    U.push(...uv(3, .5 + Math.cos(a) * .43, .5 + Math.sin(a) * .43));
  }
  const bottom = P.length / 3;
  P.push(c[0], c[1] - radii[1], c[2]); N.push(0, -1, 0); U.push(...uv(3, .5, 0));
  for (let i = 0; i < segments; i++) {
    const k = (i + 1) % segments;
    I.push(0, 1 + k, 1 + i, bottom, 1 + 2 * segments + i, 1 + 2 * segments + k);
    for (let j = 0; j < 2; j++) {
      const a = 1 + j * segments + i, b = 1 + j * segments + k;
      I.push(a, b, b + segments, a, b + segments, a + segments);
    }
  }
  return mesh(material, P, U, I, N);
}

// Pink weigela trumpets: a tapered tube, five softly scalloped lobes, opaque deep throat.
export function trumpet(base, axis, radius, length, material = 3) {
  const { normal, right, up } = frame(axis);
  const P = [...base], U = [...uv(3, .5, .12)], I = [], rings = [];
  // Spend the same thirty ring points mostly on the visible five-lobed rim.
  for (let j = 0; j < 3; j++) {
    const sides = [5, 10, 15][j], ring = [];
    for (let i = 0; i < sides; i++) {
      const a = i / sides * TAU, r = radius * [.23, .53, i % 3 === 0 ? .77 : 1][j];
      const distance = length * [.10, .57, 1][j] + (j === 2 ? Math.sin(a) * radius * .12 : 0);
      ring.push(P.length / 3);
      P.push(...add(base, add(mul(normal, distance), add(mul(right, r * Math.cos(a)), mul(up, r * Math.sin(a))))));
      U.push(...uv(3, .5 + Math.cos(a) * [.08, .20, .45][j], .5 + Math.sin(a) * [.08, .20, .45][j]));
    }
    rings.push(ring);
  }
  const throat = P.length / 3;
  P.push(...add(base, mul(normal, length * .62))); U.push(...uv(3, .5, .5));
  for (let j = 0; j < rings.length - 1; j++) {
    const a = rings[j], b = rings[j + 1];
    let ai = 0, bi = 0;
    while (ai < a.length || bi < b.length) {
      if (bi === b.length || (ai < a.length && (ai + 1) / a.length <= (bi + 1) / b.length)) {
        I.push(a[ai % a.length], a[(ai + 1) % a.length], b[bi % b.length]); ai++;
      } else {
        I.push(a[ai % a.length], b[(bi + 1) % b.length], b[bi % b.length]); bi++;
      }
    }
  }
  const bottom = rings[0], rim = rings[2];
  for (let i = 0; i < bottom.length; i++) I.push(0, bottom[(i + 1) % bottom.length], bottom[i]);
  for (let i = 0; i < rim.length; i++) I.push(throat, rim[i], rim[(i + 1) % rim.length]);
  return mesh(material, P, U, I);
}

export function fit(row, first) {
  const parts = allParts().slice(first), b = bounds(parts.flatMap(p => p.positions));
  const size = [row.w, row.h, row.d], scale = size.map((v, k) => v / (b.max[k] - b.min[k]));
  const center = [(b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2];
  let points = 0;
  for (const p of parts) {
    points += p.positions.length / 3;
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) { p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k]; p.normals[i + k] = n[k]; }
    }
    p.box = bounds(p.positions);
  }
  if (points > 4000) throw Error(`nat058 exceeds 4000 points: ${row.short} = ${points}`);
}
