import { allParts } from '../../kit.mjs';
import { bounds } from './_bundle-prp260-source.mjs';

export const add = (a, b) => a.map((v, k) => v + b[k]);
export const sub = (a, b) => a.map((v, k) => v - b[k]);
export const mul = (a, s) => a.map((v) => v * s);
export const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (v) => mul(v, 1 / (Math.hypot(...v) || 1));

function fitted(vertices, target) {
  const got = bounds(vertices.flat());
  return vertices.map((p) => p.map((v, k) => target.min[k] + (v - got.min[k]) / got.size[k] * target.size[k]));
}

export function mesh(material, vertices, indices, { uvs, normals, name = '' } = {}) {
  if (!normals) {
    normals = vertices.map(() => [0, 0, 0]);
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = indices.slice(i, i + 3), normal = cross(sub(vertices[b], vertices[a]), sub(vertices[c], vertices[a]));
      for (const id of [a, b, c]) normals[id] = add(normals[id], normal);
    }
    normals = normals.map(unit);
  }
  const positions = vertices.flat(), part = { material, positions, normals: normals.flat(), indices,
    uvs: uvs || vertices.flatMap(() => [0, 0]), box: bounds(positions), name };
  allParts().push(part);
  return part;
}

export function refineSource(source, material, { rounds = 1, name = '', uvAt } = {}) {
  let vertices = [], indices = [];
  const known = new Map(), remap = [];
  for (let i = 0; i < source.positions.length; i += 3) {
    const point = source.positions.slice(i, i + 3), key = point.map((v) => Math.round(v * 1e6)).join(',');
    if (!known.has(key)) { known.set(key, vertices.length); vertices.push(point); }
    remap.push(known.get(key));
  }
  for (let i = 0; i < source.indices.length; i += 3) {
    const tri = source.indices.slice(i, i + 3).map((id) => remap[id]);
    if (new Set(tri).size === 3) indices.push(...tri);
  }
  const edgeKey = (a, b) => a < b ? `${a}/${b}` : `${b}/${a}`;
  for (let round = 0; round < rounds; round++) {
    const edges = new Map(), neighbors = vertices.map(() => new Set());
    for (let i = 0; i < indices.length; i += 3) {
      const tri = indices.slice(i, i + 3);
      for (let k = 0; k < 3; k++) {
        const a = tri[k], b = tri[(k + 1) % 3], other = tri[(k + 2) % 3], key = edgeKey(a, b);
        if (!edges.has(key)) edges.set(key, { a, b, opposite: [] });
        edges.get(key).opposite.push(other); neighbors[a].add(b); neighbors[b].add(a);
      }
    }
    const next = vertices.map((p, i) => {
      const near = [...neighbors[i]], beta = near.length === 3 ? 3 / 16 : 3 / (8 * near.length);
      return p.map((v, k) => v * (1 - near.length * beta) + beta * near.reduce((n, id) => n + vertices[id][k], 0));
    });
    for (const edge of edges.values()) {
      edge.index = next.length;
      next.push(edge.opposite.length === 2 ? [0, 1, 2].map((k) => (vertices[edge.a][k] + vertices[edge.b][k]) * 3 / 8 + (vertices[edge.opposite[0]][k] + vertices[edge.opposite[1]][k]) / 8) : mix(vertices[edge.a], vertices[edge.b], 0.5));
    }
    const triangles = [];
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = indices.slice(i, i + 3), ab = edges.get(edgeKey(a, b)).index, bc = edges.get(edgeKey(b, c)).index, ca = edges.get(edgeKey(c, a)).index;
      triangles.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
    }
    vertices = next; indices = triangles;
  }
  vertices = fitted(vertices, source.box);
  const uv = uvAt || ((p) => [0.5 + Math.atan2(p[0] - source.box.center[0], p[2] - source.box.center[2]) / (Math.PI * 2), p[1] / 0.14]);
  return mesh(material, vertices, indices, { name, uvs: vertices.flatMap(uv) });
}

// Recover all 117 centreline stations and the taper from the source coil's top
// vertices. Only its eight-sided cross section is replaced by a rounder section.
export function coil(source, material) {
  const midY = source.box.center[1], radius = source.box.size[1] / 2, unique = new Map();
  for (let i = 0; i < source.positions.length; i += 3) {
    const p = source.positions.slice(i, i + 3);
    if (p[1] > midY + radius * 0.76) unique.set(p.map((v) => v.toFixed(6)).join(','), p);
  }
  const tops = [...unique.values()].sort((a, b) => b[1] - a[1]);
  if (tops.length !== 117) throw Error(`Unexpected cobra coil topology: ${tops.length} stations`);
  const path = tops.map((p) => [p[0], midY, p[2]]), vertices = [], indices = [], normals = [], uvs = [], sides = 16;
  let length = 0;
  for (let i = 0; i < path.length; i++) {
    if (i) length += Math.hypot(...sub(path[i], path[i - 1]));
    const tangent = unit(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)])), horizontal = unit([-tangent[2], 0, tangent[0]]), r = tops[i][1] - midY;
    for (let k = 0; k <= sides; k++) {
      const angle = k / sides * Math.PI * 2, normal = add(mul(horizontal, Math.cos(angle)), [0, Math.sin(angle), 0]);
      vertices.push(add(path[i], mul(normal, r))); normals.push(normal); uvs.push(length / 0.16, k / sides * 2);
      if (i && k < sides) {
        const a = (i - 1) * (sides + 1) + k, b = a + 1, c = a + sides + 1, d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
  }
  for (const end of [0, path.length - 1]) {
    const at = vertices.length, normal = unit(sub(path[end], path[end === 0 ? 1 : end - 1]));
    vertices.push(path[end]); normals.push(normal); uvs.push(0, 0);
    for (let k = 0; k < sides; k++) {
      const a = end * (sides + 1) + k;
      indices.push(...(end === 0 ? [at, a, a + 1] : [at, a + 1, a]));
    }
  }
  return mesh(material, fitted(vertices, source.box), indices, { normals, uvs, name: 'coil' });
}

export function ellipsoid(material, center, size, { segments = 24, rings = 12, name = '', uvAt } = {}) {
  const vertices = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= segments; i++) {
    const a = j / rings * Math.PI, b = i / segments * Math.PI * 2;
    const q = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
    const p = q.map((v, k) => center[k] + v * size[k] / 2);
    vertices.push(p); normals.push(unit(q.map((v, k) => v / size[k]))); uvs.push(...(uvAt ? uvAt(p) : [i / segments, j / rings]));
    if (j < rings && i < segments) {
      const at = j * (segments + 1) + i, down = at + segments + 1;
      if (j > 0) indices.push(at, at + 1, down);
      if (j < rings - 1) indices.push(at + 1, down + 1, down);
    }
  }
  return mesh(material, fitted(vertices, bounds([...(center.map((v, k) => v - size[k] / 2)), ...(center.map((v, k) => v + size[k] / 2))])), indices, { normals, uvs, name });
}

export function tube(material, path, radii, { sides = 6, name = '' } = {}) {
  const vertices = [], indices = [];
  for (let i = 0; i < path.length; i++) {
    const tangent = unit(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
    const a = unit(cross(tangent, Math.abs(tangent[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0])), b = cross(tangent, a), r = Array.isArray(radii) ? radii[i] : radii;
    for (let k = 0; k < sides; k++) {
      const angle = k / sides * Math.PI * 2;
      vertices.push(add(path[i], add(mul(a, Math.cos(angle) * r), mul(b, Math.sin(angle) * r))));
      if (i) {
        const p = (i - 1) * sides + k, q = (i - 1) * sides + (k + 1) % sides;
        indices.push(p, q, p + sides, q, q + sides, p + sides);
      }
    }
  }
  for (const end of [0, path.length - 1]) {
    const at = vertices.length; vertices.push(path[end]);
    for (let k = 0; k < sides; k++) indices.push(at, end * sides + (end === 0 ? (k + 1) % sides : k), end * sides + (end === 0 ? k : (k + 1) % sides));
  }
  return mesh(material, vertices, indices, { name });
}

// Intersect the actual supporting surface for every scale/skin seam.
export function surface(part, axis, sign, point, offset = 0) {
  const [u, v] = [0, 1, 2].filter((k) => k !== axis);
  let best = sign > 0 ? -Infinity : Infinity;
  for (let i = 0; i < part.indices.length; i += 3) {
    const [a, b, c] = part.indices.slice(i, i + 3).map((id) => part.positions.slice(id * 3, id * 3 + 3));
    const det = (b[v] - c[v]) * (a[u] - c[u]) + (c[u] - b[u]) * (a[v] - c[v]);
    if (Math.abs(det) < 1e-14) continue;
    const x = ((b[v] - c[v]) * (point[u] - c[u]) + (c[u] - b[u]) * (point[v] - c[v])) / det;
    const y = ((c[v] - a[v]) * (point[u] - c[u]) + (a[u] - c[u]) * (point[v] - c[v])) / det, z = 1 - x - y;
    if (Math.min(x, y, z) < -1e-7) continue;
    const value = x * a[axis] + y * b[axis] + z * c[axis];
    if ((value - best) * sign > 0) best = value;
  }
  if (!Number.isFinite(best)) return null;
  const out = point.slice(); out[axis] = best + sign * offset; return out;
}

export function section(part, axis, level) {
  const intersections = [];
  for (let i = 0; i < part.indices.length; i += 3) {
    const tri = part.indices.slice(i, i + 3).map((id) => part.positions.slice(id * 3, id * 3 + 3));
    for (let k = 0; k < 3; k++) {
      const a = tri[k], b = tri[(k + 1) % 3];
      if ((a[axis] - level) * (b[axis] - level) <= 0 && Math.abs(a[axis] - b[axis]) > 1e-10) intersections.push(...mix(a, b, (level - a[axis]) / (b[axis] - a[axis])));
    }
  }
  return intersections.length ? bounds(intersections) : null;
}

export function scute(material, support, center, width, height, lift = 0.001, sign = 1, name = '') {
  const vertices = [], indices = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) {
    const x = (i - 2) / 2, y = (j - 1) / 2;
    const p = [center[0] + x * width / 2, center[1] + y * height + 0.001 * x * x, 0];
    const point = surface(support, 2, sign, p, -0.00015 + lift * Math.sin(i / 4 * Math.PI) * Math.sin(j / 2 * Math.PI));
    if (!point) return null;
    vertices.push(point);
    if (j && i) {
      const a = (j - 1) * 5 + i - 1, b = a + 1, c = a + 5, d = c + 1;
      indices.push(...(sign > 0 ? [a, b, c, b, d, c] : [a, c, b, b, c, d]));
    }
  }
  return mesh(material, vertices, indices, { name });
}

export function finishSize(row) {
  const parts = allParts(), got = bounds(parts.flatMap((p) => p.positions)), target = [row.w, row.h, row.d];
  const scale = target.map((v, k) => v / got.size[k]);
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - got.center[k]) * scale[k] + (k === 1 ? row.h / 2 : 0);
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      part.normals.splice(i, 3, ...n);
    }
    part.box = bounds(part.positions);
  }
}
