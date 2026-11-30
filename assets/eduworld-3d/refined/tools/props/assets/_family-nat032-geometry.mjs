// Low-resolution, closed botanical shapes. All faces are opaque geometry.
import { allParts } from '../../kit.mjs';

export const add = (a, b) => a.map((v, i) => v + b[i]);
export const sub = (a, b) => a.map((v, i) => v - b[i]);
export const mul = (a, s) => a.map(v => v * s);
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
export function frame(normal) {
  const n = unit(normal), u = unit(cross(Math.abs(n[1]) > .9 ? [0, 0, 1] : [0, 1, 0], n));
  return { n, u, v: cross(n, u) };
}
function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}
export function mesh(material, vertices, uvs, indices) {
  const normals = Array(vertices.length * 3).fill(0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3);
    const n = cross(sub(vertices[b], vertices[a]), sub(vertices[c], vertices[a]));
    for (const k of [a, b, c]) for (let axis = 0; axis < 3; axis++) normals[k * 3 + axis] += n[axis];
  }
  for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  const positions = vertices.flat(), part = { material, positions, normals, uvs: uvs.flat(), indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

const OUTLINES = {
  petal: [[0, 0], [-.25, .12], [-.48, .42], [-.46, .72], [-.28, .94], [0, 1], [.28, .94], [.46, .72], [.48, .42], [.25, .12]],
  narrow: [[0, 0], [-.23, .2], [-.43, .52], [-.27, .85], [0, 1], [.27, .85], [.43, .52], [.23, .2]],
  oval: [[0, 0], [-.32, .1], [-.49, .32], [-.5, .58], [-.37, .83], [0, 1], [.37, .83], [.5, .58], [.49, .32], [.32, .1]],
  kidney: [[0, 0], [-.26, .05], [-.48, .25], [-.54, .51], [-.46, .78], [-.28, .98], [-.12, 1], [0, .77], [.12, 1], [.28, .98], [.46, .78], [.54, .51], [.48, .25], [.26, .05]],
  heart: [[0, .13], [-.23, 0], [-.44, .06], [-.52, .27], [-.44, .53], [-.26, .78], [0, 1], [.26, .78], [.44, .53], [.52, .27], [.44, .06], [.23, 0]],
  trilobe: [[0, 0], [-.3, .07], [-.54, .31], [-.53, .53], [-.35, .66], [-.21, .55], [-.26, .82], [-.12, 1], [.12, 1], [.26, .82], [.21, .55], [.35, .66], [.53, .53], [.54, .31], [.3, .07]],
  divided: [[0, 0], [-.48, .24], [-.48, .57], [-.19, .48], [-.14, 1], [.14, 1], [.19, .48], [.48, .57], [.48, .24]],
  lobule: [[0, 0], [-.52, .24], [-.48, .59], [-.20, .57], [-.17, .91], [0, 1], [.17, .91], [.20, .57], [.48, .59], [.52, .24]],
  scallop: [[0, 0], [-.32, .08], [-.46, .28], [-.38, .4], [-.53, .57], [-.43, .77], [-.26, .72], [-.21, .95], [0, 1], [.21, .95], [.26, .72], [.43, .77], [.53, .57], [.38, .4], [.46, .28], [.32, .08]],
  notch: [[0, 0], [-.25, .15], [-.48, .48], [-.46, .83], [-.22, 1], [0, .86], [.22, 1], [.46, .83], [.48, .48], [.25, .15]],
  ruffled: [[0, 0], [-.27, .1], [-.39, .2], [-.35, .3], [-.51, .42], [-.44, .53], [-.5, .65], [-.35, .76], [-.32, .86], [0, 1], [.32, .86], [.35, .76], [.5, .65], [.44, .53], [.51, .42], [.35, .3], [.39, .2], [.27, .1]],
};

/** A little thick, curved leaf or petal: two domed fans with a rounded perimeter. */
export function leaf(material, start, end, width, { shape = 'oval', normal = [0, 1, 0], arch = .025, thickness = .004 } = {}) {
  const axis = unit(sub(end, start)), side = unit(cross(axis, normal));
  const n = unit(cross(side, axis)), outline = OUTLINES[shape];
  const at = (s, t, lift) => add(mix(start, end, t), add(mul(side, s * width), mul(n, Math.sin(t * Math.PI) * arch + lift)));
  const vertices = outline.map(([s, t]) => at(s, t, 0));
  const uv = outline.map(([s, t]) => [s + .5, 1 - t]);
  const top = vertices.length, bottom = top + 1;
  vertices.push(at(0, .48, thickness), at(0, .48, -thickness)); uv.push([.5, .52], [.5, .52]);
  const indices = [];
  // Outline order is clockwise when viewed along the leaf's top normal.
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length;
    const a = cross(sub(vertices[i], vertices[top]), sub(vertices[j], vertices[top]));
    if (dot(a, n) > 0) indices.push(top, i, j, bottom, j, i);
    else indices.push(top, j, i, bottom, i, j);
  }
  const part = mesh(material, vertices, uv, indices);
  // Thin leaves share their rim vertices with the underside. Bias the rim
  // normals toward the upper surface so a paper-thin edge does not get the
  // dark, swollen shading of an upholstered cushion.
  for (let i = 0; i < outline.length; i++) {
    const softened = unit(add(mul(part.normals.slice(i * 3, i * 3 + 3), .38), mul(n, .86)));
    part.normals.splice(i * 3, 3, ...softened);
  }
  return part;
}

/** Tapered stem or flower spur. Only 4–6 sides, and shared vertices along the curve. */
export function tube(material, path, radii, sides = 5) {
  const vertices = [], uv = [], indices = [];
  for (let i = 0; i < path.length; i++) {
    const tangent = unit(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
    const { u, v } = frame(tangent), radius = Array.isArray(radii) ? radii[i] : radii;
    for (let j = 0; j < sides; j++) {
      const a = j * Math.PI * 2 / sides;
      vertices.push(add(path[i], add(mul(u, Math.cos(a) * radius), mul(v, Math.sin(a) * radius))));
      uv.push([j / sides, i / (path.length - 1)]);
      if (i) {
        const p = (i - 1) * sides + j, q = (i - 1) * sides + (j + 1) % sides;
        indices.push(p, q, q + sides, p, q + sides, p + sides);
      }
    }
  }
  const bottom = vertices.length, top = bottom + 1;
  vertices.push(path[0], path.at(-1)); uv.push([.5, 0], [.5, 1]);
  for (let j = 0; j < sides; j++) {
    const k = (j + 1) % sides, end = (path.length - 1) * sides;
    indices.push(bottom, k, j, top, end + j, end + k);
  }
  return mesh(material, vertices, uv, indices);
}

/** Smooth little pollen cushions and closed buds: 18 vertices at the default resolution. */
export function ellipsoid(material, centre, radii, sides = 8, rings = 3) {
  const vertices = [add(centre, [0, -radii[1], 0])], uv = [[.5, 1]], indices = [];
  for (let i = 1; i < rings; i++) for (let j = 0; j < sides; j++) {
    const a = i * Math.PI / rings, b = j * Math.PI * 2 / sides;
    vertices.push(add(centre, [radii[0] * Math.sin(a) * Math.cos(b), -radii[1] * Math.cos(a), radii[2] * Math.sin(a) * Math.sin(b)]));
    uv.push([j / sides, i / rings]);
  }
  const top = vertices.length;
  vertices.push(add(centre, [0, radii[1], 0])); uv.push([.5, 0]);
  for (let j = 0; j < sides; j++) {
    const k = (j + 1) % sides;
    indices.push(0, 1 + j, 1 + k);
    for (let i = 0; i < rings - 2; i++) {
      const a = 1 + i * sides + j, b = 1 + i * sides + k;
      indices.push(a, a + sides, b + sides, a, b + sides, b);
    }
    const last = 1 + (rings - 2) * sides;
    indices.push(top, last + k, last + j);
  }
  return mesh(material, vertices, uv, indices);
}

/** Opaque, hollow-looking bell with an actual recessed interior and scalloped rim. */
export function bell(material, insideMaterial, centre, direction, radius, length, lobes = 6) {
  const { n, u, v } = frame(direction), sides = lobes * 2;
  const profile = [[0, .12], [.14, .66], [.48, 1], [.86, .98], [1, 1.04], [.94, .77], [.55, .69]];
  const vertices = [], uv = [], indices = [];
  for (let i = 0; i < profile.length; i++) for (let j = 0; j < sides; j++) {
    const [t, r] = profile[i], a = j * Math.PI * 2 / sides;
    const scallop = i === 4 || i === 5 ? Math.cos(a * lobes) * .065 : 0;
    vertices.push(add(centre, add(mul(n, (t + scallop) * length), add(mul(u, Math.cos(a) * r * radius), mul(v, Math.sin(a) * r * radius)))));
    uv.push([j / sides, 1 - t]);
    if (i) {
      const p = (i - 1) * sides + j, q = (i - 1) * sides + (j + 1) % sides;
      indices.push(p, q, q + sides, p, q + sides, p + sides);
    }
  }
  const cap = vertices.length;
  vertices.push(centre); uv.push([.5, 1]);
  for (let j = 0; j < sides; j++) indices.push(cap, (j + 1) % sides, j);
  mesh(material, vertices, uv, indices);
  const interior = add(centre, mul(n, length * .6));
  // This small domed cushion closes the recess. It never relies on backface rendering.
  ellipsoid(insideMaterial, interior, [radius * .48, radius * .4, radius * .48], 6, 3);
}

/** Final geometry, not invisible bounds markers, fills the exact catalog box. */
export function fitToRow(row, first = 0) {
  const parts = allParts().slice(first), total = bounds(parts.flatMap(p => p.positions));
  const scale = [row.w, row.h, row.d].map((s, k) => s / (total.max[k] - total.min[k]));
  const origin = [(total.min[0] + total.max[0]) / 2, total.min[1], (total.min[2] + total.max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
      const normal = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      p.normals.splice(i, 3, ...normal);
    }
    p.box = bounds(p.positions);
  }
  const points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 2350) throw Error(`${row.short}: geometry budget ${points} exceeds family headroom`);
}
