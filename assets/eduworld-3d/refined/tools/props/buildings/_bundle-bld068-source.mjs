// Source geometry is retained so the hip roofs, rooftop gables, canopy posts,
// window frames and individual trim pieces keep their authored dimensions.
import { readFileSync } from 'node:fs';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const SHORTS = ['06-a', '06-b', '07-a', '07-b'].map(s => `bld-cct-c13-${s}-v1`);

export function readGlb(file) {
  const bytes = readFileSync(file);
  let json, binary;
  for (let at = 12; at < bytes.length;) {
    const size = bytes.readUInt32LE(at), kind = bytes.readUInt32LE(at + 4);
    at += 8;
    if (kind === 0x4e4f534a) json = JSON.parse(bytes.subarray(at, at + size));
    if (kind === 0x004e4942) binary = bytes.subarray(at, at + size);
    at += size;
  }
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const method = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const value = binary[method]((view.byteOffset || 0) + (a.byteOffset || 0)
        + i * (view.byteStride || width * size) + k * size);
      return a.normalized && a.componentType !== 5126 ? value / (2 ** (8 * size) - 1) : value;
    }));
  }
  return { bytes, json, accessor };
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    min[i % 3] = Math.min(min[i % 3], positions[i]);
    max[i % 3] = Math.max(max[i % 3], positions[i]);
  }
  return { min, max };
}

export function originalParts(short) {
  const { json, accessor } = readGlb(`${ORIGINALS}/${short}.glb`);
  if (json.nodes.length !== 1 || json.nodes[0].rotation || json.nodes[0].scale
    || json.nodes[0].translation?.some(v => v !== 0)) throw Error('Unexpected repair-shop source transform');
  const parts = [];
  for (const primitive of json.meshes[0].primitives) {
    const P = accessor(primitive.attributes.POSITION), N = accessor(primitive.attributes.NORMAL);
    const C = accessor(primitive.attributes.COLOR_0);
    const I = primitive.indices === undefined ? P.map((_, i) => i) : accessor(primitive.indices).flat();
    const parents = Array.from({ length: I.length / 3 }, (_, i) => i), seen = new Map();
    const root = t => { while (parents[t] !== t) { parents[t] = parents[parents[t]]; t = parents[t]; } return t; };
    for (let t = 0; t < parents.length; t++) for (let k = 0; k < 3; k++) {
      const v = I[t * 3 + k], key = [...P[v], ...C[v]].map(x => x.toFixed(6)).join('/');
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
      for (const t of triangles) for (const v of I.slice(t * 3, t * 3 + 3)) {
        const p = P[v], n = N[v], key = [...p, ...n].map(x => x.toFixed(6)).join('/');
        if (!vertices.has(key)) {
          vertices.set(key, positions.length / 3); positions.push(...p); normals.push(...n);
          const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
          uvs.push(axis === 0 ? p[2] : p[0], axis === 1 ? p[2] : p[1]);
        }
        indices.push(vertices.get(key));
      }
      const source = json.materials[primitive.material], pbr = source.pbrMetallicRoughness;
      const factor = pbr.baseColorFactor || [1, 1, 1, 1], color = C[I[3 * triangles[0]]].map((v, k) => v * factor[k]);
      if (pbr.metallicFactor > 0.3) for (let k = 0; k < 3; k++) color[k] *= 1 - pbr.metallicFactor;
      parts.push({ positions, normals, uvs, indices, color, sourceMaterial: primitive.material,
        alpha: source.alphaMode === 'BLEND' ? 'blend' : undefined, box: bounds(positions) });
    }
  }
  return parts;
}

if (process.argv[1]?.endsWith('_bundle-bld068-source.mjs')) {
  for (const short of SHORTS) {
    console.log(short);
    originalParts(short).forEach((p, i) => console.log(i, p.sourceMaterial, p.positions.length / 3,
      p.color.map(v => +v.toFixed(4)), p.box.min.map(v => +v.toFixed(5)), p.box.max.map(v => +v.toFixed(5))));
  }
}
