import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const SOURCE_DIR = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const multiply = (a, b) => Array.from({ length: 16 }, (_, i) => {
  const r = i % 4, c = Math.floor(i / 4);
  return [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + r] * b[c * 4 + k], 0);
});
function matrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1];
  const t = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    ...t, 1];
}
const place = (p, m, direction = false) => [0, 1, 2].map(k => m[k] * p[0] + m[k + 4] * p[1] + m[k + 8] * p[2] + (direction ? 0 : m[k + 12]));
export function bounds(points) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], points[i + k]); max[k] = Math.max(max[k], points[i + k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}
export function loadGlb(file) {
  const data = readFileSync(file), jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  const binary = data.subarray(28 + jsonLength);
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const divisor = a.normalized ? ({ 5121: 255, 5123: 65535 }[a.componentType] || 1) : 1;
    return Array.from({ length: a.count * components }, (_, i) => binary[read]((v.byteOffset || 0) + (a.byteOffset || 0) + Math.floor(i / components) * (v.byteStride || components * bytes) + i % components * bytes) / divisor);
  }
  const parts = [];
  function visit(index, parent) {
    const node = json.nodes[index], world = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const primitive of json.meshes[node.mesh].primitives) {
      const local = accessor(primitive.attributes.POSITION), positions = [], normals = [];
      const localNormals = primitive.attributes.NORMAL === undefined ? null : accessor(primitive.attributes.NORMAL);
      for (let i = 0; i < local.length; i += 3) {
        positions.push(...place(local.slice(i, i + 3), world));
        if (localNormals) {
          const n = place(localNormals.slice(i, i + 3), world, true), l = Math.hypot(...n) || 1;
          normals.push(...n.map(v => v / l));
        }
      }
      const colorIndex = primitive.attributes.COLOR_0;
      const colors = colorIndex === undefined ? [] : accessor(colorIndex);
      parts.push({ name: node.name || json.meshes[node.mesh].name || `node-${index}`, node: index,
        material: primitive.material ?? 0, positions, normals, local, localBounds: bounds(local), world,
        colors, colorSize: colorIndex === undefined ? 0 : json.accessors[colorIndex].type === 'VEC4' ? 4 : 3,
        uvs: primitive.attributes.TEXCOORD_0 === undefined ? [] : accessor(primitive.attributes.TEXCOORD_0),
        indices: primitive.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : accessor(primitive.indices),
        box: bounds(positions) });
    }
    for (const child of node.children || []) visit(child, world);
  }
  for (const root of json.scenes[json.scene || 0].nodes) visit(root, identity());
  return { json, parts, box: bounds(parts.flatMap(p => p.positions)), bytes: data.length };
}
export function components(g) {
  const result = [];
  for (const source of g.parts) {
    const parents = source.indices.map((_, i) => i), keys = new Map();
    const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
    for (let i = 0; i < source.indices.length; i++) {
      const v = source.indices[i], key = source.positions.slice(v * 3, v * 3 + 3).map(n => n.toFixed(6)).join(',') + ':' + source.colors.slice(v * source.colorSize, v * source.colorSize + 3).join(',');
      if (keys.has(key)) parents[root(i)] = root(keys.get(key)); else keys.set(key, i);
      if (i % 3) parents[root(i)] = root(i - i % 3);
    }
    const groups = new Map();
    for (let i = 0; i < parents.length; i++) {
      const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(source.indices[i]);
    }
    for (const oldIndices of groups.values()) {
      const unique = [...new Set(oldIndices)], remap = new Map(unique.map((v, i) => [v, i]));
      const positions = unique.flatMap(v => source.positions.slice(v * 3, v * 3 + 3));
      const color = source.colors.length ? source.colors.slice(unique[0] * source.colorSize, unique[0] * source.colorSize + 3) : [1, 1, 1];
      const base = g.json.materials[source.material].pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
      result.push({ material: source.material, color: color.map((v, i) => v * base[i]),
        metallic: g.json.materials[source.material].pbrMetallicRoughness?.metallicFactor || 0,
        positions, normals: unique.flatMap(v => source.normals.slice(v * 3, v * 3 + 3)),
        uvs: unique.flatMap(v => source.uvs.slice(v * 2, v * 2 + 2)), indices: oldIndices.map(v => remap.get(v)), box: bounds(positions) });
    }
  }
  return result;
}
export function report(file, detail = true) {
  const g = loadGlb(file), round = n => Math.round(n * 1e6) / 1e6;
  return { file, bytes: statSync(file).size, kb: +(g.bytes / 1024).toFixed(2),
    points: g.json.meshes.flatMap(m => m.primitives).reduce((s, p) => s + g.json.accessors[p.attributes.POSITION].count, 0),
    textures: g.json.textures?.length || 0, bounds: g.box,
    materials: g.json.materials?.map((m, i) => ({ i, name: m.name, ...m.pbrMetallicRoughness })),
    ...(detail ? { parts: g.parts.map((p, i) => ({ i, name: p.name, material: p.material,
      points: p.positions.length / 3, center: p.box.center.map(round), size: p.box.size.map(round),
      localSize: p.localBounds.size.map(round), world: p.world.map(round) })) } : {}) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const short of ['003', '002', '001']) {
    const file = process.argv.includes('--refined')
      ? fileURLToPath(new URL(`../../../ew3d-prop-edu-lever-${short}-v1.glb`, import.meta.url))
      : `${SOURCE_DIR}/prop-edu-lever-${short}.glb`;
    if (process.argv.includes('--components')) {
      const g = loadGlb(file), round = n => +n.toFixed(6);
      console.log(short);
      components(g).forEach((p, i) => console.log(JSON.stringify({ i, mat: p.material, color: p.color.map(round), metal: p.metallic,
        points: p.positions.length / 3, center: p.box.center.map(round), size: p.box.size.map(round) })));
    } else console.log(JSON.stringify(report(file, !process.argv.includes('--refined')), null, 2));
  }
}
