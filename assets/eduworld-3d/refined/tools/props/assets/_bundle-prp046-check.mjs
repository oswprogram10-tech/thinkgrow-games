// Bundle-only audit and sequential comparison renderer. No shared tools or other bundle files are changed.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = path.join(scratch, 'oc/runs/prp046');
const refined = path.resolve(import.meta.dirname, '../../..');
const rows = fs.readFileSync(path.join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, file, name, w, d, h] = line.split('\t');
  return { id, short, file: path.basename(file), name, w: +w, d: +d, h: +h };
});

if (process.argv.includes('--render')) {
  const mode = process.argv[process.argv.indexOf('--render') + 1] || 'front';
  const views = mode === 'back' ? [['뒤', Math.PI + .7]] : mode === 'both' ? [['앞', .55], ['뒤', Math.PI + .7]] : [['앞', .55]];
  const args = rows.flatMap(row => [
    `${row.name} 원본@2.9@0.7=orig-bld/${row.short}.glb`,
    `${row.name} 개선@2.9@0.7=${path.join(refined, row.file)}`,
  ]);
  const child = spawnSync(process.execPath, ['ev.cjs', path.join(run, 'cmp.png'), ...args], {
    cwd: path.join(scratch, 'refine'), env: { ...process.env, VIEWS: JSON.stringify(views) }, stdio: 'inherit',
  });
  if (child.error) throw child.error;
  process.exit(child.status ?? 1);
}

let sharedHashes;
for (const row of rows) {
  const buffer = fs.readFileSync(path.join(refined, row.file));
  assert.equal(buffer.readUInt32LE(0), 0x46546c67);
  assert.equal(buffer.readUInt32LE(8), buffer.length);
  const length = buffer.readUInt32LE(12), gltf = JSON.parse(buffer.subarray(20, 20 + length));
  const bin = 28 + length, mins = [Infinity, Infinity, Infinity], maxs = [-Infinity, -Infinity, -Infinity];
  let points = 0;
  for (const mesh of gltf.meshes) for (const p of mesh.primitives) {
    const a = gltf.accessors[p.attributes.POSITION], view = gltf.bufferViews[a.bufferView];
    points += a.count;
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
      const n = buffer.readFloatLE(bin + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
      assert(Number.isFinite(n), `${row.short}: invalid position`);
      mins[k] = Math.min(mins[k], n); maxs[k] = Math.max(maxs[k], n);
    }
  }
  const actual = [maxs[0] - mins[0], maxs[2] - mins[2], maxs[1] - mins[1]];
  for (let k = 0; k < 3; k++) assert(Math.abs(actual[k] - [row.w, row.d, row.h][k]) < 1e-6, `${row.short}: wrong dimensions`);
  assert(Math.abs(mins[1]) < 1e-7, `${row.short}: floor`);
  assert(Math.abs(mins[0] + maxs[0]) < 1e-6 && Math.abs(mins[2] + maxs[2]) < 1e-6, `${row.short}: centre`);
  assert(points <= 6000, `${row.short}: ${points} points`);
  assert(buffer.length <= 300000, `${row.short}: ${buffer.length} bytes`);
  assert(gltf.textures.length <= 6, `${row.short}: too many textures`);
  assert(gltf.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE'), `${row.short}: transparency`);
  const hashes = [];
  for (const image of gltf.images) {
    const view = gltf.bufferViews[image.bufferView], data = buffer.subarray(bin + (view.byteOffset || 0), bin + (view.byteOffset || 0) + view.byteLength);
    const metadata = await sharp(data).metadata();
    assert(metadata.width <= 512 && metadata.height <= 512);
    hashes.push(createHash('sha256').update(data).digest('hex'));
  }
  if (sharedHashes) assert.deepEqual(hashes, sharedHashes, `${row.short}: texture reuse`);
  else sharedHashes = hashes;
  console.log(`${row.short}: ${(buffer.length / 1024).toFixed(1)} KB (${buffer.length} bytes), ${points} points, ${gltf.textures.length} textures; ${actual.map(n => n.toFixed(3)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${mins[1].toFixed(3)}`);
}
console.log('PASS: all six models fit 300,000 bytes / 6,000 points, have exact centred bounds, and reuse the same six opaque textures.');
