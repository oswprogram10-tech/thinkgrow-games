// Source geometry is retained exactly, including the hipped roofs, canopy posts,
// and the expanded shops' offset rooftop rooms. Split the source triangle soup
// into physical pieces before adding detail or baking shade.
import { readFileSync } from 'node:fs';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const key = (v) => v.map((n) => n.toFixed(5)).join(',');

export function sourceParts(short) {
  const bytes = readFileSync(ROOT + short + '.glb');
  const jsonSize = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonSize));
  const binary = bytes.subarray(28 + jsonSize);
  function values(index) {
    if (index === undefined) return null;
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const method = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const v = binary[method]((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * size) + k * size);
      return a.normalized ? v / (a.componentType === 5121 ? 255 : 65535) : v;
    }));
  }
  if (gltf.nodes.some((n) => n.matrix || n.rotation || n.scale || n.translation?.some(Boolean))) {
    throw Error('bld118 source geometry requires identity node transforms');
  }
  const parts = [];
  for (const mesh of gltf.meshes) for (const prim of mesh.primitives) {
    const positions = values(prim.attributes.POSITION), normals = values(prim.attributes.NORMAL);
    const colors = values(prim.attributes.COLOR_0), sourceUvs = values(prim.attributes.TEXCOORD_0);
    const indices = values(prim.indices)?.flat() || positions.map((_, i) => i);
    const parent = indices.map((_, i) => i), shared = new Map();
    const find = (i) => parent[i] === i ? i : (parent[i] = find(parent[i]));
    for (let i = 0; i < indices.length; i += 3) {
      for (let k = 1; k < 3; k++) parent[find(i + k)] = find(i);
      for (let k = 0; k < 3; k++) {
        const v = indices[i + k], id = key(positions[v]) + '/' + key(colors?.[v] || [1, 1, 1, 1]);
        if (shared.has(id)) parent[find(i)] = find(shared.get(id));
        else shared.set(id, i);
      }
    }
    const groups = new Map();
    indices.forEach((v, i) => {
      const root = find(i);
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root).push(v);
    });
    const definition = gltf.materials[prim.material];
    const base = definition.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    for (const group of groups.values()) {
      const P = [], N = [], U = [], I = [], unique = new Map();
      for (const index of group) {
        const p = positions[index], n = normals?.[index] || [0, 1, 0];
        const uv = sourceUvs?.[index] || (Math.abs(n[1]) > .6 ? [p[0], p[2]] : Math.abs(n[0]) > .6 ? [p[2], p[1]] : [p[0], p[1]]);
        const id = key([...p, ...n, ...uv]);
        if (!unique.has(id)) {
          unique.set(id, P.length / 3); P.push(...p); N.push(...n); U.push(...uv);
        }
        I.push(unique.get(id));
      }
      const min = [0, 1, 2].map((k) => Math.min(...P.filter((_, i) => i % 3 === k)));
      const max = [0, 1, 2].map((k) => Math.max(...P.filter((_, i) => i % 3 === k)));
      const vertex = colors?.[group[0]] || [1, 1, 1, 1];
      parts.push({ positions: P, normals: N, uvs: U, indices: I, box: { min, max },
        sourceMaterial: prim.material, sourceColor: base.map((v, i) => v * (vertex[i] ?? 1)),
        sourceAlpha: definition.alphaMode, metallic: definition.pbrMetallicRoughness?.metallicFactor || 0 });
    }
  }
  return parts;
}

export function bounds(part) {
  const { min, max } = part.box;
  return { x: (min[0] + max[0]) / 2, y: (min[1] + max[1]) / 2, z: (min[2] + max[2]) / 2,
    w: max[0] - min[0], h: max[1] - min[1], d: max[2] - min[2] };
}
