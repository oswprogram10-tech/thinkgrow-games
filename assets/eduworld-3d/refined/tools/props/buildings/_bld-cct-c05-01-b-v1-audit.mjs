import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = process.argv[2];
if (!file) throw new Error('Pass the building GLB to audit.');
const bytes = readFileSync(file);
if (bytes.readUInt32LE(0) !== 0x46546c67) throw new Error('Not a GLB');
const jsonLength = bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
const binary = bytes.subarray(28 + jsonLength);
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  const out = Array(16).fill(0);
  for (let col = 0; col < 4; col++) for (let row = 0; row < 4; row++) {
    for (let k = 0; k < 4; k++) out[col * 4 + row] += a[k * 4 + row] * b[col * 4 + k];
  }
  return out;
}
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1];
  const [sx, sy, sz] = node.scale || [1, 1, 1];
  const [tx, ty, tz] = node.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1];
}
const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
const pieces = [];
const components = [];
function visit(index, parent) {
  const node = gltf.nodes[index], world = multiply(parent, matrix(node));
  for (const prim of gltf.meshes?.[node.mesh]?.primitives || []) {
    const accessor = gltf.accessors[prim.attributes.POSITION];
    const local = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    const view = gltf.bufferViews[accessor.bufferView];
    const stride = view.byteStride || 12;
    for (let i = 0; i < accessor.count; i++) {
      const offset = (view.byteOffset || 0) + (accessor.byteOffset || 0) + i * stride;
      const p = [0, 1, 2].map(k => binary.readFloatLE(offset + k * 4));
      if (p.some(v => !Number.isFinite(v))) throw new Error('Invalid position');
      const q = [0, 1, 2].map(k => world[k] * p[0] + world[4 + k] * p[1] + world[8 + k] * p[2] + world[12 + k]);
      for (let k = 0; k < 3; k++) {
        bounds.min[k] = Math.min(bounds.min[k], q[k]); bounds.max[k] = Math.max(bounds.max[k], q[k]);
        local.min[k] = Math.min(local.min[k], q[k]); local.max[k] = Math.max(local.max[k], q[k]);
      }
    }
    pieces.push({ node: node.name || index, material: gltf.materials?.[prim.material]?.name, points: accessor.count,
      min: local.min.map(v => +v.toFixed(4)), max: local.max.map(v => +v.toFixed(4)) });
    if (process.argv.includes('--components')) {
      const parents = Array.from({ length: accessor.count }, (_, i) => i), keys = new Map();
      const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
      const join = (a, b) => { parents[root(a)] = root(b); };
      const positions = [];
      for (let i = 0; i < accessor.count; i++) {
        const offset = (view.byteOffset || 0) + (accessor.byteOffset || 0) + i * stride;
        const p = [0, 1, 2].map(k => binary.readFloatLE(offset + k * 4));
        positions.push([0, 1, 2].map(k => world[k] * p[0] + world[4 + k] * p[1] + world[8 + k] * p[2] + world[12 + k]));
        const key = p.map(v => v.toFixed(5)).join(',');
        if (keys.has(key)) join(i, keys.get(key)); else keys.set(key, i);
      }
      const ia = gltf.accessors[prim.indices], iv = gltf.bufferViews[ia.bufferView];
      const length = ia.componentType === 5125 ? 4 : 2;
      const indices = Array.from({ length: ia.count }, (_, i) => length === 4
        ? binary.readUInt32LE((iv.byteOffset || 0) + (ia.byteOffset || 0) + i * length)
        : binary.readUInt16LE((iv.byteOffset || 0) + (ia.byteOffset || 0) + i * length));
      for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
      const groups = new Map();
      positions.forEach((p, i) => {
        const key = root(i);
        if (!groups.has(key)) groups.set(key, { material: gltf.materials?.[prim.material]?.name, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
        const g = groups.get(key);
        for (let k = 0; k < 3; k++) { g.min[k] = Math.min(g.min[k], p[k]); g.max[k] = Math.max(g.max[k], p[k]); }
      });
      components.push(...[...groups.values()].map(g => ({ material: g.material, min: g.min.map(v => +v.toFixed(4)), max: g.max.map(v => +v.toFixed(4)) })));
    }
  }
  for (const child of node.children || []) visit(child, world);
}
for (const root of gltf.scenes[gltf.scene || 0].nodes) visit(root, identity);
const positionIds = new Set(gltf.meshes.flatMap(mesh => mesh.primitives.map(prim => prim.attributes.POSITION)));
const points = [...positionIds].reduce((sum, id) => sum + gltf.accessors[id].count, 0);
const images = [];
for (const image of gltf.images || []) {
  const view = gltf.bufferViews[image.bufferView];
  const metadata = await sharp(binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength)).metadata();
  images.push({ width: metadata.width, height: metadata.height, bytes: view.byteLength });
}
const result = { file, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points,
  textures: gltf.textures?.length || 0, images, bounds,
  size: { w: bounds.max[0] - bounds.min[0], d: bounds.max[2] - bounds.min[2], h: bounds.max[1] - bounds.min[1] },
  opaque: (gltf.materials || []).every(m => !m.alphaMode || m.alphaMode === 'OPAQUE'),
  pieces: process.argv.includes('--pieces') ? pieces : undefined,
  components: process.argv.includes('--components') ? components : undefined };
console.log(JSON.stringify(result, null, 2));
if (process.argv.includes('--strict')) {
  if (points > 10000 || bytes.length > 450 * 1024 || result.textures > 6) throw new Error('Town budget exceeded');
  if (images.some(im => im.width > 256 || im.height > 256)) throw new Error('Texture dimension exceeded');
  const target = { w: 5.7702, d: 4.9416, h: 5.7183 };
  for (const key of Object.keys(target)) if (Math.abs(result.size[key] - target[key]) > 0.001) throw new Error('Size mismatch: ' + key);
  if (Math.abs(bounds.min[1]) > 0.001 || Math.abs(bounds.min[0] + bounds.max[0]) > 0.001 || Math.abs(bounds.min[2] + bounds.max[2]) > 0.001) throw new Error('Floor or centering mismatch');
  if (!result.opaque) throw new Error('Non-opaque material');
  console.log('PASS: town budgets, dimensions, floor, centering, opaque materials, texture dimensions.');
}
