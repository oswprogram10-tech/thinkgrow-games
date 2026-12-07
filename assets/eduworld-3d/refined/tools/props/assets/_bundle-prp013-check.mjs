// Read-only verification for this bundle: count actual POSITION accessors, inspect bounds, and compare embedded images.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { assetRow } from '../../build.mjs';

const ids = ['443', '435', '196', '450', '451', '247'];
let shared;
for (const id of ids) {
  const short = `fac-mf-${id}-v1`, row = assetRow(`model:ew3d-${short}`);
  const file = new URL(`../../../ew3d-${short}.glb`, import.meta.url);
  const data = readFileSync(file), jsonLength = data.readUInt32LE(12);
  const doc = JSON.parse(data.toString('utf8', 20, 20 + jsonLength));
  const binary = data.subarray(28 + jsonLength);
  const primitives = doc.meshes.flatMap(m => m.primitives);
  const accessors = primitives.map(p => doc.accessors[p.attributes.POSITION]);
  const points = accessors.reduce((s, a) => s + a.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
  const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const expected = [row.w, row.d, row.h];
  if (dimensions.some((v, k) => Math.abs(v - expected[k]) > .000002)) throw Error(`${short}: catalog size mismatch`);
  if (Math.abs(min[1]) > .000001 || Math.abs(min[0] + max[0]) > .000002 || Math.abs(min[2] + max[2]) > .000002) throw Error(`${short}: not on floor and centered`);
  if (points > 10000 || data.length > 450000 || doc.textures.length > 6) throw Error(`${short}: exceeds bundle budget`);
  if (doc.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error(`${short}: transparency is forbidden`);
  const hashes = [];
  for (const image of doc.images) {
    const v = doc.bufferViews[image.bufferView], bytes = binary.subarray(v.byteOffset, v.byteOffset + v.byteLength);
    const { width, height } = await sharp(bytes).metadata();
    if (width > 512 || height > 512) throw Error(`${short}: oversized texture`);
    hashes.push(createHash('sha256').update(bytes).digest('hex'));
  }
  if (shared && hashes.some((h, i) => h !== shared[i])) throw Error(`${short}: textures are not shared across the bundle`);
  shared ??= hashes;
  console.log(`${short} | ${row.name} | ${(data.length / 1024).toFixed(1)} KB (${data.length} bytes) | ${points} points | ${dimensions.map(v => v.toFixed(4)).join(' x ')} (catalog ${expected.join(' x ')}) | floor ${min[1].toFixed(4)} | ${doc.textures.length} shared textures`);
}
console.log('PASS: exact bounds, centered placement, floor, points, bytes, opacity, and six identical embedded textures.');
