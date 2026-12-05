import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { sourceParts } from './_bundle-bld293-source.mjs';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld293/';
const viewer = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(run + 'list.tsv', 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

if (process.argv.includes('--render')) {
  const args = [viewer + 'ev.cjs', run + 'cmp.png'];
  for (const row of rows) args.push(`${row.name} 원본@16.7@2.52=orig-bld/${row.short}.glb`,
    `${row.name} 개선@16.7@2.52=${refined}${basename(row.path)}`);
  const result = spawnSync(process.execPath, args, { cwd: viewer, stdio: 'inherit', timeout: 180000 });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
  console.log('Final comparison: ' + run + 'cmp.png');
} else {
  for (const row of rows) {
    const bytes = readFileSync(refined + basename(row.path)), n = bytes.readUInt32LE(12);
    const gltf = JSON.parse(bytes.subarray(20, 20 + n).toString('utf8'));
    const positions = gltf.meshes.flatMap(m => m.primitives.map(p => gltf.accessors[p.attributes.POSITION]));
    const points = positions.reduce((sum, a) => sum + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
    const size = max.map((v, k) => v - min[k]);
    assert(points <= 10000, row.short + ': point budget');
    assert(bytes.length <= 450 * 1024, row.short + ': byte budget');
    assert(gltf.images.length <= 6, row.short + ': texture budget');
    for (const [actual, expected] of [[size[0], row.w], [size[2], row.d], [size[1], row.h]])
      assert(Math.abs(actual - expected) < .00001, row.short + ': exact catalog size');
    assert(Math.abs(min[1]) < .00001 && Math.abs(min[0] + max[0]) < .00001 && Math.abs(min[2] + max[2]) < .00001, row.short + ': centered and grounded');
    const source = sourceParts(row.short);
    const slate = gltf.materials.find(m => m.name === 'Original dark slate roof and antenna');
    assert(slate && source.some(p => p.box.max[1] > 6.29), 'Original antenna retained');
    const glass = gltf.materials.find(m => m.name === 'Original clean jade glass');
    assert(glass && !glass.alphaMode && !glass.pbrMetallicRoughness.baseColorTexture, 'Original opaque clean glass retained');
    const manifest = JSON.parse(readFileSync(refined + 'manifest/building-' + row.short + '.json', 'utf8'));
    assert.equal(manifest[row.id].file, basename(row.path));
    console.log(JSON.stringify({ short: row.short, KB: +(bytes.length / 1024).toFixed(2), points,
      textures: gltf.images.length, size: `${size[0].toFixed(4)} x ${size[2].toFixed(4)} x ${size[1].toFixed(4)}`,
      catalog: `${row.w} x ${row.d} x ${row.h}`, floor: min[1], entrance: row.entrance }));
  }
}
