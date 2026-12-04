// Read-only audit of the three finished GLBs: geometry, catalog fit and shared images.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';

const ids = ['model:ew3d-bld-cct-c05-05-a-v1', 'model:ew3d-bld-cct-c05-05-b-v1', 'model:ew3d-bld-cct-c05-06-b-v1'];
const assert = (condition, message) => { if (!condition) throw Error(message); };
const same = (a, b) => Math.abs(a - b) < 1e-5;
let sharedImages;
for (const id of ids) {
  const row = buildingRow(id), file = new URL('../../../' + basename(row.path), import.meta.url);
  const bytes = readFileSync(file), jsonSize = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonSize).toString()), binary = bytes.subarray(28 + jsonSize);
  const primitives = gltf.meshes.flatMap(m => m.primitives);
  const read = index => {
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
    assert(a.type === 'VEC3' && a.componentType === 5126, 'Expected float VEC3 accessor');
    const start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || 12;
    return Array.from({ length: a.count }, (_, i) => [0, 1, 2].map(k => binary.readFloatLE(start + i * stride + k * 4)));
  };
  const positions = primitives.flatMap(p => read(p.attributes.POSITION));
  const points = primitives.reduce((sum, p) => sum + gltf.accessors[p.attributes.POSITION].count, 0);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(p => p[k])));
  const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  assert(positions.every(p => p.every(Number.isFinite)), id + ': non-finite geometry');
  assert(points <= 10000 && bytes.length <= 450 * 1024, id + ': exceeded geometry or file budget');
  assert(dimensions.every((v, i) => same(v, [row.w, row.d, row.h][i])), id + ': catalog size mismatch');
  assert(same(min[1], 0) && same(min[0] + max[0], 0) && same(min[2] + max[2], 0), id + ': floor or centering mismatch');
  assert(gltf.textures.length <= 6, id + ': exceeded texture budget');
  const hashes = [];
  for (const [i, image] of gltf.images.entries()) {
    const view = gltf.bufferViews[image.bufferView], data = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const metadata = await sharp(data).metadata();
    assert(Math.max(metadata.width, metadata.height) <= (i === 0 ? 512 : 256), id + ': oversized texture');
    hashes.push(createHash('sha256').update(data).digest('hex'));
  }
  if (sharedImages) assert(hashes.every((hash, i) => hash === sharedImages[i]), id + ': bundle textures are not identical');
  else sharedImages = hashes;
  const glass = gltf.materials.find(m => m.name === 'Original clean flat mint glass');
  assert(glass && !glass.pbrMetallicRoughness.baseColorTexture && glass.alphaMode === undefined, id + ': opaque flat glass was changed');
  const doorIndex = gltf.materials.findIndex(m => m.name === 'Saturated painted door leaves');
  const doorPoints = primitives.filter(p => p.material === doorIndex).flatMap(p => read(p.attributes.POSITION));
  for (const x of [row.entrance.x - 0.36, row.entrance.x + 0.36]) for (const y of [0.18, 1.82]) {
    assert(doorPoints.some(p => same(p[0], x) && same(p[1], y) && same(p[2], row.entrance.z)), id + ': entrance door is misplaced');
  }
  const fmt = v => v.toFixed(3);
  console.log(`${row.short}: ${(bytes.length / 1024).toFixed(1)} KB, ${points} points, ${gltf.textures.length} textures`);
  console.log(`${dimensions.map(fmt).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${fmt(min[1])}`);
  console.log(`Centered; entrance (${row.entrance.x}, ${row.entrance.z}) facing +z; flat opaque glass; all budgets pass.`);
}
console.log('All six image hashes match across the bundle.');
