import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
export const SHORTS = ['prop-edu-airquality-002', 'prop-edu-airquality-003'];

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

export function readGlb(path) {
  const bytes = readFileSync(path), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length)), binary = 28 + length;
  const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const readers = { 5120: ['readInt8', 1], 5121: ['readUInt8', 1], 5122: ['readInt16LE', 2], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] };
  const accessor = (index) => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView], [method, size] = readers[a.componentType];
    const width = widths[a.type], stride = v.byteStride || width * size;
    const offset = binary + (v.byteOffset || 0) + (a.byteOffset || 0), out = [];
    const norm = a.normalized ? ({ 5121: 255, 5123: 65535, 5120: 127, 5122: 32767 }[a.componentType] || 1) : 1;
    for (let i = 0; i < a.count; i++) for (let k = 0; k < width; k++) out.push(bytes[method](offset + i * stride + k * size) / norm);
    return out;
  };
  return { bytes, json, accessor };
}

const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  const m = Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) m[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return m;
}
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, ...t, 1];
}

export function original(short) {
  const glb = readGlb(`${ROOT}/refine/orig-bld/${short}.glb`), { json, accessor } = glb, parts = [];
  function visit(index, parent) {
    const node = json.nodes[index], m = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const primitive of json.meshes[node.mesh].primitives) {
      const p = accessor(primitive.attributes.POSITION), positions = [];
      const sourceColors = primitive.attributes.COLOR_0 === undefined ? null : accessor(primitive.attributes.COLOR_0);
      const colorWidth = primitive.attributes.COLOR_0 === undefined ? 0 : widthsOf(json.accessors[primitive.attributes.COLOR_0].type);
      const sourceNormals = primitive.attributes.NORMAL === undefined ? null : accessor(primitive.attributes.NORMAL);
      for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) positions.push(m[k] * p[i] + m[4 + k] * p[i + 1] + m[8 + k] * p[i + 2] + m[12 + k]);
      const indices = primitive.indices === undefined ? Array.from({ length: p.length / 3 }, (_, i) => i) : accessor(primitive.indices);
      const parentIndex = Array.from({ length: p.length / 3 }, (_, i) => i), welded = new Map();
      const find = (i) => parentIndex[i] === i ? i : (parentIndex[i] = find(parentIndex[i]));
      const union = (a, b) => { parentIndex[find(a)] = find(b); };
      for (let i = 0; i < p.length / 3; i++) {
        const key = positions.slice(i * 3, i * 3 + 3).map(v => Math.round(v * 1e6)).join(',');
        if (welded.has(key)) union(i, welded.get(key)); else welded.set(key, i);
      }
      for (let i = 0; i < indices.length; i += 3) { union(indices[i], indices[i + 1]); union(indices[i], indices[i + 2]); }
      const groups = new Map();
      for (let i = 0; i < p.length / 3; i++) {
        const root = find(i); if (!groups.has(root)) groups.set(root, []); groups.get(root).push(i);
      }
      for (const members of groups.values()) {
        const points = members.flatMap(i => positions.slice(i * 3, i * 3 + 3));
        const remap = new Map(members.map((v, i) => [v, i])), triangles = [];
        for (let i = 0; i < indices.length; i += 3) if (remap.has(indices[i])) triangles.push(...indices.slice(i, i + 3).map(v => remap.get(v)));
        const color = sourceColors ? sourceColors.slice(members[0] * colorWidth, members[0] * colorWidth + 3) : [1, 1, 1];
        const uniqueColors = sourceColors ? [...new Set(members.map(i => sourceColors.slice(i * colorWidth, i * colorWidth + 3).map(v => +v.toFixed(6)).join(',')))] : [];
        const normals = members.flatMap(i => {
          const n = sourceNormals?.slice(i * 3, i * 3 + 3) || [0, 1, 0];
          const q = [0, 1, 2].map(k => m[k] * n[0] + m[4 + k] * n[1] + m[8 + k] * n[2]);
          const length = Math.hypot(...q) || 1; return q.map(v => v / length);
        });
        parts.push({ index: parts.length, node: node.name, material: primitive.material || 0, color, uniqueColors, positions: points, normals, indices: triangles, ...bounds(points) });
      }
    }
    for (const child of node.children || []) visit(child, m);
  }
  for (const index of json.scenes[json.scene || 0].nodes) visit(index, identity());
  return { ...glb, parts, bounds: bounds(parts.flatMap(p => p.positions)) };
}

function widthsOf(type) { return { VEC3: 3, VEC4: 4 }[type]; }

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const short of SHORTS) {
    const { json, parts, bounds: extent } = original(short);
    const round = arr => arr.map(v => +v.toFixed(6));
    console.log(JSON.stringify({ short, bounds: extent, materials: json.materials.map((m, i) => ({ i, name: m.name, ...m.pbrMetallicRoughness, alpha: m.alphaMode })), parts: parts.map(p => ({ i: p.index, mat: p.material, color: round(p.color), colors: p.uniqueColors, center: round(p.center), size: round(p.size) })) }, null, 2));
  }
}
