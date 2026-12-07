// Measure each variant independently: the source's vertex colours are part of its material.
import { readFile } from 'node:fs/promises';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const types = { 5121: ['readUInt8', 1, 255], 5123: ['readUInt16LE', 2, 65535], 5125: ['readUInt32LE', 4, 4294967295], 5126: ['readFloatLE', 4, 1] };

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, centre: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

export async function sourceOf(row) {
  const buffer = await readFile(ORIGINALS + row.short + '.glb');
  const length = buffer.readUInt32LE(12), gltf = JSON.parse(buffer.subarray(20, 20 + length));
  const binary = buffer.subarray(28 + length);
  const accessor = (index) => {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView], n = widths[a.type];
    const [read, bytes, unit] = types[a.componentType], result = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) {
      result.push(binary[read]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || n * bytes) + k * bytes) / (a.normalized ? unit : 1));
    }
    return result;
  };
  const components = [];
  for (const primitive of gltf.meshes[0].primitives) {
    const P = accessor(primitive.attributes.POSITION), N = accessor(primitive.attributes.NORMAL);
    const C = accessor(primitive.attributes.COLOR_0), channels = widths[gltf.accessors[primitive.attributes.COLOR_0].type];
    const count = P.length / 3, indices = primitive.indices === undefined ? Array.from({ length: count }, (_, i) => i) : accessor(primitive.indices);
    const parents = Array.from({ length: count }, (_, i) => i), vertices = new Map();
    const root = (i) => parents[i] === i ? i : (parents[i] = root(parents[i]));
    const join = (a, b) => { parents[root(b)] = root(a); };
    for (let i = 0; i < count; i++) {
      const key = P.slice(i * 3, i * 3 + 3).map((v) => v.toFixed(5)).join(',');
      if (vertices.has(key)) join(vertices.get(key), i); else vertices.set(key, i);
    }
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < count; i++) {
      const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i);
    }
    for (const ids of groups.values()) {
      const positions = ids.flatMap((i) => P.slice(i * 3, i * 3 + 3));
      const normals = ids.flatMap((i) => N.slice(i * 3, i * 3 + 3));
      const remap = new Map(ids.map((v, i) => [v, i]));
      const localIndices = indices.filter((i) => remap.has(i)).map((i) => remap.get(i));
      const material = gltf.materials[primitive.material], pbr = material.pbrMetallicRoughness;
      const color = [0, 1, 2].map((k) => C[ids[0] * channels + k] * pbr.baseColorFactor[k]);
      components.push({ positions, normals, indices: localIndices, ...bounds(positions), color,
        sourceMaterial: primitive.material, sourceName: material.name, metallic: pbr.metallicFactor ?? 1,
        transparent: material.alphaMode === 'BLEND', count: ids.length });
    }
  }
  return { components, bounds: bounds(components.flatMap((p) => p.positions)) };
}
