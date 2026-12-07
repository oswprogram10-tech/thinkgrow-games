import { allParts } from '../../kit.mjs';
import { bounds } from './_bundle-prp256-source.mjs';

export const add = (a, b) => a.map((v, k) => v + b[k]);
export const sub = (a, b) => a.map((v, k) => v - b[k]);
export const mul = (a, s) => a.map((v) => v * s);
export const dot = (a, b) => a.reduce((n, v, k) => n + v * b[k], 0);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
export const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);

function weld(source) {
  const vertices = [], indices = [], byPosition = new Map(), remap = [];
  for (let i = 0; i < source.positions.length; i += 3) {
    const p = source.positions.slice(i, i + 3), key = p.map((v) => Math.round(v * 1e6)).join(',');
    if (!byPosition.has(key)) { byPosition.set(key, vertices.length); vertices.push(p); }
    remap.push(byPosition.get(key));
  }
  for (let i = 0; i < source.indices.length; i += 3) {
    const tri = source.indices.slice(i, i + 3).map((v) => remap[v]);
    if (new Set(tri).size === 3) indices.push(...tri);
  }
  return { vertices, indices };
}

// Subdivide each original closed organic surface. The source part's measured box is
// restored afterwards, including the very thin original fan-feather orientation.
function subdivide({ vertices, indices }) {
  const edges = new Map(), neighbours = vertices.map(() => new Set());
  const edgeKey = (a, b) => a < b ? `${a},${b}` : `${b},${a}`;
  for (let i = 0; i < indices.length; i += 3) {
    const tri = indices.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      const a = tri[k], b = tri[(k + 1) % 3], opposite = tri[(k + 2) % 3], key = edgeKey(a, b);
      if (!edges.has(key)) edges.set(key, { a, b, opposite: [] });
      edges.get(key).opposite.push(opposite);
      neighbours[a].add(b); neighbours[b].add(a);
    }
  }
  const out = vertices.map((p, i) => {
    const near = [...neighbours[i]], n = near.length, beta = n === 3 ? 3 / 16 : 3 / (8 * n);
    if (!n) return p;
    return p.map((v, k) => v * (1 - n * beta) + beta * near.reduce((sum, j) => sum + vertices[j][k], 0));
  });
  for (const edge of edges.values()) {
    edge.index = out.length;
    out.push(edge.opposite.length === 2
      ? [0, 1, 2].map((k) => (vertices[edge.a][k] + vertices[edge.b][k]) * 3 / 8 + (vertices[edge.opposite[0]][k] + vertices[edge.opposite[1]][k]) / 8)
      : mix(vertices[edge.a], vertices[edge.b], 0.5));
  }
  const triangles = [];
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3), ab = edges.get(edgeKey(a, b)).index, bc = edges.get(edgeKey(b, c)).index, ca = edges.get(edgeKey(c, a)).index;
    triangles.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
  }
  return { vertices: out, indices: triangles };
}

function vertexNormals(vertices, indices) {
  const normals = vertices.map(() => [0, 0, 0]);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3), n = cross(sub(vertices[b], vertices[a]), sub(vertices[c], vertices[a]));
    for (const j of [a, b, c]) normals[j] = add(normals[j], n);
  }
  return normals.map(unit);
}

export function register(material, vertices, indices, uvAt = () => [0, 0], name = '') {
  const normals = vertexNormals(vertices, indices), positions = vertices.flat(), uvs = vertices.flatMap(uvAt);
  const part = { material, positions, indices, normals: normals.flat(), uvs, box: bounds(positions), name };
  allParts().push(part);
  return part;
}

export function refineSource(source, material, { rounds = 1, uvAt, name = '' } = {}) {
  let mesh = weld(source);
  for (let i = 0; i < rounds; i++) mesh = subdivide(mesh);
  const current = bounds(mesh.vertices.flat()), target = source.box;
  mesh.vertices = mesh.vertices.map((p) => p.map((v, k) => target.min[k] + (v - current.min[k]) / current.size[k] * target.size[k]));
  const uv = uvAt || ((p) => [0.5 + Math.atan2(p[0] - target.center[0], p[2] - target.center[2]) / (Math.PI * 2), 1 - (p[1] - target.min[1]) / target.size[1]]);
  const part = register(material, mesh.vertices, mesh.indices, uv, name);
  // Duplicate only UV seam vertices, retaining shared smooth normals elsewhere.
  const mapped = new Map();
  if (!uvAt) for (let i = 0; i < part.indices.length; i += 3) {
    const tri = part.indices.slice(i, i + 3), us = tri.map((v) => part.uvs[v * 2]);
    if (Math.max(...us) - Math.min(...us) > 0.5) for (let k = 0; k < 3; k++) if (us[k] < 0.5) {
      const old = tri[k];
      if (!mapped.has(old)) {
        const index = part.positions.length / 3;
        part.positions.push(...part.positions.slice(old * 3, old * 3 + 3));
        part.normals.push(...part.normals.slice(old * 3, old * 3 + 3));
        part.uvs.push(part.uvs[old * 2] + 1, part.uvs[old * 2 + 1]);
        mapped.set(old, index);
      }
      part.indices[i + k] = mapped.get(old);
    }
  }
  return part;
}

export function ellipsoid(material, center, size, { seg = 8, rows = 4, name = '' } = {}) {
  const vertices = [], indices = [];
  for (let y = 0; y <= rows; y++) {
    const v = y / rows, a = v * Math.PI;
    for (let x = 0; x <= seg; x++) {
      const b = x / seg * Math.PI * 2;
      vertices.push([center[0] + Math.sin(a) * Math.cos(b) * size[0] / 2, center[1] + Math.cos(a) * size[1] / 2, center[2] + Math.sin(a) * Math.sin(b) * size[2] / 2]);
    }
  }
  for (let y = 0; y < rows; y++) for (let x = 0; x < seg; x++) {
    const a = y * (seg + 1) + x, b = a + 1, c = a + seg + 1, d = c + 1;
    if (y > 0) indices.push(a, b, c);
    if (y < rows - 1) indices.push(b, d, c);
  }
  const p = register(material, vertices, indices, () => [0, 0], name);
  for (let i = 0; i < vertices.length; i++) {
    const n = unit(vertices[i].map((v, k) => (v - center[k]) / (size[k] * size[k])));
    p.normals.splice(i * 3, 3, ...n);
  }
  return p;
}

export function tube(material, path, radii, { seg = 6, name = '' } = {}) {
  const vertices = [], indices = [];
  for (let i = 0; i < path.length; i++) {
    const tangent = unit(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)])), a = unit(cross(tangent, Math.abs(tangent[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1])), b = cross(tangent, a);
    for (let j = 0; j < seg; j++) {
      const angle = j / seg * Math.PI * 2;
      vertices.push(add(path[i], add(mul(a, Math.cos(angle) * radii[i]), mul(b, Math.sin(angle) * radii[i]))));
    }
    if (i) for (let j = 0; j < seg; j++) {
      const p = (i - 1) * seg + j, q = (i - 1) * seg + (j + 1) % seg, r = i * seg + j, s = i * seg + (j + 1) % seg;
      indices.push(p, q, r, q, s, r);
    }
  }
  for (const end of [0, path.length - 1]) {
    const mid = vertices.length; vertices.push(path[end]);
    for (let j = 0; j < seg; j++) indices.push(mid, end * seg + (end === 0 ? (j + 1) % seg : j), end * seg + (end === 0 ? j : (j + 1) % seg));
  }
  return register(material, vertices, indices, () => [0, 0], name);
}

// Sample a real triangle surface so small skin/scale details intersect their
// supporting part instead of hovering over an approximate bounding ellipsoid.
export function surfaceAt(part, axis, a, b, sign = 1) {
  const plane = [0, 1, 2].filter((k) => k !== axis), intersections = [];
  for (let i = 0; i < part.indices.length; i += 3) {
    const [p, q, r] = part.indices.slice(i, i + 3).map((j) => part.positions.slice(j * 3, j * 3 + 3));
    const [u, v] = plane, denominator = (q[v] - r[v]) * (p[u] - r[u]) + (r[u] - q[u]) * (p[v] - r[v]);
    if (Math.abs(denominator) < 1e-12) continue;
    const x = ((q[v] - r[v]) * (a - r[u]) + (r[u] - q[u]) * (b - r[v])) / denominator;
    const y = ((r[v] - p[v]) * (a - r[u]) + (p[u] - r[u]) * (b - r[v])) / denominator, z = 1 - x - y;
    if (Math.min(x, y, z) >= -1e-8) intersections.push(x * p[axis] + y * q[axis] + z * r[axis]);
  }
  if (!intersections.length) return null;
  return sign > 0 ? Math.max(...intersections) : Math.min(...intersections);
}

export function finishSize(row) {
  const parts = allParts(), actual = bounds(parts.flatMap((p) => p.positions)), target = [row.w, row.h, row.d];
  const scale = target.map((v, k) => v / actual.size[k]);
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - actual.center[k]) * scale[k] + (k === 1 ? row.h / 2 : 0);
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      p.normals.splice(i, 3, ...n);
    }
    p.box = bounds(p.positions);
  }
}
