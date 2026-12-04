// Retain the authored hip roof, rooftop gable, canopy wings, posts and window trims.
import { readFileSync } from 'node:fs';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  positions.forEach((v, i) => { min[i % 3] = Math.min(min[i % 3], v); max[i % 3] = Math.max(max[i % 3], v); });
  return { min, max };
}

export function originalParts(short) {
  const bytes = readFileSync(`${ROOT}/${short}.glb`);
  let json, binary;
  for (let at = 12; at < bytes.length;) {
    const length = bytes.readUInt32LE(at), type = bytes.readUInt32LE(at + 4);
    at += 8;
    if (type === 0x4e4f534a) json = JSON.parse(bytes.subarray(at, at + length));
    if (type === 0x004e4942) binary = bytes.subarray(at, at + length);
    at += length;
  }
  if (json.nodes.length !== 1 || json.nodes[0].translation?.some(v => v !== 0)
    || json.nodes[0].rotation || json.nodes[0].scale) throw Error('Unexpected bag-repair-shop transform');
  const accessor = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const method = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const value = binary[method]((view.byteOffset || 0) + (a.byteOffset || 0)
        + i * (view.byteStride || width * size) + k * size);
      return a.normalized && a.componentType !== 5126 ? value / (2 ** (8 * size) - 1) : value;
    }));
  };
  const parts = [];
  for (const primitive of json.meshes[0].primitives) {
    const P = accessor(primitive.attributes.POSITION), N = accessor(primitive.attributes.NORMAL);
    const C = accessor(primitive.attributes.COLOR_0);
    const I = primitive.indices === undefined ? P.map((_, i) => i) : accessor(primitive.indices).flat();
    const parents = Array.from({ length: I.length / 3 }, (_, i) => i), seen = new Map();
    const root = i => { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; };
    for (let t = 0; t < parents.length; t++) for (const v of I.slice(t * 3, t * 3 + 3)) {
      const key = [...P[v], ...C[v]].map(n => n.toFixed(6)).join('/');
      if (seen.has(key)) parents[root(t)] = root(seen.get(key));
      else seen.set(key, t);
    }
    const groups = new Map();
    for (let t = 0; t < parents.length; t++) {
      const r = root(t);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(t);
    }
    for (const triangles of groups.values()) {
      const positions = [], normals = [], uvs = [], indices = [], vertices = new Map();
      const sourceIndices = triangles.flatMap(t => I.slice(t * 3, t * 3 + 3));
      for (const v of sourceIndices) {
        const p = P[v], n = N[v], key = [...p, ...n].map(x => x.toFixed(6)).join('/');
        if (!vertices.has(key)) {
          vertices.set(key, positions.length / 3); positions.push(...p); normals.push(...n);
          const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
          uvs.push((axis === 0 ? p[2] : p[0]) / 0.6, (axis === 1 ? p[2] : p[1]) / 0.6);
        }
        indices.push(vertices.get(key));
      }
      const material = json.materials[primitive.material], pbr = material.pbrMetallicRoughness;
      const color = C[sourceIndices[0]].map((v, i) => v * (pbr.baseColorFactor?.[i] ?? 1));
      if (pbr.metallicFactor > 0.3) for (let i = 0; i < 3; i++) color[i] *= 1 - pbr.metallicFactor;
      parts.push({ positions, normals, uvs, indices, color, sourceMaterial: primitive.material,
        sourceStart: Math.min(...sourceIndices), alpha: material.alphaMode === 'BLEND' ? 'blend' : undefined,
        box: bounds(positions) });
    }
  }
  return parts;
}
