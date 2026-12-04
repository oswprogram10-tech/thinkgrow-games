import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const R = fileURLToPath(new URL('../../../', import.meta.url));
const list = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld140/list.tsv';
const rows = readFileSync(list, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
const shared = [];
for (const row of rows) {
  const bytes = readFileSync(`${R}/${basename(row.path)}`), jl = bytes.readUInt32LE(12);
  const g = JSON.parse(bytes.toString('utf8', 20, 20 + jl)), bin = 28 + jl;
  const primitives = g.meshes.flatMap((m) => m.primitives);
  const points = primitives.reduce((n, p) => n + g.accessors[p.attributes.POSITION].count, 0);
  const bounds = primitives.map((p) => g.accessors[p.attributes.POSITION]);
  const min = [0, 1, 2].map((k) => Math.min(...bounds.map((b) => b.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...bounds.map((b) => b.max[k])));
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const images = await Promise.all((g.images || []).map(async (image) => {
    const v = g.bufferViews[image.bufferView], data = bytes.subarray(bin + v.byteOffset, bin + v.byteOffset + v.byteLength);
    const meta = await sharp(data).metadata();
    return { hash: createHash('sha256').update(data).digest('hex').slice(0, 16),
      w: meta.width, h: meta.height };
  }));
  shared.push(images.map((v) => v.hash).join(','));
  const ok = points <= 10000 && bytes.length <= 450 * 1024 && images.length <= 6 &&
    images.every((v, i) => v.w <= (i === 0 ? 512 : 256) && v.h <= 256) &&
    size.every((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) < 0.0001) &&
    Math.abs(min[1]) < 0.0001 && Math.abs(min[0] + max[0]) < 0.0001 && Math.abs(min[2] + max[2]) < 0.0001;
  console.log(JSON.stringify({ model: row.short, KB: +(bytes.length / 1024).toFixed(2), points,
    size: size.map((v) => +v.toFixed(6)), min, max, textures: images.length,
    textureSizes: images.map((v) => `${v.w}x${v.h}`), entrance: row.entrance, ok }));
  if (!ok) process.exitCode = 1;
}
console.log(`Identical shared texture images across all four models: ${new Set(shared).size === 1}`);
if (new Set(shared).size !== 1) process.exitCode = 1;
