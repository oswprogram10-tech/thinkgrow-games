import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import sharp from 'sharp';
import { original, bounds } from './_bundle-bld437-source.mjs';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld437';
const R = new URL('../../../', import.meta.url);
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
let sharedHashes;

function readGlb(bytes) {
  assert.equal(bytes.readUInt32LE(0), 0x46546c67);
  const length = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + length));
  const binary = bytes.subarray(28 + length);
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, width = widths[a.type];
    assert.equal(a.componentType, 5126);
    const start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || width * 4;
    return Array.from({ length: a.count * width }, (_, i) => binary.readFloatLE(start + Math.floor(i / width) * stride + i % width * 4));
  }
  return { json, binary, accessor };
}

const pointKey = p => p.map(v => v.toFixed(5)).join(',');
for (const row of rows) {
  const file = new URL(basename(row.path), R), bytes = readFileSync(file), { json, binary, accessor } = readGlb(bytes);
  const primitives = json.meshes.flatMap(m => m.primitives), positions = primitives.flatMap(p => accessor(p.attributes.POSITION));
  const b = bounds(positions), expected = [row.w, row.h, row.d], dims = b.max.map((v, k) => v - b.min[k]);
  for (let k = 0; k < 3; k++) {
    assert(Math.abs(dims[k] - expected[k]) < .000001, `${row.short}: exact dimension ${k}`);
    assert(Math.abs(b.min[k] - (k === 1 ? 0 : -expected[k] / 2)) < .000001, `${row.short}: floor and centring ${k}`);
  }
  const points = primitives.reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0);
  assert(points <= 10000); assert(bytes.length <= 450 * 1024); assert(json.textures.length <= 6);

  const hashes = [];
  for (const image of json.images) {
    const view = json.bufferViews[image.bufferView], imageBytes = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const metadata = await sharp(imageBytes).metadata();
    assert(metadata.width <= 256 && metadata.height <= 256);
    hashes.push(createHash('sha256').update(imageBytes).digest('hex'));
  }
  if (sharedHashes) assert.deepEqual(hashes, sharedHashes, 'All bundle textures are reused byte for byte');
  else sharedHashes = hashes;

  const finalPoints = new Set();
  for (let i = 0; i < positions.length; i += 3) finalPoints.add(pointKey(positions.slice(i, i + 3)));
  let preserved = 0;
  for (const group of original(row.short)) {
    // The single isolated source knob is replaced by an attached backplate and grip.
    if (group.sourceMaterial === 1 && Math.abs(group.color[0] - .65837) < .0001) continue;
    for (let i = 0; i < group.positions.length; i += 3) {
      assert(finalPoints.has(pointKey(group.positions.slice(i, i + 3))), `${row.short}: original structural point missing`);
      preserved++;
    }
  }
  const glass = json.materials.find(m => m.name.includes('opaque jade'));
  assert.deepEqual(glass.pbrMetallicRoughness.baseColorFactor, [.3467, .62396, .55834, 1]);
  assert(!glass.alphaMode || glass.alphaMode === 'OPAQUE');
  const manifest = JSON.parse(readFileSync(new URL(`manifest/building-${row.short}.json`, R)));
  assert.equal(manifest[row.id].file, basename(row.path));

  console.log(`${row.name}: ${(bytes.length / 1024).toFixed(1)} KB; ${points} points; ${json.textures.length} shared textures; ${preserved} source structural points retained`);
  console.log(`  ${dims[0].toFixed(3)} x ${dims[2].toFixed(3)} x ${dims[1].toFixed(3)} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${b.min[1].toFixed(3)}`);
  console.log(`  Entrance axis x=${row.entrance.x}, facing +z; catalog marker ${(row.entrance.z - row.d / 2).toFixed(2)} m outside footprint`);
}
console.log('PASS: exact exported bounds, floor, budgets, texture sizes/reuse, original structure, jade glazing, and manifests.');
