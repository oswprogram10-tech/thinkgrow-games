// Retain the catalog geometry, including the hipped A roof and the gabled B roof room.
// Split its triangle soup into physical pieces so the shade bake sees individual parts.
import { readFileSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const rounded = (values) => values.map((v) => v.toFixed(5)).join(',');

export function originalParts(short) {
  const bytes = readFileSync(ORIGINALS + short + '.glb');
  const jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const binary = bytes.subarray(28 + jsonLength);
  function accessor(index) {
    if (index === undefined) return null;
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytesPer = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const out = [];
    for (let i = 0; i < a.count; i++) {
      const values = [];
      for (let j = 0; j < width; j++) {
        let value = binary[read]((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * bytesPer) + j * bytesPer);
        if (a.normalized) value /= a.componentType === 5121 ? 255 : 65535;
        values.push(value);
      }
      out.push(values);
    }
    return out;
  }
  if (gltf.nodes.some((n) => n.matrix || n.rotation || n.scale || n.translation?.some(Boolean))) {
    throw new Error('This bundle expects the original identity node transforms.');
  }
  const parts = [];
  for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = accessor(primitive.attributes.NORMAL);
    const uvs = accessor(primitive.attributes.TEXCOORD_0);
    const colors = accessor(primitive.attributes.COLOR_0);
    const indices = accessor(primitive.indices)?.flat() || positions.map((_, i) => i);
    const parents = indices.map((_, i) => i), shared = new Map();
    const find = (i) => parents[i] === i ? i : (parents[i] = find(parents[i]));
    for (let i = 0; i < indices.length; i += 3) {
      for (let j = 1; j < 3; j++) parents[find(i + j)] = find(i);
      for (let j = 0; j < 3; j++) {
        const n = indices[i + j], key = rounded(colors?.[n] || [1, 1, 1, 1]) + '/' + rounded(positions[n]);
        if (shared.has(key)) parents[find(i)] = find(shared.get(key));
        else shared.set(key, i);
      }
    }
    const groups = new Map();
    indices.forEach((n, i) => {
      const root = find(i);
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root).push(n);
    });
    for (const group of groups.values()) {
      const P = [], N = [], U = [], I = [], vertices = new Map();
      for (const i of group) {
        const p = positions[i], normal = normals?.[i] || [0, 1, 0];
        const uv = uvs?.[i] || (Math.abs(normal[1]) > 0.7 ? [p[0], p[2]] : Math.abs(normal[0]) > 0.7 ? [p[2], p[1]] : [p[0], p[1]]);
        const key = rounded([...p, ...normal, ...uv]);
        if (!vertices.has(key)) {
          vertices.set(key, P.length / 3);
          P.push(...p); N.push(...normal); U.push(...uv);
        }
        I.push(vertices.get(key));
      }
      const min = [0, 1, 2].map((k) => Math.min(...P.filter((_, i) => i % 3 === k)));
      const max = [0, 1, 2].map((k) => Math.max(...P.filter((_, i) => i % 3 === k)));
      const definition = gltf.materials[primitive.material];
      const base = definition.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
      const vertex = colors?.[group[0]] || [1, 1, 1, 1];
      parts.push({
        material: primitive.material, positions: P, normals: N, uvs: U, indices: I,
        box: { min, max }, sourceColor: base.map((v, i) => v * (vertex[i] ?? 1)),
        sourceAlpha: definition.alphaMode,
      });
    }
  }
  return parts;
}

export function bounds(part) {
  const { min, max } = part.box;
  return { x: (min[0] + max[0]) / 2, y: (min[1] + max[1]) / 2, z: (min[2] + max[2]) / 2,
    w: max[0] - min[0], h: max[1] - min[1], d: max[2] - min[2] };
}
