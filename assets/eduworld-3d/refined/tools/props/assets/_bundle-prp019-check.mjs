import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { assetRow } from '../../build.mjs';

const shorts = ['fac-mf-513-v1', 'fac-mf-509-v1', 'fac-mf-379-v1', 'fac-mf-510-v1', 'fac-mf-377-v1', 'fac-mf-512-v1'];
const root = fileURLToPath(new URL('../../../', import.meta.url));
let expectedImages;
for (const short of shorts) {
  const row = assetRow('model:ew3d-' + short), filename = row.path.split('/').pop();
  const data = readFileSync(root + filename), jsonLength = data.readUInt32LE(12);
  const j = JSON.parse(data.subarray(20, 20 + jsonLength)), bin = data.subarray(28 + jsonLength);
  const accessors = j.meshes.flatMap((m) => m.primitives.map((p) => j.accessors[p.attributes.POSITION]));
  const points = accessors.reduce((sum, a) => sum + a.count, 0);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const a of accessors) {
    const view = j.bufferViews[a.bufferView], start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || 12;
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
      const n = bin.readFloatLE(start + i * stride + k * 4);
      assert(Number.isFinite(n), `${short}: nonfinite point`);
      min[k] = Math.min(min[k], n); max[k] = Math.max(max[k], n);
    }
  }
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  for (const [i, target] of [row.w, row.d, row.h].entries()) assert(Math.abs(size[i] - target) < 0.000002, `${short}: dimension ${i} ${size[i]} != ${target}`);
  assert(Math.abs(min[1]) < 0.000002, `${short}: floor ${min[1]}`);
  assert(Math.abs(min[0] + max[0]) < 0.000002 && Math.abs(min[2] + max[2]) < 0.000002, `${short}: not centered`);
  assert(points <= 10000, `${short}: ${points} points`);
  assert(data.length <= 450 * 1024 && data.length <= 450000, `${short}: ${data.length} bytes`);
  assert(j.textures.length <= 6, `${short}: ${j.textures.length} textures`);
  const hashes = [];
  for (const img of j.images) {
    const view = j.bufferViews[img.bufferView], bytes = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const meta = await sharp(bytes).metadata();
    assert(meta.width <= 512 && meta.height <= 512, `${short}: oversized texture`);
    hashes.push(createHash('sha256').update(bytes).digest('hex'));
  }
  if (expectedImages) assert.deepEqual(hashes, expectedImages, `${short}: textures should be shared`);
  expectedImages = hashes;
  for (const m of j.materials) {
    assert(!m.alphaMode || m.alphaMode === 'OPAQUE', `${short}: transparent material`);
    for (const factor of m.pbrMetallicRoughness.baseColorFactor) assert(factor >= 0 && factor <= 1, `${short}: invalid material factor ${factor}`);
  }
  console.log(`${short}: ${(data.length / 1024).toFixed(1)} KB (${data.length} bytes), ${points} points, ${j.textures.length} textures; ${size.map((n) => n.toFixed(4)).join(' x ')}; floor ${min[1].toFixed(4)}; centered`);
}
console.log('PASS: exact catalog bounds, floors, centers, geometry/file budgets, opaque materials, and six identical texture images per asset.');
