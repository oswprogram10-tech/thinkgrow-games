// Read only this bundle's source meshes, retaining their roofs and open cutaway shells verbatim.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

export function readGlb(file) {
  const bytes = readFileSync(file), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length)), binary = bytes.subarray(28 + length);
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const method = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const n = binary[method]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * size) + k * size);
      return a.normalized && a.componentType !== 5126 ? n / (2 ** (size * 8) - 1) : n;
    }));
  }
  return { bytes, json, accessor };
}

export function sourceParts(row) {
  const temporary = `${ORIGINALS}/${row.short}.glb`;
  const file = existsSync(temporary) ? temporary : fileURLToPath(new URL('../../../../../../' + row.path, import.meta.url));
  const { json, accessor } = readGlb(file);
  if (json.nodes.length !== 1 || json.nodes[0].matrix || json.nodes[0].rotation || json.nodes[0].scale ||
      json.nodes[0].translation?.some(x => x !== 0)) throw Error('Unexpected source transform: ' + row.short);
  const result = [];
  for (const primitive of json.meshes[0].primitives) {
    const P = accessor(primitive.attributes.POSITION), N = primitive.attributes.NORMAL === undefined ? null : accessor(primitive.attributes.NORMAL);
    const C = primitive.attributes.COLOR_0 === undefined ? P.map(() => [1, 1, 1]) : accessor(primitive.attributes.COLOR_0);
    const I = primitive.indices === undefined ? P.map((_, i) => i) : accessor(primitive.indices).flat();
    const parent = Array.from({ length: I.length / 3 }, (_, i) => i), seen = new Map();
    function root(i) { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; }
    for (let t = 0; t < parent.length; t++) for (let k = 0; k < 3; k++) {
      const v = I[t * 3 + k];
      // Touching floor and walls remain individual parts, so their AO bounds stay local.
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
        const tri = I.slice(t * 3, t * 3 + 3);
        const a = P[tri[1]].map((x, k) => x - P[tri[0]][k]), b = P[tri[2]].map((x, k) => x - P[tri[0]][k]);
        const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
        const length = Math.hypot(...cross) || 1;
        for (const v of tri) {
          const normal = N?.[v] || cross.map(x => x / length);
          const uv = Math.abs(normal[1]) > 0.7 ? [P[v][0], P[v][2]] : Math.abs(normal[0]) > 0.7 ? [P[v][2], P[v][1]] : [P[v][0], P[v][1]];
          const key = [...P[v], ...normal].map(x => x.toFixed(6)).join('/');
          if (!vertices.has(key)) {
            vertices.set(key, positions.length / 3); positions.push(...P[v]); normals.push(...normal); uvs.push(...uv);
          }
          indices.push(vertices.get(key));
        }
      }
      result.push({ positions, normals, uvs, indices, box: bounds(positions), color: C[I[triangles[0] * 3]],
        sourceMaterial: primitive.material, sourceStart: Math.min(...triangles.flatMap(t => I.slice(t * 3, t * 3 + 3))),
        sourcePbr: json.materials[primitive.material].pbrMetallicRoughness, sourceAlpha: json.materials[primitive.material].alphaMode });
    }
  }
  return result;
}
