// Bundle-local source extraction: preserve every roof slope, post and separate
// original part, while welding duplicate triangle vertices within each part.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const SHORTS = ['bld-cct-c01-04-a-v1', 'bld-cct-c01-04-b-v1',
  'bld-cct-c01-05-a-v1', 'bld-cct-c01-05-b-v1'];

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
  const accessor = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const method = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const value = binary[method]((view.byteOffset || 0) + (a.byteOffset || 0) +
        i * (view.byteStride || width * size) + k * size);
      return a.normalized && a.componentType !== 5126 ? value / (2 ** (size * 8) - 1) : value;
    }));
  };
  return { bytes, json, accessor };
}

export function sourceParts(row) {
  const scratch = `${ORIGINALS}/${row.short}.glb`;
  const library = row.path && fileURLToPath(new URL('../../../../../../server-games/tg-eduworld-3d/public/' + row.path, import.meta.url));
  const { json, accessor } = readGlb(existsSync(scratch) ? scratch : library);
  const node = json.nodes[0];
  if (json.nodes.length !== 1 || node.matrix || node.rotation || node.scale || node.translation?.some(n => n !== 0)) {
    throw Error('Unexpected original transform: ' + row.short);
  }
  const parts = [];
  for (const primitive of json.meshes[0].primitives) {
    const P = accessor(primitive.attributes.POSITION), N = accessor(primitive.attributes.NORMAL);
    const C = accessor(primitive.attributes.COLOR_0);
    const I = primitive.indices === undefined ? P.map((_, i) => i) : accessor(primitive.indices).flat();
    const parent = Array.from({ length: I.length / 3 }, (_, i) => i), seen = new Map();
    const root = i => {
      while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; }
      return i;
    };
    for (let t = 0; t < parent.length; t++) for (const v of I.slice(t * 3, t * 3 + 3)) {
      const key = [...P[v], ...C[v]].map(n => n.toFixed(5)).join('/');
      if (seen.has(key)) parent[root(t)] = root(seen.get(key)); else seen.set(key, t);
    }
    const groups = new Map();
    for (let t = 0; t < parent.length; t++) {
      const key = root(t); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(t);
    }
    for (const triangles of groups.values()) {
      const positions = [], normals = [], uvs = [], indices = [], vertices = new Map();
      for (const t of triangles) for (const v of I.slice(t * 3, t * 3 + 3)) {
        const key = [...P[v], ...N[v]].map(n => n.toFixed(6)).join('/');
        if (!vertices.has(key)) {
          vertices.set(key, positions.length / 3); positions.push(...P[v]); normals.push(...N[v]);
          const n = N[v], p = P[v];
          uvs.push(...(Math.abs(n[1]) > .6 ? [p[0], p[2]] : Math.abs(n[0]) > .6 ? [p[2], p[1]] : [p[0], p[1]]));
        }
        indices.push(vertices.get(key));
      }
      const mat = json.materials[primitive.material];
      parts.push({ positions, normals, uvs, indices, box: bounds(positions),
        color: C[I[triangles[0] * 3]], sourceMaterial: primitive.material,
        pbr: mat.pbrMetallicRoughness, alpha: mat.alphaMode });
    }
  }
  return parts;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const short of SHORTS) {
    if (process.argv.includes('--source')) {
      console.log(short);
      sourceParts({ short }).forEach((p, i) => console.log(i, 'm' + p.sourceMaterial,
        p.color.map(n => n.toFixed(4)).join(','),
        p.box.min.map(n => n.toFixed(4)).join(','), '..', p.box.max.map(n => n.toFixed(4)).join(','),
        p.positions.length / 3 + 'p'));
    } else {
      const { bytes, json } = readGlb(fileURLToPath(new URL('../../../ew3d-' + short + '.glb', import.meta.url)));
      const accessors = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
      const points = accessors.reduce((n, a) => n + a.count, 0);
      const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
      const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
      console.log(JSON.stringify({ short, KB: +(bytes.length / 1024).toFixed(2), points,
        textures: json.textures?.length || 0, size: [0, 2, 1].map(k => +(max[k] - min[k]).toFixed(5)),
        floor: min[1], center: [0, 2].map(k => +((max[k] + min[k]) / 2).toFixed(6)) }));
      if (points > 10000 || bytes.length > 450 * 1024 || (json.textures?.length || 0) > 6) process.exitCode = 1;
    }
  }
}
