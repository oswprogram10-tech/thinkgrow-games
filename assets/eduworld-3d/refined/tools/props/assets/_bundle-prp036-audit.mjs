// Bundle-local verification and comparison runner. Does not modify source assets.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const run = path.join(scratch, 'oc/runs/prp036');
const rows = fs.readFileSync(path.join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, library, name, w, d, h] = line.split('\t');
  return { id, short, library, name, w: +w, d: +d, h: +h };
});

if (process.argv.includes('--render')) {
  const view = process.argv[process.argv.indexOf('--render') + 1] || 'front';
  const views = view === 'back' ? [['뒤', Math.PI + 0.7]] : [['앞', 0.55]];
  const args = rows.flatMap(row => [
    `${row.name} 원본@3.8@0.42=orig-bld/${row.short}.glb`,
    `${row.name} 개선@3.8@0.42=${path.join(refined, path.basename(row.library))}`,
  ]);
  const result = spawnSync(process.execPath, ['ev.cjs', path.join(run, 'cmp.png'), ...args], {
    cwd: path.join(scratch, 'refine'), env: { ...process.env, VIEWS: JSON.stringify(views) }, stdio: 'inherit',
  });
  if (result.error) throw result.error;
  process.exit(result.status ?? 1);
}

let failed = false;
const textureSets = [];
for (const row of rows) {
  const data = fs.readFileSync(path.join(refined, path.basename(row.library)));
  const jsonLength = data.readUInt32LE(12), j = JSON.parse(data.subarray(20, 20 + jsonLength));
  const bin = data.subarray(28 + jsonLength);
  const accessors = j.meshes.flatMap(m => m.primitives.map(p => j.accessors[p.attributes.POSITION]));
  const points = accessors.reduce((sum, a) => sum + a.count, 0);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const a of accessors) {
    const v = j.bufferViews[a.bufferView], stride = v.byteStride || 12;
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
      const p = bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + i * stride + k * 4);
      min[k] = Math.min(min[k], p); max[k] = Math.max(max[k], p);
    }
  }
  const actual = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], expected = [row.w, row.d, row.h];
  const exact = actual.every((v, i) => Math.abs(v - expected[i]) < 0.0000005) && Math.abs(min[1]) < 0.0000005 && Math.abs(max[0] + min[0]) < 0.0000005 && Math.abs(max[2] + min[2]) < 0.0000005;
  const hashes = [], dimensions = [];
  for (const image of j.images || []) {
    const v = j.bufferViews[image.bufferView], bytes = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    hashes.push(crypto.createHash('sha256').update(bytes).digest('hex'));
    const meta = await sharp(bytes).metadata();
    dimensions.push(`${meta.width}x${meta.height}`);
    if (meta.width > 512 || meta.height > 512) failed = true;
  }
  textureSets.push(hashes);
  const ok = exact && points <= 6000 && data.length <= 300 * 1024 && (j.textures?.length || 0) <= 6;
  failed ||= !ok;
  console.log(JSON.stringify({ short: row.short, KB: +(data.length / 1024).toFixed(2), bytes: data.length, points, textures: j.textures?.length || 0, textureDimensions: dimensions, size: actual.map(v => +v.toFixed(7)), catalog: expected, floor: +min[1].toFixed(7), centered: [+(min[0] + max[0]).toFixed(7), +(min[2] + max[2]).toFixed(7)], exact, ok }));
}
const common = textureSets[0].filter(hash => textureSets.every(set => set.includes(hash))).length;
console.log(`Shared identical textures across all six models: ${common}/6`);
process.exit(failed ? 1 : 0);
