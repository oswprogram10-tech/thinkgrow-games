// Read each variant's own vertex colours and disconnected original mesh parts.
// These library GLBs have an identity root transform; their colours are COLOR_0,
// rather than the white factors in the three shared original materials.
import { readFileSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

export function originalParts(short) {
  const bytes = readFileSync(`${ORIGINALS}${short}.glb`);
  const length = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + length).toString());
  const bin = bytes.subarray(length + 28);
  const accessor = (index) => {
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
    const dimensions = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytesPer = { 5126: 4, 5123: 2, 5121: 1 }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: dimensions }, (_, k) => {
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || dimensions * bytesPer) + k * bytesPer;
      let value = bytesPer === 4 ? bin.readFloatLE(offset) : bytesPer === 2 ? bin.readUInt16LE(offset) : bin.readUInt8(offset);
      if (a.normalized && a.componentType !== 5126) value /= bytesPer === 1 ? 255 : 65535;
      return value;
    }));
  };
  const parts = [];
  for (const primitive of gltf.meshes[0].primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = accessor(primitive.attributes.NORMAL);
    const colors = accessor(primitive.attributes.COLOR_0);
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const parent = positions.map((_, i) => i), seen = new Map();
    const root = (i) => parent[i] === i ? i : (parent[i] = root(parent[i]));
    const join = (a, b) => { parent[root(a)] = root(b); };
    positions.forEach((p, i) => {
      const key = `${p.map((v) => v.toFixed(5)).join(',')}/${colors[i].join(',')}`;
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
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
    for (const ids of components.values()) {
      const min = [0, 1, 2].map((k) => Math.min(...ids.map((i) => positions[i][k])));
      const max = [0, 1, 2].map((k) => Math.max(...ids.map((i) => positions[i][k])));
      const members = new Set(ids), remap = new Map(ids.map((id, i) => [id, i]));
      parts.push({
        material: primitive.material,
        metallic: gltf.materials[primitive.material].pbrMetallicRoughness.metallicFactor || 0,
        color: colors[ids[0]], count: ids.length, min, max,
        center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v),
        positions: ids.flatMap((i) => positions[i]), normals: ids.flatMap((i) => normals[i]),
        indices: indices.filter((i) => members.has(i)).map((i) => remap.get(i)),
      });
    }
  }
  return parts;
}
