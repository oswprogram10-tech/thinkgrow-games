import { readFileSync } from 'node:fs';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

// Read each variant independently: the meaningful colours are in COLOR_0,
// multiplied by its own material. Keep the lesson meshes in source coordinates.
export function readOriginal(short) {
  const file = readFileSync(`${ORIGINALS}${short}.glb`);
  const length = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + length).toString());
  const binary = file.subarray(28 + length);
  const accessor = (index) => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const n = binary[read]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * bytes) + k * bytes);
      return a.normalized ? n / (2 ** (8 * bytes) - 1) : n;
    }));
  };
  const components = [];
  for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
    const positions = accessor(primitive.attributes.POSITION), normals = accessor(primitive.attributes.NORMAL);
    const colors = accessor(primitive.attributes.COLOR_0), indices = accessor(primitive.indices).flat();
    const parents = positions.map((_, i) => i);
    const find = (i) => parents[i] === i ? i : (parents[i] = find(parents[i]));
    const join = (a, b) => { parents[find(a)] = find(b); };
    const seen = new Map();
    positions.forEach((p, i) => {
      const key = [...p, ...colors[i]].map((n) => Math.round(n * 1e6)).join(',');
      if (seen.has(key)) join(i, seen.get(key));
      else seen.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) {
      join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]);
    }
    const groups = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const root = find(indices[i]);
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root).push(...indices.slice(i, i + 3));
    }
    for (const triangles of groups.values()) {
      const P = [], N = [], I = [], unique = new Map();
      for (const index of triangles) {
        const key = [...positions[index], ...normals[index]].map((n) => Math.round(n * 1e7)).join(',');
        if (!unique.has(key)) {
          unique.set(key, P.length / 3); P.push(...positions[index]); N.push(...normals[index]);
        }
        I.push(unique.get(key));
      }
      const min = [0, 1, 2].map((k) => Math.min(...P.filter((_, i) => i % 3 === k)));
      const max = [0, 1, 2].map((k) => Math.max(...P.filter((_, i) => i % 3 === k)));
      const pbr = json.materials[primitive.material].pbrMetallicRoughness;
      const color = colors[triangles[0]].map((v, k) => v * (pbr.baseColorFactor?.[k] ?? 1));
      components.push({
        id: components.length, sourceMaterial: primitive.material,
        color: [...color.slice(0, 3), 1], alpha: color[3], metallic: pbr.metallicFactor ?? 1,
        doubleSided: json.materials[primitive.material].doubleSided === true,
        positions: P, normals: N, indices: I, min, max,
        center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v),
        isBox: [0, 1, 2].every((k) => new Set(P.filter((_, i) => i % 3 === k).map((n) => Math.round(n * 1e6))).size === 2),
      });
    }
  }
  return { json, components };
}
