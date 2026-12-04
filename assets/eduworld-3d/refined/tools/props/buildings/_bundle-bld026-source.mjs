// Read the supplied industrial dioramas without changing their silhouettes or separate parts.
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
    const method = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const at = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * size) + k * size;
      const value = binary[method](at);
      return a.normalized && a.componentType !== 5126 ? value / (2 ** (size * 8) - 1) : value;
    }));
  }
  return { bytes, json, accessor };
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

export function sourceParts(short) {
  const { json, accessor } = readGlb(`${ORIGINALS}/${short}.glb`);
  if (json.nodes.length !== 1 || json.nodes[0].translation?.some(v => v !== 0)) throw Error('Unexpected original transform');
  const result = [];
  for (const primitive of json.meshes[0].primitives) {
    const P = accessor(primitive.attributes.POSITION), C = accessor(primitive.attributes.COLOR_0);
    const N = primitive.attributes.NORMAL === undefined ? null : accessor(primitive.attributes.NORMAL);
    const I = primitive.indices === undefined ? P.map((_, i) => i) : accessor(primitive.indices).flat();
    const parents = Array.from({ length: I.length / 3 }, (_, i) => i), seen = new Map();
    const root = i => { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; };
    for (let t = 0; t < parents.length; t++) for (let k = 0; k < 3; k++) {
      const v = I[t * 3 + k];
      // The three touching shell walls remain separate convex objects for the shade bake.
      const shell = primitive.material === 0 && v >= 36 && v < 144 ? Math.floor(v / 36) : '';
      const key = `${shell}/${C[v].map(x => x.toFixed(5))}/${P[v].map(x => x.toFixed(5))}`;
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
      for (const t of triangles) {
        const tri = I.slice(t * 3, t * 3 + 3);
        const ab = P[tri[1]].map((x, k) => x - P[tri[0]][k]), ac = P[tri[2]].map((x, k) => x - P[tri[0]][k]);
        const cross = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
        const length = Math.hypot(...cross) || 1, face = cross.map(x => x / length);
        for (const v of tri) {
          const normal = N?.[v] || face;
          const uv = Math.abs(normal[1]) > 0.7 ? [P[v][0], P[v][2]] : Math.abs(normal[0]) > 0.7 ? [P[v][2], P[v][1]] : [P[v][0], P[v][1]];
          const key = [...P[v], ...normal, ...uv].map(x => x.toFixed(6)).join('/');
          if (!vertices.has(key)) {
            vertices.set(key, positions.length / 3);
            positions.push(...P[v]); normals.push(...normal); uvs.push(...uv);
          }
          indices.push(vertices.get(key));
        }
      }
      result.push({ positions, normals, uvs, indices, color: C[I[triangles[0] * 3]], sourceMaterial: primitive.material,
        sourceStart: Math.min(...triangles.flatMap(t => I.slice(t * 3, t * 3 + 3))), box: bounds(positions) });
    }
  }
  return result;
}
