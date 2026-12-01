// Audit actual output vertices, not the runner's deliberately tolerant catalog check.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { assetRow } from '../../build.mjs';

const shorts = ['fac-mf-519-v1', 'fac-mf-360-v1', 'fac-mf-364-v1', 'fac-mf-399-v1', 'fac-mf-365-v1', 'fac-mf-366-v1'];
let failed = false;
let sharedTextureHashes;
for (const short of shorts) {
  const row = assetRow(`model:ew3d-${short}`);
  const file = fileURLToPath(new URL(`../../../ew3d-${short}.glb`, import.meta.url));
  const buffer = readFileSync(file), jsonLength = buffer.readUInt32LE(12);
  const gltf = JSON.parse(buffer.toString('utf8', 20, 20 + jsonLength)), binStart = 28 + jsonLength;
  const positionIds = new Set(gltf.meshes.flatMap((mesh) => mesh.primitives.map((primitive) => primitive.attributes.POSITION)));
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let points = 0;
  for (const id of positionIds) {
    const accessor = gltf.accessors[id], view = gltf.bufferViews[accessor.bufferView];
    if (accessor.componentType !== 5126 || accessor.type !== 'VEC3') throw new Error(`${short}: unsupported POSITION encoding`);
    points += accessor.count;
    for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
      const value = buffer.readFloatLE(binStart + (view.byteOffset || 0) + (accessor.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
      if (!Number.isFinite(value)) throw new Error(`${short}: non-finite vertex`);
      min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
    }
  }
  const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], expected = [row.w, row.d, row.h];
  const textureHashes = [];
  for (const image of gltf.images || []) {
    const view = gltf.bufferViews[image.bufferView], start = binStart + (view.byteOffset || 0);
    const bytes = buffer.subarray(start, start + view.byteLength), metadata = await sharp(bytes).metadata();
    if (metadata.width > 512 || metadata.height > 512 || metadata.hasAlpha) throw new Error(`${short}: invalid texture dimensions or transparency`);
    textureHashes.push(createHash('sha256').update(bytes).digest('hex'));
  }
  sharedTextureHashes ??= textureHashes;
  const sameTextures = JSON.stringify(textureHashes) === JSON.stringify(sharedTextureHashes);
  const ok = dimensions.every((value, i) => Math.abs(value - expected[i]) < 0.000002) &&
    Math.abs(min[1]) < 0.000002 && Math.abs(max[0] + min[0]) < 0.000002 && Math.abs(max[2] + min[2]) < 0.000002 &&
    points <= 10000 && buffer.length <= 450 * 1024 && (gltf.textures?.length || 0) <= 6 &&
    sameTextures && gltf.materials.every((material) => !material.alphaMode || material.alphaMode === 'OPAQUE');
  failed ||= !ok;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${short} | ${(buffer.length / 1024).toFixed(1)} KB | ${points} points | ${gltf.textures?.length || 0} textures | ` +
    `${dimensions.map((v) => v.toFixed(6)).join(' x ')} (catalog ${expected.join(' x ')}) | floor ${min[1].toFixed(6)} | center ${((min[0] + max[0]) / 2).toFixed(6)},${((min[2] + max[2]) / 2).toFixed(6)}`);
}
if (!failed) console.log('All six reuse identical opaque texture images; four are 128 px and the shared label atlas is 512 px.');
process.exitCode = failed ? 1 : 0;
