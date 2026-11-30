import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const path = process.argv[2];
if (!path) throw new Error('Pass the GLB path.');
const file = readFileSync(path);
const jsonLength = file.readUInt32LE(12);
const gltf = JSON.parse(file.subarray(20, 20 + jsonLength).toString());
const primitives = gltf.meshes.flatMap((mesh) => mesh.primitives);
const points = primitives.reduce((sum, p) => sum + gltf.accessors[p.attributes.POSITION].count, 0);
const positions = primitives.map((p) => gltf.accessors[p.attributes.POSITION]);
const min = [0, 1, 2].map((axis) => Math.min(...positions.map((a) => a.min[axis])));
const max = [0, 1, 2].map((axis) => Math.max(...positions.map((a) => a.max[axis])));
const bin = 20 + jsonLength + 8;
const images = await Promise.all((gltf.images ?? []).map(async (image) => {
  const view = gltf.bufferViews[image.bufferView];
  const { width, height } = await sharp(file.subarray(bin + (view.byteOffset ?? 0), bin + (view.byteOffset ?? 0) + view.byteLength)).metadata();
  return { width, height };
}));
const result = {
  file: path, bytes: file.length, KB: +(file.length / 1024).toFixed(2), points,
  textureCount: gltf.textures?.length ?? 0, images, min, max,
  size: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] },
  primitives: primitives.map((p) => ({ material: gltf.materials?.[p.material]?.name, points: gltf.accessors[p.attributes.POSITION].count })),
};
console.log(JSON.stringify(result, null, 2));
if (file.length > 450 * 1024 || points > 10000 || images.length > 6) process.exitCode = 1;
