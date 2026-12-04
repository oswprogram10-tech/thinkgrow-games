// Direct inspection of final GLBs: budgets, exact bounds, preserved landmarks,
// entrance alignment, original glass, and texture reuse across all four files.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';
import { SHORTS, readGlb, originalParts, bounds } from './_bundle-bld068-source.mjs';

const close = (a, b, epsilon = 0.00002) => Math.abs(a - b) < epsilon;
const key = p => p.map(v => Math.round(v * 10000)).join('/');
let sharedHashes;
for (const short of SHORTS) {
  const row = buildingRow(`model:ew3d-${short}`);
  const file = new URL(`../../../ew3d-${short}.glb`, import.meta.url);
  const glb = readGlb(file), { json, accessor, bytes } = glb;
  const primitives = json.meshes.flatMap(m => m.primitives);
  const points = primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
  const positions = primitives.flatMap(p => accessor(p.attributes.POSITION));
  const set = new Set(positions.map(key)), envelope = bounds(positions.flat());
  const [lo, hi] = [envelope.min, envelope.max];
  const got = { w: hi[0] - lo[0], d: hi[2] - lo[2], h: hi[1] - lo[1] };
  for (const axis of ['w', 'd', 'h']) assert(close(got[axis], row[axis]), `${short}: exact ${axis}`);
  assert(close(lo[0] + hi[0], 0) && close(lo[2] + hi[2], 0), `${short}: centered footprint`);
  assert(close(lo[1], 0), `${short}: ground contact`);
  assert(points <= 10000 && bytes.length <= 450 * 1024, `${short}: model budget`);
  assert(json.textures.length <= 6, `${short}: texture budget`);

  const source = originalParts(short);
  const roofs = source.filter(p => p.sourceMaterial === 1 && p.color[0] < 0.13);
  const panes = source.filter(p => p.sourceMaterial === 2 && close(p.color[0], 0.346704));
  const posts = source.filter(p => p.sourceMaterial === 1 && close(p.color[0], 0.617207)
    && close(p.box.min[1], 0) && p.box.max[1] > 2);
  for (const p of [...roofs, ...panes, ...posts]) {
    for (let i = 0; i < p.positions.length; i += 3)
      assert(set.has(key(p.positions.slice(i, i + 3))), `${short}: source roof/window/post retained`);
  }
  const glass = json.materials.find(m => m.name === 'original clean seafoam glass');
  assert.deepEqual(glass.pbrMetallicRoughness.baseColorFactor, panes[0].color, `${short}: unchanged glass color`);
  const door = source.find(p => p.sourceMaterial === 1 && close(p.color[0], 0.138432)
    && close((p.box.min[0] + p.box.max[0]) / 2, row.entrance.x)
    && p.box.min[1] < 0.2 && p.box.min[2] > 0);
  const dz = row.entrance.z - door.box.max[2];
  for (let i = 0; i < door.positions.length; i += 3) {
    const p = door.positions.slice(i, i + 3); p[2] += dz;
    assert(set.has(key(p)), `${short}: original door at catalog entrance`);
  }
  assert(row.entrance.nx === 0 && row.entrance.nz === 1, `${short}: entrance faces +z`);

  const imageHashes = [];
  for (const image of json.images) {
    const v = json.bufferViews[image.bufferView];
    // The GLB reader exposes the original bytes; locate its BIN chunk once.
    let binAt = 12;
    while (bytes.readUInt32LE(binAt + 4) !== 0x004e4942) binAt += 8 + bytes.readUInt32LE(binAt);
    const data = bytes.subarray(binAt + 8 + v.byteOffset, binAt + 8 + v.byteOffset + v.byteLength);
    const metadata = await sharp(data).metadata();
    assert(metadata.width <= 256 && metadata.height <= 256, `${short}: image dimensions`);
    imageHashes.push(createHash('sha256').update(data).digest('hex'));
  }
  if (sharedHashes) assert.deepEqual(imageHashes, sharedHashes, `${short}: bundle textures shared`);
  else sharedHashes = imageHashes;
  const f = v => v.toFixed(3);
  console.log(`${short}: ${(bytes.length / 1024).toFixed(1)} KB; ${points} points; ${json.textures.length} textures`);
  console.log(`  ${f(got.w)} x ${f(got.d)} x ${f(got.h)} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${f(lo[1])}`);
  console.log(`  PASS: centered, entrance (${row.entrance.x}, ${row.entrance.z}) facing +z, ${roofs.length} roof parts / ${panes.length} panes / ${posts.length} canopy posts retained`);
}
console.log('PASS: all five texture images are identical across the four models; every image is at most 256 px.');
