import fs from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const file = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-bld-cct-t16-01-a-v1.glb';
const bytes = fs.readFileSync(file);
assert.equal(bytes.readUInt32LE(0), 0x46546c67);
assert.equal(bytes.readUInt32LE(8), bytes.length);
const jsonLength = bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength));
const bin = bytes.subarray(28 + jsonLength);
const positionIds = [...new Set(gltf.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))];
const points = positionIds.reduce((n, id) => n + gltf.accessors[id].count, 0);
assert(points <= 10000, `Point budget exceeded: ${points}`);
assert(bytes.length <= 450 * 1024, 'File size budget exceeded');
assert(gltf.textures.length <= 6, 'Texture budget exceeded');
const minimum = [Infinity, Infinity, Infinity], maximum = [-Infinity, -Infinity, -Infinity];
for (const id of positionIds) {
  const a = gltf.accessors[id], view = gltf.bufferViews[a.bufferView];
  assert.equal(a.componentType, 5126);
  for (let i = 0; i < a.count * 3; i++) {
    const value = bin.readFloatLE((view.byteOffset ?? 0) + (a.byteOffset ?? 0) + i * 4);
    assert(Number.isFinite(value), 'Non-finite vertex');
    minimum[i % 3] = Math.min(minimum[i % 3], value);
    maximum[i % 3] = Math.max(maximum[i % 3], value);
  }
}
const dimensions = { w: maximum[0] - minimum[0], d: maximum[2] - minimum[2], h: maximum[1] - minimum[1] };
for (const [key, expected] of Object.entries({ w: 10.18, d: 8.41, h: 3.63 }))
  assert(Math.abs(dimensions[key] - expected) < 1e-5, `Incorrect ${key}`);
assert(Math.abs(minimum[1]) < 1e-6, 'Model is not on y = 0');
assert(Math.abs(minimum[0] + maximum[0]) < 1e-5, 'Model is not centred on x');
assert(Math.abs(minimum[2] + maximum[2]) < 1e-5, 'Model is not centred on z');
const textures = [];
for (let i = 0; i < gltf.images.length; i++) {
  const image = gltf.images[i], view = gltf.bufferViews[image.bufferView];
  const metadata = await sharp(bin.subarray(view.byteOffset, view.byteOffset + view.byteLength)).metadata();
  assert(metadata.width <= (i === 5 ? 512 : 256));
  assert(metadata.height <= 256);
  assert(!metadata.hasAlpha, 'Window/sign texture unexpectedly transparent');
  textures.push({ index: i, width: metadata.width, height: metadata.height, bytes: view.byteLength });
}
assert(gltf.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE'));
assert(gltf.buffers.every(b => !b.uri), 'External buffer reference');
const manifest = JSON.parse(fs.readFileSync('/home/user/thinkgrow-games/assets/eduworld-3d/refined/manifest/building-bld-cct-t16-01-a-v1.json', 'utf8'));
assert.equal(manifest['model:ew3d-bld-cct-t16-01-a-v1'].refines, '2c4ecda16985549d4cc88a4ca53c4bec661424da33179c5130e0c71f76141f1f');
console.log(JSON.stringify({ file, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points,
  dimensions, minimum, maximum, textures, manifest, checks: 'PASS' }, null, 2));
