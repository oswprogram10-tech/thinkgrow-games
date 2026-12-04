// Retain every source landmark component, including its crown, bracing and glass.
// Weld repeated triangle vertices without changing geometry or part thickness.
import { readFileSync } from 'node:fs';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function readGlb(file) {
  const bytes = readFileSync(file), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length).toString('utf8'));
  const binary = bytes.subarray(28 + length);
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const stride = view.byteStride || width * size, offset = (view.byteOffset || 0) + (a.byteOffset || 0);
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const value = binary[read](offset + i * stride + k * size);
      return a.normalized && a.componentType !== 5126 ? value / (2 ** (8 * size) - 1) : value;
    }));
  }
  return { bytes, json, accessor };
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

export function originalParts(short) {
  const { json, accessor } = readGlb(`${ORIGINALS}/${short}.glb`);
  if (json.nodes.length !== 1 || json.nodes[0].rotation || json.nodes[0].scale || json.nodes[0].translation?.some(v => v !== 0)) {
    throw Error('Unexpected source transform');
  }
  const parts = [];
  for (const primitive of json.meshes[0].primitives) {
    const P = accessor(primitive.attributes.POSITION), N = accessor(primitive.attributes.NORMAL);
    const C = accessor(primitive.attributes.COLOR_0);
    const I = primitive.indices === undefined ? P.map((_, i) => i) : accessor(primitive.indices).flat();
    const parents = Array.from({ length: I.length / 3 }, (_, i) => i), seen = new Map();
    const root = t => { while (parents[t] !== t) { parents[t] = parents[parents[t]]; t = parents[t]; } return t; };
    for (let t = 0; t < parents.length; t++) for (let k = 0; k < 3; k++) {
      const v = I[3 * t + k], key = [...P[v], ...C[v]].map(x => x.toFixed(6)).join('/');
      if (seen.has(key)) parents[root(t)] = root(seen.get(key));
      else seen.set(key, t);
    }
    const groups = new Map();
    for (let t = 0; t < parents.length; t++) {
      const r = root(t);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(t);
    }
    for (const triangles of groups.values()) {
      const positions = [], normals = [], uvs = [], indices = [], vertices = new Map();
      for (const t of triangles) for (const v of I.slice(3 * t, 3 * t + 3)) {
        const key = [...P[v], ...N[v]].map(x => x.toFixed(6)).join('/');
        if (!vertices.has(key)) {
          vertices.set(key, positions.length / 3);
          positions.push(...P[v]); normals.push(...N[v]); uvs.push(0, 0);
        }
        indices.push(vertices.get(key));
      }
      const pbr = json.materials[primitive.material].pbrMetallicRoughness;
      const factor = pbr.baseColorFactor || [1, 1, 1, 1], sourceColor = C[I[3 * triangles[0]]];
      const color = [0, 1, 2].map(k => sourceColor[k] * factor[k] * (1 - (pbr.metallicFactor > 0.3 ? pbr.metallicFactor : 0)));
      color.push(factor[3] ?? 1);
      parts.push({ positions, normals, uvs, indices, color, sourceMaterial: primitive.material,
        alpha: json.materials[primitive.material].alphaMode === 'BLEND' ? 'blend' : undefined, box: bounds(positions) });
    }
  }
  return parts;
}

if (process.argv[1]?.endsWith('_bundle-bld063-source.mjs')) {
  for (const n of [13, 14, 15, 16]) {
    const parts = originalParts(`landmark-sky-${n}-v1`), colors = new Map();
    for (const p of parts) {
      const key = p.color.map(v => +v.toFixed(5)).join(',');
      if (!colors.has(key)) colors.set(key, { color: key, count: 0, points: 0, examples: [] });
      const c = colors.get(key); c.count++; c.points += p.positions.length / 3;
      if (c.examples.length < 6) c.examples.push({ i: parts.indexOf(p), min: p.box.min.map(v => +v.toFixed(4)), max: p.box.max.map(v => +v.toFixed(4)) });
    }
    console.log(JSON.stringify({ n, parts: parts.length, points: parts.reduce((sum, p) => sum + p.positions.length / 3, 0), colors: [...colors.values()] }, null, 2));
  }
}
