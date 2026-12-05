import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import sharp from 'sharp';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld252';
const refined = new URL('../../../', import.meta.url);
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
let sharedHashes;
for (const row of rows) {
  const bytes = readFileSync(new URL(basename(row.path), refined));
  const length = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + length));
  const bin = bytes.subarray(28 + length), positions = json.meshes.flatMap(m => m.primitives).map(p => json.accessors[p.attributes.POSITION]);
  const points = positions.reduce((sum, p) => sum + p.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(p => p.max[k])));
  const extent = max.map((v, k) => v - min[k]);
  const hashes = [], images = [];
  for (const image of json.images || []) {
    const view = json.bufferViews[image.bufferView], data = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    const metadata = await sharp(data).metadata();
    images.push(`${metadata.width}x${metadata.height}`);
    hashes.push(createHash('sha256').update(data).digest('hex'));
  }
  sharedHashes ??= hashes;
  const exact = [row.w, row.h, row.d].every((v, k) => Math.abs(extent[k] - v) < 1e-5);
  const centered = Math.abs(min[1]) < 1e-6 && Math.abs(min[0] + max[0]) < 1e-6 && Math.abs(min[2] + max[2]) < 1e-6;
  const reused = hashes.every((hash, i) => hash === sharedHashes[i]);
  const valid = exact && centered && reused && points <= 10000 && bytes.length <= 450 * 1024 && images.length <= 6;
  console.log(JSON.stringify({ short: row.short, KB: +(bytes.length / 1024).toFixed(1), points,
    size: `${extent[0].toFixed(4)} x ${extent[2].toFixed(4)} x ${extent[1].toFixed(4)}`,
    floor: min[1], centered, exact, textures: images, reused, entrance: row.entrance, valid }));
  if (!valid) process.exitCode = 1;
}
