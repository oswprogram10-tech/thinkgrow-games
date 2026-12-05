import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';
import { readModel, original, colorGroups, components } from './_bundle-bld430-source.mjs';
import { reset, allParts } from '../../kit.mjs';
import make from './_bundle-bld430.mjs';

let shared;
for (let n = 1; n <= 4; n++) {
  const short = `model:glb-regional-canal-00${n}`, row = buildingRow(short);
  const file = new URL(`../../../ew3d-bld-res-canal-00${n}-v1.glb`, import.meta.url);
  const bytes = readFileSync(file), model = readModel(file), { json } = model;
  const points = json.meshes.reduce((sum, mesh) => sum + mesh.primitives.reduce((s, p) => s + json.accessors[p.attributes.POSITION].count, 0), 0);
  assert(points <= 10000 && bytes.length <= 450 * 1024 && (json.textures?.length || 0) <= 6, `${short}: budget`);
  const expected = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) assert(Math.abs(model.box.max[k] - model.box.min[k] - expected[k]) < 1e-6, `${short}: exact dimension ${k}`);
  assert(Math.abs(model.box.min[1]) < 1e-6, `${short}: grounded`);
  for (const k of [0, 2]) assert(Math.abs(model.box.min[k] + model.box.max[k]) < 1e-6, `${short}: centred ${k}`);
  for (const mesh of json.meshes) for (const p of mesh.primitives) {
    const vertices = json.accessors[p.attributes.POSITION].count;
    for (const attr of ['POSITION', 'NORMAL', 'TEXCOORD_0', 'COLOR_0']) {
      assert(json.accessors[p.attributes[attr]].count === vertices, `${short}: ${attr} count`);
      assert(model.accessor(p.attributes[attr]).every(Number.isFinite), `${short}: finite ${attr}`);
    }
    const indices = model.accessor(p.indices);
    assert(indices.length % 3 === 0 && indices.every(i => Number.isInteger(i) && i >= 0 && i < vertices), `${short}: triangle indices`);
  }
  const binStart = 28 + bytes.readUInt32LE(12), hashes = [], textureSizes = [];
  for (const image of json.images) {
    const view = json.bufferViews[image.bufferView], start = binStart + (view.byteOffset || 0);
    const data = bytes.subarray(start, start + view.byteLength), info = await sharp(data).metadata();
    assert(info.width <= 256 && info.height <= 256, `${short}: texture dimensions`);
    hashes.push(createHash('sha256').update(data).digest('hex'));
    textureSizes.push(`${info.width}x${info.height}`);
  }
  shared ??= hashes;
  assert.deepEqual(hashes, shared, `${short}: identical shared texture images`);
  const glass = json.materials.find(m => m.name === 'Original clean flat opaque jade glass');
  assert.deepEqual(glass.pbrMetallicRoughness.baseColorFactor, [.34670, .62396, .55834, 1]);
  assert(!glass.alphaMode && !glass.pbrMetallicRoughness.baseColorTexture, `${short}: clean opaque glass`);
  const manifest = JSON.parse(readFileSync(new URL(`../../../manifest/building-${short}.json`, import.meta.url)));
  assert.equal(manifest[short].file, `ew3d-bld-res-canal-00${n}-v1.glb`);
  assert.equal(manifest[short].refines, row.hash);

  reset();
  const { materials, bake } = await make(row), parts = allParts();
  assert.equal(bake.strength, .15);
  const wall = materials.findIndex(m => m.name === 'Original clear terracotta or golden ochre masonry');
  const body = parts.find(p => p.material === wall && Math.abs(p.box.min[1] - .18) < 1e-6);
  assert(body && body.box.max[1] === 4.58 && body.indices.length === 36, `${short}: solid closed wall box`);
  const slate = materials.findIndex(m => m.name.startsWith('Original smooth dark slate'));
  const sourceRoofs = components(colorGroups(original(short))[7]).filter(p => Math.abs(p.box.min[1] - 4.45) < 1e-5);
  for (const source of sourceRoofs) {
    const roofParts = parts.filter(p => p.material === slate && p.box.max[1] === 5.75 && Math.abs(p.box.min[2] + 2.20) < 1e-6);
    const x0 = source.box.min[0], x1 = source.box.max[0];
    assert(roofParts.some(p => Math.abs(p.box.min[0] - x0) < 1e-6) && roofParts.some(p => Math.abs(p.box.max[0] - x1) < 1e-6), `${short}: original roof width and ridge`);
  }
  const hoist = materials.findIndex(m => m.name === 'Original dark wood projecting hoist beam');
  assert.equal(parts.filter(p => p.material === hoist).length, n === 4 ? 2 : 1, `${short}: hoist beam count`);
  const door = materials.findIndex(m => m.name === 'Original dark saturated green door and solid jambs');
  const leaf = parts.find(p => p.material === door && Math.abs(p.box.max[0] - p.box.min[0] - .72) < 1e-6 && Math.abs(p.box.max[1] - p.box.min[1] - 1.4) < 1e-6);
  assert(leaf && Math.abs((leaf.box.max[0] + leaf.box.min[0]) / 2 - row.entrance.x) < 1e-6 && leaf.normals.some((v, i) => i % 3 === 2 && v === 1), `${short}: centred front-facing real door leaf`);
  console.log(JSON.stringify({ short, KB: +(bytes.length / 1024).toFixed(2), points, textures: json.textures.length, textureSizes,
    size: `${expected[0].toFixed(3)} x ${expected[2].toFixed(3)} x ${expected[1].toFixed(3)} (catalog ${row.w} x ${row.d} x ${row.h}), floor at 0.000`,
    markerBeyondFootprint: +(row.entrance.z - row.d / 2).toFixed(3), status: 'PASS' }));
}
console.log('PASS: all four models have exact bounds, preserved roof and hoist landmarks, closed walls, valid geometry, shared textures and compliant budgets.');
