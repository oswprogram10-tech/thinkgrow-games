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
  return { json, parts, bytes: bytes.length, binary, box: bounds(parts.flatMap(p => p.positions)) };
}

export const original = short => readModel(`${ROOT}/${short}.glb`);

function empty(extra = {}) { return { ...extra, positions: [], normals: [], uvs: [], indices: [], vertices: new Map() }; }
function append(to, from, i) {
  const p = from.positions.slice(i * 3, i * 3 + 3), n = from.normals.slice(i * 3, i * 3 + 3);
  const key = [...p, ...n].map(v => v.toFixed(5)).join(',');
  if (!to.vertices.has(key)) {
    to.vertices.set(key, to.positions.length / 3); to.positions.push(...p); to.normals.push(...n); to.uvs.push(0, 0);
  }
  to.indices.push(to.vertices.get(key));
}
function finish({ vertices, ...part }) { return { ...part, box: bounds(part.positions) }; }

export function colorGroups(model) {
  const groups = new Map();
  for (const part of model.parts) for (let t = 0; t < part.indices.length; t += 3) {
    const first = part.indices[t], factor = model.json.materials[part.material].pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1];
    const color = [0, 1, 2].map(k => +(part.colors[first * part.colorSize + k] * factor[k]).toFixed(5));
    const key = `${part.material}:${color.join(',')}`;
    if (!groups.has(key)) groups.set(key, empty({ sourceMaterial: part.material, color }));
    for (let j = 0; j < 3; j++) append(groups.get(key), part, part.indices[t + j]);
  }
  return [...groups.values()].map(finish);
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
    if (!groups.has(r)) groups.set(r, empty({ color: part.color }));
    for (let j = 0; j < 3; j++) append(groups.get(r), part, part.indices[t * 3 + j]);
  }
  return [...groups.values()].map(finish);
}

export function planes(part) {
  const groups = new Map();
  for (let t = 0; t < part.indices.length; t += 3) {
    const v = part.indices[t], n = part.normals.slice(v * 3, v * 3 + 3), p = part.positions.slice(v * 3, v * 3 + 3);
    const key = [...n, n.reduce((s, x, k) => s + x * p[k], 0)].map(x => x.toFixed(5)).join(',');
    if (!groups.has(key)) groups.set(key, empty());
    for (let j = 0; j < 3; j++) append(groups.get(key), part, part.indices[t + j]);
  }
  return [...groups.values()].map(finish);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const kind of [1, 2, 4, 5]) {
    const model = original(`bld-res-urban-slab-00${kind}-v1`), groups = colorGroups(model);
    const vector = a => a.map(x => +x.toFixed(4)).join(',');
    console.log(`MODEL ${kind}: ${model.bytes} bytes; min=${vector(model.box.min)} max=${vector(model.box.max)}`);
    console.log('Materials:', JSON.stringify(model.json.materials));
    for (const [i, g] of groups.entries()) {
      const parts = components(g), sizes = new Map();
      for (const p of parts) {
        const dims = p.box.max.map((v, k) => +(v - p.box.min[k]).toFixed(4)).join('x');
        if (!sizes.has(dims)) sizes.set(dims, { count: 0, points: p.positions.length / 3, min: p.box.min, max: p.box.max });
        sizes.get(dims).count++;
      }
      console.log(`Group ${i}: material=${g.sourceMaterial} color=${g.color} points=${g.positions.length / 3} components=${parts.length}`);
      for (const [dims, p] of sizes) console.log(`  ${p.count} x ${dims} (${p.points} points) first min=${vector(p.min)} max=${vector(p.max)}`);
    }
  }
}
