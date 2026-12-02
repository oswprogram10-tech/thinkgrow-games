// The source geometry is also the lesson: retain every wire, terminal and fan angle.
import { readFileSync } from 'node:fs';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, c: min.map((v, k) => (v + max[k]) / 2), s: min.map((v, k) => max[k] - v) };
}

export function readGlb(file) {
  const data = readFileSync(file), jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  const binary = data.subarray(28 + jsonLength);
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const [bytes, read, divisor] = {
      5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535],
      5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1],
    }[a.componentType];
    const values = [];
    for (let i = 0; i < a.count; i++) for (let j = 0; j < width; j++) {
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * bytes) + j * bytes;
      values.push(binary[read](offset) / (a.normalized ? divisor : 1));
    }
    return { values, width, count: a.count };
  }
  return { json, accessor, bytes: data.length };
}

export function readOriginal(short) {
  const { json, accessor } = readGlb(`${ORIGINALS}/${short}.glb`);
  if (json.nodes.length !== 1 || json.nodes[0].matrix || json.nodes[0].rotation || json.nodes[0].scale ||
      (json.nodes[0].translation || []).some((v) => v !== 0)) throw Error('Unexpected source transform');
  const groups = json.meshes[0].primitives.map((primitive) => {
    const P = accessor(primitive.attributes.POSITION).values, N = accessor(primitive.attributes.NORMAL).values;
    const colors = accessor(primitive.attributes.COLOR_0), indices = primitive.indices === undefined
      ? Array.from({ length: P.length / 3 }, (_, i) => i) : accessor(primitive.indices).values;
    const parent = Array.from({ length: P.length / 3 }, (_, i) => i), weld = new Map();
    const root = (v) => {
      while (parent[v] !== v) { parent[v] = parent[parent[v]]; v = parent[v]; }
      return v;
    };
    const union = (a, b) => { parent[root(a)] = root(b); };
    for (let i = 0; i < P.length / 3; i++) {
      const key = P.slice(i * 3, i * 3 + 3).map((v) => v.toFixed(5)).join(',');
      if (weld.has(key)) union(i, weld.get(key)); else weld.set(key, i);
    }
    for (let i = 0; i < indices.length; i += 3) {
      union(indices[i], indices[i + 1]); union(indices[i], indices[i + 2]);
    }
    const components = new Map();
    for (const index of indices) {
      const key = root(index);
      if (!components.has(key)) components.set(key, []);
      components.get(key).push(index);
    }
    return [...components.values()].map((sourceIndices) => {
      const positions = [], normals = [], local = [], vertices = new Map();
      for (const i of sourceIndices) {
        const key = [...P.slice(i * 3, i * 3 + 3), ...N.slice(i * 3, i * 3 + 3)].join(',');
        if (!vertices.has(key)) {
          vertices.set(key, positions.length / 3);
          positions.push(...P.slice(i * 3, i * 3 + 3)); normals.push(...N.slice(i * 3, i * 3 + 3));
        }
        local.push(vertices.get(key));
      }
      const pbr = json.materials[primitive.material].pbrMetallicRoughness;
      const first = sourceIndices[0], color = colors.values.slice(first * colors.width, first * colors.width + 3)
        .map((v, k) => v * (pbr.baseColorFactor?.[k] ?? 1));
      for (const i of sourceIndices) for (let k = 0; k < 3; k++) {
        if (Math.abs(colors.values[i * colors.width + k] * (pbr.baseColorFactor?.[k] ?? 1) - color[k]) > 1e-5)
          throw Error('Mixed source colours in one component');
      }
      return { positions, normals, indices: local, color, metallic: pbr.metallicFactor ?? 1, ...bounds(positions) };
    });
  });
  return { groups, json };
}
