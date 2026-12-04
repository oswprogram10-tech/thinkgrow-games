// Read-only budget, geometry, original-massing and shared-texture audit.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { reset, allParts, sizeCheck } from '../../kit.mjs';
import { buildingRow } from '../../build.mjs';

const shorts = ['bld-cct-t05-08-a-v1', 'bld-cct-t05-08-b-v1', 'bld-cct-t05-09-a-v1', 'bld-cct-t05-09-b-v1'];
let referenceTextures;
for (const short of shorts) {
  const row = buildingRow('model:ew3d-' + short), make = (await import('./' + short + '.mjs')).default;
  reset();
  const made = await make(row), ps = allParts(), size = sizeCheck(row);
  assert(size.ok, short + ' size check');
  assert.equal(made.bake.strength, 0.15);
  const min = [0, 1, 2].map(k => Math.min(...ps.flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const max = [0, 1, 2].map(k => Math.max(...ps.flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  for (const [k, length] of [[0, row.w], [1, row.h], [2, row.d]]) assert(Math.abs(max[k] - min[k] - length) < 0.000001, short + ' exact geometry dimension ' + k);
  assert(Math.abs(min[1]) < 1e-8, short + ' ground');
  assert(Math.abs(min[0] + max[0]) < 1e-8 && Math.abs(min[2] + max[2]) < 1e-8, short + ' centered');
  const door = ps.find(p => p.material === 3 && Math.abs((p.box.min[0] + p.box.max[0]) / 2 - row.entrance.x) < 1e-6 && Math.abs(p.box.max[2] - row.entrance.z) < 1e-6 && p.box.max[1] - p.box.min[1] > 1);
  assert(door, short + ' original entrance exterior door plane');
  if (short.includes('-09-')) {
    const big = short.includes('-b-'), cx = big ? -0.7 : 0, cz = big ? -0.065 : -0.046, mw = row.w - (big ? 1.7 : 0.3), md = row.d - (big ? 0.43 : 0.482), front = cz + md / 2;
    for (const i of [0, 1, 2]) {
      const x = cx - mw / 2 + (i + 0.5) * mw / 3;
      const blocked = ps.filter(p => !p.decal && p.box.min[0] < x && p.box.max[0] > x && p.box.min[1] < 1.9 && p.box.max[1] > 1.9 && p.box.min[2] <= front && p.box.max[2] >= front);
      assert.equal(blocked.length, 0, short + ' open bay ' + i);
    }
  }
  const bytes = readFileSync(new URL('../../../ew3d-' + short + '.glb', import.meta.url));
  const jsonLength = bytes.readUInt32LE(12), j = JSON.parse(bytes.subarray(20, 20 + jsonLength)), binary = bytes.subarray(28 + jsonLength);
  const points = j.meshes.flatMap(m => m.primitives).reduce((n, p) => n + j.accessors[p.attributes.POSITION].count, 0);
  assert(points <= 10000, short + ' points');
  assert(bytes.length <= 450 * 1024, short + ' KB');
  assert(j.textures.length <= 6, short + ' textures');
  const hashes = [];
  for (const [i, image] of j.images.entries()) {
    const view = j.bufferViews[image.bufferView], png = binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength), metadata = await sharp(png).metadata();
    assert(metadata.width <= (i === 0 ? 512 : 256) && metadata.height <= 256, short + ' image size');
    hashes.push(createHash('sha256').update(png).digest('hex'));
  }
  if (referenceTextures) assert.deepEqual(hashes, referenceTextures, short + ' identical shared textures');
  else referenceTextures = hashes;
  console.log(short + ' | ' + (bytes.length / 1024).toFixed(1) + ' KB | ' + points + ' points | ' + j.textures.length + ' shared textures');
  console.log(size.line);
}
console.log('PASS: exact catalog dimensions, centered bounds, y=0, entrance planes, open bays, budgets and identical shared textures.');
