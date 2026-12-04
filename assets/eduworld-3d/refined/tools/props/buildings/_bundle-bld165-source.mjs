// Original-mesh inspection and preservation for the C05 ice cream / gelato bundle.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { allParts } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

export function readGlb(file) {
  const bytes = readFileSync(file), jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const bin = bytes.subarray(28 + jsonLength);
  function accessor(index) {
    if (index === undefined) return null;
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const size = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const fn = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const n = bin[fn]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * size) + k * size);
      return a.normalized ? n / (a.componentType === 5121 ? 255 : 65535) : n;
    }));
  }
  return { bytes, json, accessor };
}

export function sourceComponents(short) {
  const { json, accessor } = readGlb(ORIGINALS + short + '.glb'), result = [];
  // These source GLBs contain a single mesh in an identity node.
  for (const primitive of json.meshes[0].primitives) {
    const P = accessor(primitive.attributes.POSITION), N = accessor(primitive.attributes.NORMAL);
    const C = accessor(primitive.attributes.COLOR_0) || P.map(() => [1, 1, 1, 1]);
    const U = accessor(primitive.attributes.TEXCOORD_0);
    const I = accessor(primitive.indices)?.flat() || P.map((_, i) => i);
    const count = I.length / 3, parents = Array.from({ length: count }, (_, i) => i), seen = new Map();
    function root(i) { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; }
    for (let t = 0; t < count; t++) for (const i of I.slice(t * 3, t * 3 + 3)) {
      const key = P[i].map(v => v.toFixed(5)).join(',') + '/' + C[i].map(v => v.toFixed(5)).join(',');
      if (seen.has(key)) parents[root(t)] = root(seen.get(key)); else seen.set(key, t);
    }
    const groups = new Map();
    for (let t = 0; t < count; t++) {
      const key = root(t);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...I.slice(t * 3, t * 3 + 3));
    }
    for (const indices of groups.values()) {
      const used = [...new Set(indices)], remap = new Map(used.map((i, j) => [i, j]));
      const min = [0, 1, 2].map(k => Math.min(...used.map(i => P[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...used.map(i => P[i][k])));
      const material = json.materials[primitive.material] || {};
      result.push({
        positions: used.flatMap(i => P[i]), normals: used.flatMap(i => N[i]),
        uvs: used.flatMap(i => U ? U[i] : [P[i][0] + P[i][2], P[i][1]]),
        indices: indices.map(i => remap.get(i)), color: C[used[0]], material,
        min, max, center: min.map((v, k) => (v + max[k]) / 2), size: max.map((v, k) => v - min[k]),
      });
    }
  }
  return result;
}

export function importComponent(c, material) {
  const p = {
    material, positions: [...c.positions], normals: [...c.normals],
    uvs: [...c.uvs], indices: [...c.indices],
    box: { min: [...c.min], max: [...c.max] },
  };
  allParts().push(p);
  return p;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const short of process.argv.slice(2)) {
    const { json } = readGlb(ORIGINALS + short + '.glb');
    console.log('\n' + short, JSON.stringify({ nodes: json.nodes, materials: json.materials }));
    for (const [i, c] of sourceComponents(short).entries()) {
      console.log(i, 'color', c.color.map(v => +v.toFixed(4)), 'center', c.center.map(v => +v.toFixed(5)),
        'size', c.size.map(v => +v.toFixed(5)), 'bounds', c.min.map(v => +v.toFixed(5)), c.max.map(v => +v.toFixed(5)), 'points', c.positions.length / 3);
    }
  }
}
