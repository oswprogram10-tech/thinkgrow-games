// Read only this bundle's source models, retaining their per-face palette and pose.
import { readFileSync } from 'node:fs';

const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

export function readOriginal(short) {
  const bytes = readFileSync(`${SOURCE}${short}.glb`);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const bin = bytes.subarray(28 + jsonLength);
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width[a.type] }, (_, k) => {
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || size * width[a.type]) + k * size;
      let v = a.componentType === 5126 ? bin.readFloatLE(offset) : a.componentType === 5125 ? bin.readUInt32LE(offset) : a.componentType === 5123 ? bin.readUInt16LE(offset) : bin.readUInt8(offset);
      if (a.normalized) v /= 2 ** (size * 8) - 1;
      return v;
    }));
  }
  const components = [];
  for (const primitive of json.meshes[0].primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = accessor(primitive.attributes.NORMAL);
    const colors = accessor(primitive.attributes.COLOR_0);
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const parents = positions.map((_, i) => i), seen = new Map();
    const root = i => { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; };
    const join = (a, b) => { parents[root(a)] = root(b); };
    positions.forEach((p, i) => {
      const key = [...p.map(v => v.toFixed(5)), ...colors[i].map(v => v.toFixed(4))].join(',');
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const r = root(indices[i]);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(...indices.slice(i, i + 3));
    }
    for (const sourceIndices of groups.values()) {
      const ids = [...new Set(sourceIndices)];
      const min = [0, 1, 2].map(k => Math.min(...ids.map(i => positions[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...ids.map(i => positions[i][k])));
      components.push({
        color: colors[ids[0]].slice(0, 3), positions, normals, sourceIndices,
        min, max, center: min.map((v, k) => (v + max[k]) / 2),
        size: min.map((v, k) => max[k] - v),
        uniquePositions: new Set(ids.map(i => positions[i].map(v => v.toFixed(5)).join(','))).size,
      });
    }
  }
  return { components, nodes: json.nodes };
}

// Weld the original triangle soup and soften curved surfaces, retaining sharp
// right-angle edges. No vertices move: the source silhouette remains authoritative.
export function sourcePart(component, material) {
  const positions = [], normals = [], uvs = [], indices = [], vertices = new Map();
  const sums = [];
  for (const old of component.sourceIndices) {
    const p = component.positions[old], n = component.normals[old];
    const key = p.map(v => v.toFixed(5)).join(',');
    const candidates = vertices.get(key) || [];
    let at = candidates.find(i => {
      const length = Math.hypot(...sums[i]) || 1;
      return n.reduce((s, v, k) => s + v * sums[i][k] / length, 0) > 0.55;
    });
    if (at === undefined) {
      at = positions.length / 3;
      positions.push(...p); normals.push(0, 0, 0);
      uvs.push(p[0] / 0.065, p[1] / 0.065);
      sums.push([0, 0, 0]); candidates.push(at); vertices.set(key, candidates);
    }
    for (let k = 0; k < 3; k++) sums[at][k] += n[k];
    indices.push(at);
  }
  sums.forEach((n, i) => { const length = Math.hypot(...n) || 1; for (let k = 0; k < 3; k++) normals[i * 3 + k] = n[k] / length; });
  return { material, positions, normals, uvs, indices, box: { min: [...component.min], max: [...component.max] } };
}
