import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, join } from 'node:path';
import sharp from 'sharp';
import { allParts, reset, sizeCheck } from '../../kit.mjs';
import { makeShop } from './_bundle-bld195.mjs';

const root = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const list = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld195/list.tsv';
let textureHashes;
for (const line of readFileSync(list, 'utf8').trim().split('\n')) {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  const row = { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
  const bytes = readFileSync(join(root, basename(path)));
  const jsonLength = bytes.readUInt32LE(12), gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const binaryStart = 28 + jsonLength;
  const positions = gltf.meshes.flatMap(m => m.primitives).map(p => gltf.accessors[p.attributes.POSITION]);
  const points = positions.reduce((sum, a) => sum + a.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  assert(points <= 10000, `${short}: point budget`);
  assert(bytes.length <= 450 * 1024, `${short}: KB budget`);
  assert(gltf.textures.length <= 6, `${short}: texture budget`);
  for (const [k, dimension] of [[0, row.w], [1, row.h], [2, row.d]]) {
    assert(Math.abs(max[k] - min[k] - dimension) < 0.000002, `${short}: exact dimension on axis ${k}`);
    assert(Math.abs(k === 1 ? min[k] : min[k] + max[k]) < 0.000002, `${short}: floor/centering on axis ${k}`);
  }
  const hashes = [];
  for (const image of gltf.images) {
    const view = gltf.bufferViews[image.bufferView], data = bytes.subarray(binaryStart + view.byteOffset, binaryStart + view.byteOffset + view.byteLength);
    const meta = await sharp(data).metadata();
    assert(meta.width <= 256 && meta.height <= 256, `${short}: texture dimensions`);
    hashes.push(createHash('sha256').update(data).digest('hex'));
  }
  if (textureHashes) assert.deepEqual(hashes, textureHashes, `${short}: textures shared across bundle`);
  else textureHashes = hashes;
  reset();
  const made = await makeShop(row, short.includes('09-09') ? 'pottery' : 'cleaning');
  const leaf = allParts().find(p => made.materials[p.material].name === 'Deep saturated door' && Math.abs(p.box.max[1] - p.box.min[1] - 1.48) < 1e-8);
  assert(leaf, `${short}: entrance door leaf`);
  assert(Math.abs((leaf.box.min[0] + leaf.box.max[0]) / 2 - row.entrance.x) < 1e-8 && Math.abs(leaf.box.max[2] - row.entrance.z) < 1e-8, `${short}: entrance coordinates`);
  assert.equal(row.entrance.nx, 0); assert.equal(row.entrance.nz, 1);
  assert.equal(made.bake.strength, 0.15);
  console.log(`${short}: ${(bytes.length / 1024).toFixed(1)} KB; ${points} points; ${gltf.textures.length} shared textures`);
  console.log(`  ${sizeCheck(row).line}`);
}
console.log('PASS: all four exact dimensions, centered footprints, y=0, entrance door coordinates, budgets and shared textures.');
