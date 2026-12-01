import { readFileSync, statSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { createHash } from 'node:crypto';

const list = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp059/list.tsv';
const output = resolve(import.meta.dirname, '../../..');
const sharedImages = new Map();
let failed = false;
for (const line of readFileSync(list, 'utf8').trim().split('\n')) {
  const [id, short, path, name, w, d, h] = line.split('\t'), file = resolve(output, basename(path));
  const b = readFileSync(file), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  const bin = 28 + b.readUInt32LE(12), position = j.meshes.flatMap((m) => m.primitives.map((p) => j.accessors[p.attributes.POSITION]));
  const points = position.reduce((n, a) => n + a.count, 0), bytes = statSync(file).size;
  const lo = [0, 1, 2].map((k) => Math.min(...position.map((a) => a.min[k]))), hi = [0, 1, 2].map((k) => Math.max(...position.map((a) => a.max[k])));
  const dims = [hi[0] - lo[0], hi[2] - lo[2], hi[1] - lo[1]], expected = [+w, +d, +h];
  const exact = dims.every((v, i) => Math.abs(v - expected[i]) < 0.000001) && Math.abs(lo[1]) < 0.000001 && Math.abs(lo[0] + hi[0]) < 0.000001 && Math.abs(lo[2] + hi[2]) < 0.000001;
  const textures = j.textures?.length || 0;
  let imageSizeOK = true;
  for (const image of j.images || []) {
    const view = j.bufferViews[image.bufferView], data = b.subarray(bin + view.byteOffset, bin + view.byteOffset + view.byteLength);
    const hash = createHash('sha256').update(data).digest('hex'); sharedImages.set(hash, (sharedImages.get(hash) || 0) + 1);
    if (image.mimeType === 'image/png' && (data.readUInt32BE(16) > 512 || data.readUInt32BE(20) > 512)) imageSizeOK = false;
  }
  const ok = points <= 6000 && bytes <= 300 * 1024 && textures <= 6 && exact && imageSizeOK && j.materials.every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE');
  failed ||= !ok;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${short}: ${(bytes / 1024).toFixed(1)} KB | ${points} points | ${textures} textures | ${dims.map((v) => v.toFixed(4)).join(' x ')} (catalog ${w} x ${d} x ${h}), floor at ${lo[1].toFixed(4)} | ${name}`);
}
console.log(`Shared texture payloads: ${sharedImages.size}; reuse counts: ${[...sharedImages.values()].join(', ')}`);
if (failed) process.exitCode = 1;
