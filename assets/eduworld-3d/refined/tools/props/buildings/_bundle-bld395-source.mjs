import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const multiply = (a, b) => Array.from({ length: 16 }, (_, i) => {
  const c = Math.floor(i / 4), r = i % 4;
  return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + r] * b[c * 4 + k], 0);
});
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
    ...t, 1,
  ];
}
const point = (m, p, normal = false) => [0, 1, 2].map(r => m[r] * p[0] + m[r + 4] * p[1] + m[r + 8] * p[2] + (normal ? 0 : m[r + 12]));
export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}
export function readModel(file) {
  const data = readFileSync(file), jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  const binary = data.subarray(28 + jsonLength);
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const types = { 5120: [1, 'readInt8'], 5121: [1, 'readUInt8'], 5122: [2, 'readInt16LE'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] };
  const accessor = index => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView], [bytes, read] = types[a.componentType];
    const n = components[a.type], start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || n * bytes;
    const scale = a.normalized ? ({ 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] || 1) : 1;
    return Array.from({ length: a.count * n }, (_, i) => binary[read](start + Math.floor(i / n) * stride + i % n * bytes) / scale);
  };
  const parts = [];
  function visit(index, parent) {
    const node = json.nodes[index], m = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const primitive of json.meshes[node.mesh].primitives) {
      const positions = accessor(primitive.attributes.POSITION), normals = primitive.attributes.NORMAL === undefined ? positions.map(() => 0) : accessor(primitive.attributes.NORMAL);
      for (let i = 0; i < positions.length; i += 3) {
        positions.splice(i, 3, ...point(m, positions.slice(i, i + 3)));
        const n = point(m, normals.slice(i, i + 3), true), len = Math.hypot(...n) || 1;
        normals.splice(i, 3, ...n.map(v => v / len));
      }
      const ci = primitive.attributes.COLOR_0, colors = ci === undefined ? Array(positions.length).fill(1) : accessor(ci), colorSize = ci === undefined ? 3 : components[json.accessors[ci].type];
      parts.push({ name: node.name || json.meshes[node.mesh].name || '', material: primitive.material || 0, colors, colorSize,
        positions, normals, uvs: primitive.attributes.TEXCOORD_0 === undefined ? Array(positions.length / 3 * 2).fill(0) : accessor(primitive.attributes.TEXCOORD_0),
        indices: primitive.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : accessor(primitive.indices), box: bounds(positions) });
    }
    for (const child of node.children || []) visit(child, m);
  }
  for (const index of json.scenes[json.scene || 0].nodes) visit(index, identity());
  return { json, parts, bytes: data.length, box: bounds(parts.flatMap(p => p.positions)) };
}
export const original = short => readModel(`${ORIGINALS}/${short}.glb`);

export function coloredParts(source) {
  const groups = new Map();
  for (const part of source.parts) for (let t = 0; t < part.indices.length; t += 3) {
    const vertex = part.indices[t], factor = source.json.materials[part.material].pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1];
    const color = [0, 1, 2].map(k => +(part.colors[vertex * part.colorSize + k] * factor[k]).toFixed(5));
    const key = color.join(',');
    if (!groups.has(key)) groups.set(key, { color, material: part.material, positions: [], normals: [], uvs: [], indices: [], vertexMap: new Map() });
    const group = groups.get(key);
    for (let j = 0; j < 3; j++) {
      const i = part.indices[t + j], p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3), uv = part.uvs.slice(i * 2, i * 2 + 2);
      const vk = [...p, ...n, ...uv].map(v => v.toFixed(5)).join(',');
      if (!group.vertexMap.has(vk)) {
        group.vertexMap.set(vk, group.positions.length / 3); group.positions.push(...p); group.normals.push(...n); group.uvs.push(...uv);
      }
      group.indices.push(group.vertexMap.get(vk));
    }
  }
  return [...groups.values()].map(({ vertexMap, ...part }) => ({ ...part, box: bounds(part.positions) }));
}

export function connectedParts(part) {
  const parents = part.indices.map((_, i) => i), vertexTriangle = new Map();
  const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
  for (let t = 0; t < part.indices.length / 3; t++) for (let j = 0; j < 3; j++) {
    const i = part.indices[t * 3 + j], key = part.positions.slice(i * 3, i * 3 + 3).map(v => v.toFixed(5)).join(',');
    if (vertexTriangle.has(key)) parents[root(t)] = root(vertexTriangle.get(key));
    else vertexTriangle.set(key, t);
  }
  const groups = new Map();
  for (let t = 0; t < part.indices.length / 3; t++) {
    const key = root(t);
    if (!groups.has(key)) groups.set(key, { material: part.material, color: part.color, positions: [], normals: [], uvs: [], indices: [], map: new Map() });
    const group = groups.get(key);
    for (let j = 0; j < 3; j++) {
      const i = part.indices[t * 3 + j];
      if (!group.map.has(i)) {
        group.map.set(i, group.positions.length / 3); group.positions.push(...part.positions.slice(i * 3, i * 3 + 3));
        group.normals.push(...part.normals.slice(i * 3, i * 3 + 3)); group.uvs.push(...part.uvs.slice(i * 2, i * 2 + 2));
      }
      group.indices.push(group.map.get(i));
    }
  }
  return [...groups.values()].map(({ map, ...p }) => ({ ...p, box: bounds(p.positions) }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), short = args[0];
  if (short === '--audit') {
    for (const suffix of ['10', '11', '12', '13']) {
      const name = `landmark-her-${suffix}-v1`, file = fileURLToPath(new URL(`../../../ew3d-${name}.glb`, import.meta.url));
      const model = readModel(file), points = model.json.meshes.flatMap(m => m.primitives).reduce((n, p) => n + model.json.accessors[p.attributes.POSITION].count, 0);
      const min = model.box.min, max = model.box.max;
      const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
      const textures = (model.json.textures || []).length;
      console.log(JSON.stringify({ name, KB: +(model.bytes / 1024).toFixed(2), points, textures, size, floor: min[1], center: [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2], valid: points <= 15000 && model.bytes <= 700 * 1024 && textures <= 6 }));
    }
    process.exit(0);
  }
  for (const name of short ? [short] : ['landmark-her-10-v1', 'landmark-her-11-v1', 'landmark-her-12-v1', 'landmark-her-13-v1']) {
    const source = name.startsWith('/') ? readModel(name) : original(name), { json, parts } = source;
    const summary = { name, KB: +(source.bytes / 1024).toFixed(2), points: (json.meshes || []).flatMap(m => m.primitives).reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0), box: source.box,
      materials: json.materials.map((m, i) => ({ i, name: m.name, ...m.pbrMetallicRoughness, alpha: m.alphaMode })),
      parts: args.includes('--detail') ? parts.map((p, i) => ({ i, name: p.name, material: p.material, points: p.positions.length / 3, box: p.box })) : parts.length,
      colors: args.includes('--colors') ? coloredParts(source).map((p, i) => ({ i, color: p.color, points: p.positions.length / 3, uniquePositions: new Set(Array.from({ length: p.positions.length / 3 }, (_, v) => p.positions.slice(v * 3, v * 3 + 3).map(n => n.toFixed(5)).join(','))).size, box: p.box })) : undefined,
      components: args.includes('--components') ? connectedParts(coloredParts(source)[+args[args.indexOf('--components') + 1]]).map((p, i) => ({ i, points: p.positions.length / 3, min: p.box.min.map(v => +v.toFixed(3)), max: p.box.max.map(v => +v.toFixed(3)) })).slice(0, args.includes('--limit') ? +args[args.indexOf('--limit') + 1] : Infinity) : undefined };
    console.log(JSON.stringify(summary));
  }
}
