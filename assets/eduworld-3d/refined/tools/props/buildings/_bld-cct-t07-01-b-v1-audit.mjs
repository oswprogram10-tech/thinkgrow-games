// Read-only artifact audit: the stricter town budgets and exact catalog envelope.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';

const id = 'model:ew3d-bld-cct-t07-01-b-v1';
const row = buildingRow(id);
const file = new URL('../../../ew3d-bld-cct-t07-01-b-v1.glb', import.meta.url);
const b = readFileSync(file), jsonLength = b.readUInt32LE(12);
assert.equal(b.readUInt32LE(0), 0x46546c67);
assert.equal(b.readUInt32LE(8), b.length);
const j = JSON.parse(b.subarray(20, 20 + jsonLength).toString());
const binStart = 28 + jsonLength;
const positionIds = [...new Set(j.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))];
const points = positionIds.reduce((sum, i) => sum + j.accessors[i].count, 0);
assert(points <= 10000, `${points} points exceeds 10,000`);
assert(b.length <= 450 * 1024, `${b.length} bytes exceeds 450 KB`);
assert(j.textures.length <= 6, 'More than six textures');
assert(j.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE'), 'Non-opaque material');

const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (const i of positionIds) {
  const a = j.accessors[i], view = j.bufferViews[a.bufferView];
  assert.equal(a.componentType, 5126);
  for (let v = 0; v < a.count; v++) for (let k = 0; k < 3; k++) {
    const n = b.readFloatLE(binStart + (view.byteOffset || 0) + (a.byteOffset || 0) + (v * 3 + k) * 4);
    assert(Number.isFinite(n), 'Non-finite position');
    min[k] = Math.min(min[k], n); max[k] = Math.max(max[k], n);
  }
}
const size = { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] };
for (const k of ['w', 'd', 'h']) assert(Math.abs(size[k] - row[k]) < .001, `${k}: ${size[k]} != ${row[k]}`);
assert(Math.abs(min[1]) < .00001, 'Model is above/below y=0');
assert(Math.abs(min[0] + max[0]) < .00001, 'Model not centred on x');
assert(Math.abs(min[2] + max[2]) < .00001, 'Model not centred on z');

const images = [];
for (const [i, image] of j.images.entries()) {
  const view = j.bufferViews[image.bufferView];
  const bytes = b.subarray(binStart + (view.byteOffset || 0), binStart + (view.byteOffset || 0) + view.byteLength);
  const { width, height } = await sharp(bytes).metadata();
  const names = j.materials.filter(m => m.pbrMetallicRoughness?.baseColorTexture?.index === i).map(m => m.name);
  const largeSign = names.some(n => n.includes('Korean rest-stop signboard'));
  assert(width <= (largeSign ? 512 : 256) && height <= 256, `${names}: ${width} x ${height} too large`);
  images.push({ material: names.join(', '), width, height });
}
const manifest = JSON.parse(readFileSync(new URL('../../../manifest/building-bld-cct-t07-01-b-v1.json', import.meta.url)));
assert.deepEqual(Object.keys(manifest), [id]);
assert.equal(manifest[id].refines, row.hash);
console.log(JSON.stringify({
  id, bytes: b.length, KB: Number((b.length / 1024).toFixed(2)), points,
  size: `${size.w.toFixed(3)} x ${size.d.toFixed(3)} x ${size.h.toFixed(3)}`,
  min, max, textures: images, entrance: row.entrance, checks: 'PASS',
}, null, 2));
