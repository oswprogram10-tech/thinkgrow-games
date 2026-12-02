// Read each mascot's own geometry and vertex colours, preserving its pose.
import { readFileSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const dimensions = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const formats = {
  5121: ['readUInt8', 1, 255], 5123: ['readUInt16LE', 2, 65535],
  5125: ['readUInt32LE', 4, 4294967295], 5126: ['readFloatLE', 4, 1],
};

export function readSource(row) {
  const buffer = readFileSync(ORIGINALS + row.short + '.glb');
  const jsonLength = buffer.readUInt32LE(12);
  const gltf = JSON.parse(buffer.subarray(20, 20 + jsonLength));
  const binary = 28 + jsonLength;
  const accessor = (index) => {
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
    const [reader, bytes, divisor] = formats[a.componentType];
    const width = dimensions[a.type], stride = view.byteStride || width * bytes;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
      buffer[reader](binary + (view.byteOffset || 0) + (a.byteOffset || 0) + i * stride + k * bytes) /
      (a.normalized ? divisor : 1)));
  };
  const components = [];
  for (const primitive of gltf.meshes[0].primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = accessor(primitive.attributes.NORMAL);
    const colours = accessor(primitive.attributes.COLOR_0);
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const parent = positions.map((_, i) => i), seen = new Map();
    const find = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const join = (a, b) => { parent[find(a)] = find(b); };
    for (let i = 0; i < positions.length; i++) {
      const key = positions[i].map(v => v.toFixed(6)).join(',') + ':' + colours[i].slice(0, 3).map(v => v.toFixed(5)).join(',');
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
    }
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const root = find(indices[i]);
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root).push(indices[i], indices[i + 1], indices[i + 2]);
    }
    for (const group of groups.values()) {
      const ids = [...new Set(group)], remap = new Map(ids.map((v, i) => [v, i]));
      const p = ids.map(i => positions[i]), n = ids.map(i => normals[i]);
      const min = [0, 1, 2].map(k => Math.min(...p.map(v => v[k])));
      const max = [0, 1, 2].map(k => Math.max(...p.map(v => v[k])));
      components.push({ sourceMaterial: primitive.material, colour: colours[ids[0]].slice(0, 3),
        positions: p, normals: n, indices: group.map(i => remap.get(i)), min, max,
        centre: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) });
    }
  }
  return { components, nodes: gltf.nodes };
}

export function sourceSummary(row) {
  return readSource(row).components.map((c, i) => ({ i, material: c.sourceMaterial,
    rgb: c.colour.map(v => Math.round(v * 255)), vertices: c.positions.length,
    min: c.min.map(v => +v.toFixed(5)), max: c.max.map(v => +v.toFixed(5)) }));
}
