import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';
import { original, bounds } from './_bundle-bld417-source.mjs';

const R = fileURLToPath(new URL('../../../', import.meta.url));
const textureHashes = new Set();

for (const kind of ['02', '03', '04', '05']) {
  const short = `landmark-cul-${kind}-v1`, row = buildingRow(`model:ew3d-${short}`);
  const bytes = readFileSync(`${R}/ew3d-${short}.glb`), jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength)), binary = bytes.subarray(28 + jsonLength);
  const types = { 5121: [1, 'readUInt8'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] };
  const sizes = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView], [width, read] = types[a.componentType];
    const size = sizes[a.type], stride = v.byteStride ?? size * width, offset = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
    return Array.from({ length: a.count * size }, (_, i) => binary[read](offset + Math.floor(i / size) * stride + i % size * width));
  }
  let points = 0;
  const positions = [];
  for (const mesh of json.meshes) for (const p of mesh.primitives) {
    const a = json.accessors[p.attributes.POSITION], P = accessor(p.attributes.POSITION);
    const N = accessor(p.attributes.NORMAL), indices = accessor(p.indices);
    points += a.count; positions.push(...P);
    assert(P.every(Number.isFinite) && N.every(Number.isFinite), `${short}: nonfinite geometry`);
    assert(indices.every(i => Number.isInteger(i) && i >= 0 && i < a.count), `${short}: invalid triangle index`);
    assert.equal(indices.length % 3, 0);
    for (let i = 0; i < N.length; i += 3) assert(Math.hypot(N[i], N[i + 1], N[i + 2]) > .5, `${short}: invalid normal`);
  }
  assert(points <= 15000 && bytes.length <= 700 * 1024, `${short}: budget exceeded`);
  assert((json.images?.length ?? 0) <= 6);
  for (const image of json.images ?? []) {
    const view = json.bufferViews[image.bufferView], encoded = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const meta = await sharp(encoded).metadata();
    assert(meta.width <= 512 && meta.height <= 256, `${short}: sign atlas too large`);
    textureHashes.add(createHash('sha256').update(encoded).digest('hex'));
  }
  const b = bounds(positions), got = [b.max[0] - b.min[0], b.max[2] - b.min[2], b.max[1] - b.min[1]], want = [row.w, row.d, row.h];
  got.forEach((v, k) => assert(Math.abs(v - want[k]) < .00002, `${short}: dimension mismatch`));
  assert(Math.abs(b.min[1]) < .000001 && Math.abs(b.max[0] + b.min[0]) < .00002 && Math.abs(b.max[2] + b.min[2]) < .00002, `${short}: off-center or elevated`);

  // Every original architectural position must survive the weld and tiny catalog
  // rounding correction. This catches a lost petal, canopy, wall, roof strip or grid.
  const originals = original(short), old = bounds(originals.flatMap(p => p.positions));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (old.max[k] - old.min[k]));
  const center = [(old.max[0] + old.min[0]) / 2, old.min[1], (old.max[2] + old.min[2]) / 2];
  const cell = p => p.map(v => Math.round(v * 10000)), grid = new Map();
  for (let i = 0; i < positions.length; i += 3) {
    const p = positions.slice(i, i + 3), key = cell(p).join(',');
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(p);
  }
  const visited = new Set();
  let retained = 0;
  for (const originalPart of originals) for (let i = 0; i < originalPart.positions.length; i += 3) {
    const p = originalPart.positions.slice(i, i + 3).map((v, k) => (v - center[k]) * scale[k]), key = p.map(v => v.toFixed(5)).join(',');
    if (visited.has(key)) continue;
    visited.add(key);
    const c = cell(p);
    let found = false;
    for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) for (const dz of [-1, 0, 1]) {
      const ps = grid.get([c[0] + dx, c[1] + dy, c[2] + dz].join(',')) ?? [];
      if (ps.some(q => Math.hypot(...q.map((v, k) => v - p[k])) < .00008)) found = true;
    }
    assert(found, `${short}: original architecture vertex lost at ${p}`);
    retained++;
  }
  const manifest = JSON.parse(readFileSync(`${R}/manifest/building-${short}.json`));
  assert.equal(manifest[row.id].file, `ew3d-${short}.glb`);
  console.log(`${short}: ${(bytes.length / 1024).toFixed(1)} KB; ${points} points; ${json.images.length} shared texture; ${retained} original positions retained`);
  console.log(`  ${got.map(v => v.toFixed(3)).join(' x ')} (catalog ${want.join(' x ')}), floor at ${b.min[1].toFixed(3)}`);
  if (row.entrance.z > row.d / 2) console.log(`  Catalog conflict: entrance z=${row.entrance.z} exceeds footprint front ${row.d / 2} by ${(row.entrance.z - row.d / 2).toFixed(4)} m; original portal retained.`);
}
assert.equal(textureHashes.size, 1, 'Bundle must reuse an identical sign atlas');
console.log('PASS: dimensions, centering, floor, geometry, original architecture, budgets, shared atlas and manifests.');
