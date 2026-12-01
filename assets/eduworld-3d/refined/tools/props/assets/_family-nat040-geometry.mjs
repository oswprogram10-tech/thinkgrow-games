// Small, closed meshes for bulb plants. No alpha cards, duplicate back faces,
// ground meshes, or high-segment stock primitives.
import { allParts } from '../../kit.mjs';

export const TAU = Math.PI * 2;
export const add = (a, b) => a.map((v, k) => v + b[k]);
export const sub = (a, b) => a.map((v, k) => v - b[k]);
export const mul = (a, s) => a.map(v => v * s);
export const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);

export function seeded(text) {
  let state = 2166136261;
  for (const c of text) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ state >>> 15, state | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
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

export function mesh(material, vertices, indices, uvs) {
  let volume = 0;
  for (let i = 0; i < indices.length; i += 3) volume += dot(vertices[indices[i]], cross(vertices[indices[i + 1]], vertices[indices[i + 2]]));
  if (volume < 0) for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  const positions = vertices.flat(), normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3), n = cross(sub(vertices[b], vertices[a]), sub(vertices[c], vertices[a]));
    for (const j of [a, b, c]) for (let k = 0; k < 3; k++) normals[j * 3 + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const n = unit(normals.slice(i, i + 3));
    for (let k = 0; k < 3; k++) normals[i + k] = n[k];
  }
  const part = { material, positions, normals, indices, uvs, box: bounds(positions) };
  allParts().push(part);
  return part;
}

export function frame(normal) {
  const n = unit(normal), x = unit(cross(Math.abs(n[1]) < .93 ? [0, 1, 0] : [0, 0, 1], n));
  return { n, x, z: cross(x, n) };
}

export function oval(material, c, radii, sides = 7, latitudes = 3, normal = [0, 1, 0]) {
  const { n, x, z } = frame(normal), vertices = [add(c, mul(n, -radii[1]))], uv = [.5, 0], indices = [];
  for (let j = 1; j < latitudes; j++) for (let i = 0; i < sides; i++) {
    const t = Math.PI * j / latitudes, a = TAU * i / sides;
    vertices.push(add(c, add(mul(n, -Math.cos(t) * radii[1]), add(mul(x, Math.sin(t) * Math.cos(a) * radii[0]), mul(z, Math.sin(t) * Math.sin(a) * radii[2])))));
    uv.push(i / sides, j / latitudes);
  }
  const top = vertices.length, last = 1 + (latitudes - 2) * sides;
  vertices.push(add(c, mul(n, radii[1]))); uv.push(.5, 1);
  for (let i = 0; i < sides; i++) {
    const q = (i + 1) % sides;
    indices.push(0, 1 + q, 1 + i, last + i, last + q, top);
    for (let j = 0; j < latitudes - 2; j++) {
      const a = 1 + j * sides + i, b = 1 + j * sides + q;
      indices.push(a, b, b + sides, a, b + sides, a + sides);
    }
  }
  return mesh(material, vertices, indices, uv);
}

export function stem(path, radius = .009, material = 0, sides = 5) {
  const vertices = [], uv = [], indices = [];
  for (let j = 0; j < path.length; j++) {
    const direction = sub(path[Math.min(path.length - 1, j + 1)], path[Math.max(0, j - 1)]), { x, z } = frame(direction);
    const r = radius * (1 - .25 * j / (path.length - 1));
    for (let i = 0; i < sides; i++) {
      const a = TAU * i / sides;
      vertices.push(add(path[j], add(mul(x, Math.cos(a) * r), mul(z, Math.sin(a) * r)))); uv.push(i / sides, j / (path.length - 1));
    }
  }
  const base = vertices.length, last = (path.length - 1) * sides;
  vertices.push(path[0], path[path.length - 1]); uv.push(.5, 0, .5, 1);
  for (let i = 0; i < sides; i++) {
    const q = (i + 1) % sides;
    indices.push(base, q, i, base + 1, last + i, last + q);
    for (let j = 0; j < path.length - 1; j++) {
      const a = j * sides + i, b = j * sides + q;
      indices.push(a, b, b + sides, a, b + sides, a + sides);
    }
  }
  return mesh(material, vertices, indices, uv);
}

// Eighteen points give a leaf its curved midrib, two cupped edges, and a
// substantial underside. Its texture follows the leaf, including on its edges.
export function blade(material, a, b, width, { arch = .15, kind = 'strap', normal = [0, 1, 0] } = {}) {
  const d = sub(b, a), length = Math.hypot(...d), side = unit(cross(normal, d)), n = unit(cross(d, side));
  const vertices = [a], uv = [.5, 0], indices = [], stations = [.15, .38, .65, .87];
  for (const t of stations) {
    const c = add(mix(a, b, t), mul(n, Math.sin(t * Math.PI) * length * arch));
    const shape = kind === 'grass' ? Math.sin(Math.PI * t) ** .36 : kind === 'lance' ? Math.sin(Math.PI * t) ** 1.2 : Math.sin(Math.PI * t) ** .72;
    const half = width * .5 * shape, ridge = width * .10 * Math.sin(Math.PI * t);
    vertices.push(add(c, mul(side, -half)), add(c, mul(n, ridge)), add(c, mul(side, half)), add(c, mul(n, -ridge * .65)));
    uv.push(0, t, .5, t, 1, t, .5, t);
  }
  const tip = vertices.length; vertices.push(b); uv.push(.5, 1);
  for (let k = 0; k < 4; k++) {
    const q = (k + 1) % 4;
    indices.push(0, 1 + k, 1 + q, tip, 13 + q, 13 + k);
    for (let j = 0; j < stations.length - 1; j++) {
      const a = 1 + j * 4 + k, b = 1 + j * 4 + q;
      indices.push(a, a + 4, b + 4, a, b + 4, b);
    }
  }
  return mesh(material, vertices, indices, uv);
}

// A soft tepal with a rounded outline, real thickness, and a cupped face.
export function petal(material, a, b, width, { normal = [0, 1, 0], arch = .07, pointed = false } = {}) {
  const d = sub(b, a), length = Math.hypot(...d), side = unit(cross(normal, d)), n = unit(cross(d, side));
  const place = (x, t, lift = 0) => add(mix(a, b, t), add(mul(side, x * width * .5), mul(n, Math.sin(t * Math.PI) * length * arch + lift)));
  const vertices = [place(0, .51, width * .065)], uv = [.5, .51], indices = [], count = 16;
  for (let i = 0; i < count; i++) {
    const angle = TAU * i / count, t = .5 - .5 * Math.cos(angle);
    let x = Math.sin(angle) * (.62 + .38 * t);
    if (pointed) x = Math.sign(x) * Math.abs(x) ** 1.5;
    vertices.push(place(x, t)); uv.push(.5 + .48 * x, t);
  }
  vertices.push(place(0, .51, -width * .04)); uv.push(.5, .51);
  for (let i = 0; i < count; i++) indices.push(0, 1 + i, 1 + (i + 1) % count, count + 1, 1 + (i + 1) % count, 1 + i);
  return mesh(material, vertices, indices, uv);
}

// Compact six-lobed floret/eye, with a convex front and closed reverse.
export function starlet(material, c, radius, normal, lobes = 6, notch = .40, phase = 0) {
  const { n, x, z } = frame(normal), vertices = [add(c, mul(n, radius * .13))], uv = [.5, .5], indices = [];
  for (let i = 0; i < lobes * 2; i++) {
    const a = phase + TAU * i / (lobes * 2), r = radius * (i % 2 ? notch : 1);
    vertices.push(add(c, add(mul(x, Math.cos(a) * r), mul(z, Math.sin(a) * r)))); uv.push(.5 + Math.cos(a) * r / radius * .48, .5 + Math.sin(a) * r / radius * .48);
  }
  const back = vertices.length; vertices.push(add(c, mul(n, -radius * .06))); uv.push(.5, .5);
  for (let i = 0; i < lobes * 2; i++) {
    const a = 1 + i, b = 1 + (i + 1) % (lobes * 2);
    indices.push(0, a, b, back, b, a);
  }
  return mesh(material, vertices, indices, uv);
}

// Bell mouth is recessed and opaque, rather than an alpha hole. The corolla
// and its dark throat are separate materials on one watertight surface each.
export function bell(material, inside, attach, normal, radius, length, { sides = 6, flare = .18, small = false } = {}) {
  const { n, x, z } = frame(normal), vertices = [], uv = [], indices = [];
  const profile = small ? [[0, .35], [.50, 1], [1, .91]] : [[0, .24], [.25, .80], [.72, 1], [1, .95]];
  for (let j = 0; j < profile.length; j++) for (let i = 0; i < sides; i++) {
    const [t, r] = profile[j], a = TAU * i / sides;
    const lobe = j === profile.length - 1 ? flare * Math.cos(a * 3) : 0;
    vertices.push(add(attach, add(mul(n, length * (t + lobe * .10)), add(mul(x, Math.cos(a) * radius * r), mul(z, Math.sin(a) * radius * r)))));
    uv.push(i / sides, t);
  }
  const top = vertices.length; vertices.push(attach); uv.push(.5, 0);
  const bottom = vertices.length; vertices.push(add(attach, mul(n, length * .92))); uv.push(.5, 1);
  for (let i = 0; i < sides; i++) {
    const q = (i + 1) % sides, last = (profile.length - 1) * sides;
    indices.push(top, q, i, bottom, last + i, last + q);
    for (let j = 0; j < profile.length - 1; j++) {
      const a = j * sides + i, b = j * sides + q;
      indices.push(a, b, b + sides, a, b + sides, a + sides);
    }
  }
  mesh(material, vertices, indices, uv);
  if (inside !== undefined) starlet(inside, add(attach, mul(n, length * .947)), radius * .68, n, 5, .85);
}

export function stretch(parts, centre, scale) {
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = centre[k] + (part.positions[i + k] - centre[k]) * scale[k];
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    part.box = bounds(part.positions);
  }
}

export function fitToCatalog(parts, row) {
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - origin[k]) * scale[k];
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    part.box = bounds(part.positions);
  }
}
