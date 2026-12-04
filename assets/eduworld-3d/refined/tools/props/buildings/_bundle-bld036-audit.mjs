import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildingRow } from '../../build.mjs';

const root = new URL('../../../', import.meta.url), hashes = [];
for (const n of [69, 70, 71, 72]) {
  const row = buildingRow(`model:ew3d-fac-mf-${String(n).padStart(3, '0')}-v1`);
  const file = new URL(basename(row.path), root), bytes = readFileSync(file), length = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + length)), binary = bytes.subarray(28 + length);
  const positions = gltf.meshes.flatMap(m => m.primitives.map(p => gltf.accessors[p.attributes.POSITION]));
  const points = positions.reduce((sum, p) => sum + p.count, 0), kb = bytes.length / 1024;
  const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(p => p.max[k])));
  const expected = [row.w, row.h, row.d], got = min.map((v, k) => max[k] - v);
  if (got.some((v, k) => Math.abs(v - expected[k]) > 1e-5) || Math.abs(min[1]) > 1e-6 || Math.abs(min[0] + max[0]) > 1e-5 || Math.abs(min[2] + max[2]) > 1e-5) throw Error(`Incorrect catalog envelope: ${row.short}`);
  if (points > 10000 || kb > 450 || gltf.images.length > 6) throw Error(`Budget exceeded: ${row.short}`);
  hashes.push(gltf.images.map(img => {
    const v = gltf.bufferViews[img.bufferView], data = binary.subarray(v.byteOffset, v.byteOffset + v.byteLength);
    const width = img.mimeType === 'image/png' ? data.readUInt32BE(16) : null;
    const height = img.mimeType === 'image/png' ? data.readUInt32BE(20) : null;
    if (width && (width > (width === 512 && height === 256 ? 512 : 256) || height > 256)) throw Error('Oversized texture');
    return createHash('sha256').update(data).digest('hex');
  }));
  console.log(`${row.short}: ${kb.toFixed(1)} KB; ${points} points; ${gltf.images.length} textures; ${got[0].toFixed(3)} x ${got[2].toFixed(3)} x ${got[1].toFixed(3)} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(3)}; centered`);
  console.log(`  ${fileURLToPath(file)}`);
}
if (hashes.slice(1).some(h => JSON.stringify(h) !== JSON.stringify(hashes[0]))) throw Error('Bundle textures are not shared');
console.log('All four texture payloads are identical across the bundle.');
