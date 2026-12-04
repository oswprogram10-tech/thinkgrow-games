import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';
import { readGlb, bounds, sourceParts } from './_bundle-bld037-source.mjs';

const root = new URL('../../../', import.meta.url);
let shared;
for (const n of [73, 74, 75, 76]) {
  const short = `fac-mf-0${n}-v1`, row = buildingRow(`model:ew3d-${short}`), file = row.path.split('/').pop();
  const { json, bin, read, bytes } = readGlb(new URL(file, root));
  let points = 0;
  const positions = [];
  for (const mesh of json.meshes) for (const p of mesh.primitives) {
    points += json.accessors[p.attributes.POSITION].count;
    positions.push(...read(p.attributes.POSITION));
    assert.ok(read(p.indices).every(i => i < json.accessors[p.attributes.POSITION].count), 'Valid mesh indices');
  }
  const { min, max } = bounds(positions), dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  assert.ok(dimensions.every((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) < 0.000002), 'Exact catalog dimensions');
  assert.ok(Math.abs(min[1]) < 0.000001 && Math.abs(min[0] + max[0]) < 0.000001 && Math.abs(min[2] + max[2]) < 0.000001, 'Grounded and centered');
  assert.ok(points <= 10000 && bytes <= 450 * 1024, 'Model budget');
  assert.ok(json.images.length <= 6, 'Texture count');
  const hashes = [];
  for (let i = 0; i < json.images.length; i++) {
    const image = json.images[i], view = json.bufferViews[image.bufferView], data = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength), meta = await sharp(data).metadata();
    assert.ok(meta.width <= (i === 0 ? 512 : 256) && meta.height <= 256, 'Texture dimensions');
    hashes.push(createHash('sha256').update(data).digest('hex'));
  }
  shared ??= hashes;
  assert.deepEqual(hashes, shared, 'Identical shared textures across bundle');
  const quantize = xyz => xyz.map(v => Math.round(v * 10000)).join(',');
  const lookup = new Map();
  for (let i = 0; i < positions.length; i += 3) {
    const xyz = positions.slice(i, i + 3), key = quantize(xyz);
    if (!lookup.has(key)) lookup.set(key, []);
    lookup.get(key).push(xyz);
  }
  let retained = 0, total = 0;
  for (const p of sourceParts(short)) for (let i = 0; i < p.positions.length; i += 3) {
    total++;
    const xyz = p.positions.slice(i, i + 3), q = xyz.map(v => Math.round(v * 10000));
    let found = false;
    for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) for (const dz of [-1, 0, 1]) {
      const candidates = lookup.get([q[0] + dx, q[1] + dy, q[2] + dz].join(',')) || [];
      if (candidates.some(v => v.every((n, k) => Math.abs(n - xyz[k]) < 0.000002))) found = true;
    }
    if (found) retained++;
  }
  assert.equal(retained, total, 'Every original architecture/equipment vertex retained');
  const pane = json.materials.find(m => m.name === 'Original clean flat green glazing');
  assert.ok(pane && pane.pbrMetallicRoughness.baseColorTexture === undefined, 'Clean original glass');
  const manifest = JSON.parse(readFileSync(new URL(`manifest/building-${short}.json`, root), 'utf8'));
  assert.equal(manifest[row.id].file, file);
  assert.equal(manifest[row.id].refines, row.hash);
  console.log(`PASS ${short}: ${(bytes / 1024).toFixed(1)} KB (${bytes} bytes), ${points} points, ${json.images.length} shared textures; ${dimensions.map(v => v.toFixed(3)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(3)}; preserved source vertices ${retained}/${total}`);
}
