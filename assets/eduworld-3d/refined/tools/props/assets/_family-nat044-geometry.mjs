// Closed, rounded botanical meshes. Leaf and flower silhouettes are geometry,
// so they remain visible with the game's opaque-only material loader.
import { allParts } from '../../kit.mjs';

export const TAU = Math.PI * 2;
export const add = (a, b) => a.map((v, k) => v + b[k]);
export const sub = (a, b) => a.map((v, k) => v - b[k]);
export const mul = (a, t) => a.map(v => v * t);
export const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a.reduce((n, v, k) => n + v * b[k], 0);
export const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));

export function seeded(text) {
  let seed = 2166136261;
  for (const c of text) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return () => {
    seed += 0x6d2b79f5;
    let t = Math.imul(seed ^ seed >>> 15, seed | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function mesh(material, vertices, indices, uvs) {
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
  const n = unit(normal), x = unit(cross(Math.abs(n[1]) < .92 ? [0, 1, 0] : [0, 0, 1], n));
  return { n, x, z: cross(x, n) };
}

export function stem(material, path, radius = .008, sides = 4) {
  const vertices = [], uv = [], indices = [];
  for (let j = 0; j < path.length; j++) {
    const direction = sub(path[Math.min(path.length - 1, j + 1)], path[Math.max(0, j - 1)]), { x, z } = frame(direction);
    for (let i = 0; i < sides; i++) {
      const a = TAU * i / sides, r = radius * (1 - .26 * j / (path.length - 1));
      vertices.push(add(path[j], add(mul(x, Math.cos(a) * r), mul(z, Math.sin(a) * r)))); uv.push(i / sides, j / (path.length - 1));
    }
  }
  const bottom = vertices.length, top = bottom + 1, last = (path.length - 1) * sides;
  vertices.push(path[0], path[path.length - 1]); uv.push(.5, 0, .5, 1);
  for (let i = 0; i < sides; i++) {
    const q = (i + 1) % sides;
    indices.push(bottom, q, i, top, last + i, last + q);
    for (let j = 0; j < path.length - 1; j++) {
      const a = j * sides + i, b = j * sides + q;
      indices.push(a, b, b + sides, a, b + sides, a + sides);
    }
  }
  return mesh(material, vertices, indices, uv);
}

// 10 or 14 points: an arched midrib, soft folded edges and a solid underside.
export function leaf(material, base, angle, length, width, rise, { kind = 'oval', thickness = .13, arch = .12, small = false } = {}) {
  const dir = [Math.cos(angle), 0, Math.sin(angle)], side = [-dir[2], 0, dir[0]];
  const stations = small ? [.30, .70] : [.20, .52, .82], vertices = [base], uv = [.5, 0], indices = [];
  for (const t of stations) {
    const c = add(base, add(mul(dir, length * t), [0, rise * t + length * arch * Math.sin(Math.PI * t), 0]));
    const profile = kind === 'spoon' ? Math.sin(Math.PI * t) ** .6 * (.35 + t) : kind === 'lance' ? Math.sin(Math.PI * t) ** 1.2 : kind === 'grass' ? Math.sin(Math.PI * t) ** .38 : Math.sin(Math.PI * t) ** .57;
    const half = width * .5 * profile, ridge = width * thickness * Math.sin(Math.PI * t);
    vertices.push(add(c, mul(side, -half)), add(c, [0, ridge, 0]), add(c, mul(side, half)), add(c, [0, -ridge * .8, 0]));
    uv.push(0, t, .5, t, 1, t, .5, t);
  }
  const tip = vertices.length, last = 1 + (stations.length - 1) * 4;
  vertices.push(add(base, add(mul(dir, length), [0, rise, 0]))); uv.push(.5, 1);
  for (let i = 0; i < 4; i++) {
    const q = (i + 1) % 4;
    indices.push(0, 1 + i, 1 + q, tip, last + q, last + i);
    for (let j = 0; j < stations.length - 1; j++) {
      const a = 1 + j * 4 + i, b = 1 + j * 4 + q;
      indices.push(a, a + 4, b + 4, a, b + 4, b);
    }
  }
  return mesh(material, vertices, indices, uv);
}

export function oval(material, c, radii, { sides = 6, rings = 3, normal = [0, 1, 0] } = {}) {
  const { n, x, z } = frame(normal), vertices = [add(c, mul(n, -radii[1]))], uv = [.5, 0], indices = [];
  for (let j = 1; j < rings; j++) for (let i = 0; i < sides; i++) {
    const t = Math.PI * j / rings, a = TAU * i / sides;
    vertices.push(add(c, add(mul(n, -Math.cos(t) * radii[1]), add(mul(x, Math.cos(a) * Math.sin(t) * radii[0]), mul(z, Math.sin(a) * Math.sin(t) * radii[2])))));
    uv.push(i / sides, j / rings);
  }
  const top = vertices.length, last = 1 + (rings - 2) * sides;
  vertices.push(add(c, mul(n, radii[1]))); uv.push(.5, 1);
  for (let i = 0; i < sides; i++) {
    const q = (i + 1) % sides;
    indices.push(0, 1 + q, 1 + i, top, last + i, last + q);
    for (let j = 0; j < rings - 2; j++) {
      const a = 1 + j * sides + i, b = 1 + j * sides + q;
      indices.push(a, b, b + sides, a, b + sides, a + sides);
    }
  }
  return mesh(material, vertices, indices, uv);
}

// A single closed, gently cupped corolla. Outlines distinguish notched phlox,
// fringed pinks, unequal-petalled iberis, tiny thyme florets and sedum stars.
export function flower(material, c, radius, normal = [0, 1, 0], { kind = 'round', petals = 5, phase = 0, tiny = false } = {}) {
  const { n, x, z } = frame(normal), samples = tiny ? 2 : kind === 'fringe' ? 10 : kind === 'notch' ? 8 : kind === 'star' ? 4 : kind === 'iberis' ? 5 : 6;
  const vertices = [add(c, mul(n, radius * .14))], uv = [.5, .5], indices = [];
  for (let p = 0; p < petals; p++) for (let j = 0; j < samples; j++) {
    const t = j / samples, angle = phase + TAU * (p + t) / petals;
    let r = kind === 'star' ? .38 + .62 * Math.sin(t * Math.PI) ** 1.3 : .28 + .72 * Math.sin(t * Math.PI) ** .48;
    if (kind === 'notch' && j === samples / 2) r *= .89;
    if (kind === 'fringe' && j > 1 && j < samples - 1) r *= j % 2 ? .89 : 1;
    if (kind === 'iberis') r *= p < 2 ? 1.15 : .77;
    if (tiny) r = j ? 1 : .42;
    const radial = add(mul(x, Math.cos(angle)), mul(z, Math.sin(angle)));
    vertices.push(add(c, add(mul(radial, radius * r), mul(n, radius * (.04 + .13 * r * r)))));
    uv.push(.5 + Math.cos(angle) * r * .40, .5 + Math.sin(angle) * r * .40);
  }
  const count = samples * petals, back = vertices.length;
  vertices.push(add(c, mul(n, -radius * .10))); uv.push(.5, .5);
  for (let i = 0; i < count; i++) indices.push(0, 1 + i, 1 + (i + 1) % count, back, 1 + (i + 1) % count, 1 + i);
  const part = mesh(material, vertices, indices, uv);
  // Delicate corollas share the silhouette vertices with their closed reverse.
  // Bias their normals to the petal face so the rim keeps its flower pigment.
  for (let i = 0; i < back; i++) {
    const q = part.normals.slice(i * 3, i * 3 + 3), soft = unit(add(mul(q, .22), mul(n, .88)));
    for (let k = 0; k < 3; k++) part.normals[i * 3 + k] = soft[k];
  }
  return part;
}

export function fit(parts, row) {
  const lo = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const hi = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (hi[k] - lo[k]));
  const origin = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(p.positions);
  }
}

export function stretchY(parts, centre, amount) {
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      p.positions[i + 1] = centre + (p.positions[i + 1] - centre) * amount;
      const n = unit([p.normals[i], p.normals[i + 1] / amount, p.normals[i + 2]]);
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(p.positions);
  }
}
