import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}
export function readModel(file) {
  const bytes = readFileSync(file), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length)), binary = bytes.subarray(28 + length);
  const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const types = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] };
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView], [size, fn, scale] = types[a.componentType];
    const width = widths[a.type], start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || width * size;
    return Array.from({ length: a.count * width }, (_, i) => binary[fn](start + Math.floor(i / width) * stride + i % width * size) / (a.normalized ? scale : 1));
  }
  const parts = json.meshes.flatMap(mesh => mesh.primitives.map(p => {
    const positions = accessor(p.attributes.POSITION), colorSize = p.attributes.COLOR_0 === undefined ? 4 : widths[json.accessors[p.attributes.COLOR_0].type];
    return { material: p.material, positions, normals: accessor(p.attributes.NORMAL),
      colors: p.attributes.COLOR_0 === undefined ? Array(positions.length / 3 * 4).fill(1) : accessor(p.attributes.COLOR_0), colorSize,
      uvs: p.attributes.TEXCOORD_0 === undefined ? Array(positions.length / 3 * 2).fill(0) : accessor(p.attributes.TEXCOORD_0),
      indices: p.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : accessor(p.indices), box: bounds(positions) };
  }));
  return { json, parts, bytes: bytes.length, accessor, box: bounds(parts.flatMap(p => p.positions)) };
}
export const original = short => readModel(`${ROOT}/${short}.glb`);

export function colorGroups(model) {
  const groups = new Map();
  for (const part of model.parts) for (let t = 0; t < part.indices.length; t += 3) {
    const first = part.indices[t], factor = model.json.materials[part.material].pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1];
    const color = [0, 1, 2].map(k => +(part.colors[first * part.colorSize + k] * factor[k]).toFixed(5));
    const key = `${part.material}:${color.join(',')}`;
    if (!groups.has(key)) groups.set(key, { material: part.material, color, positions: [], normals: [], uvs: [], indices: [], vertices: new Map() });
    const g = groups.get(key);
    for (let j = 0; j < 3; j++) {
      const v = part.indices[t + j], p = part.positions.slice(v * 3, v * 3 + 3), n = part.normals.slice(v * 3, v * 3 + 3), id = [...p, ...n].map(x => x.toFixed(5)).join(',');
      if (!g.vertices.has(id)) { g.vertices.set(id, g.positions.length / 3); g.positions.push(...p); g.normals.push(...n); g.uvs.push(0, 0); }
      g.indices.push(g.vertices.get(id));
    }
  }
  return [...groups.values()].map(({ vertices, ...p }) => ({ ...p, box: bounds(p.positions) }));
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
    if (!groups.has(r)) groups.set(r, { color: part.color, positions: [], normals: [], uvs: [], indices: [], vertices: new Map() });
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
  for (const k of process.argv.filter(a => /^[1-4]$/.test(a)).length ? process.argv.filter(a => /^[1-4]$/.test(a)) : ['1', '2', '3', '4']) {
    const model = original(`model:glb-regional-canal-00${k}`), groups = colorGroups(model);
    console.log(JSON.stringify({ model: k, bytes: model.bytes, box: model.box,
      nodes: model.json.nodes, materials: model.json.materials,
      groups: groups.map((g, i) => ({ i, material: g.material, color: g.color, points: g.positions.length / 3, box: g.box,
        components: components(g).map((p, ci) => ({ ci, points: p.positions.length / 3, min: p.box.min.map(x => +x.toFixed(4)), max: p.box.max.map(x => +x.toFixed(4)) })) })) }, null, 2));
  }
}
