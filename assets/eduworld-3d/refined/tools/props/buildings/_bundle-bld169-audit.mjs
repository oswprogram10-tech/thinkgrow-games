// Bundle-only dimension/budget audit and sequential comparison renderer.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { rows, readGlb, accessor, bounds, REFINED, ORIGINALS, RUN } from './_bundle-bld169-source.mjs';

const bundle = rows(), hashes = [];
for (const row of bundle) {
  const data = readGlb(new URL(row.path.split('/').pop(), REFINED)), j = data.json;
  const prims = j.meshes.flatMap(m => m.primitives);
  const points = prims.reduce((s, p) => s + j.accessors[p.attributes.POSITION].count, 0);
  const b = bounds(prims.flatMap(p => accessor(data, p.attributes.POSITION)));
  const dims = b.max.map((v, k) => v - b.min[k]);
  assert(points <= 10000, `${row.short}: point budget`);
  assert(data.bytes.length <= 450 * 1024, `${row.short}: file budget`);
  assert(j.images.length <= 6, `${row.short}: texture budget`);
  for (const [k, expected] of [row.w, row.h, row.d].entries()) assert(Math.abs(dims[k] - expected) < 0.000002, `${row.short}: exact size`);
  assert(Math.abs(b.min[1]) < 0.000001, `${row.short}: ground`);
  assert(Math.abs(b.max[0] + b.min[0]) < 0.000001 && Math.abs(b.max[2] + b.min[2]) < 0.000001, `${row.short}: centred`);
  const images = j.images.map(im => {
    const v = j.bufferViews[im.bufferView];
    return createHash('sha256').update(data.bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)).digest('hex');
  });
  hashes.push(images);
  console.log(`${row.short}: ${(data.bytes.length / 1024).toFixed(1)} KB; ${points} points; ${j.images.length} textures; ${dims[0].toFixed(3)} x ${dims[2].toFixed(3)} x ${dims[1].toFixed(3)} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${b.min[1].toFixed(3)}`);
}
for (const h of hashes.slice(1)) assert.deepEqual(h, hashes[0], 'All five textures must be reused across the bundle');
console.log('PASS: exact dimensions, centred ground-level bounds, budgets and shared textures.');

if (process.argv.includes('--render')) {
  const refine = ORIGINALS.slice(0, ORIGINALS.lastIndexOf('/'));
  const args = bundle.flatMap(row => [
    `${row.name} 원본@16.3@2.14=${ORIGINALS}/${row.short}.glb`,
    `${row.name} 개선@16.3@2.14=${fileURLToPath(new URL(row.path.split('/').pop(), REFINED))}`,
  ]);
  const result = spawnSync(process.execPath, [`${refine}/ev.cjs`, `${RUN}/cmp.png`, ...args], { cwd: refine, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
  console.log(`Comparison: ${RUN}/cmp.png`);
}
