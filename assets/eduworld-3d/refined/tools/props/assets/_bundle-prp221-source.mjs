// The source GLBs are the authority for each individual figure's pose and palette.
import { readFileSync } from 'node:fs';

export const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const rgbKey = color => color.slice(0, 3).map(v => Math.round(v * 255)).join('/');

export function readGlb(file) {
  const bytes = readFileSync(file), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length));
  const binary = bytes.subarray(28 + length);
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * size) + k * size;
      return binary[read](offset) / (a.normalized ? 2 ** (size * 8) - 1 : 1);
    }));
  }
  return { bytes, json, binary, accessor };
}

export function readOriginal(short) {
  const { json, accessor } = readGlb(`${SCRATCH}/refine/orig-bld/${short}.glb`);
  const components = [];
  for (const primitive of json.meshes[0].primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = accessor(primitive.attributes.NORMAL);
    const factor = json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
    const colors = accessor(primitive.attributes.COLOR_0).map(c => c.slice(0, 3).map((v, k) => v * factor[k]));
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const parents = positions.map((_, i) => i), seen = new Map();
    const root = i => {
      while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; }
      return i;
    };
    const join = (a, b) => { parents[root(a)] = root(b); };
    positions.forEach((p, i) => {
      const key = `${p.map(v => v.toFixed(5)).join(',')}|${rgbKey(colors[i])}`;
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
        id: components.length, color: colors[ids[0]], positions, normals, sourceIndices,
        min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v),
      });
    }
  }
  return { components, nodes: json.nodes };
}

// Weld repeated triangle vertices and average only compatible normals. This
// rounds the source's faceted surfaces without moving any body-part bounds.
export function sourcePart(c, material) {
  const positions = [], normals = [], uvs = [], indices = [], sums = [], vertices = new Map();
  for (const old of c.sourceIndices) {
    const p = c.positions[old], n = c.normals[old], key = p.map(v => v.toFixed(5)).join(',');
    const candidates = vertices.get(key) || [];
    let at = candidates.find(i => n.reduce((v, nk, k) => v + nk * sums[i][k], 0) / (Math.hypot(...sums[i]) || 1) > .62);
    if (at === undefined) {
      at = positions.length / 3;
      positions.push(...p); normals.push(0, 0, 0); uvs.push(p[0] / .12, p[1] / .12);
      sums.push([0, 0, 0]); candidates.push(at); vertices.set(key, candidates);
    }
    n.forEach((v, k) => sums[at][k] += v);
    indices.push(at);
  }
  sums.forEach((n, i) => n.forEach((v, k) => normals[i * 3 + k] = v / (Math.hypot(...n) || 1)));
  return { material, positions, normals, uvs, indices, box: { min: [...c.min], max: [...c.max] } };
}

export function surfaceZ(c, x, y, back = false) {
  let best = back ? Infinity : -Infinity;
  for (let i = 0; i < c.sourceIndices.length; i += 3) {
    const [a, b, d] = c.sourceIndices.slice(i, i + 3).map(j => c.positions[j]);
    const det = (b[1] - d[1]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[1] - d[1]);
    if (Math.abs(det) < 1e-10) continue;
    const u = ((b[1] - d[1]) * (x - d[0]) + (d[0] - b[0]) * (y - d[1])) / det;
    const v = ((d[1] - a[1]) * (x - d[0]) + (a[0] - d[0]) * (y - d[1])) / det;
    if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
    const z = u * a[2] + v * b[2] + (1 - u - v) * d[2];
    best = back ? Math.min(best, z) : Math.max(best, z);
  }
  return Number.isFinite(best) ? best : back ? c.min[2] : c.max[2];
}

if (process.argv[1]?.endsWith('_bundle-prp221-source.mjs')) {
  const lines = readFileSync(`${SCRATCH}/oc/runs/prp221/list.tsv`, 'utf8').trim().split('\n');
  for (const line of lines) {
    const short = line.split('\t')[1], { components } = readOriginal(short);
    console.log(short);
    for (const c of components) console.log(JSON.stringify({ id: c.id, rgb: rgbKey(c.color), c: c.center.map(v => +v.toFixed(4)), size: c.size.map(v => +v.toFixed(4)), points: sourcePart(c, 0).positions.length / 3 }));
  }
}
