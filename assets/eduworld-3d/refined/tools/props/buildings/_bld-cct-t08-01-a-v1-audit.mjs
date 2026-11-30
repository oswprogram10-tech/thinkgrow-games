import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = process.argv[2] || new URL('../../../ew3d-bld-cct-t08-01-a-v1.glb', import.meta.url);
const data = readFileSync(file);
if (data.readUInt32LE(0) !== 0x46546c67) throw Error('Not a GLB');
const jsonLength = data.readUInt32LE(12);
const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
const primitives = gltf.meshes.flatMap(m => m.primitives);
const positionIds = [...new Set(primitives.map(p => p.attributes.POSITION))];
const points = positionIds.reduce((sum, id) => sum + gltf.accessors[id].count, 0);
const min = [0, 1, 2].map(k => Math.min(...positionIds.map(id => gltf.accessors[id].min[k])));
const max = [0, 1, 2].map(k => Math.max(...positionIds.map(id => gltf.accessors[id].max[k])));
const binStart = 28 + jsonLength;
const images = await Promise.all((gltf.images || []).map(async image => {
  const view = gltf.bufferViews[image.bufferView];
  const meta = await sharp(data.subarray(binStart + (view.byteOffset || 0), binStart + (view.byteOffset || 0) + view.byteLength)).metadata();
  return { width: meta.width, height: meta.height, bytes: view.byteLength };
}));
console.log(JSON.stringify({ bytes: data.length, KB: +(data.length / 1024).toFixed(2), points,
  textures: images.length, images, min, max,
  size: { w: +(max[0] - min[0]).toFixed(3), d: +(max[2] - min[2]).toFixed(3), h: +(max[1] - min[1]).toFixed(3) },
  opaque: gltf.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE'),
}, null, 2));
if (points > 10000 || data.length > 450 * 1024 || images.length > 6 || images.some(i => i.width > 256 || i.height > 256)) {
  throw Error('Town building budget exceeded');
}
const expectedMin = [-3.54, 0, -3.325], expectedMax = [3.54, 2.93, 3.325];
if (min.some((v, k) => Math.abs(v - expectedMin[k]) > 0.0001) ||
    max.some((v, k) => Math.abs(v - expectedMax[k]) > 0.0001)) {
  throw Error('Model does not exactly fit the centred catalogue bounds');
}
if (gltf.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error('Glass must be opaque');
