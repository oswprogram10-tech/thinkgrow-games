import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ORIGINAL = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/prop-edu-microscope-001.glb';

const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  const c = Array(16).fill(0);
  for (let col = 0; col < 4; col++) for (let row = 0; row < 4; row++) for (let k = 0; k < 4; k++) c[col * 4 + row] += a[k * 4 + row] * b[col * 4 + k];
  return c;
}
function matrixOf(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
    ...t, 1,
  ];
}
export function boundsOf(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]); }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}
export function readGlb(file = ORIGINAL) {
  const bytes = readFileSync(file);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw new Error('Expected a GLB');
  let json, binary;
  for (let at = 12; at < bytes.length;) {
    const length = bytes.readUInt32LE(at), type = bytes.readUInt32LE(at + 4), chunk = bytes.subarray(at + 8, at + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(chunk.toString());
    if (type === 0x004e4942) binary = chunk;
    at += 8 + length;
  }
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const count = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const widths = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
    const readers = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
    const width = widths[a.componentType], stride = v.byteStride || count * width, start = (v.byteOffset || 0) + (a.byteOffset || 0), values = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < count; k++) {
      let value = binary[readers[a.componentType]](start + i * stride + k * width);
      if (a.normalized && a.componentType !== 5126) value = a.componentType === 5121 ? value / 255 : a.componentType === 5123 ? value / 65535 : value;
      values.push(value);
    }
    return values;
  }
  const pieces = [];
  function visit(index, parent) {
    const node = json.nodes[index], world = multiply(parent, matrixOf(node));
    if (node.mesh !== undefined) json.meshes[node.mesh].primitives.forEach((primitive, primitiveIndex) => {
      const raw = accessor(primitive.attributes.POSITION), positions = [], normals = [];
      for (let i = 0; i < raw.length; i += 3) for (let k = 0; k < 3; k++) positions.push(raw[i] * world[k] + raw[i + 1] * world[4 + k] + raw[i + 2] * world[8 + k] + world[12 + k]);
      if (primitive.attributes.NORMAL !== undefined) {
        const rawNormals = accessor(primitive.attributes.NORMAL);
        for (let i = 0; i < rawNormals.length; i += 3) {
          const n = [0, 1, 2].map(k => rawNormals[i] * world[k] + rawNormals[i + 1] * world[4 + k] + rawNormals[i + 2] * world[8 + k]);
          const length = Math.hypot(...n) || 1;
          normals.push(...n.map(v => v / length));
        }
      }
      pieces.push({ name: node.name || json.meshes[node.mesh].name || `node-${index}`, node: index, primitive: primitiveIndex, material: primitive.material ?? 0,
        positions, normals, uvs: primitive.attributes.TEXCOORD_0 !== undefined ? accessor(primitive.attributes.TEXCOORD_0) : Array(raw.length / 3 * 2).fill(0),
        indices: primitive.indices !== undefined ? accessor(primitive.indices) : Array.from({ length: raw.length / 3 }, (_, i) => i), box: boundsOf(positions) });
    });
    for (const child of node.children || []) visit(child, world);
  }
  for (const root of json.scenes[json.scene || 0].nodes) visit(root, identity());
  return { json, pieces, bytes: bytes.length, bounds: boundsOf(pieces.flatMap(p => p.positions)) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const glb = readGlb(process.argv[2]);
  const round = (values) => values.map(v => +v.toFixed(6));
  console.log(JSON.stringify({ bytes: glb.bytes, KB: +(glb.bytes / 1024).toFixed(2),
    points: glb.json.meshes.reduce((n, mesh) => n + mesh.primitives.reduce((s, p) => s + glb.json.accessors[p.attributes.POSITION].count, 0), 0),
    textures: (glb.json.textures || []).length, bounds: glb.bounds,
    materials: glb.json.materials.map((m, index) => ({ index, name: m.name, ...m.pbrMetallicRoughness, alphaMode: m.alphaMode })),
    parts: glb.pieces.map((p, index) => ({ index, name: p.name, material: p.material, points: p.positions.length / 3, center: round(p.box.center), size: round(p.box.size), min: round(p.box.min), max: round(p.box.max) })) }, null, 2));
}
