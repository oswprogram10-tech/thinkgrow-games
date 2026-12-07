import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const path = process.argv[2];
if (!path) throw new Error('Pass the building GLB path.');
const data = readFileSync(path);
if (data.readUInt32LE(0) !== 0x46546c67) throw new Error('Not a GLB.');
const jsonLength = data.readUInt32LE(12);
const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
const binStart = 20 + jsonLength + 8;
const positions = new Set();
let triangles = 0;
const meshes = (gltf.meshes || []).map((mesh) => ({
  name: mesh.name,
  parts: mesh.primitives.map((p) => {
    positions.add(p.attributes.POSITION);
    const a = gltf.accessors[p.attributes.POSITION];
    if (p.indices !== undefined) triangles += gltf.accessors[p.indices].count / 3;
    return { material: gltf.materials?.[p.material]?.name, points: a.count, min: a.min, max: a.max };
  }),
}));
const points = [...positions].reduce((n, i) => n + gltf.accessors[i].count, 0);
const imageSizes = [];
for (const image of gltf.images || []) {
  const v = gltf.bufferViews[image.bufferView];
  const info = await sharp(data.subarray(binStart + (v.byteOffset || 0), binStart + (v.byteOffset || 0) + v.byteLength)).metadata();
  imageSizes.push([info.width, info.height]);
}
const min = [0, 1, 2].map((axis) => Math.min(...[...positions].map((i) => gltf.accessors[i].min?.[axis] ?? Infinity)));
const max = [0, 1, 2].map((axis) => Math.max(...[...positions].map((i) => gltf.accessors[i].max?.[axis] ?? -Infinity)));
const summary = { file: path, bytes: data.length, KB: +(data.length / 1024).toFixed(2), points, triangles, textures: gltf.textures?.length || 0, imageSizes, min, max, size: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] } };
if (process.argv.includes('--detail')) Object.assign(summary, { nodes: gltf.nodes, meshes });
if (process.argv.includes('--components')) {
  summary.components = [];
  for (const mesh of gltf.meshes || []) for (const primitive of mesh.primitives) {
    const accessor = gltf.accessors[primitive.attributes.POSITION];
    const view = gltf.bufferViews[accessor.bufferView];
    const stride = view.byteStride || 12;
    const start = binStart + (view.byteOffset || 0) + (accessor.byteOffset || 0);
    const coords = Array.from({ length: accessor.count }, (_, i) => [0, 1, 2].map((axis) => data.readFloatLE(start + i * stride + axis * 4)));
    const parents = coords.map((_, i) => i), shared = new Map();
    const root = (i) => parents[i] === i ? i : (parents[i] = root(parents[i]));
    const join = (a, b) => { parents[root(a)] = root(b); };
    coords.forEach((c, i) => { const key = c.map((n) => n.toFixed(4)).join(','); if (shared.has(key)) join(i, shared.get(key)); else shared.set(key, i); });
    let indices = coords.map((_, i) => i);
    if (primitive.indices !== undefined) {
      const a = gltf.accessors[primitive.indices], v = gltf.bufferViews[a.bufferView];
      const offset = binStart + (v.byteOffset || 0) + (a.byteOffset || 0), bytes = a.componentType === 5125 ? 4 : 2;
      indices = Array.from({ length: a.count }, (_, i) => bytes === 4 ? data.readUInt32LE(offset + i * bytes) : data.readUInt16LE(offset + i * bytes));
    }
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    coords.forEach((c, i) => { const key = root(i); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(c); });
    for (const group of groups.values()) {
      const lo = [0, 1, 2].map((a) => Math.min(...group.map((c) => c[a]))), hi = [0, 1, 2].map((a) => Math.max(...group.map((c) => c[a])));
      const size = hi.map((n, a) => n - lo[a]);
      if (Math.max(...size) < 0.4) continue;
      summary.components.push({ material: gltf.materials?.[primitive.material]?.name, min: lo.map((n) => +n.toFixed(3)), max: hi.map((n) => +n.toFixed(3)), size: size.map((n) => +n.toFixed(3)) });
    }
  }
}
console.log(JSON.stringify(summary, null, 2));
if (process.argv.includes('--check')) {
  if (points > 10000 || data.length > 450 * 1024 || (gltf.textures?.length || 0) > 6) throw new Error('Town-building budget exceeded.');
  if (imageSizes.some(([w, h]) => w > 512 || h > 512)) throw new Error('Texture dimension exceeded.');
  for (const [key, expected] of Object.entries({ w: 5.2, d: 4.9, h: 5.88 })) {
    if (Math.abs(summary.size[key] - expected) > 0.005) throw new Error(`Size mismatch: ${key}`);
  }
  if (Math.abs(min[1]) > 0.005 || Math.abs(min[0] + max[0]) > 0.005 || Math.abs(min[2] + max[2]) > 0.005) throw new Error('Model must be grounded and centred.');
}
