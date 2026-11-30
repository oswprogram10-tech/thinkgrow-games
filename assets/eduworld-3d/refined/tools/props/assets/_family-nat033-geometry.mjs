// Small opaque botanical meshes. Every leaf is a closed, softly folded solid.
import { allParts } from '../../kit.mjs';

export const add = (a, b) => a.map((x, k) => x + b[k]);
export const sub = (a, b) => a.map((x, k) => x - b[k]);
export const mul = (a, s) => a.map(x => x * s);
export const mix = (a, b, t) => a.map((x, k) => x + (b[k] - x) * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const TAU = Math.PI * 2;

export function frame(normal) {
  const n = unit(normal), u = unit(cross(Math.abs(n[1]) > .94 ? [1, 0, 0] : [0, 1, 0], n));
  return { n, u, v: cross(n, u) };
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function mesh(material, positions, uvs, indices, normals) {
  if (!normals) {
    normals = Array(positions.length).fill(0);
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = indices.slice(i, i + 3).map(x => x * 3);
      const n = cross(sub(positions.slice(b, b + 3), positions.slice(a, a + 3)), sub(positions.slice(c, c + 3), positions.slice(a, a + 3)));
      for (const j of [a, b, c]) for (let k = 0; k < 3; k++) normals[j + k] += n[k];
    }
    for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part); return part;
}

export function tube(material, path, radii, segments = 5) {
  const positions = [], uvs = [], indices = [], normals = [];
  const { u, v } = frame(sub(path.at(-1), path[0]));
  path.forEach((c, j) => {
    for (let s = 0; s < segments; s++) {
      const a = TAU * s / segments, radial = add(mul(u, Math.cos(a)), mul(v, Math.sin(a)));
      positions.push(...add(c, mul(radial, radii[j]))); normals.push(...radial); uvs.push(s / segments, j / (path.length - 1));
    }
  });
  for (let j = 0; j < path.length - 1; j++) for (let s = 0; s < segments; s++) {
    const a = j * segments + s, b = j * segments + (s + 1) % segments, c = b + segments, d = a + segments;
    indices.push(a, b, c, a, c, d);
  }
  for (const [j, sign] of [[0, -1], [path.length - 1, 1]]) {
    const centre = positions.length / 3; positions.push(...path[j]); uvs.push(.5, .5);
    normals.push(...mul(unit(sub(path.at(-1), path[0])), sign));
    for (let s = 0; s < segments; s++) {
      const a = j * segments + s, b = j * segments + (s + 1) % segments;
      indices.push(...(sign < 0 ? [centre, b, a] : [centre, a, b]));
    }
  }
  return mesh(material, positions, uvs, indices, normals);
}

export function leaf(material, start, end, width, { shape = 'lance', normal = [0, 1, 0], arch = .035, thickness = .009 } = {}) {
  const direction = unit(sub(end, start));
  let side = unit(cross(direction, normal));
  if (Math.hypot(...side) < .5) side = frame(direction).u;
  const up = unit(cross(side, direction));
  const ts = shape === 'lobed' ? [.16, .33, .50, .67, .84] : shape === 'petal' ? [.20, .56, .91] : [.23, .53, .80];
  const positions = [...start], uvs = [.5, 0], indices = [];
  for (const t of ts) {
    let profile = Math.pow(Math.sin(Math.PI * t), shape === 'round' ? .53 : shape === 'petal' ? .38 : .9);
    if (shape === 'heart') profile *= 1.21 - t * .6;
    if (shape === 'lobed') profile *= [0, 2, 4].includes(ts.indexOf(t)) ? 1.10 : .57;
    if (shape === 'serrate') profile *= t < .4 ? .88 : t > .7 ? .8 : 1.08;
    const c = add(mix(start, end, t), mul(up, Math.sin(t * Math.PI) * arch));
    const w = width * profile / 2, thick = thickness * Math.sin(Math.PI * t);
    for (const [s, h, u] of [[-1, 0, 0], [0, thick, .5], [1, 0, 1], [0, -thick * .45, .5]]) {
      positions.push(...add(c, add(mul(side, w * s), mul(up, h)))); uvs.push(u, t);
    }
  }
  const tip = positions.length / 3; positions.push(...end); uvs.push(.5, 1);
  for (let k = 0; k < 4; k++) indices.push(0, 1 + k, 1 + (k + 1) % 4);
  for (let j = 0; j < ts.length - 1; j++) for (let k = 0; k < 4; k++) {
    const a = 1 + j * 4 + k, b = 1 + j * 4 + (k + 1) % 4, c = b + 4, d = a + 4;
    indices.push(a, d, c, a, c, b);
  }
  const last = 1 + (ts.length - 1) * 4;
  for (let k = 0; k < 4; k++) indices.push(last + k, tip, last + (k + 1) % 4);
  for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  return mesh(material, positions, uvs, indices);
}

export function ellipsoid(material, centre, radii, segments = 8, rings = 4, normal = [0, 1, 0]) {
  const { n, u, v } = frame(normal), positions = [], uvs = [], indices = [], normals = [];
  function point(x, y, z) {
    positions.push(...add(centre, add(mul(u, x * radii[0]), add(mul(n, y * radii[1]), mul(v, z * radii[2])))));
    normals.push(...unit(add(mul(u, x / radii[0]), add(mul(n, y / radii[1]), mul(v, z / radii[2])))));
  }
  point(0, -1, 0); uvs.push(.5, 0);
  for (let j = 1; j < rings; j++) for (let s = 0; s < segments; s++) {
    const a = TAU * s / segments, p = Math.PI * j / rings;
    point(Math.sin(p) * Math.cos(a), -Math.cos(p), Math.sin(p) * Math.sin(a)); uvs.push(s / segments, j / rings);
  }
  const top = positions.length / 3; point(0, 1, 0); uvs.push(.5, 1);
  for (let s = 0; s < segments; s++) {
    indices.push(0, 1 + s, 1 + (s + 1) % segments);
    for (let j = 0; j < rings - 2; j++) {
      const a = 1 + j * segments + s, b = 1 + j * segments + (s + 1) % segments;
      indices.push(a, b + segments, b, a, a + segments, b + segments);
    }
    const last = 1 + (rings - 2) * segments;
    indices.push(last + s, top, last + (s + 1) % segments);
  }
  for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  return mesh(material, positions, uvs, indices, normals);
}

// A real hollow corolla: rounded outside, rolled lip, coloured inside and throat.
export function bell(material, innerMaterial, top, direction, radius, length, lobes = 5, slender = false) {
  const { n, u, v } = frame(direction), segments = lobes * (radius > .10 ? 3 : 2);
  const profile = slender ? [[0, .30], [.25, .53], [.69, .68], [1, 1], [.96, .84], [.48, .36]]
    : [[0, .29], [.20, .68], [.59, .91], [.92, 1], [1, .93], [.94, .79], [.48, .40]];
  const positions = [], uvs = [], indices = [], normals = [];
  for (let j = 0; j < profile.length; j++) {
    const [t, r] = profile[j], inside = j >= profile.length - 2;
    for (let s = 0; s < segments; s++) {
      const a = TAU * s / segments, scallop = j >= 3 && j <= 5 ? Math.cos(a * lobes) * .045 : 0;
      const radial = add(mul(u, Math.cos(a)), mul(v, Math.sin(a)));
      positions.push(...add(top, add(mul(n, (t + scallop) * length), mul(radial, r * radius))));
      const ny = inside ? -.18 : j < 2 ? -.35 : j < 4 ? -.02 : .4;
      normals.push(...unit(add(mul(radial, inside ? -.85 : 1), mul(n, ny)))); uvs.push(s / segments, t);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let s = 0; s < segments; s++) {
    const a = j * segments + s, b = j * segments + (s + 1) % segments, c = b + segments, d = a + segments;
    indices.push(a, b, c, a, c, d);
  }
  mesh(material, positions, uvs, indices, normals);
  const at = add(top, mul(n, length * .46));
  ellipsoid(innerMaterial, at, [radius * .42, radius * .08, radius * .42], 8, 3, n);
}

// Twelve points for a tiny five-petal flower, with real opaque volume.
export function floret(material, centre, radius, normal = [0, 1, 0], phase = 0) {
  const { n, u, v } = frame(normal), positions = [...add(centre, mul(n, radius * .14))], normals = [...n], uvs = [.5, .5], indices = [];
  for (let s = 0; s < 10; s++) {
    const a = TAU * s / 10 + phase, r = radius * (s % 2 ? .65 : 1), radial = add(mul(u, Math.cos(a)), mul(v, Math.sin(a)));
    positions.push(...add(centre, add(mul(radial, r), mul(n, radius * (s % 2 ? .12 : .23)))));
    normals.push(...unit(add(mul(n, 1), mul(radial, .25)))); uvs.push(.5 + .48 * Math.cos(a), .5 + .48 * Math.sin(a));
  }
  positions.push(...add(centre, mul(n, -radius * .20))); normals.push(...mul(n, -1)); uvs.push(.5, .5);
  for (let s = 0; s < 10; s++) {
    indices.push(0, 1 + s, 1 + (s + 1) % 10, 11, 1 + (s + 1) % 10, 1 + s);
  }
  return mesh(material, positions, uvs, indices, normals);
}

export function fitToRow(first, row) {
  const parts = allParts().slice(first), positions = parts.flatMap(p => p.positions), box = bounds(positions);
  const size = [row.w, row.h, row.d], scale = size.map((v, k) => v / (box.max[k] - box.min[k]));
  const centre = box.min.map((v, k) => k === 1 ? v : (v + box.max[k]) / 2);
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - centre[k]) * scale[k];
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      p.normals.splice(i, 3, ...n);
    }
    p.box = bounds(p.positions);
  }
}
