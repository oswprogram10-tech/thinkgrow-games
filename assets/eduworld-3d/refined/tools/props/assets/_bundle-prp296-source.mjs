// Read this bundle's own originals: colours live in COLOR_0, not just in the
// white material factors. Connected components retain each original part.
import { readFileSync } from 'node:fs';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

export function original(short) {
  const buffer = readFileSync(`${ORIGINALS}/${short}.glb`);
  const length = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + length));
  const binary = buffer.subarray(28 + length);
  const read = (index) => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const offset = (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * bytes) + k * bytes;
      const value = a.componentType === 5126 ? binary.readFloatLE(offset)
        : a.componentType === 5125 ? binary.readUInt32LE(offset)
          : a.componentType === 5123 ? binary.readUInt16LE(offset) : binary.readUInt8(offset);
      return a.normalized ? value / (a.componentType === 5121 ? 255 : 65535) : value;
    }));
  };
  const groups = json.meshes[0].primitives.map((primitive) => {
    const positions = read(primitive.attributes.POSITION), normals = read(primitive.attributes.NORMAL);
    const colors = read(primitive.attributes.COLOR_0), material = json.materials[primitive.material];
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : read(primitive.indices).flat();
    const parents = positions.map((_, i) => i), lookup = new Map();
    const root = (i) => parents[i] === i ? i : (parents[i] = root(parents[i]));
    const join = (a, b) => { parents[root(a)] = root(b); };
    positions.forEach((p, i) => {
      const key = p.map((n) => n.toFixed(6)).join();
      if (lookup.has(key)) join(i, lookup.get(key)); else lookup.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) {
      join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]);
    }
    const components = new Map();
    positions.forEach((_, i) => {
      const key = root(i);
      if (!components.has(key)) components.set(key, []);
      components.get(key).push(i);
    });
    return [...components.values()].map((ids) => {
      const P = ids.flatMap((i) => positions[i]), idsSet = new Set(ids), remap = new Map(ids.map((id, i) => [id, i]));
      const factor = material.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
      return {
        ...bounds(P), positions: P, normals: ids.flatMap((i) => normals[i]),
        indices: indices.filter((i) => idsSet.has(i)).map((i) => remap.get(i)),
        color: colors[ids[0]].slice(0, 3).map((c, k) => c * factor[k]),
        metallic: material.pbrMetallicRoughness?.metallicFactor || 0,
      };
    });
  });
  return { paint: groups[0], metal: groups[1], lesson: groups[2], acrylic: groups[3] || [], json };
}

export const srgb = (rgb) => rgb.map((c) => Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)));
export const hex = (rgb) => `#${srgb(rgb).map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')}`;
