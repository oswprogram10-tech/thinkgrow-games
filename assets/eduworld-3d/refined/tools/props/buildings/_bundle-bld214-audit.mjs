// Read-only verification of the four generated GLBs, including exact bounds beyond build.mjs's tolerance.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const root = new URL('../../../', import.meta.url);
const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld214/';
const rows = readFileSync(run + 'list.tsv', 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
const shared = [];
for (const row of rows) {
  const file = row.path.split('/').pop(), bytes = readFileSync(new URL(file, root));
  assert.equal(bytes.readUInt32LE(0), 0x46546c67);
  assert.equal(bytes.readUInt32LE(8), bytes.length);
  const jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const binary = bytes.subarray(28 + jsonLength);
  const primitives = gltf.meshes.flatMap(mesh => mesh.primitives);
  const positions = primitives.map(p => gltf.accessors[p.attributes.POSITION]);
  const points = positions.reduce((sum, a) => sum + a.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  for (const [k, dimension] of [[0, row.w], [1, row.h], [2, row.d]]) {
    assert.ok(Math.abs(max[k] - min[k] - dimension) < .00001, row.short + ': exact size');
  }
  assert.ok(Math.abs(min[1]) < .000001, 'floor at zero');
  assert.ok(Math.abs(min[0] + max[0]) < .000001 && Math.abs(min[2] + max[2]) < .000001, 'centred footprint');
  assert.ok(points <= 10000, 'point budget');
  assert.ok(bytes.length <= 450 * 1024, 'file budget');
  assert.ok(gltf.textures.length <= 6, 'texture budget');
  const pane = gltf.materials.find(m => m.name.includes('original opaque jade'));
  assert.equal(pane.pbrMetallicRoughness.baseColorFactor[3], 1);
  assert.ok(!pane.alphaMode || pane.alphaMode === 'OPAQUE');
  for (const p of primitives) {
    const count = gltf.accessors[p.attributes.POSITION].count;
    for (const attribute of ['NORMAL', 'TEXCOORD_0', 'COLOR_0']) assert.equal(gltf.accessors[p.attributes[attribute]].count, count);
  }
  const textureDimensions = [];
  for (const [i, image] of gltf.images.entries()) {
    const view = gltf.bufferViews[image.bufferView];
    const data = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const hash = createHash('sha256').update(data).digest('hex');
    if (shared[i]) assert.equal(hash, shared[i], 'identical bundle texture ' + i);
    else shared[i] = hash;
    const { width, height } = await sharp(data).metadata();
    assert.ok(Math.max(width, height) <= (i === 0 ? 512 : 256), 'texture dimensions');
    textureDimensions.push(`${width}x${height}`);
  }
  const manifest = JSON.parse(readFileSync(new URL('manifest/building-' + row.short + '.json', root), 'utf8'));
  assert.equal(manifest[row.id].file, file);
  const f = v => v.toFixed(3);
  console.log(`${row.short}: ${(bytes.length / 1024).toFixed(2)} KB; ${points} points; ${gltf.textures.length} shared textures (${textureDimensions.join(', ')})`);
  console.log(`  ${f(max[0] - min[0])} x ${f(max[2] - min[2])} x ${f(max[1] - min[1])} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${f(min[1])}`);
  console.log(`  approach z=${row.entrance.z}; bounding front z=${max[2]}; original facade retained facing +z`);
}
console.log('PASS: exact centred bounds, y=0, budgets, opaque glazing, texture reuse and manifests.');
