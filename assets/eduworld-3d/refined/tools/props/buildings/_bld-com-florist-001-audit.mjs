// Verify the actual GLB accessor totals, opaque materials, image dimensions and catalog bounds.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = new URL('../../../ew3d-bld-com-florist-001-v1.glb', import.meta.url);
const bytes = readFileSync(file);
const jsonLength = bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
const binOffset = 28 + jsonLength;
let points = 0;
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
  const a = gltf.accessors[primitive.attributes.POSITION];
  points += a.count;
  for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], a.min[k]);
    max[k] = Math.max(max[k], a.max[k]);
  }
}
const images = [];
for (const image of gltf.images || []) {
  const view = gltf.bufferViews[image.bufferView];
  const start = binOffset + (view.byteOffset || 0);
  const { width, height } = await sharp(bytes.subarray(start, start + view.byteLength)).metadata();
  images.push({ width, height, bytes: view.byteLength });
}
const dimensions = { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] };
const opaque = gltf.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
const ok = points <= 10000 && bytes.length <= 450 * 1024 && images.length <= 6 && opaque
  && images.every((i, n) => i.width <= (n === 5 ? 512 : 256) && i.height <= (n === 5 ? 512 : 256))
  && Math.abs(dimensions.w - 5.1) < .001 && Math.abs(dimensions.d - 4.8) < .001
  && Math.abs(dimensions.h - 5.2336) < .001 && Math.abs(min[1]) < .001
  && Math.abs(min[0] + max[0]) < .001 && Math.abs(min[2] + max[2]) < .001;
console.log(JSON.stringify({ file: file.pathname, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2),
  points, textures: images.length, images, min, max, dimensions, opaque, ok }, null, 2));
if (!ok) process.exitCode = 1;
