import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { ORIGINAL } from './_bundle-prp275-art.mjs';

const refined = fileURLToPath(new URL('../../../', import.meta.url));
const models = [
  ['001', 0.78, 0.32, 2.2], ['003', 0.5, 0.46, 2.2],
  ['002', 0.48, 0.225, 2.2], ['004', 0.52, 0.52, 2.3],
];
let failed = false;
for (const [code, w, d, h] of models) {
  const file = path.join(refined, `ew3d-prop-street-signpost-${code}-v1.glb`), bytes = fs.readFileSync(file);
  const jsonLength = bytes.readUInt32LE(12), j = JSON.parse(bytes.subarray(20, 20 + jsonLength)), binary = bytes.subarray(28 + jsonLength);
  const positions = j.meshes.flatMap(m => m.primitives.map(p => j.accessors[p.attributes.POSITION]));
  const points = positions.reduce((n, a) => n + a.count, 0), min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k]))), max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  const sizes = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], catalog = [w, d, h];
  const images = await Promise.all((j.images || []).map(i => { const v = j.bufferViews[i.bufferView]; return sharp(binary.subarray(v.byteOffset, v.byteOffset + v.byteLength)).metadata(); }));
  const textureCount = (j.textures || []).length;
  const errors = [];
  if (points > 6000) errors.push('points');
  if (bytes.length > 300 * 1024) errors.push('KB');
  if (textureCount > 6 || images.some(i => Math.max(i.width, i.height) > 512)) errors.push('textures');
  if (sizes.some((v, k) => Math.abs(v - catalog[k]) > 1e-6)) errors.push('dimensions');
  if (Math.abs(min[1]) > 1e-6 || Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6) errors.push('floor/centering');
  if (j.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) errors.push('transparency');
  for (const [name, color] of Object.entries(ORIGINAL[code])) {
    if (name === 'timber') continue; // This one uses the original sRGB colour in its wood texture.
    const m = j.materials.find(m => m.name === `Original ${code} ${name}`);
    if (!m || color.some((v, k) => Math.abs(m.pbrMetallicRoughness.baseColorFactor[k] - v) > 1e-7)) errors.push(`colour ${name}`);
  }
  if (errors.length) failed = true;
  console.log(`prop-street-signpost-${code}: ${(bytes.length / 1024).toFixed(1)} KB; ${points} points; ${textureCount} textures (${images.map(i => `${i.width}x${i.height}`).join(', ')}); ${sizes.map(v => v.toFixed(3)).join(' x ')} (catalog ${catalog.join(' x ')}), floor at ${min[1].toFixed(3)}; ${errors.length ? `FAIL ${errors.join(', ')}` : 'PASS'}`);
}
if (failed) process.exitCode = 1;
