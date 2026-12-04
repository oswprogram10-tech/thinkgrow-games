// Read-only final audit: node props/buildings/_bundle-bld026-audit.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';
import { allParts, reset, sizeCheck } from '../../kit.mjs';
import make from './_bundle-bld026.mjs';
import { readGlb, sourceParts, bounds } from './_bundle-bld026-source.mjs';

let sharedImages;
for (const n of [19, 20, 21, 22]) {
  const short = `fac-mf-0${n}-v1`, row = buildingRow(`model:ew3d-${short}`);
  const file = fileURLToPath(new URL(`../../../ew3d-${short}.glb`, import.meta.url));
  const { bytes, json: g, accessor } = readGlb(file);
  const primitives = g.meshes.flatMap(m => m.primitives);
  const points = primitives.reduce((sum, p) => sum + g.accessors[p.attributes.POSITION].count, 0);
  assert.ok(points <= 10000, `${short}: point budget`);
  assert.ok(bytes.length <= 450 * 1024, `${short}: file budget`);
  assert.ok(g.textures.length <= 6, `${short}: texture budget`);
  const positions = primitives.flatMap(p => accessor(p.attributes.POSITION).flat());
  assert.ok(positions.every(Number.isFinite), `${short}: finite geometry`);
  for (const p of primitives) {
    const count = g.accessors[p.attributes.POSITION].count;
    assert.ok(accessor(p.indices).flat().every(i => i >= 0 && i < count), `${short}: valid indices`);
  }
  const extent = bounds(positions), size = extent.max.map((v, k) => v - extent.min[k]);
  for (const [axis, target] of [[0, row.w], [1, row.h], [2, row.d]]) {
    assert.ok(Math.abs(size[axis] - target) < 0.000002, `${short}: exact catalog axis ${axis}`);
  }
  assert.ok(Math.abs(extent.min[1]) < 0.000001, `${short}: grounded`);
  for (const k of [0, 2]) assert.ok(Math.abs(extent.min[k] + extent.max[k]) < 0.000001, `${short}: centred`);
  reset();
  const result = await make(row), built = allParts(), originals = sourceParts(short);
  const originalBounds = bounds(originals.flatMap(p => p.positions));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (originalBounds.max[k] - originalBounds.min[k]));
  const center = [(originalBounds.min[0] + originalBounds.max[0]) / 2, originalBounds.min[1],
    (originalBounds.min[2] + originalBounds.max[2]) / 2];
  let maxPreservationError = 0;
  originals.forEach((p, i) => {
    assert.equal(built[i].positions.length, p.positions.length, `${short}: original component ${i}`);
    p.positions.forEach((v, j) => {
      const expected = (v - center[j % 3]) * scale[j % 3];
      maxPreservationError = Math.max(maxPreservationError, Math.abs(expected - built[i].positions[j]));
    });
    assert.deepEqual(built[i].indices, p.indices, `${short}: original topology ${i}`);
  });
  assert.ok(maxPreservationError < 0.000001, `${short}: retained every original component`);
  const glass = g.materials.find(m => m.name === 'Original clean opaque jade glazing');
  assert.equal(glass.pbrMetallicRoughness.baseColorTexture, undefined, `${short}: flat original glass`);
  assert.equal(glass.alphaMode, undefined, `${short}: original opaque glass`);
  assert.equal(result.bake.strength, 0.15);
  const hashes = [];
  for (const [i, image] of result.textures.entries()) {
    const metadata = await sharp(image.data).metadata();
    assert.ok(metadata.width <= (i === 0 ? 512 : 256) && metadata.height <= 256, `${short}: texture dimensions`);
    hashes.push(createHash('sha256').update(image.data).digest('hex'));
  }
  if (sharedImages) assert.deepEqual(hashes, sharedImages, `${short}: shared bundle textures`);
  else sharedImages = hashes;
  const door = originals.find(p => p.sourceMaterial === 1 && p.color[0] < 0.14);
  assert.ok(Math.abs((door.box.min[0] + door.box.max[0]) / 2 - row.entrance.x) < 0.00001, `${short}: entrance x`);
  assert.equal(row.entrance.nx, 0);
  assert.equal(row.entrance.nz, 1);
  console.log(JSON.stringify({ short, KB: +(bytes.length / 1024).toFixed(1), points, textures: g.textures.length,
    sizeLine: sizeCheck(row).line, exactSize: { w: size[0], d: size[2], h: size[1] },
    originalComponents: originals.length, preservationError: maxPreservationError,
    entranceApproachBeyondBounds: +(row.entrance.z - row.d / 2).toFixed(5) }));
}
console.log('PASS: all four models preserve every original component and meet size, centring, floor, geometry, glass, texture and file budgets.');
