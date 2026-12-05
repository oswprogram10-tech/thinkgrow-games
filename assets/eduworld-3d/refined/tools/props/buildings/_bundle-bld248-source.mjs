import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const r = i % 4, c = Math.floor(i / 4);
    return a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  });
}
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
    ...t, 1];
}
const point = (m, p, vector = false) => [0, 1, 2].map(k => m[k] * p[0] + m[k + 4] * p[1] + m[k + 8] * p[2] + (vector ? 0 : m[k + 12]));
export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}
export function source(short) {
  const file = readFileSync(`${ORIGINALS}/${short}.glb`), length = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + length).toString()), bin = file.subarray(28 + length);
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const [size, read] = ({ 5121: [1, 'readUInt8'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] })[a.componentType];
    const out = [], start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || n * size;
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) out.push(bin[read](start + i * stride + k * size));
    return out;
  }
  const parts = [];
  function visit(index, parent) {
    const node = json.nodes[index], world = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const primitive of json.meshes[node.mesh].primitives) {
      const p = accessor(primitive.attributes.POSITION), n = primitive.attributes.NORMAL === undefined ? p.map((_, i) => i % 3 === 1 ? 1 : 0) : accessor(primitive.attributes.NORMAL);
      const positions = [], normals = [];
      for (let i = 0; i < p.length; i += 3) {
        positions.push(...point(world, p.slice(i, i + 3)));
        const normal = point(world, n.slice(i, i + 3), true), len = Math.hypot(...normal) || 1;
        normals.push(...normal.map(v => v / len));
      }
      parts.push({ name: node.name || json.meshes[node.mesh].name || `node-${index}`, material: primitive.material,
        positions, normals, uvs: primitive.attributes.TEXCOORD_0 === undefined ? Array(p.length / 3 * 2).fill(0) : accessor(primitive.attributes.TEXCOORD_0),
        colors: primitive.attributes.COLOR_0 === undefined ? null : accessor(primitive.attributes.COLOR_0),
        colorSize: primitive.attributes.COLOR_0 === undefined ? 0 : { VEC3: 3, VEC4: 4 }[json.accessors[primitive.attributes.COLOR_0].type],
        indices: primitive.indices === undefined ? Array.from({ length: p.length / 3 }, (_, i) => i) : accessor(primitive.indices), box: bounds(positions) });
    }
    for (const child of node.children || []) visit(child, world);
  }
  for (const root of json.scenes[json.scene || 0].nodes) visit(root, identity());
  return { parts, materials: json.materials, box: bounds(parts.flatMap(p => p.positions)) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const short = process.argv[2], data = source(short), round = a => a.map(v => +v.toFixed(4));
  console.log(JSON.stringify({ short, box: data.box, points: data.parts.reduce((s, p) => s + p.positions.length / 3, 0),
    materials: data.materials.map((m, index) => ({ index, name: m.name, ...m.pbrMetallicRoughness, alphaMode: m.alphaMode })),
    parts: data.parts.flatMap(p => Array.from({ length: Math.ceil(p.positions.length / 108) }, (_, i) => {
      const b = bounds(p.positions.slice(i * 108, (i + 1) * 108));
      return { part: i, material: p.material, points: Math.min(36, p.positions.length / 3 - i * 36), min: round(b.min), max: round(b.max), color: p.colors?.slice(i * 36 * p.colorSize, i * 36 * p.colorSize + p.colorSize) };
    })) }, null, 2));
}
