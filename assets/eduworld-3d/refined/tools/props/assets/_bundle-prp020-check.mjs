import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp020';
const refined = path.resolve(import.meta.dirname, '../../..');
const rows = fs.readFileSync(path.join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, file, name, w, d, h] = line.split('\t');
  return { id, short, file: path.basename(file), name, w: +w, d: +d, h: +h };
});
const shared = Array.from({ length: 6 }, () => new Set());
for (const row of rows) {
  const bytes = fs.readFileSync(path.join(refined, row.file));
  const jsonLength = bytes.readUInt32LE(12), g = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const binary = bytes.subarray(28 + jsonLength);
  const positionIds = new Set(g.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
  const points = [...positionIds].reduce((n, i) => n + g.accessors[i].count, 0);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const index of positionIds) {
    const a = g.accessors[index], v = g.bufferViews[a.bufferView], start = (v.byteOffset || 0) + (a.byteOffset || 0);
    for (let n = 0; n < a.count; n++) for (let k = 0; k < 3; k++) {
      const value = binary.readFloatLE(start + n * (v.byteStride || 12) + k * 4);
      min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
    }
  }
  const actual = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const expected = [row.w, row.d, row.h];
  if (actual.some((v, i) => Math.abs(v - expected[i]) > 0.000002)) throw Error(row.short + ': catalog dimensions differ');
  if (Math.abs(min[1]) > 0.000001 || Math.abs(min[0] + max[0]) > 0.000002 || Math.abs(min[2] + max[2]) > 0.000002) throw Error(row.short + ': floor or centering differs');
  if (points > 10000 || bytes.length > 450 * 1024 || g.textures.length > 6) throw Error(row.short + ': budget exceeded');
  for (const [i, image] of g.images.entries()) {
    const v = g.bufferViews[image.bufferView], data = binary.subarray(v.byteOffset, v.byteOffset + v.byteLength), meta = await sharp(data).metadata();
    if (meta.width > 512 || meta.height > 512 || meta.hasAlpha) throw Error(row.short + ': texture size or alpha');
    shared[i].add(crypto.createHash('sha256').update(data).digest('hex'));
  }
  if (g.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error(row.short + ': nonopaque material');
  console.log(`${row.short}: ${(bytes.length / 1024).toFixed(1)} KB | ${points} points | ${actual.map(v => v.toFixed(4)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(4)} | ${g.textures.length} textures`);
}
if (shared.some(s => s.size !== 1)) throw Error('Bundle textures are not reused consistently');
console.log('PASS: all six textures reused across all models; dimensions, centering, floor, opaque materials and budgets verified.');
