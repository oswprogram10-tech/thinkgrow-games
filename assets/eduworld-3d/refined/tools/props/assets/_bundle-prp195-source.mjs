// This bundle's original poses and per-face colours are the source of truth.
import { readFileSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

export function readOriginal(short) {
  const bytes = readFileSync(`${ORIGINALS}${short}.glb`);
  const length = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + length));
  const bin = bytes.subarray(28 + length);
  function read(index) {
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const method = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * size) + k * size;
      return bin[method](offset) / (a.normalized ? 2 ** (size * 8) - 1 : 1);
    }));
  }
  const components = [];
  for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
    const positions = read(primitive.attributes.POSITION), normals = read(primitive.attributes.NORMAL);
    const factor = gltf.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
    const colors = read(primitive.attributes.COLOR_0).map(c => c.slice(0, 3).map((v, k) => v * factor[k]));
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : read(primitive.indices).flat();
    const parent = positions.map((_, i) => i), seen = new Map();
    const root = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const join = (a, b) => { parent[root(a)] = root(b); };
    positions.forEach((p, i) => {
      const key = [...p, ...colors[i]].map(v => v.toFixed(5)).join('/');
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const key = root(indices[i]);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...indices.slice(i, i + 3));
    }
    for (const sourceIndices of groups.values()) {
      const ids = [...new Set(sourceIndices)];
      const min = [0, 1, 2].map(k => Math.min(...ids.map(i => positions[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...ids.map(i => positions[i][k])));
      components.push({
        color: colors[ids[0]], positions, normals, sourceIndices,
        min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v),
        uniquePositions: new Set(ids.map(i => positions[i].map(v => v.toFixed(5)).join('/'))).size,
      });
    }
  }
  return { components, nodes: gltf.nodes };
}

// Weld the triangle soup and smooth adjacent shallow facets. Positions and the
// original's right-angle seams stay fixed, including both variants' arm poses.
export function sourcePart(c, material) {
  const positions = [], normals = [], uvs = [], indices = [], seen = new Map(), sums = [];
  for (const old of c.sourceIndices) {
    const p = c.positions[old], n = c.normals[old], key = p.map(v => v.toFixed(5)).join('/');
    const candidates = seen.get(key) || [];
    let at = candidates.find(i => n.reduce((s, v, k) => s + v * sums[i][k], 0) / (Math.hypot(...sums[i]) || 1) > 0.57);
    if (at === undefined) {
      at = positions.length / 3;
      positions.push(...p); normals.push(0, 0, 0);
      // Planar projection chosen per face also lets the source wood shafts show grain.
      const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
      const axes = axis === 2 ? [0, 1] : axis === 0 ? [2, 1] : [0, 2];
      uvs.push(p[axes[0]] / 0.12, p[axes[1]] / 0.12);
      sums.push([0, 0, 0]); candidates.push(at); seen.set(key, candidates);
    }
    for (let k = 0; k < 3; k++) sums[at][k] += n[k];
    indices.push(at);
  }
  sums.forEach((n, i) => { const l = Math.hypot(...n) || 1; for (let k = 0; k < 3; k++) normals[i * 3 + k] = n[k] / l; });
  return { material, positions, normals, uvs, indices, box: { min: [...c.min], max: [...c.max] } };
}
