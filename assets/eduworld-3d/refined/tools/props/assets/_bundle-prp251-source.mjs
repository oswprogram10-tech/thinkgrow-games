// Read the bundle's own originals, including the colours stored on their vertices.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
export const SHORTS = ['falcon', 'eagle', 'parrot', 'owl', 'toucan', 'ostrich'].map((s) => `a160-${s}-001-v1`);

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

export function loadOriginal(short) {
  const data = readFileSync(`${ORIGINALS}${short}.glb`), jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString()), bin = data.subarray(28 + jsonLength);
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const dim = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType], out = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < dim; k++) {
      const at = (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || dim * bytes) + k * bytes;
      let n = a.componentType === 5126 ? bin.readFloatLE(at) : a.componentType === 5125 ? bin.readUInt32LE(at) : a.componentType === 5123 ? bin.readUInt16LE(at) : bin[at];
      if (a.normalized && a.componentType !== 5126) n /= a.componentType === 5121 ? 255 : 65535;
      out.push(n);
    }
    return out;
  }
  const components = [];
  for (const primitive of json.meshes[0].primitives) {
    const positions = accessor(primitive.attributes.POSITION), colours = accessor(primitive.attributes.COLOR_0);
    const originalNormals = accessor(primitive.attributes.NORMAL), indices = accessor(primitive.indices);
    const stride = json.accessors[primitive.attributes.COLOR_0].type === 'VEC4' ? 4 : 3;
    const factor = json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1];
    const parent = Array.from({ length: indices.length / 3 }, (_, i) => i), vertices = new Map();
    const root = (n) => { while (parent[n] !== n) { parent[n] = parent[parent[n]]; n = parent[n]; } return n; };
    for (let t = 0; t < indices.length / 3; t++) for (let k = 0; k < 3; k++) {
      const i = indices[t * 3 + k];
      const key = positions.slice(i * 3, i * 3 + 3).map((v) => v.toFixed(6)).join(',') + '/' + colours.slice(i * stride, i * stride + 3).map((v) => v.toFixed(5)).join(',');
      if (vertices.has(key)) parent[root(t)] = root(vertices.get(key)); else vertices.set(key, t);
    }
    const groups = new Map();
    for (let t = 0; t < indices.length / 3; t++) {
      const r = root(t);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(...indices.slice(t * 3, t * 3 + 3));
    }
    for (const group of groups.values()) {
      const p = group.flatMap((i) => positions.slice(i * 3, i * 3 + 3));
      const colour = colours.slice(group[0] * stride, group[0] * stride + 3).map((v, k) => v * factor[k]);
      components.push({ index: components.length, material: json.materials[primitive.material].name, colour, positions: p,
        normals: group.flatMap((i) => originalNormals.slice(i * 3, i * 3 + 3)), triangles: group.length / 3, ...bounds(p) });
    }
  }
  return { short, json, components, nodes: json.nodes, ...bounds(components.flatMap((c) => c.positions)) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const short of SHORTS) {
    const source = loadOriginal(short);
    console.log(short, 'bounds', source.size.map((v) => +v.toFixed(5)));
    for (const part of source.components) console.log(JSON.stringify({ part: part.index, triangles: part.triangles,
      colour: part.colour.map((v) => +v.toFixed(5)), center: part.center.map((v) => +v.toFixed(5)), size: part.size.map((v) => +v.toFixed(5)) }));
  }
}
