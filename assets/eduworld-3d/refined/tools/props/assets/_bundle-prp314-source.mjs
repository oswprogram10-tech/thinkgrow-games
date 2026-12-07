import { readFileSync } from 'node:fs';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

// Split the source's merged triangle soup into its actual connected, coloured parts.
// The lesson geometry is retained directly, including every numeral, wire and gate.
export function readOriginal(short) {
  const file = readFileSync(`${ORIGINALS}${short}.glb`);
  const jsonLength = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + jsonLength).toString());
  const binary = file.subarray(28 + jsonLength);
  const accessor = (index) => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const out = [];
    for (let i = 0; i < a.count; i++) {
      const row = [];
      for (let k = 0; k < width; k++) {
        let value = binary[read]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * bytes) + k * bytes);
        if (a.normalized) value /= { 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType];
        row.push(value);
      }
      out.push(row);
    }
    return out;
  };
  const components = [];
  for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = accessor(primitive.attributes.NORMAL);
    const colors = accessor(primitive.attributes.COLOR_0);
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const parent = positions.map((_, i) => i);
    const find = (i) => parent[i] === i ? i : (parent[i] = find(parent[i]));
    const join = (a, b) => { parent[find(a)] = find(b); };
    const touched = new Map();
    positions.forEach((p, i) => {
      const key = [...p.map((n) => Math.round(n * 1e6)), ...colors[i].map((n) => Math.round(n * 1e6))].join(',');
      if (touched.has(key)) join(i, touched.get(key));
      else touched.set(key, i);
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
    for (const triangleIndices of groups.values()) {
      const P = [], N = [], I = [], vertices = new Map();
      for (const source of triangleIndices) {
        const key = [...positions[source], ...normals[source]].map((v) => Math.round(v * 1e7)).join(',');
        if (!vertices.has(key)) {
          vertices.set(key, P.length / 3); P.push(...positions[source]); N.push(...normals[source]);
        }
        I.push(vertices.get(key));
      }
      const min = [0, 1, 2].map((k) => Math.min(...P.filter((_, i) => i % 3 === k)));
      const max = [0, 1, 2].map((k) => Math.max(...P.filter((_, i) => i % 3 === k)));
      const unique = [0, 1, 2].map((k) => new Set(P.filter((_, i) => i % 3 === k).map((v) => Math.round(v * 1e6))).size);
      const pbr = json.materials[primitive.material].pbrMetallicRoughness;
      const color = colors[triangleIndices[0]].map((v, k) => v * (pbr.baseColorFactor?.[k] ?? 1));
      components.push({
        id: components.length, sourceMaterial: primitive.material, color,
        metallic: pbr.metallicFactor ?? 1, positions: P, normals: N, indices: I,
        min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v),
        isBox: unique.every((n) => n === 2),
      });
    }
  }
  return { json, components };
}
