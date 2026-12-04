// Read-only budget, bounds, entrance and source-landmark audit for this bundle.
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';
import { readGlb, sourceComponents } from './_bundle-bld165-source.mjs';

const shorts = ['bld-cct-c05-07-a-v1', 'bld-cct-c05-07-b-v1', 'bld-cct-c05-08-a-v1', 'bld-cct-c05-08-b-v1'];
const imageHashes = [];
const key = p => p.map(v => v.toFixed(5)).join(',');
for (const short of shorts) {
  const row = buildingRow('model:ew3d-' + short), path = fileURLToPath(new URL('../../../ew3d-' + short + '.glb', import.meta.url));
  const { bytes, json, accessor } = readGlb(path), primitives = json.meshes.flatMap(m => m.primitives);
  const points = primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
  const P = primitives.flatMap(p => accessor(p.attributes.POSITION)), vertices = new Set(P.map(key));
  const min = [0, 1, 2].map(k => Math.min(...P.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...P.map(p => p[k])));
  const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const expected = [row.w, row.d, row.h];
  const sizeOK = got.every((v, i) => Math.abs(v - expected[i]) < 0.00001) && Math.abs(min[1]) < 0.00001
    && Math.abs(max[0] + min[0]) < 0.00001 && Math.abs(max[2] + min[2]) < 0.00001;
  const door = primitives.find(p => /saturated entrance/.test(json.materials[p.material].name));
  const dp = accessor(door.attributes.POSITION), dn = accessor(door.attributes.NORMAL);
  const doorFace = dp.filter((p, i) => Math.abs(p[2] - row.entrance.z) < 0.00001 && dn[i][2] > 0.99 && p[1] < 1.9);
  const entranceOK = doorFace.length >= 4 && Math.abs((Math.min(...doorFace.map(p => p[0])) + Math.max(...doorFace.map(p => p[0]))) / 2 - row.entrance.x) < 0.00001;
  const landmarkParts = sourceComponents(short).filter(c => c.color[0] < 0.13 && c.color[1] < 0.19 && c.min[1] > 2.5);
  const landmarksOK = landmarkParts.every(c => Array.from({ length: c.positions.length / 3 }, (_, i) => c.positions.slice(i * 3, i * 3 + 3)).every(p => vertices.has(key(p))));
  const bin = bytes.subarray(28 + bytes.readUInt32LE(12)), hashes = [], sizes = [];
  for (const image of json.images || []) {
    const v = json.bufferViews[image.bufferView], data = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    const m = await sharp(data).metadata();
    sizes.push(`${m.width}x${m.height}`); hashes.push(createHash('sha256').update(data).digest('hex'));
  }
  imageHashes.push(hashes.join(','));
  const texturesOK = sizes.length <= 6 && sizes.every((s, i) => {
    const [w, h] = s.split('x').map(Number); return w <= (i === 0 ? 512 : 256) && h <= 256;
  });
  console.log(`${short}: ${(bytes.length / 1024).toFixed(1)} KB (${bytes.length} bytes), ${points} points; ${sizes.length} textures [${sizes.join(', ')}]`);
  console.log(`  ${got.map(v => v.toFixed(3)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(3)}`);
  console.log(`  exact centered bounds: ${sizeOK}; entrance (${row.entrance.x}, ${row.entrance.z}) +z: ${entranceOK}; source roofs/gutters retained: ${landmarksOK}`);
  if (!sizeOK || !entranceOK || !landmarksOK || !texturesOK || points > 10000 || bytes.length > 450 * 1024) process.exitCode = 1;
}
const shared = new Set(imageHashes).size === 1;
console.log('All four texture images are byte-identical across the bundle:', shared);
if (!shared) process.exitCode = 1;
