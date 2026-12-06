import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';
import { allParts, reset, sizeCheck } from '../../kit.mjs';
import make, { form } from './_bundle-bld452.mjs';

const root = new URL('../../../', import.meta.url);
let sharedImages;
for (const n of ['001', '002', '003']) {
  const row = buildingRow('model:glb-regional-trullo-' + n);
  reset();
  const { materials, textures, bake } = await make(row), parts = allParts(), f = form(row);
  assert.equal(bake.strength, .15);
  const expected = [row.w, row.h, row.d];
  const checkBounds = (min, max, label) => {
    for (let k = 0; k < 3; k++) {
      assert.ok(Math.abs(max[k] - min[k] - expected[k]) < 1e-6, `${label}: exact axis ${k}`);
      assert.ok(Math.abs(min[k] - (k === 1 ? 0 : -expected[k] / 2)) < 1e-6, `${label}: centered, grounded axis ${k}`);
    }
  };
  checkBounds([0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k]))),
    [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k]))), 'script');
  const roof = materials.findIndex(m => m.name === 'roof');
  assert.equal(parts.filter(p => p.material === roof).length, f.pods.length * 10, 'ten original roof courses per cone');
  const finials = parts.filter(p => p.box.min[1] >= 3.35);
  assert.equal(finials.length, f.pods.length, 'one original finial per cone');
  for (const p of parts.filter(p => p.box.max[1] > 1.751)) {
    assert.ok(p.material === roof || finials.includes(p), 'only original cones and finials above the eaves');
  }
  for (const pod of f.pods) {
    const body = parts.find(p => materials[p.material].name === 'wall' && Math.abs(p.box.max[1] - 1.75) < 1e-7 &&
      Math.abs((p.box.min[0] + p.box.max[0]) / 2 - pod.x) < 1e-7);
    assert.ok(body, 'closed circular original wall');
    const leaf = parts.find(p => materials[p.material].name === 'door' &&
      Math.abs(p.box.max[0] - p.box.min[0] - .60) < 1e-7 && Math.abs((p.box.min[0] + p.box.max[0]) / 2 - pod.x) < 1e-7);
    assert.ok(leaf, 'original solid front door');
    assert.ok(Math.abs(leaf.box.max[2] - (pod.z + pod.r + .11)) < 1e-7);
  }
  for (const part of parts) {
    assert.ok(part.positions.every(Number.isFinite));
    for (let i = 0; i < part.indices.length; i += 3) {
      const ids = part.indices.slice(i, i + 3);
      const [a, b, c] = ids.map(index => part.positions.slice(index * 3, index * 3 + 3));
      const u = b.map((v, k) => v - a[k]), v = c.map((q, k) => q - a[k]);
      const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const normal = [0, 1, 2].map(k => ids.reduce((sum, id) => sum + part.normals[id * 3 + k], 0));
      assert.ok(cross.reduce((sum, q, k) => sum + q * normal[k], 0) > -1e-8,
        `${row.short}: outward winding on ${materials[part.material].name}`);
    }
  }

  const bytes = readFileSync(new URL(basename(row.path), root)), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length)), binary = bytes.subarray(28 + length);
  const primitives = json.meshes.flatMap(m => m.primitives);
  const accessors = primitives.map(p => json.accessors[p.attributes.POSITION]);
  const points = accessors.reduce((sum, a) => sum + a.count, 0);
  checkBounds([0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k]))),
    [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k]))), 'GLB');
  assert.ok(points <= 10000, 'point budget');
  assert.ok(bytes.length <= 450 * 1024, 'file budget');
  assert.ok(json.textures.length <= 6, 'texture budget');
  assert.equal(points, parts.reduce((sum, p) => sum + p.positions.length / 3, 0));
  const hashes = [];
  for (const [i, image] of json.images.entries()) {
    const view = json.bufferViews[image.bufferView], data = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const meta = await sharp(data).metadata();
    assert.ok(meta.width <= 256 && meta.height <= 256);
    assert.ok(data.equals(textures[i].data), 'current texture in final GLB');
    hashes.push(createHash('sha256').update(data).digest('hex'));
  }
  sharedImages ??= hashes;
  assert.deepEqual(hashes, sharedImages, 'shared textures across bundle');
  const manifest = JSON.parse(readFileSync(new URL('manifest/building-' + row.short + '.json', root)));
  assert.equal(manifest[row.id].file, basename(row.path));
  assert.equal(row.entrance.nz, 1);
  console.log(JSON.stringify({ id: row.id, KB: +(bytes.length / 1024).toFixed(2), points,
    textures: json.textures.length, size: sizeCheck(row).line,
    entrance: row.entrance, entranceBeyondFootprint: +(row.entrance.z - row.d / 2).toFixed(3),
    doors: f.pods.map(p => ({ x: p.x, z: +(p.z + p.r + .11).toFixed(3), nx: 0, nz: 1 })) }));
}
