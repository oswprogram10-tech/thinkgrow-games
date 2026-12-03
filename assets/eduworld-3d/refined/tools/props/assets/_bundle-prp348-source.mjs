import { readFileSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const readers = { 5121: ['readUInt8', 1, 255], 5123: ['readUInt16LE', 2, 65535], 5125: ['readUInt32LE', 4, 4294967295], 5126: ['readFloatLE', 4, 1] };
const keyOf = v => v.map(x => Math.round(x * 1e5)).join(',');

// The originals have one mesh with baked, per-part vertex colours. Recover
// connected pieces so their actual positions, diameters and colours remain
// authoritative, including the educational mechanism and sample geometry.
export function readOriginal(short) {
  const buffer = readFileSync(ORIGINALS + short + '.glb');
  const jsonEnd = 20 + buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, jsonEnd).toString());
  const binaryStart = jsonEnd + 8;
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const [read, bytes, denominator] = readers[a.componentType], width = widths[a.type];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const value = buffer[read](binaryStart + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * bytes) + k * bytes);
      return a.normalized ? value / denominator : value;
    }));
  }
  const pieces = [];
  for (const primitive of json.meshes[0].primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = accessor(primitive.attributes.NORMAL);
    const colors = accessor(primitive.attributes.COLOR_0);
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const parent = positions.map((_, i) => i), vertices = new Map();
    function root(i) { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; }
    function join(a, b) { parent[root(b)] = root(a); }
    for (let i = 0; i < positions.length; i++) {
      const key = keyOf(positions[i]) + '/' + keyOf(colors[i]);
      if (vertices.has(key)) join(i, vertices.get(key));
      else vertices.set(key, i);
    }
    for (let i = 0; i < indices.length; i += 3) {
      join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]);
    }
    const groups = new Map();
    for (let i = 0; i < positions.length; i++) {
      const k = root(i);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(i);
    }
    for (const group of groups.values()) {
      const remap = new Map(group.map((v, i) => [v, i]));
      const min = [0, 1, 2].map(k => Math.min(...group.map(i => positions[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...group.map(i => positions[i][k])));
      const material = json.materials[primitive.material];
      pieces.push({
        index: pieces.length, sourceMaterial: material.name,
        color: colors[group[0]].map((v, k) => v * (material.pbrMetallicRoughness.baseColorFactor?.[k] ?? 1)),
        metallic: material.pbrMetallicRoughness.metallicFactor || 0,
        alpha: material.alphaMode,
        positions: group.flatMap(i => positions[i]), normals: group.flatMap(i => normals[i]),
        uvs: group.flatMap(() => [0, 0]),
        indices: indices.filter(i => remap.has(i)).map(i => remap.get(i)),
        box: { min, max }, center: min.map((x, k) => (x + max[k]) / 2), size: min.map((x, k) => max[k] - x),
      });
    }
  }
  return pieces;
}

if (process.argv[2] === '--inspect-prp348') {
  for (const short of ['prop-edu-printer3d-003', 'prop-edu-printer3d-002']) {
    console.log(short);
    for (const p of readOriginal(short)) console.log(JSON.stringify({
      i: p.index, material: p.sourceMaterial, color: p.color.map(x => +x.toFixed(5)),
      count: p.positions.length / 3, center: p.center.map(x => +x.toFixed(5)), size: p.size.map(x => +x.toFixed(5)),
    }));
  }
}
