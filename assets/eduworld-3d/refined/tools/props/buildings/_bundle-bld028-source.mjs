// Preserve this bundle's original open shells, roof forms, equipment and structural sections.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function readGlb(file) {
  const bytes = readFileSync(file), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length).toString());
  const binary = bytes.subarray(28 + length);
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const method = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const p = (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * size) + k * size;
      const n = binary[method](p);
      return a.normalized && a.componentType !== 5126 ? n / (2 ** (size * 8) - 1) : n;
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
  if (json.nodes.length !== 1 || json.nodes[0].translation?.some(v => v !== 0) || json.nodes[0].matrix) {
    throw Error('Unexpected source transform: ' + short);
  }
  const result = [];
  for (const primitive of json.meshes[0].primitives) {
    const P = accessor(primitive.attributes.POSITION);
    const C = primitive.attributes.COLOR_0 === undefined ? P.map(() => [1, 1, 1]) : accessor(primitive.attributes.COLOR_0);
    const N = primitive.attributes.NORMAL === undefined ? null : accessor(primitive.attributes.NORMAL);
    const I = primitive.indices === undefined ? P.map((_, i) => i) : accessor(primitive.indices).flat();
    const parent = Array.from({ length: I.length / 3 }, (_, i) => i), seen = new Map();
    function root(i) { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; }
    for (let t = 0; t < parent.length; t++) for (let k = 0; k < 3; k++) {
      const v = I[t * 3 + k];
      // The source starts with a slab and three touching walls; keep their AO bounds separate.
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
        const ab = P[tri[1]].map((v, k) => v - P[tri[0]][k]);
        const ac = P[tri[2]].map((v, k) => v - P[tri[0]][k]);
        const cross = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
        const len = Math.hypot(...cross) || 1, face = cross.map(v => v / len);
        for (const v of tri) {
          const normal = N?.[v] || face;
          const uv = Math.abs(normal[1]) > 0.7 ? [P[v][0], P[v][2]] : Math.abs(normal[0]) > 0.7 ? [P[v][2], P[v][1]] : [P[v][0], P[v][1]];
          const key = [...P[v], ...normal].map(x => x.toFixed(6)).join('/');
          if (!vertices.has(key)) { vertices.set(key, positions.length / 3); positions.push(...P[v]); normals.push(...normal); uvs.push(...uv); }
          indices.push(vertices.get(key));
        }
      }
      const start = Math.min(...triangles.flatMap(t => I.slice(t * 3, t * 3 + 3)));
      result.push({ positions, normals, uvs, indices, box: bounds(positions), color: C[I[triangles[0] * 3]],
        sourceMaterial: primitive.material, sourceStart: start, sourcePbr: json.materials[primitive.material].pbrMetallicRoughness,
        sourceAlpha: json.materials[primitive.material].alphaMode });
    }
  }
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const n of [27, 28, 29, 30]) {
    const short = `fac-mf-0${n}-v1`, file = `${ORIGINALS}/${short}.glb`;
    const { bytes, json } = readGlb(file);
    const parts = sourceParts(short), b = bounds(parts.flatMap(p => p.positions));
    console.log(short, 'KB', (bytes.length / 1024).toFixed(1), 'nodes', JSON.stringify(json.nodes), 'bounds', JSON.stringify(b));
    console.log('MATERIALS', JSON.stringify(json.materials));
    for (const p of parts) console.log(`  m${p.sourceMaterial} v${p.sourceStart} n${p.positions.length / 3} c${p.color.map(x => x.toFixed(4)).join(',')} min[${p.box.min.map(x => x.toFixed(4))}] max[${p.box.max.map(x => x.toFixed(4))}]`);
  }
}
