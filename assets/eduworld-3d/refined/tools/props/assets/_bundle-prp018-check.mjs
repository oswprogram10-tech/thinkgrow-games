// Read-only source / final GLB audit for this bundle; no shared files are changed.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import make from './_bundle-prp018.mjs';
import { reset, allParts, sizeCheck, writeGlb } from '../../kit.mjs';

const list = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp018/list.tsv';
const rows = readFileSync(list, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, variant: 0 };
});
let expectedImages;
for (const row of rows) {
  let data, line;
  if (process.argv.includes('--source')) {
    reset();
    const { materials, textures } = await make(row);
    data = writeGlb(materials, textures);
    line = sizeCheck(row).line;
    console.log('parts:', allParts().length, 'size:', line);
  } else {
    data = readFileSync(fileURLToPath(new URL('../../../' + row.path.split('/').pop(), import.meta.url)));
  }
  const jsonLength = data.readUInt32LE(12), json = JSON.parse(data.subarray(20, 20 + jsonLength)), binary = data.subarray(28 + jsonLength);
  const positions = json.meshes.flatMap(m => m.primitives).map(p => json.accessors[p.attributes.POSITION]);
  const points = positions.reduce((n, a) => n + a.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k]))), max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const images = [];
  for (const image of json.images || []) {
    const view = json.bufferViews[image.bufferView], pixels = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const metadata = await sharp(pixels).metadata();
    if (metadata.width > 512 || metadata.height > 512 || metadata.hasAlpha) throw Error(row.short + ': invalid texture');
    images.push(createHash('sha256').update(pixels).digest('hex'));
  }
  expectedImages ??= images;
  if (JSON.stringify(images) !== JSON.stringify(expectedImages)) throw Error('Bundle textures differ: ' + row.short);
  const centered = Math.abs(min[0] + max[0]) < 1e-5 && Math.abs(min[2] + max[2]) < 1e-5;
  const dimensions = size.every((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) < 1e-5);
  const floor = Math.abs(min[1]) < 1e-5;
  const budget = points <= 10000 && data.length <= 450 * 1024 && images.length <= 6;
  const opaque = json.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
  console.log(JSON.stringify({ short: row.short, KB: +(data.length / 1024).toFixed(1), points, textures: images.length, size: `${size[0].toFixed(3)} x ${size[1].toFixed(3)} x ${size[2].toFixed(3)} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(3)}`, centered, dimensions, floor, budget, opaque }));
  if (!centered || !dimensions || !floor || !budget || !opaque) process.exitCode = 1;
}
