// Preserve the catalog meshes, including their original roofs and offset entrances.
import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

export function sourceComponents(short) {
  const file = readFileSync(ORIGINALS + short + '.glb');
  const jsonLength = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + jsonLength).toString());
  const binary = file.subarray(28 + jsonLength);
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const value = binary[read]((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * bytes) + k * bytes);
      return a.normalized ? value / (a.componentType === 5121 ? 255 : 65535) : value;
    }));
  }
  const result = [];
  for (const primitive of json.meshes[0].primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = accessor(primitive.attributes.NORMAL);
    const colors = accessor(primitive.attributes.COLOR_0);
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const count = indices.length / 3, parent = Array.from({ length: count }, (_, i) => i), seen = new Map();
    const root = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    for (let t = 0; t < count; t++) for (let k = 0; k < 3; k++) {
      const i = indices[t * 3 + k];
      const key = positions[i].map(v => v.toFixed(5)).join(',') + '/' + colors[i].map(v => v.toFixed(4)).join(',');
      if (seen.has(key)) parent[root(t)] = root(seen.get(key)); else seen.set(key, t);
    }
    const groups = new Map();
    for (let t = 0; t < count; t++) {
      const key = root(t);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...indices.slice(t * 3, t * 3 + 3));
    }
    for (const indices of groups.values()) {
      const p = indices.flatMap(i => positions[i]), n = indices.flatMap(i => normals[i]);
      const min = [0, 1, 2].map(k => Math.min(...indices.map(i => positions[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...indices.map(i => positions[i][k])));
      result.push({ positions: p, normals: n, color: colors[indices[0]], min, max, sourceMaterial: primitive.material });
    }
  }
  return result;
}

export function importSource(components, materialFor, omit = () => false) {
  for (const component of components) {
    if (omit(component)) continue;
    const { positions, normals, min, max } = component;
    allParts().push({
      material: materialFor(component), positions, normals,
      uvs: positions.flatMap((_, i) => i % 3 ? [] : [positions[i], positions[i + 1]]),
      indices: Array.from({ length: positions.length / 3 }, (_, i) => i),
      box: { min: [...min], max: [...max] },
    });
  }
}
