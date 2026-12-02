import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const types = { 5120: [1, 'readInt8'], 5121: [1, 'readUInt8'], 5122: [2, 'readInt16LE'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] };

export function readGlb(file) {
  const bytes = readFileSync(file);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const binary = bytes.subarray(28 + jsonLength);
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const [size, read] = types[a.componentType], width = widths[a.type];
    const stride = view.byteStride || size * width, offset = (view.byteOffset || 0) + (a.byteOffset || 0);
    const divisor = a.normalized ? (a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 1) : 1;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => binary[read](offset + i * stride + k * size) / divisor));
  }
  return { json, accessor, bytes: bytes.length };
}

export function sourceParts(short, geometry = false) {
  const { json, accessor } = readGlb(`${ORIGINALS}/${short}.glb`);
  const components = [];
  for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = primitive.attributes.NORMAL !== undefined ? accessor(primitive.attributes.NORMAL) : positions.map(() => [0, 1, 0]);
    const colors = primitive.attributes.COLOR_0 !== undefined ? accessor(primitive.attributes.COLOR_0) : positions.map(() => [1, 1, 1, 1]);
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const parent = positions.map((_, i) => i), unique = new Map();
    const root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
    const join = (a, b) => { parent[root(b)] = root(a); };
    for (let i = 0; i < positions.length; i++) {
      const key = positions[i].map(v => v.toFixed(5)).join(',') + ':' + colors[i].map(v => v.toFixed(4)).join(',');
      if (unique.has(key)) join(i, unique.get(key)); else unique.set(key, i);
    }
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < positions.length; i++) { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); }
    for (const group of groups.values()) {
      const min = [0, 1, 2].map(k => Math.min(...group.map(i => positions[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...group.map(i => positions[i][k])));
      const pbr = json.materials[primitive.material].pbrMetallicRoughness;
      const color = colors[group[0]].slice(0, 3).map((v, k) => v * (pbr.baseColorFactor?.[k] ?? 1));
      const part = { material: primitive.material, metallic: pbr.metallicFactor ?? 1, color, min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v), points: group.length };
      if (geometry) {
        const remap = new Map(group.map((value, i) => [value, i]));
        part.positions = group.flatMap(i => positions[i]);
        part.normals = group.flatMap(i => normals[i]);
        part.indices = indices.filter(i => remap.has(i)).map(i => remap.get(i));
      }
      components.push(part);
    }
  }
  return components;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const suffix of ['002', '003', '001']) {
    console.log(`SOURCE ${suffix}`);
    sourceParts(`prop-street-drinkingfountain-${suffix}`).forEach((part, index) => console.log(JSON.stringify({ index, ...part })));
  }
}
