// Retain the surveyed originals, including every missing wall and each roof and machine.
import { readFileSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

export function sourceParts(short) {
  const bytes = readFileSync(`${ORIGINALS}/${short}.glb`), length = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + length)), binary = bytes.subarray(28 + length);
  if (gltf.nodes.length !== 1 || gltf.nodes[0].matrix || gltf.nodes[0].translation?.some(v => v !== 0)) {
    throw Error(`Unexpected original transform: ${short}`);
  }
  function read(index) {
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const method = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => {
      const value = binary[method]((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || n * size) + k * size);
      return a.normalized && a.componentType !== 5126 ? value / (2 ** (size * 8) - 1) : value;
    }));
  }
  const result = [];
  for (const primitive of gltf.meshes[0].primitives) {
    const P = read(primitive.attributes.POSITION), N = primitive.attributes.NORMAL === undefined ? null : read(primitive.attributes.NORMAL);
    const C = primitive.attributes.COLOR_0 === undefined ? P.map(() => [1, 1, 1, 1]) : read(primitive.attributes.COLOR_0);
    const I = primitive.indices === undefined ? P.map((_, i) => i) : read(primitive.indices).flat();
    const parent = Array.from({ length: I.length / 3 }, (_, i) => i), seen = new Map();
    function root(i) { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; }
    for (let t = 0; t < parent.length; t++) for (let k = 0; k < 3; k++) {
      const v = I[t * 3 + k];
      // Separate the touching floor and three walls so their AO bounds never fill the room.
      const shell = primitive.material === 0 && v < 144 ? Math.floor(v / 36) : '';
      const key = `${shell}/${C[v].map(x => x.toFixed(5))}/${P[v].map(x => x.toFixed(5))}`;
      if (seen.has(key)) parent[root(t)] = root(seen.get(key)); else seen.set(key, t);
    }
    const groups = new Map();
    for (let t = 0; t < parent.length; t++) {
      const r = root(t); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(t);
    }
    for (const triangles of groups.values()) {
      const positions = [], normals = [], uvs = [], indices = [], vertices = new Map();
      for (const t of triangles) {
        const tri = I.slice(t * 3, t * 3 + 3), a = P[tri[0]], b = P[tri[1]], c = P[tri[2]];
        const ab = b.map((v, k) => v - a[k]), ac = c.map((v, k) => v - a[k]);
        const cross = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
        const l = Math.hypot(...cross) || 1, face = cross.map(v => v / l);
        for (const v of tri) {
          const normal = N?.[v] || face;
          const uv = Math.abs(normal[1]) > 0.7 ? [P[v][0] / 2, -P[v][2] / 2] : Math.abs(normal[0]) > 0.7 ? [P[v][2], P[v][1]] : [P[v][0], P[v][1]];
          const key = [...P[v], ...normal].map(x => x.toFixed(6)).join('/');
          if (!vertices.has(key)) {
            vertices.set(key, positions.length / 3); positions.push(...P[v]); normals.push(...normal); uvs.push(...uv);
          }
          indices.push(vertices.get(key));
        }
      }
      const material = gltf.materials[primitive.material];
      result.push({ positions, normals, uvs, indices, box: bounds(positions), color: C[I[triangles[0] * 3]],
        sourceMaterial: primitive.material, start: Math.min(...triangles.flatMap(t => I.slice(t * 3, t * 3 + 3))),
        pbr: material.pbrMetallicRoughness, alpha: material.alphaMode });
    }
  }
  return result;
}
