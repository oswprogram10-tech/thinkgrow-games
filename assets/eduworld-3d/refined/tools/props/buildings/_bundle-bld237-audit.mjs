import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { reset, allParts, sizeCheck } from '../../kit.mjs';
import { form } from './_bundle-bld237.mjs';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld237';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
let sharedImages;

for (const row of rows) {
  const file = basename(row.path), glb = readFileSync(`${root}/${file}`), length = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + length)), binary = glb.subarray(28 + length);
  const positions = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
  const points = positions.reduce((sum, a) => sum + a.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  for (const [i, wanted] of [row.w, row.d, row.h].entries()) {
    assert(Math.abs(size[i] - wanted) < 1e-5, `${row.short}: exact catalog dimension ${i}`);
  }
  assert(Math.abs(min[1]) < 1e-6, `${row.short}: floor at zero`);
  for (const k of [0, 2]) assert(Math.abs(min[k] + max[k]) < 1e-5, `${row.short}: centered axis ${k}`);
  assert(points <= 10000, `${row.short}: point budget`);
  assert(glb.length <= 450 * 1024, `${row.short}: KB budget`);
  assert(json.textures.length <= 6, `${row.short}: texture budget`);
  const hashes = [], textureSizes = [];
  for (const image of json.images) {
    const view = json.bufferViews[image.bufferView], data = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const meta = await sharp(data).metadata();
    assert(meta.width <= 256 && meta.height <= 256, `${row.short}: texture dimensions`);
    textureSizes.push(`${meta.width}x${meta.height}`);
    hashes.push(createHash('sha256').update(data).digest('hex'));
  }
  if (sharedImages) assert.deepEqual(hashes, sharedImages, `${row.short}: shared bundle textures`);
  else sharedImages = hashes;
  const manifest = JSON.parse(readFileSync(`${root}/manifest/building-${row.short}.json`, 'utf8'));
  assert.equal(manifest[row.id].file, file);

  reset();
  const make = (await import(`./${row.short}.mjs`)).default;
  const result = await make(row), f = form(row, row.h > 4);
  assert.equal(result.bake.strength, .15);
  const material = name => result.materials.findIndex(m => m.name === name);
  const parts = name => allParts().filter(p => p.material === material(name));
  const dim = (p, k) => p.box.max[k] - p.box.min[k];
  const center = (p, k) => (p.box.min[k] + p.box.max[k]) / 2;
  const doors = parts('door').filter(p => Math.abs(dim(p, 0) - .72) < 1e-6);
  assert.equal(doors.length, 1, `${row.short}: real front door leaf`);
  assert(Math.abs(center(doors[0], 0) - row.entrance.x) < 1e-6, `${row.short}: door x`);
  assert(Math.abs(doors[0].box.max[2] - row.entrance.z) < 1e-6, `${row.short}: door z`);
  assert.equal(row.entrance.nx, 0); assert.equal(row.entrance.nz, 1);
  assert(parts('door').some(p => Math.abs(dim(p, 0) - .78) < 1e-6 && dim(p, 1) > 1.7), `${row.short}: rear door leaf`);
  const canopy = parts('canopy');
  assert.equal(canopy.length, 1, `${row.short}: solid slab canopy`);
  assert(Math.abs(dim(canopy[0], 0) - (f.aw + .25)) < 1e-6);
  assert(Math.abs(dim(canopy[0], 1) - .13) < 1e-6);
  assert(Math.abs(dim(canopy[0], 2) - .7) < 1e-6);
  const glass = result.materials[material('glass')];
  assert.deepEqual(glass.color, [.3467, .624, .5583, 1]);
  assert.equal(glass.texture, undefined); assert.equal(glass.alpha, undefined);
  if (f.B) {
    assert.equal(parts('roof').filter(p => p.positions.length === 9).length, 2, `${row.short}: both triangular gable ends`);
    assert(Math.abs(Math.max(...parts('roof').map(p => p.box.max[1])) - row.h) < 1e-6);
  } else {
    assert.equal(parts('parapet').filter(p => p.box.max[1] > 3.8).length, 4, `${row.short}: flat-roof parapet`);
  }

  console.log(`${row.short}: ${(glb.length / 1024).toFixed(1)} KB; ${points} points; ${json.textures.length} shared textures (${textureSizes.join(', ')})`);
  console.log(`  ${sizeCheck(row).line}`);
  console.log(`  GLB ${size.map(v => v.toFixed(4)).join(' x ')}; centered; door (${row.entrance.x}, ${row.entrance.z}), +z`);
}
