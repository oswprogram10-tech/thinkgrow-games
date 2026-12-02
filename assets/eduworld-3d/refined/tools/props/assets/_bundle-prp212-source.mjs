// The original mascot meshes are an atlas of disconnected, vertex-coloured parts.
// Read every variant independently: material factors alone are white in this set.
import { readFileSync } from 'node:fs';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
export const colourKey = c => c.map(v => Math.round(v * 255)).join(',');

export function boundsOf(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}

export function readOriginal(short) {
  const file = readFileSync(ROOT + short + '.glb');
  const jsonLength = file.readUInt32LE(12), gltf = JSON.parse(file.subarray(20, 20 + jsonLength));
  const binary = 28 + jsonLength;
  const accessor = index => {
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView], width = WIDTH[a.type];
    const bytes = a.componentType === 5121 ? 1 : a.componentType === 5123 ? 2 : 4;
    const read = a.componentType === 5126 ? 'readFloatLE' : a.componentType === 5125 ? 'readUInt32LE' : a.componentType === 5123 ? 'readUInt16LE' : 'readUInt8';
    const divisor = a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : a.componentType === 5125 ? 4294967295 : 1;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
      file[read](binary + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * bytes) + k * bytes) / (a.normalized ? divisor : 1)));
  };
  // These sources have one identity mesh node; fail loudly if a replacement needs transforms.
  const node = gltf.nodes.find(n => n.mesh === 0);
  if (node.matrix || node.rotation || node.scale || node.translation?.some(v => v !== 0)) throw Error('Unexpected original mesh transform: ' + short);
  const components = [];
  for (const primitive of gltf.meshes[0].primitives) {
    const positions = accessor(primitive.attributes.POSITION), normals = accessor(primitive.attributes.NORMAL);
    const factor = gltf.materials[primitive.material]?.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    const vertex = primitive.attributes.COLOR_0 === undefined ? positions.map(() => [1, 1, 1]) : accessor(primitive.attributes.COLOR_0);
    const colours = vertex.map(c => c.slice(0, 3).map((v, k) => v * factor[k]));
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const parent = positions.map((_, i) => i), seen = new Map();
    const find = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const join = (a, b) => { parent[find(a)] = find(b); };
    for (let i = 0; i < positions.length; i++) {
      const key = positions[i].map(v => v.toFixed(6)).join(',') + ':' + colourKey(colours[i]);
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
      const { min, max } = boundsOf(p.flat());
      components.push({ id: components.length, sourceMaterial: primitive.material,
        materialName: gltf.materials[primitive.material]?.name, colour: colours[ids[0]],
        positions: p, normals: n, indices: group.map(i => remap.get(i)), min, max,
        centre: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) });
    }
  }
  components.bounds = boundsOf(components.flatMap(c => c.positions.flat()));
  return components;
}
