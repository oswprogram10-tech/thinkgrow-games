// Audit the written GLBs without rebuilding or modifying any output.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';

let sharedHashes;
for (const number of [411, 412, 413, 414]) {
  const row = buildingRow(`model:ew3d-fac-mf-${number}-v1`);
  const bytes = readFileSync(new URL('../../../' + basename(row.path), import.meta.url));
  const length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length));
  const bin = bytes.subarray(28 + length);
  const primitives = json.meshes.flatMap(mesh => mesh.primitives);
  const points = primitives.reduce((sum, primitive) => sum + json.accessors[primitive.attributes.POSITION].count, 0);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const primitive of primitives) {
    const a = json.accessors[primitive.attributes.POSITION], view = json.bufferViews[a.bufferView];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
      const n = bin.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
      if (!Number.isFinite(n)) throw new Error('Invalid position');
      min[k] = Math.min(min[k], n); max[k] = Math.max(max[k], n);
    }
  }
  const dimensions = max.map((n, k) => n - min[k]), target = [row.w, row.h, row.d];
  if (dimensions.some((n, k) => Math.abs(n - target[k]) > 0.000002)) throw new Error('Catalog dimension mismatch');
  if (Math.abs(min[1]) > 0.000001 || Math.abs(min[0] + max[0]) > 0.000001 || Math.abs(min[2] + max[2]) > 0.000001) throw new Error('Ground or centering mismatch');
  if (points > 10000 || bytes.length > 450 * 1024 || json.textures.length > 6) throw new Error('Budget exceeded');
  const hashes = [], imageSizes = [];
  for (let i = 0; i < json.images.length; i++) {
    const view = json.bufferViews[json.images[i].bufferView];
    const image = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const { width, height } = await sharp(image).metadata();
    if (Math.max(width, height) > (i === 0 ? 512 : 256)) throw new Error('Texture size exceeded');
    imageSizes.push(`${width}x${height}`);
    hashes.push(createHash('sha256').update(image).digest('hex'));
  }
  if (sharedHashes && hashes.some((hash, i) => hash !== sharedHashes[i])) throw new Error('Textures differ across bundle');
  sharedHashes = hashes;
  const glass = json.materials.find(material => material.name === 'Original clean opaque green glazing');
  if (!glass || glass.alphaMode || glass.pbrMetallicRoughness.baseColorTexture || glass.pbrMetallicRoughness.baseColorFactor.some((n, k) => n !== [0.34670, 0.62396, 0.55834, 1][k])) throw new Error('Original flat glazing changed');
  console.log(JSON.stringify({ short: row.short, name: row.name, KB: +(bytes.length / 1024).toFixed(1), points, textures: json.textures.length, imageSizes,
    sizeLine: `${dimensions[0].toFixed(3)} x ${dimensions[2].toFixed(3)} x ${dimensions[1].toFixed(3)} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(3)}`,
    exactSize: { w: +dimensions[0].toFixed(7), d: +dimensions[2].toFixed(7), h: +dimensions[1].toFixed(7) }, centered: true }));
}
console.log('PASS: four centered, grounded GLBs; exact catalog sizes; all budgets satisfied; four byte-identical shared textures; original flat glass retained.');
