import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../../../', import.meta.url));
let sharedImages;
for (const [n, expected] of [[77, [10.03, 6.74, 3.05]], [78, [12.23, 7.3228, 3.25]],
  [79, [9.5171, 5.74, 3.5383]], [80, [8.78, 6.54, 3.14]]]) {
  const short = `fac-mf-0${n}-v1`, b = readFileSync(`${root}/ew3d-${short}.glb`);
  const g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  const positions = g.meshes.flatMap((m) => m.primitives.map((p) => g.accessors[p.attributes.POSITION]));
  const points = positions.reduce((sum, a) => sum + a.count, 0);
  const min = [0, 1, 2].map((k) => Math.min(...positions.map((a) => a.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...positions.map((a) => a.max[k])));
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const exact = size.every((v, k) => Math.abs(v - expected[k]) < 0.00001)
    && Math.abs(min[1]) < 0.00001 && Math.abs(max[0] + min[0]) < 0.00001 && Math.abs(max[2] + min[2]) < 0.00001;
  const textures = g.textures?.length || 0;
  const binaryOffset = 28 + b.readUInt32LE(12), imageHashes = [], imageSizes = [];
  for (const image of g.images || []) {
    const view = g.bufferViews[image.bufferView];
    const data = b.subarray(binaryOffset + (view.byteOffset || 0), binaryOffset + (view.byteOffset || 0) + view.byteLength);
    const meta = await sharp(data).metadata();
    imageHashes.push(createHash('sha256').update(data).digest('hex'));
    imageSizes.push(`${meta.width}x${meta.height}`);
    if (meta.width > 512 || meta.height > 512) process.exitCode = 1;
  }
  sharedImages ??= imageHashes;
  if (JSON.stringify(sharedImages) !== JSON.stringify(imageHashes)) throw new Error('Factory textures are not shared');
  console.log(`${short}: ${(b.length / 1024).toFixed(1)} KB | ${points} points | ${textures} textures | ${size.map((v) => v.toFixed(4)).join(' x ')} | floor ${min[1].toFixed(4)} | exact ${exact}`);
  console.log(`  bounds ${JSON.stringify(min)} .. ${JSON.stringify(max)}`);
  console.log(`  shared textures: ${imageSizes.join(', ')}`);
  if (points > 15000 || b.length > 700 * 1024 || textures > 6 || (!exact && process.argv.includes('--strict'))) process.exitCode = 1;
}
