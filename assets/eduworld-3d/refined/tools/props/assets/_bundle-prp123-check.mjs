import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp123';
const originals = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const output = new URL('../../../', import.meta.url);
const rows = fs.readFileSync(path.join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, file, name, w, d, h] = line.split('\t'); return { id, short, file, name, w: +w, d: +d, h: +h };
});
const assert = (ok, message) => { if (!ok) throw Error(message); };
function glb(file) {
  const data = fs.readFileSync(file), length = data.readUInt32LE(12);
  return { data, json: JSON.parse(data.subarray(20, 20 + length).toString()), binary: 28 + length };
}
function values(g, index) {
  const a = g.json.accessors[index], view = g.json.bufferViews[a.bufferView], width = { VEC2: 2, VEC3: 3, VEC4: 4, SCALAR: 1 }[a.type];
  const size = { 5126: 4, 5123: 2, 5121: 1 }[a.componentType];
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
    const offset = g.binary + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * size) + k * size;
    const n = size === 4 ? g.data.readFloatLE(offset) : size === 2 ? g.data.readUInt16LE(offset) : g.data.readUInt8(offset);
    return a.normalized ? n / (size === 1 ? 255 : 65535) : n;
  }));
}
const linear = v => { const c = v / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; };
const shared = [];
for (const row of rows) {
  const file = new URL(path.basename(row.file), output), g = glb(file), source = glb(path.join(originals, row.short + '.glb'));
  const prims = g.json.meshes.flatMap(m => m.primitives), positions = prims.flatMap(p => values(g, p.attributes.POSITION));
  const points = prims.reduce((sum, p) => sum + g.json.accessors[p.attributes.POSITION].count, 0);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...positions.map(p => p[k])));
  const dims = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], target = [row.w, row.d, row.h];
  assert(g.data.length <= 300000, `${row.short}: ${g.data.length} bytes > 300 KB`);
  assert(points <= 6000, `${row.short}: ${points} points > 6000`);
  assert((g.json.textures?.length || 0) <= 6, `${row.short}: texture limit`);
  dims.forEach((v, k) => assert(Math.abs(v - target[k]) < .000001, `${row.short}: dimension ${k}: ${v} != ${target[k]}`));
  assert(Math.abs(min[1]) < .0000001, `${row.short}: floor ${min[1]}`);
  assert(Math.abs(max[0] + min[0]) < .000001 && Math.abs(max[2] + min[2]) < .000001, `${row.short}: not centred`);
  const means = [];
  for (let i = 0; i < g.json.images.length; i++) {
    const image = g.json.images[i], view = g.json.bufferViews[image.bufferView], bytes = g.data.subarray(g.binary + (view.byteOffset || 0), g.binary + (view.byteOffset || 0) + view.byteLength);
    const hash = createHash('sha256').update(bytes).digest('hex');
    if (shared[i]) assert(shared[i] === hash, `${row.short}: texture ${i} not shared`); else shared[i] = hash;
    const { data, info } = await sharp(bytes).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    assert(info.width <= 512 && info.height <= 512, `${row.short}: oversized image`);
    means[i] = [0, 1, 2].map(k => { let sum = 0; for (let j = k; j < data.length; j += info.channels) sum += linear(data[j]); return sum / (info.width * info.height); });
  }
  const chair = row.short.includes('lounge-chair'), originalPrims = source.json.meshes[0].primitives;
  const cloth = values(source, originalPrims.find(p => p.material === 2).attributes.COLOR_0)[0].slice(0, 3);
  const originalWood = values(source, originalPrims.find(p => p.material === (chair ? 0 : 1)).attributes.COLOR_0)[0].slice(0, 3);
  const checks = [[0, originalWood], [1, cloth]];
  const originalPrimary = originalPrims.find(p => p.material === 0);
  checks.push(chair ? [2, values(source, originalPrimary.attributes.COLOR_0).at(-1).slice(0, 3)] : [3, values(source, originalPrimary.attributes.COLOR_0)[0].slice(0, 3)]);
  let worst = 0;
  for (const [index, expected] of checks) {
    const material = g.json.materials[index].pbrMetallicRoughness, mean = means[material.baseColorTexture.index], factor = material.baseColorFactor;
    for (let k = 0; k < 3; k++) {
      const error = Math.abs(factor[k] * mean[k] / expected[k] - 1); worst = Math.max(worst, error);
      assert(error < .035, `${row.short}: original colour mismatch on material ${index} channel ${k}: ${error}`);
    }
  }
  console.log(`${row.short}: ${(g.data.length / 1024).toFixed(1)} KB (${g.data.length} bytes), ${points} points, ${g.json.textures.length} textures | ${dims.map(v => v.toFixed(3)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(3)} | maximum source colour deviation ${(worst * 100).toFixed(2)}%`);
}
console.log('PASS: all six exact envelopes, floor/centring, budgets, original main colours, and five identical shared textures.');
