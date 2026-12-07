import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const SHORTS = ['c132-dancer-001-v1', 'c132-dancer-002-v1', 'c132-violin-player-001-v1', 'c132-violin-player-002-v1', 'c132-theatre-actor-001-v1', 'c132-theatre-actor-002-v1'];
const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function mul(a, b) {
  const c = Array(16).fill(0);
  for (let col = 0; col < 4; col++) for (let row = 0; row < 4; row++) for (let k = 0; k < 4; k++) c[col * 4 + row] += a[k * 4 + row] * b[col * 4 + k];
  return c;
}
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, ...t, 1];
}
export function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]); }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}
export function readGlb(file) {
  const buffer = readFileSync(file), length = buffer.readUInt32LE(12), gltf = JSON.parse(buffer.subarray(20, 20 + length).toString()), binary = buffer.subarray(28 + length);
  const counts = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const formats = { 5120: ['readInt8', 1], 5121: ['readUInt8', 1], 5122: ['readInt16LE', 2], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] };
  function accessor(index) {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView], n = counts[a.type], [read, bytes] = formats[a.componentType], out = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) out.push(binary[read]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || n * bytes) + k * bytes));
    if (a.normalized && a.componentType !== 5126) {
      const max = a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 127;
      return out.map(v => Math.max(-1, v / max));
    }
    return out;
  }
  const parts = [];
  function visit(index, parent) {
    const node = gltf.nodes[index], m = mul(parent, matrix(node));
    if (node.mesh !== undefined) for (const [pi, p] of gltf.meshes[node.mesh].primitives.entries()) {
      const source = accessor(p.attributes.POSITION), positions = [], normals = [], N = p.attributes.NORMAL === undefined ? [] : accessor(p.attributes.NORMAL);
      for (let i = 0; i < source.length; i += 3) {
        for (let k = 0; k < 3; k++) positions.push(m[k] * source[i] + m[4 + k] * source[i + 1] + m[8 + k] * source[i + 2] + m[12 + k]);
        const nn = [0, 1, 2].map(k => m[k] * (N[i] || 0) + m[4 + k] * (N[i + 1] || 0) + m[8 + k] * (N[i + 2] || 0)), len = Math.hypot(...nn) || 1;
        normals.push(...nn.map(v => v / len));
      }
      parts.push({ name: node.name || gltf.meshes[node.mesh].name || `part-${index}-${pi}`, material: p.material || 0, positions, normals, colors: p.attributes.COLOR_0 === undefined ? null : accessor(p.attributes.COLOR_0), colorSize: p.attributes.COLOR_0 === undefined ? 0 : counts[gltf.accessors[p.attributes.COLOR_0].type], uvs: p.attributes.TEXCOORD_0 === undefined ? Array(positions.length / 3 * 2).fill(0) : accessor(p.attributes.TEXCOORD_0), indices: p.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : accessor(p.indices), box: bounds(positions), matrix: m, source, node });
    }
    for (const child of node.children || []) visit(child, m);
  }
  for (const n of gltf.scenes[gltf.scene || 0].nodes) visit(n, identity());
  return { gltf, parts, bounds: bounds(parts.flatMap(p => p.positions)), bytes: buffer.length, binary };
}
export function original(short) { return readGlb(`${ROOT}/refine/orig-bld/${short}.glb`); }

export function components(model) {
  const groups = [];
  for (const part of model.parts) {
    const n = part.positions.length / 3, parent = Array.from({ length: n }, (_, i) => i), root = i => parent[i] === i ? i : (parent[i] = root(parent[i])), join = (a, b) => { parent[root(a)] = root(b); }, seen = new Map();
    const color = i => part.colors ? part.colors.slice(i * part.colorSize, i * part.colorSize + 3) : model.gltf.materials[part.material].pbrMetallicRoughness.baseColorFactor.slice(0, 3);
    for (let i = 0; i < n; i++) {
      const key = part.positions.slice(i * 3, i * 3 + 3).map(v => v.toFixed(5)).join(',') + ':' + color(i).map(v => v.toFixed(4)).join(',');
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
    }
    for (let i = 0; i < part.indices.length; i += 3) { join(part.indices[i], part.indices[i + 1]); join(part.indices[i], part.indices[i + 2]); }
    const map = new Map();
    for (let i = 0; i < n; i++) { const r = root(i); if (!map.has(r)) map.set(r, []); map.get(r).push(i); }
    for (const vertices of map.values()) {
      const P = vertices.flatMap(i => part.positions.slice(i * 3, i * 3 + 3)), remap = new Map(vertices.map((v, i) => [v, i])), indices = part.indices.filter(i => remap.has(i)).map(i => remap.get(i));
      groups.push({ positions: P, normals: vertices.flatMap(i => part.normals.slice(i * 3, i * 3 + 3)), indices, color: color(vertices[0]), material: part.material, box: bounds(P) });
    }
  }
  return groups;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const short of process.argv.slice(2).length ? process.argv.slice(2) : SHORTS) {
    const model = original(short), f = a => a.map(v => +v.toFixed(5));
    console.log(JSON.stringify({ short, bytes: model.bytes, bounds: model.bounds, materials: model.gltf.materials.map((m, i) => ({ i, name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor })) }));
    components(model).forEach((p, i) => console.log(JSON.stringify({ i, mat: p.material, points: p.positions.length / 3, color: f(p.color), center: f(p.box.center), size: f(p.box.size) })));
  }
}
