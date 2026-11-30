import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = process.argv.slice(2).find(arg => !arg.startsWith('--')) || new URL('../../../ew3d-bld-cul-theater-001-v1.glb', import.meta.url);
const data = readFileSync(file);
const jsonBytes = data.readUInt32LE(12);
const gltf = JSON.parse(data.subarray(20, 20 + jsonBytes).toString());
const bin = 28 + jsonBytes;
const primitives = gltf.meshes.flatMap(mesh => mesh.primitives);
const positionAccessors = primitives.map(p => gltf.accessors[p.attributes.POSITION]);
const points = positionAccessors.reduce((sum, a) => sum + a.count, 0);
const min = [0, 1, 2].map(k => Math.min(...positionAccessors.map(a => a.min[k])));
const max = [0, 1, 2].map(k => Math.max(...positionAccessors.map(a => a.max[k])));
const images = await Promise.all((gltf.images || []).map(async image => {
  const view = gltf.bufferViews[image.bufferView];
  const img = data.subarray(bin + (view.byteOffset || 0), bin + (view.byteOffset || 0) + view.byteLength);
  const meta = await sharp(img).metadata();
  return { mime: image.mimeType, width: meta.width, height: meta.height };
}));
console.log(JSON.stringify({ bytes: data.length, KB: +(data.length / 1024).toFixed(2), points,
  textures: gltf.textures?.length || 0, images, min, max,
  size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]],
  opaque: gltf.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE') }, null, 2));

if (process.argv.includes('--components')) {
  for (const primitive of primitives) {
    const a = gltf.accessors[primitive.attributes.POSITION], v = gltf.bufferViews[a.bufferView];
    const offset = bin + (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || 12;
    const positions = Array.from({ length: a.count }, (_, i) => [0, 1, 2].map(k => data.readFloatLE(offset + i * stride + k * 4)));
    const parent = Array.from({ length: positions.length }, (_, i) => i);
    const root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
    const join = (a, b) => parent[root(a)] = root(b);
    const keys = new Map();
    positions.forEach((p, i) => {
      const key = p.map(v => v.toFixed(4)).join(',');
      if (keys.has(key)) join(i, keys.get(key)); else keys.set(key, i);
    });
    let indices = Array.from({ length: a.count }, (_, i) => i);
    if (primitive.indices !== undefined) {
      const ia = gltf.accessors[primitive.indices], iv = gltf.bufferViews[ia.bufferView];
      const io = bin + (iv.byteOffset || 0) + (ia.byteOffset || 0), bytes = ia.componentType === 5125 ? 4 : 2;
      indices = Array.from({ length: ia.count }, (_, i) => bytes === 4 ? data.readUInt32LE(io + i * bytes) : data.readUInt16LE(io + i * bytes));
    }
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i + 1], indices[i + 2]); }
    const components = new Map();
    positions.forEach((p, i) => { const k = root(i); if (!components.has(k)) components.set(k, []); components.get(k).push(p); });
    const bounds = [...components.values()].map(ps => {
      const min = [0, 1, 2].map(k => Math.min(...ps.map(p => p[k])));
      const max = [0, 1, 2].map(k => Math.max(...ps.map(p => p[k])));
      return { points: ps.length, min: min.map(v => +v.toFixed(3)), max: max.map(v => +v.toFixed(3)) };
    }).filter(b => b.max.some((v, k) => v - b.min[k] > .45));
    console.log(gltf.materials[primitive.material].name, JSON.stringify(bounds));
  }
}

if (!process.argv.includes('--components') && (points > 10000 || data.length > 450 * 1024 || images.length > 6)) {
  throw new Error('Theater town budget exceeded');
}
if (images.some(image => image.width > 512 || image.height > 512) || images.filter(image => image.width > 256 || image.height > 256).length > 1) {
  throw new Error('Only the large Korean signboard may use a 512 px drawing');
}
