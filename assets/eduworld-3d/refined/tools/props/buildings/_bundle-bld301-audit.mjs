import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const root = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const list = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld301/list.tsv';
const sharedImages = [];
for (const line of readFileSync(list, 'utf8').trim().split('\n')) {
  const [, short, file, , w, d, h] = line.split('\t');
  const buffer = readFileSync(`${root}/${basename(file)}`), length = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + length)), binaryOffset = 28 + length;
  const positions = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
  const points = positions.reduce((sum, a) => sum + a.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], expected = [w, d, h].map(Number);
  if (points > 10000 || buffer.length > 450 * 1024 || json.textures.length > 6) throw Error(`${short}: budget exceeded`);
  if (size.some((n, k) => Math.abs(n - expected[k]) > .00001) || Math.abs(min[1]) > .00001
    || Math.abs(min[0] + max[0]) > .00001 || Math.abs(min[2] + max[2]) > .00001) throw Error(`${short}: bounds mismatch ${JSON.stringify({ min, max, size })}`);
  const images = [];
  for (const image of json.images) {
    const v = json.bufferViews[image.bufferView], data = buffer.subarray(binaryOffset + v.byteOffset, binaryOffset + v.byteOffset + v.byteLength);
    const meta = await sharp(data).metadata();
    if (meta.width > (images.length === 0 ? 512 : 256) || meta.height > 256) throw Error('Texture too large');
    images.push(createHash('sha256').update(data).digest('hex'));
  }
  if (sharedImages.length && images.some((hash, i) => hash !== sharedImages[i])) throw Error('Texture reuse mismatch');
  if (!sharedImages.length) sharedImages.push(...images);
  console.log(`${short}: ${(buffer.length / 1024).toFixed(1)} KB; ${points} points; ${json.textures.length} textures; ${size.map(n => n.toFixed(4)).join(' x ')}; floor ${min[1].toFixed(3)}; centred`);
}
console.log('All four models pass exact bounds and budgets; all five textures are shared byte for byte.');
