import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { assetRow } from '../../build.mjs';
import { parseGlb, readAccessor, sourceComponents } from './_bundle-prp286.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const textureUses = new Map();
for (const number of ['001', '002', '003']) {
  const short = `prop-edu-lunarrover-${number}`, row = assetRow(`model:ew3d-${short}`);
  const file = `${root}${basename(row.path)}`, { json, binary, bytes } = parseGlb(file);
  const primitives = json.meshes.flatMap((mesh) => mesh.primitives);
  const points = primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
  const textureCount = json.textures?.length ?? 0;
  assert(points <= 6000, `${short}: ${points} points exceeds 6000`);
  assert(bytes <= 300000, `${short}: ${bytes} bytes exceeds 300 KB`);
  assert(textureCount <= 6, `${short}: ${textureCount} textures exceeds 6`);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const primitive of primitives) {
    const P = readAccessor(json, binary, primitive.attributes.POSITION).values;
    assert(P.every(Number.isFinite), `${short}: nonfinite coordinate`);
    for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
    }
  }
  const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  [row.w, row.d, row.h].forEach((expected, k) => assert(Math.abs(dimensions[k] - expected) < 0.000002, `${short}: size mismatch on ${['width', 'depth', 'height'][k]}`));
  assert(Math.abs(min[1]) < 0.000001, `${short}: not standing on y = 0`);
  for (const k of [0, 2]) assert(Math.abs(min[k] + max[k]) < 0.000001, `${short}: not centred`);
  for (const part of sourceComponents(short).components) {
    const name = `${part.sourceName} ${part.rgb.map(Math.round).join(',')}`;
    const target = json.materials.find((m) => m.name === name)?.pbrMetallicRoughness;
    assert(target, `${short}: lost source colour ${name}`);
    const factor = part.metallic > 0.3 ? 1 - part.metallic : 1;
    for (let k = 0; k < 3; k++) assert(Math.abs(target.baseColorFactor[k] - part.rgb[k] * factor / 255) < 0.000001, `${short}: changed source colour ${name}`);
  }
  for (const [i, image] of (json.images ?? []).entries()) {
    const view = json.bufferViews[image.bufferView], data = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const { width, height } = await sharp(data).metadata();
    assert(width <= 512 && height <= 512, `${short}: texture ${i} exceeds 512 px`);
    const hash = createHash('sha256').update(data).digest('hex');
    if (!textureUses.has(hash)) textureUses.set(hash, []);
    textureUses.get(hash).push(`${number}:${i}`);
  }
  const manifest = JSON.parse(readFileSync(`${root}manifest/asset-${short}.json`, 'utf8'));
  assert.equal(manifest[row.id].file, basename(row.path));
  console.log(`${short}: ${(bytes / 1024).toFixed(2)} KB (${bytes} bytes), ${points} points, ${textureCount} textures; ${dimensions.map((v) => v.toFixed(4)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor ${min[1].toFixed(4)}, centred; source colours verified`);
}
console.log(`Shared texture images: ${[...textureUses.values()].filter((uses) => uses.length > 1).map((uses) => uses.join(', ')).join(' | ')}`);
