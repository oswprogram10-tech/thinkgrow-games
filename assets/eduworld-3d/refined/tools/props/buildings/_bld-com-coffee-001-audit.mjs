import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = new URL('../../../ew3d-bld-com-coffee-001-v1.glb', import.meta.url);
const bytes = readFileSync(file), length = bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20, 20 + length));
const binary = bytes.subarray(28 + length);
const accessors = gltf.meshes.flatMap((mesh) => mesh.primitives.map((p) => gltf.accessors[p.attributes.POSITION]));
const points = accessors.reduce((sum, accessor) => sum + accessor.count, 0);
const min = [0, 1, 2].map((axis) => Math.min(...accessors.map((a) => a.min[axis])));
const max = [0, 1, 2].map((axis) => Math.max(...accessors.map((a) => a.max[axis])));
const images = await Promise.all((gltf.images || []).map(async (image) => {
  const view = gltf.bufferViews[image.bufferView];
  const metadata = await sharp(binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength)).metadata();
  return { width: metadata.width, height: metadata.height, bytes: view.byteLength };
}));
const dimensions = { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] };
console.log(JSON.stringify({ file: file.pathname, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points,
  textures: gltf.textures.length, images, min, max, dimensions,
  opaque: gltf.materials.every((material) => !material.alphaMode || material.alphaMode === 'OPAQUE'),
}, null, 2));
if (points > 10000 || bytes.length > 450 * 1024 || images.length > 6 || images.some((im) => im.width > 512 || im.height > 512)) process.exit(1);
for (const [key, expected] of Object.entries({ w: 5.3, d: 4.9, h: 5.84 })) {
  if (Math.abs(dimensions[key] - expected) > 0.005) throw new Error(`Wrong ${key}: ${dimensions[key]}`);
}
if (Math.abs(min[1]) > 0.005 || Math.abs(min[0] + max[0]) > 0.005 || Math.abs(min[2] + max[2]) > 0.005) throw new Error('Incorrect grounding or centering');
