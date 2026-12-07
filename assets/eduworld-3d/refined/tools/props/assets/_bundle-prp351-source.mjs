import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const SHORTS = ['prop-edu-insectlife-002', 'prop-edu-insectlife-003'];

export function readGlb(file) {
  const bytes = readFileSync(file);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw new Error(`Not a GLB: ${file}`);
  let json, binary;
  for (let offset = 12; offset < bytes.length;) {
    const length = bytes.readUInt32LE(offset), type = bytes.readUInt32LE(offset + 4);
    offset += 8;
    if (type === 0x4e4f534a) json = JSON.parse(bytes.toString('utf8', offset, offset + length));
    if (type === 0x004e4942) binary = bytes.subarray(offset, offset + length);
    offset += length;
  }
  return { json, binary, bytes: bytes.length };
}

export function accessorValues(source, index) {
  if (index === undefined) return null;
  const { json, binary } = source;
  const accessor = json.accessors[index], view = json.bufferViews[accessor.bufferView];
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[accessor.type];
  const readers = {
    5120: [1, 'readInt8', 127], 5121: [1, 'readUInt8', 255],
    5122: [2, 'readInt16LE', 32767], 5123: [2, 'readUInt16LE', 65535],
    5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1],
  };
  const [bytes, reader, divisor] = readers[accessor.componentType];
  const stride = view.byteStride || components * bytes;
  const start = (view.byteOffset || 0) + (accessor.byteOffset || 0);
  return Array.from({ length: accessor.count }, (_, i) => Array.from({ length: components }, (_, k) => {
    const value = binary[reader](start + i * stride + k * bytes);
    return accessor.normalized ? Math.max(-1, value / divisor) : value;
  }));
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of positions) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

// Weld positions only for component discovery, retaining the original hard-edge
// normals and UV seams in the actual part geometry.
export function sourceParts(source) {
  const result = [];
  for (const [mi, mesh] of source.json.meshes.entries()) for (const [pi, primitive] of mesh.primitives.entries()) {
    const positions = accessorValues(source, primitive.attributes.POSITION);
    const normals = accessorValues(source, primitive.attributes.NORMAL);
    const uvs = accessorValues(source, primitive.attributes.TEXCOORD_0);
    const vertexColors = accessorValues(source, primitive.attributes.COLOR_0);
    const indices = accessorValues(source, primitive.indices)?.flat() || positions.map((_, i) => i);
    const parent = positions.map((_, i) => i), welded = new Map();
    const root = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const unite = (a, b) => { a = root(a); b = root(b); if (a !== b) parent[b] = a; };
    positions.forEach((p, i) => {
      const key = p.map((v) => Math.round(v * 1e7)).join(',');
      if (welded.has(key)) unite(i, welded.get(key)); else welded.set(key, i);
    });
    for (let t = 0; t < indices.length; t += 3) { unite(indices[t], indices[t + 1]); unite(indices[t], indices[t + 2]); }
    const groups = new Map();
    for (let t = 0; t < indices.length; t += 3) {
      const id = root(indices[t]);
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(...indices.slice(t, t + 3));
    }
    for (const group of groups.values()) {
      const remap = new Map(), P = [], N = [], U = [], C = [], I = [];
      for (const index of group) {
        if (!remap.has(index)) {
          remap.set(index, P.length);
          P.push(positions[index]); N.push(normals?.[index] || [0, 1, 0]);
          U.push(uvs?.[index] || [0, 0]); C.push(vertexColors?.[index] || [1, 1, 1, 1]);
        }
        I.push(remap.get(index));
      }
      const material = source.json.materials?.[primitive.material] || {};
      const factor = material.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
      const color = [0, 1, 2, 3].map((k) => factor[k] * C.reduce((sum, c) => sum + (c[k] ?? 1), 0) / C.length);
      result.push({ mesh: mi, primitive: pi, material: primitive.material, sourceMaterial: material,
        positions: P, normals: N, uvs: U, colors: C, indices: I, color, ...bounds(P) });
    }
  }
  return result.sort((a, b) => a.center[1] - b.center[1] || a.center[0] - b.center[0] || a.center[2] - b.center[2]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const short of SHORTS) {
    const source = readGlb(`${ORIGINALS}/${short}.glb`), parts = sourceParts(source);
    const f = (v) => Array.isArray(v) ? v.map((x) => +x.toFixed(6)) : v;
    console.log(JSON.stringify({ short, bytes: source.bytes, nodes: source.json.nodes,
      materials: source.json.materials, points: source.json.meshes.flatMap((m) => m.primitives).reduce((n, p) => n + source.json.accessors[p.attributes.POSITION].count, 0),
      parts: parts.map((p, i) => ({ i, vertices: p.positions.length, triangles: p.indices.length / 3,
        material: p.material, color: f(p.color), center: f(p.center), size: f(p.size), min: f(p.min), max: f(p.max) })) }, null, 2));
  }
}
