// Bundle-specific verification: exact envelopes, retained source geometry, fresh GLBs and rendering budgets.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { reset, allParts, sizeCheck } from '../../kit.mjs';
import make from './_bundle-bld032.mjs';
import { bounds, readGlb, sourceParts } from './_bundle-bld032-source.mjs';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld032';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(l => {
  const [id, short, path, name, w, d, h, entrance] = l.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
let sharedHashes;
for (const row of rows) {
  reset();
  const result = await make(row), parts = allParts(), original = sourceParts(row);
  const retained = parts.filter(p => p.sourceMaterial !== undefined);
  assert.equal(retained.length, original.length, row.short + ': missing source parts');
  retained.forEach((p, i) => {
    assert.deepEqual(p.positions, original[i].positions, row.short + ': changed source geometry');
    assert.deepEqual(p.indices, original[i].indices, row.short + ': changed source triangles');
  });
  assert.equal(result.bake.strength, 0.15);
  const b = bounds(parts.flatMap(p => p.positions));
  for (const [axis, size] of [[0, row.w], [2, row.d], [1, row.h]]) {
    assert.ok(Math.abs(b.max[axis] - b.min[axis] - size) < 0.00001, row.short + ': envelope mismatch');
    if (axis !== 1) assert.ok(Math.abs(b.max[axis] + b.min[axis]) < 0.00001, row.short + ': not centred');
  }
  assert.ok(Math.abs(b.min[1]) < 0.000001, row.short + ': floor mismatch');
  assert.deepEqual([row.entrance.nx, row.entrance.nz], [0, 1]);
  const door = retained.find(p => p.material === 20);
  assert.ok(Math.abs((door.box.min[0] + door.box.max[0]) / 2 - row.entrance.x) < 0.00001);
  assert.ok(Math.abs(row.entrance.z - row.d / 2 - 0.075) < 0.00001);
  const sourceGlass = original.find(p => p.sourceMaterial === 2);
  assert.deepEqual(result.materials[5].color.slice(0, 3), sourceGlass.color.slice(0, 3));
  const { bytes, json, accessor } = readGlb(join(refined, basename(row.path)));
  let points = 0;
  for (const primitive of json.meshes[0].primitives) {
    const actual = accessor(primitive.attributes.POSITION).flat();
    const expected = parts.filter(p => p.material === primitive.material).flatMap(p => p.positions);
    assert.equal(actual.length, expected.length, row.short + ': stale GLB');
    assert.ok(actual.every((v, i) => Number.isFinite(v) && v === Math.fround(expected[i])), row.short + ': stale or invalid geometry');
    points += json.accessors[primitive.attributes.POSITION].count;
  }
  assert.ok(points <= 15000, row.short + ': point budget');
  assert.ok(bytes.length <= 700 * 1024, row.short + ': byte budget');
  assert.ok(json.images.length <= 6, row.short + ': texture budget');
  const hashes = [];
  for (const image of json.images) {
    const v = json.bufferViews[image.bufferView], binStart = 28 + bytes.readUInt32LE(12);
    const img = bytes.subarray(binStart + v.byteOffset, binStart + v.byteOffset + v.byteLength);
    const metadata = await sharp(img).metadata();
    assert.ok(metadata.width <= (metadata.width === 512 ? 512 : 256) && metadata.height <= 256);
    hashes.push(createHash('sha256').update(img).digest('hex'));
  }
  if (sharedHashes) assert.deepEqual(hashes, sharedHashes, 'Textures must be reused across the bundle');
  else sharedHashes = hashes;
  const glbBounds = bounds(json.meshes[0].primitives.flatMap(p => accessor(p.attributes.POSITION).flat()));
  for (let k = 0; k < 3; k++) {
    assert.ok(Math.abs(glbBounds.min[k] - b.min[k]) < 0.00001);
    assert.ok(Math.abs(glbBounds.max[k] - b.max[k]) < 0.00001);
  }
  console.log(`${row.short}: ${(bytes.length / 1024).toFixed(1)} KB, ${points} points, ${json.images.length} shared textures`);
  console.log('  ' + sizeCheck(row).line);
  console.log(`  ${retained.length} original parts retained; exact centred bounds and original glass verified`);
}
