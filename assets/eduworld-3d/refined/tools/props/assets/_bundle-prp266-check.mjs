import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { readGlb, original, bounds, SCRATCH } from './_bundle-prp266-source.mjs';

const rows = readFileSync(`${SCRATCH}/oc/runs/prp266/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: Number(w), d: Number(d), h: Number(h) };
});
let failed = false;
const textureHashes = new Map();
for (const row of rows) {
  const glb = readGlb(new URL(`../../../${basename(row.path)}`, import.meta.url));
  const indices = [...new Set(glb.json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))];
  const points = indices.reduce((sum, index) => sum + glb.json.accessors[index].count, 0);
  const b = bounds(indices.flatMap(index => glb.accessor(index))), got = [b.size[0], b.size[2], b.size[1]];
  const textures = glb.json.textures?.length || 0, bytes = glb.bytes.length;
  const dimensionsOk = got.every((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) < 0.000002);
  const aligned = Math.abs(b.min[1]) < 0.000002 && Math.abs(b.center[0]) < 0.000002 && Math.abs(b.center[2]) < 0.000002;
  const colorsOk = original(row).panels.every(panel => glb.json.materials.some(material =>
    material.name.startsWith('Original panel ') && panel.color.every((v, k) => Math.abs(v - material.pbrMetallicRoughness.baseColorFactor[k]) < 1e-8)));
  let imagesOk = true;
  for (let i = 0; i < glb.json.images.length; i++) {
    const image = glb.json.images[i], view = glb.json.bufferViews[image.bufferView];
    const offset = 28 + glb.bytes.readUInt32LE(12) + (view.byteOffset || 0), data = glb.bytes.subarray(offset, offset + view.byteLength);
    const meta = await sharp(data).metadata();
    imagesOk &&= meta.width <= 512 && meta.height <= 512;
    if (!textureHashes.has(i)) textureHashes.set(i, new Set());
    textureHashes.get(i).add(createHash('sha256').update(data).digest('hex'));
  }
  const pass = points <= 6000 && bytes <= 300000 && textures <= 6 && dimensionsOk && aligned && colorsOk && imagesOk;
  failed ||= !pass;
  console.log(`${pass ? 'PASS' : 'FAIL'} ${row.short}: ${(bytes / 1024).toFixed(1)} KB (${bytes} bytes), ${points} points, ${textures} textures; ${got.map(v => v.toFixed(4)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${b.min[1].toFixed(4)}, centred ${b.center[0].toFixed(5)}, ${b.center[2].toFixed(5)}`);
}
const reused = [...textureHashes.values()].every(hashes => hashes.size === 1);
console.log(`${reused ? 'PASS' : 'FAIL'} all four texture images are identical across the bundle; every original panel tint is preserved.`);
failed ||= !reused;
if (failed) process.exitCode = 1;
