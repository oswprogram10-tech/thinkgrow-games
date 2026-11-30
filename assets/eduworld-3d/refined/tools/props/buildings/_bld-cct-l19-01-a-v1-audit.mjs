import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = process.argv[2];
const data = readFileSync(file);
if (data.readUInt32LE(0) !== 0x46546c67) throw new Error('Expected GLB');
const jsonLength = data.readUInt32LE(12);
const glb = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
const positions = glb.accessors.filter((_, i) => glb.meshes.some((m) => m.primitives.some((p) => p.attributes.POSITION === i)));
const points = positions.reduce((n, a) => n + a.count, 0);
const min = [0, 1, 2].map((k) => Math.min(...positions.map((p) => p.min[k])));
const max = [0, 1, 2].map((k) => Math.max(...positions.map((p) => p.max[k])));
const binStart = 28 + jsonLength;
const images = [];
for (const image of glb.images ?? []) {
  const v = glb.bufferViews[image.bufferView];
  const info = await sharp(data.subarray(binStart + (v.byteOffset ?? 0), binStart + (v.byteOffset ?? 0) + v.byteLength)).metadata();
  images.push([info.width, info.height]);
}
const output = { file, bytes: data.length, KB: +(data.length / 1024).toFixed(2), points, textures: glb.textures?.length ?? 0, images, min, max, size: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] } };
console.log(JSON.stringify(output, null, 2));
if (points > 10000 || data.length > 450 * 1024 || images.length > 6 || images.some(([w, h], i) => Math.max(w, h) > (i === 3 ? 512 : 256))) process.exitCode = 1;
