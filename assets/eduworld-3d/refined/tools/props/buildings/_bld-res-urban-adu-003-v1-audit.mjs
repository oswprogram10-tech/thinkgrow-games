import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = process.argv[2] || new URL('../../../ew3d-bld-res-urban-adu-003-v1.glb', import.meta.url);
const data = readFileSync(file);
const jsonLength = data.readUInt32LE(12);
const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
const bin = data.subarray(28 + jsonLength);
const primitives = gltf.meshes.flatMap((mesh) => mesh.primitives);
let points = 0;
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
const geometry = primitives.map((primitive) => {
  const accessor = gltf.accessors[primitive.attributes.POSITION];
  points += accessor.count;
  for (let axis = 0; axis < 3; axis++) {
    min[axis] = Math.min(min[axis], accessor.min[axis]);
    max[axis] = Math.max(max[axis], accessor.max[axis]);
  }
  return { material: gltf.materials?.[primitive.material]?.name, count: accessor.count, min: accessor.min, max: accessor.max };
});
const images = [];
for (const image of gltf.images || []) {
  const view = gltf.bufferViews[image.bufferView];
  const metadata = await sharp(bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength)).metadata();
  images.push({ width: metadata.width, height: metadata.height, format: metadata.format });
}
const summary = { file: String(file), bytes: data.length, KB: +(data.length / 1024).toFixed(2), points, textures: (gltf.textures || []).length, images, min, max, size: max.map((v, i) => +(v - min[i]).toFixed(5)) };
if (process.argv.includes('--original')) {
  const components = [];
  for (const primitive of primitives) {
    const a = gltf.accessors[primitive.attributes.POSITION], view = gltf.bufferViews[a.bufferView];
    const ia = gltf.accessors[primitive.indices], iv = gltf.bufferViews[ia.bufferView];
    const parent = new Map(), coords = new Map(), keys = [];
    const root = (key) => parent.get(key) === key ? key : (parent.set(key, root(parent.get(key))), parent.get(key));
    for (let i = 0; i < a.count; i++) {
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12);
      const p = [0, 1, 2].map((axis) => bin.readFloatLE(offset + axis * 4));
      const key = p.map((v) => v.toFixed(4)).join(',');
      keys.push(key); coords.set(key, p); if (!parent.has(key)) parent.set(key, key);
    }
    const getIndex = (i) => {
      const bytes = ia.componentType === 5125 ? 4 : 2;
      const at = (iv.byteOffset || 0) + (ia.byteOffset || 0) + i * bytes;
      return bytes === 4 ? bin.readUInt32LE(at) : bin.readUInt16LE(at);
    };
    for (let i = 0; i < ia.count; i += 3) {
      const r = root(keys[getIndex(i)]);
      for (let j = 1; j < 3; j++) parent.set(root(keys[getIndex(i + j)]), r);
    }
    const groups = new Map();
    for (const [key, p] of coords) {
      const r = root(key); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(p);
    }
    for (const values of groups.values()) {
      const lo = [0, 1, 2].map((k) => Math.min(...values.map((p) => p[k])));
      const hi = [0, 1, 2].map((k) => Math.max(...values.map((p) => p[k])));
      const size = hi.map((v, k) => v - lo[k]);
      components.push({ material: primitive.material, min: lo.map((v) => +v.toFixed(4)), max: hi.map((v) => +v.toFixed(4)), volume: size.reduce((n, v) => n * v, 1) });
    }
  }
  Object.assign(summary, { nodes: gltf.nodes, geometry, components: components.sort((a, b) => b.volume - a.volume).slice(0, 25) });
}
console.log(JSON.stringify(summary, null, 2));
if (!process.argv.includes('--original') && (points > 10000 || data.length > 450 * 1024 || images.length > 6 || images.some((image) => image.width > 256 || image.height > 256))) process.exitCode = 1;
