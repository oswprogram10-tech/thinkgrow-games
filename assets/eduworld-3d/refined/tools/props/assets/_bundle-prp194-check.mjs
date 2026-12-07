// Bundle-specific final checks. Run after the six sequential build.mjs --asset commands.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { readGlb, sourceParts } from './_bundle-prp194-source.mjs';
import { PALETTE } from '../../style.mjs';

const list = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp194/list.tsv';
const out = fileURLToPath(new URL('../../../', import.meta.url));
const linear = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const white = PALETTE.white.map(linear), hashes = [];
let failed = false;
for (const line of readFileSync(list, 'utf8').trim().split('\n')) {
  const [id, short, path, name, sw, sd, sh] = line.split('\t');
  const glb = readGlb(out + basename(path)), { json } = glb, errors = [];
  const positions = [...new Set(json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))];
  const points = positions.reduce((sum, i) => sum + json.accessors[i].count, 0);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
    const count = json.accessors[primitive.attributes.POSITION].count, indices = glb.accessor(primitive.indices);
    if (indices.length % 3 || indices.some(i => i < 0 || i >= count)) errors.push('invalid triangle indices');
    for (const index of Object.values(primitive.attributes)) if (json.accessors[index].count !== count) errors.push('attribute lengths differ');
    if (glb.accessor(primitive.attributes.NORMAL).some(v => !Number.isFinite(v))) errors.push('non-finite normal');
  }
  for (const index of positions) {
    const p = glb.accessor(index);
    for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) {
      if (!Number.isFinite(p[i + k])) errors.push('non-finite position');
      min[k] = Math.min(min[k], p[i + k]); max[k] = Math.max(max[k], p[i + k]);
    }
  }
  const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], wanted = [+sw, +sd, +sh];
  if (got.some((v, i) => Math.abs(v - wanted[i]) > 0.000001)) errors.push('catalog dimensions differ');
  if (Math.abs(min[1]) > 0.000001 || Math.abs(min[0] + max[0]) > 0.000001 || Math.abs(min[2] + max[2]) > 0.000001) errors.push('floor or centring differs');
  if (points > 6000) errors.push('more than 6000 points');
  if (glb.data.length > 300 * 1024) errors.push('more than 300 KB');
  if ((json.textures?.length || 0) > 6 || (json.images?.length || 0) > 6) errors.push('more than 6 textures');
  if (json.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) errors.push('transparent material');
  const original = sourceParts(short);
  const palette = {
    'Original clothing and matching equipment': original.parts[13].colors.slice(0, 3),
    'Original navy trousers and shoes': original.parts[0].colors.slice(0, 3),
    'Original skin': original.parts[37].colors.slice(0, 3),
    'Original hair': original.parts[40].colors.slice(0, 3),
    'Original ivory details': original.parts.find(p => p.palette[0][0] === '218,204,175').colors.slice(0, 3),
    'Original blue-grey fittings': original.parts.find(p => p.palette[0][0] === '85,109,118').colors.slice(0, 3),
  };
  for (const [label, colour] of Object.entries(palette)) {
    const material = json.materials.find(m => m.name === label)?.pbrMetallicRoughness;
    if (!material) { errors.push('missing source colour ' + label); continue; }
    const actual = material.baseColorFactor.slice(0, 3).map((v, i) => material.baseColorTexture ? v * white[i] : v);
    if (actual.some((v, i) => Math.abs(v - colour[i]) > 0.000001)) errors.push('source colour differs: ' + label);
  }
  const imageHashes = [];
  for (const image of json.images || []) {
    const view = json.bufferViews[image.bufferView], bytes = glb.bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    const info = await sharp(bytes).metadata();
    if (info.width > 512 || info.height > 512) errors.push('texture exceeds 512 px');
    imageHashes.push(createHash('sha256').update(bytes).digest('hex'));
  }
  if (hashes.length && imageHashes.some((h, i) => h !== hashes[i])) errors.push('shared textures differ across models');
  if (!hashes.length) hashes.push(...imageHashes);
  console.log(`${short}\t${(glb.data.length / 1024).toFixed(1)} KB (${glb.data.length} bytes)\t${points} points\t${json.textures?.length || 0} textures\t${got.map(v => v.toFixed(4)).join(' x ')} (catalog ${sw} x ${sd} x ${sh}), floor at ${min[1].toFixed(4)}\t${errors.length ? 'FAIL: ' + errors.join('; ') : 'PASS'}`);
  failed ||= errors.length > 0;
}
if (failed) process.exitCode = 1;
