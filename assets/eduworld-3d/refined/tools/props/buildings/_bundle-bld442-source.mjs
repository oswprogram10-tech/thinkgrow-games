import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    const k = i % 3;
    min[k] = Math.min(min[k], positions[i]); max[k] = Math.max(max[k], positions[i]);
  }
  return { min, max };
}

export const span = p => p.box.max.map((v, k) => v - p.box.min[k]);
export const middle = p => p.box.min.map((v, k) => (v + p.box.max[k]) / 2);

export function original(short) {
  const data = readFileSync(`${ORIGINALS}/${short}.glb`), length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length)), binary = data.subarray(28 + length);
  const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const types = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535],
    5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] };
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const [bytes, method, scale] = types[a.componentType], width = widths[a.type];
    const offset = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || width * bytes;
    return Array.from({ length: a.count * width }, (_, i) =>
      binary[method](offset + Math.floor(i / width) * stride + i % width * bytes) / (a.normalized ? scale : 1));
  }
  const groups = new Map();
  for (const mesh of json.meshes) for (const p of mesh.primitives) {
    const P = accessor(p.attributes.POSITION), N = accessor(p.attributes.NORMAL);
    const C = p.attributes.COLOR_0 === undefined ? null : accessor(p.attributes.COLOR_0);
    const width = C ? widths[json.accessors[p.attributes.COLOR_0].type] : 4;
    const indices = p.indices === undefined ? Array.from({ length: P.length / 3 }, (_, i) => i) : accessor(p.indices);
    const mat = json.materials[p.material], factor = mat.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    for (let t = 0; t < indices.length; t += 3) {
      const v = indices[t], color = [0, 1, 2, 3].map(k =>
        +(factor[k] * (C && k < width ? C[v * width + k] : 1)).toFixed(5));
      const key = `${p.material}:${color.join(',')}`;
      if (!groups.has(key)) groups.set(key, { color, sourceMaterial: p.material,
        metallic: mat.pbrMetallicRoughness?.metallicFactor || 0, alpha: mat.alphaMode,
        positions: [], normals: [], uvs: [], indices: [], vertices: new Map() });
      const g = groups.get(key);
      for (let j = 0; j < 3; j++) {
        const at = indices[t + j], pos = P.slice(at * 3, at * 3 + 3), normal = N.slice(at * 3, at * 3 + 3);
        const key = [...pos, ...normal].map(q => q.toFixed(6)).join(',');
        if (!g.vertices.has(key)) {
          g.vertices.set(key, g.positions.length / 3);
          g.positions.push(...pos); g.normals.push(...normal); g.uvs.push(0, 0);
        }
        g.indices.push(g.vertices.get(key));
      }
    }
  }
  return { json, groups: [...groups.values()].map(({ vertices, ...p }) => ({ ...p, box: bounds(p.positions) })) };
}

export function components(part) {
  const parents = Array.from({ length: part.indices.length / 3 }, (_, i) => i), seen = new Map();
  const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
  for (let t = 0; t < parents.length; t++) for (let j = 0; j < 3; j++) {
    const v = part.indices[t * 3 + j], key = part.positions.slice(v * 3, v * 3 + 3).map(x => x.toFixed(5)).join(',');
    if (seen.has(key)) parents[root(t)] = root(seen.get(key)); else seen.set(key, t);
  }
  const groups = new Map();
  for (let t = 0; t < parents.length; t++) {
    const r = root(t);
    if (!groups.has(r)) groups.set(r, { color: part.color, sourceMaterial: part.sourceMaterial,
      positions: [], normals: [], uvs: [], indices: [], vertices: new Map() });
    const g = groups.get(r);
    for (let j = 0; j < 3; j++) {
      const v = part.indices[t * 3 + j];
      if (!g.vertices.has(v)) {
        g.vertices.set(v, g.positions.length / 3); g.positions.push(...part.positions.slice(v * 3, v * 3 + 3));
        g.normals.push(...part.normals.slice(v * 3, v * 3 + 3)); g.uvs.push(0, 0);
      }
      g.indices.push(g.vertices.get(v));
    }
  }
  return [...groups.values()].map(({ vertices, ...p }) => ({ ...p, box: bounds(p.positions) }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const short of process.argv.slice(2)) {
    const { json, groups } = original(short);
    console.log(JSON.stringify({ short, nodes: json.nodes, bounds: bounds(groups.flatMap(p => p.positions)) }));
    for (const [i, g] of groups.entries()) {
      const cs = components(g), sizes = new Map();
      for (const c of cs) {
        const key = span(c).map(v => v.toFixed(3)).join('x');
        if (!sizes.has(key)) sizes.set(key, []);
        sizes.get(key).push(middle(c).map(v => +v.toFixed(4)));
      }
      console.log(JSON.stringify({ group: i, material: g.sourceMaterial, color: g.color, metallic: g.metallic,
        alpha: g.alpha, points: g.positions.length / 3, components: cs.length, sizes: [...sizes] }));
    }
  }
}
