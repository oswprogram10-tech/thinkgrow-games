// Preserve the four supplied science dioramas exactly; detail them without closing their cutaways.
import { readFileSync } from 'node:fs';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function readGlb(file) {
  const bytes = readFileSync(file);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString('utf8'));
  const binary = bytes.subarray(28 + jsonLength);
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const stride = v.byteStride || width * size;
    const offset = (v.byteOffset || 0) + (a.byteOffset || 0);
    const read = a.componentType === 5126 ? 'readFloatLE' : a.componentType === 5125 ? 'readUInt32LE' : a.componentType === 5123 ? 'readUInt16LE' : 'readUInt8';
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const value = binary[read](offset + i * stride + k * size);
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

export function originalParts(short) {
  const { json, accessor } = readGlb(`${ORIGINALS}/${short}.glb`);
  if (json.nodes.length !== 1 || json.nodes[0].translation?.some(v => v !== 0)) throw Error('Unexpected source transform');
  const result = [];
  for (const primitive of json.meshes[0].primitives) {
    const P = accessor(primitive.attributes.POSITION);
    const N = primitive.attributes.NORMAL === undefined ? null : accessor(primitive.attributes.NORMAL);
    const C = accessor(primitive.attributes.COLOR_0);
    const U = primitive.attributes.TEXCOORD_0 === undefined ? null : accessor(primitive.attributes.TEXCOORD_0);
    const I = primitive.indices === undefined ? P.map((_, i) => i) : accessor(primitive.indices).flat();
    // Split into actual connected objects, so a U-shaped shell does not cast a solid box of AO.
    const parents = Array.from({ length: I.length / 3 }, (_, i) => i), seen = new Map();
    const root = x => { while (parents[x] !== x) { parents[x] = parents[parents[x]]; x = parents[x]; } return x; };
    for (let t = 0; t < parents.length; t++) for (let c = 0; c < 3; c++) {
      const v = I[t * 3 + c];
      const shellPiece = Math.abs(C[v][0] - 0.8631572) < 1e-5 ? Math.floor(v / 36) : '';
      const key = `${shellPiece}/${C[v].map(x => x.toFixed(5))}/${P[v].map(x => x.toFixed(5))}`;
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
      for (const triangle of triangles) {
        const tri = I.slice(triangle * 3, triangle * 3 + 3);
        const ab = P[tri[1]].map((v, k) => v - P[tri[0]][k]), ac = P[tri[2]].map((v, k) => v - P[tri[0]][k]);
        const raw = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
        const length = Math.hypot(...raw) || 1;
        const face = raw.map(v => v / length);
        for (const v of tri) {
          const normal = N?.[v] || face;
          const key = [...P[v], ...normal, ...(U?.[v] || [0, 0])].map(x => x.toFixed(6)).join('/');
          if (!vertices.has(key)) {
            vertices.set(key, positions.length / 3);
            positions.push(...P[v]); normals.push(...normal); uvs.push(...(U?.[v] || [0, 0]));
          }
          indices.push(vertices.get(key));
        }
      }
      result.push({ positions, normals, uvs, indices, color: C[I[triangles[0] * 3]], sourceMaterial: primitive.material, box: bounds(positions) });
    }
  }
  return result;
}

if (process.argv[1]?.endsWith('_bundle-bld022-source.mjs')) {
  for (const n of [545, 546, 547, 548]) {
    const short = `fac-mf-${n}-v1`;
    console.log(short, JSON.stringify(originalParts(short).map((p, i) => ({
      i, points: p.positions.length / 3, color: p.color.map(v => +v.toFixed(4)),
      min: p.box.min.map(v => +v.toFixed(4)), max: p.box.max.map(v => +v.toFixed(4)),
    }))));
  }
}
