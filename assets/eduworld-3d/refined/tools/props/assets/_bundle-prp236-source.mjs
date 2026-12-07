import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
export const SHORTS = ['animals-forestanimal-003', 'animals-forestanimal-002', 'animals-forestanimal-001'];

export function loadGlb(path) {
  const bytes = readFileSync(path);
  let json, binary;
  for (let offset = 12; offset < bytes.length;) {
    const length = bytes.readUInt32LE(offset), type = bytes.readUInt32LE(offset + 4);
    if (type === 0x4e4f534a) json = JSON.parse(bytes.subarray(offset + 8, offset + 8 + length).toString());
    if (type === 0x004e4942) binary = bytes.subarray(offset + 8, offset + 8 + length);
    offset += 8 + length;
  }
  const accessor = (index) => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const types = { 5120: [1, 'readInt8'], 5121: [1, 'readUInt8'], 5122: [2, 'readInt16LE'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] };
    const [size, method] = types[a.componentType], width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const stride = view.byteStride || size * width, base = (view.byteOffset || 0) + (a.byteOffset || 0), out = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < width; k++) {
      const value = binary[method](base + i * stride + k * size);
      out.push(a.normalized ? value / ({ 5121: 255, 5123: 65535 }[a.componentType] || 1) : value);
    }
    return out;
  };
  return { json, binary, accessor, bytes: bytes.length, hash: createHash('sha256').update(bytes).digest('hex') };
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

export function originalParts(short) {
  const source = loadGlb(ORIGINALS + short + '.glb'), parts = [];
  for (const [meshIndex, mesh] of source.json.meshes.entries()) for (const [primitiveIndex, primitive] of mesh.primitives.entries()) {
    const positions = source.accessor(primitive.attributes.POSITION), indices = primitive.indices === undefined ? positions.map((_, i) => i).filter((i) => i < positions.length / 3) : source.accessor(primitive.indices);
    const colors = primitive.attributes.COLOR_0 === undefined ? null : source.accessor(primitive.attributes.COLOR_0);
    const colorWidth = colors ? colors.length / (positions.length / 3) : 0;
    const count = positions.length / 3, parent = Array.from({ length: count }, (_, i) => i), same = new Map();
    const root = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const join = (a, b) => { parent[root(b)] = root(a); };
    for (let i = 0; i < count; i++) {
      const key = positions.slice(i * 3, i * 3 + 3).map((v) => Math.round(v * 1e6)).join(',');
      if (same.has(key)) join(i, same.get(key)); else same.set(key, i);
    }
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < count; i++) { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); }
    for (const vertices of groups.values()) {
      const map = new Map(vertices.map((v, i) => [v, i]));
      const P = vertices.flatMap((v) => positions.slice(v * 3, v * 3 + 3)), I = [];
      for (let i = 0; i < indices.length; i += 3) if (map.has(indices[i])) I.push(...indices.slice(i, i + 3).map((v) => map.get(v)));
      const palette = new Map();
      for (const v of vertices) {
        const color = colors ? colors.slice(v * colorWidth, v * colorWidth + 3) : source.json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor.slice(0, 3);
        const key = color.join(',');
        if (!palette.has(key)) palette.set(key, { color, count: 0 });
        palette.get(key).count++;
      }
      parts.push({ id: parts.length, meshIndex, primitiveIndex, material: primitive.material, positions: P, indices: I, palette: [...palette.values()].sort((a, b) => b.count - a.count), ...bounds(P) });
    }
  }
  return { ...source, parts };
}

// Preserve the source outline and part placement, while welding flat-shaded
// triangles and rounding their transitions. Every result is fitted back to its
// own source part's measured bounds, rather than to another animal's proportions.
export function softenPart(part, subdivisions = 0, relaxation = 0.12) {
  const unique = new Map(), remap = [], vertices = [];
  for (let i = 0; i < part.positions.length; i += 3) {
    const p = part.positions.slice(i, i + 3), key = p.map((v) => Math.round(v * 1e6)).join(',');
    if (!unique.has(key)) { unique.set(key, vertices.length); vertices.push(p); }
    remap.push(unique.get(key));
  }
  let indices = part.indices.map((i) => remap[i]);
  for (let pass = 0; pass < subdivisions; pass++) {
    const edges = new Map(), refined = [];
    const midpoint = (a, b) => {
      const key = a < b ? a + ':' + b : b + ':' + a;
      if (!edges.has(key)) { edges.set(key, vertices.length); vertices.push(vertices[a].map((v, k) => (v + vertices[b][k]) / 2)); }
      return edges.get(key);
    };
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = indices.slice(i, i + 3), ab = midpoint(a, b), bc = midpoint(b, c), ca = midpoint(c, a);
      refined.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
    }
    indices = refined;
  }
  if (relaxation) {
    const adjacent = vertices.map(() => new Set());
    for (let i = 0; i < indices.length; i += 3) {
      const tri = indices.slice(i, i + 3);
      for (const a of tri) for (const b of tri) if (a !== b) adjacent[a].add(b);
    }
    const relaxed = vertices.map((p, i) => p.map((v, k) => v * (1 - relaxation) + relaxation * [...adjacent[i]].reduce((sum, j) => sum + vertices[j][k], 0) / (adjacent[i].size || 1)));
    vertices.splice(0, vertices.length, ...relaxed);
  }
  const current = bounds(vertices.flat());
  const positions = vertices.flatMap((p) => p.map((v, k) => part.min[k] + (v - current.min[k]) * part.size[k] / (current.size[k] || 1)));
  const normals = new Array(positions.length).fill(0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3), p = positions.slice(a * 3, a * 3 + 3), q = positions.slice(b * 3, b * 3 + 3), r = positions.slice(c * 3, c * 3 + 3);
    const u = q.map((v, k) => v - p[k]), v = r.map((x, k) => x - p[k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const vertex of [a, b, c]) for (let k = 0; k < 3; k++) normals[vertex * 3 + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const length = Math.hypot(...normals.slice(i, i + 3)) || 1;
    for (let k = 0; k < 3; k++) normals[i + k] /= length;
  }
  const uvs = vertices.flatMap((_, i) => [positions[i * 3] / Math.max(part.size[0], 0.001), positions[i * 3 + 1] / Math.max(part.size[1], 0.001)]);
  return { positions, normals, uvs, indices };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const short of SHORTS) {
    const source = originalParts(short);
    console.log(JSON.stringify({ short, bytes: source.bytes, materials: source.json.materials }));
    for (const p of source.parts) console.log(JSON.stringify({ id: p.id, c: p.center.map((v) => +v.toFixed(6)), s: p.size.map((v) => +v.toFixed(6)), points: p.positions.length / 3, palette: p.palette }));
    const refined = loadGlb(fileURLToPath(new URL('../../../ew3d-' + short + '-v1.glb', import.meta.url)));
    console.log(JSON.stringify({ short, refinedHash: refined.hash, bytes: refined.bytes, points: refined.json.meshes.flatMap((m) => m.primitives).reduce((sum, p) => sum + refined.json.accessors[p.attributes.POSITION].count, 0), textures: refined.json.textures?.length || 0 }));
  }
}
