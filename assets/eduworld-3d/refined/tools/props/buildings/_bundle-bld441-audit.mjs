import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';
import { source, bounds } from './_bundle-bld441-source.mjs';

const root = new URL('../../../', import.meta.url);
const near = (a, b) => Math.abs(a - b) < .00002;
const sameBounds = (a, b) => a.min.every((v, k) => near(v, b.min[k])) && a.max.every((v, k) => near(v, b.max[k]));

for (const number of ['001', '002', '003']) {
  const row = buildingRow(`model:ew3d-bld-res-urban-mixed-highrise-${number}-v1`);
  const data = readFileSync(new URL(basename(row.path), root)), length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length)), binary = data.subarray(28 + length);
  const primitives = json.meshes.flatMap(m => m.primitives);
  const positions = p => {
    const accessor = json.accessors[p.attributes.POSITION], view = json.bufferViews[accessor.bufferView];
    return Array.from({ length: accessor.count * 3 }, (_, i) =>
      binary.readFloatLE((view.byteOffset || 0) + (accessor.byteOffset || 0) + i * 4));
  };
  const points = primitives.reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0);
  assert(points <= 15000, `${row.short}: point budget`);
  assert(data.length <= 700 * 1024, `${row.short}: byte budget`);
  assert(json.textures.length <= 6, `${row.short}: texture budget`);
  const allPositions = primitives.flatMap(positions), b = bounds(allPositions);
  assert(allPositions.every(Number.isFinite), 'Non-finite model position');
  assert(sameBounds(b, { min: [-row.w / 2, 0, -row.d / 2], max: [row.w / 2, row.h, row.d / 2] }), 'Catalog envelope');

  function boxesWith(predicate) {
    return primitives.filter(p => predicate(json.materials[p.material])).flatMap(p => {
      const P = positions(p), result = [];
      for (let i = 0; i + 72 <= P.length; i += 72) result.push(bounds(P.slice(i, i + 72)));
      return result;
    });
  }
  const doors = boxesWith(m => m.name === 'door');
  assert(doors.some(p => near(p.max[0] - p.min[0], .82) && near(p.max[1] - p.min[1], 1.30) &&
    near((p.min[0] + p.max[0]) / 2, row.entrance.x) && near(p.max[2], row.entrance.z)), 'Door leaf at the entrance');

  const original = source(row.short), roofs = boxesWith(m => m.name === 'roof');
  const measuredRoofs = original.solids.filter(p => p.sourceMaterial === 1 && Math.abs(p.color[0] - .12214) < .001);
  assert.equal(roofs.length, measuredRoofs.length, 'Number of original flat roof slabs');
  for (const p of measuredRoofs) assert(roofs.some(b => sameBounds(b, p)), 'Original roof dimensions and height');
  const canopy = boxesWith(m => m.name === 'canopy');
  for (const p of original.solids.filter(p => p.sourceMaterial === 1 && Math.abs(p.color[0] - .14413) < .001))
    assert(canopy.some(b => sameBounds(b, p)), 'Original signboards, canopy and elevated deck retained');
  if (number === '002') {
    const awnings = boxesWith(m => m.pbrMetallicRoughness.baseColorFactor[0] > .48 && m.pbrMetallicRoughness.baseColorFactor[0] < .49);
    for (const p of original.solids.filter(p => p.sourceMaterial === 1 && p.color[0] > .48 && p.color[0] < .49))
      assert(awnings.some(b => sameBounds(b, p)), 'Original terracotta awning retained');
  }
  const textureSizes = [];
  for (let i = 0; i < json.images.length; i++) {
    const image = json.images[i], view = json.bufferViews[image.bufferView];
    const { width, height } = await sharp(binary.subarray(view.byteOffset, view.byteOffset + view.byteLength)).metadata();
    assert(width <= (i === 0 ? 512 : 256) && height <= 256, 'Texture resolution');
    textureSizes.push(`${width}x${height}`);
  }
  const size = `${(b.max[0] - b.min[0]).toFixed(3)} x ${(b.max[2] - b.min[2]).toFixed(3)} x ${(b.max[1] - b.min[1]).toFixed(3)}`;
  console.log(`${number}: ${(data.length / 1024).toFixed(1)} KB; ${points} points; ${size} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${b.min[1].toFixed(3)}`);
  console.log(`  PASS: exact centred bounds, entrance leaf, source roofs/canopies; ${json.textures.length} shared textures (${textureSizes.join(', ')})`);
}
