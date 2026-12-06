import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';
import { reset, allParts, sizeCheck } from '../../kit.mjs';
import make from './_bundle-bld450.mjs';

const output = new URL('../../../', import.meta.url);
let sharedTextures;

for (const number of ['001', '002', '003']) {
  const row = buildingRow(`model:ew3d-bld-res-urban-villa-${number}-v1`);
  reset();
  const { textures, bake } = await make(row), parts = allParts();
  assert.equal(bake.strength, .15);
  const leaf = parts.find(p => {
    const span = p.box.max.map((v, k) => v - p.box.min[k]);
    return Math.abs(span[0] - .82) < 1e-7 && Math.abs(span[1] - 1.30) < 1e-7 && Math.abs(span[2] - .06) < 1e-7;
  });
  assert.ok(leaf, `${row.short}: real door leaf`);
  assert.ok(Math.abs((leaf.box.min[0] + leaf.box.max[0]) / 2 - row.entrance.x) < 1e-7);
  assert.ok(Math.abs(leaf.box.max[2] - row.entrance.z) < 1e-7);
  const size = sizeCheck(row);
  assert.ok(size.ok);

  const bytes = readFileSync(new URL(basename(row.path), output));
  const length = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + length));
  const binary = bytes.subarray(28 + length), primitives = json.meshes.flatMap(m => m.primitives);
  const points = primitives.reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0);
  const positionAccessors = primitives.map(p => json.accessors[p.attributes.POSITION]);
  const min = [0, 1, 2].map(k => Math.min(...positionAccessors.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positionAccessors.map(a => a.max[k])));
  const target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    assert.ok(Math.abs(max[k] - min[k] - target[k]) < 1e-6, `${row.short}: axis ${k} size`);
    assert.ok(Math.abs(min[k] - (k === 1 ? 0 : -target[k] / 2)) < 1e-6, `${row.short}: centered/floor axis ${k}`);
  }
  assert.ok(points <= 10000);
  assert.ok(bytes.length <= 450 * 1024);
  assert.ok(json.textures.length <= 6);
  const hashes = [];
  for (const [index, image] of json.images.entries()) {
    const view = json.bufferViews[image.bufferView];
    const data = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const metadata = await sharp(data).metadata();
    assert.ok(metadata.width <= 256 && metadata.height <= 256);
    assert.ok(data.equals(textures[index].data), `${row.short}: final GLB texture matches script`);
    hashes.push(createHash('sha256').update(data).digest('hex'));
  }
  sharedTextures ??= hashes;
  assert.deepEqual(hashes, sharedTextures, 'Identical texture images reused throughout the bundle');
  const manifest = JSON.parse(readFileSync(new URL(`manifest/building-${row.short}.json`, output)));
  assert.equal(manifest[row.id].file, basename(row.path));
  console.log(JSON.stringify({ model: row.short, KB: +(bytes.length / 1024).toFixed(2), points,
    textures: hashes.length, entrance: row.entrance, size: size.line }));
}
