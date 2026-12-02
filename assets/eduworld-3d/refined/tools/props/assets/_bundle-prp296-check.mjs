// Final bundle audit. Reads only the three named outputs and their originals.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { original } from './_bundle-prp296-source.mjs';

const root = new URL('../../../', import.meta.url), commonTextures = new Map();
for (const variant of ['001', '002', '003']) {
  const short = `prop-edu-watercycle-${variant}`, file = `ew3d-${short}-v1.glb`;
  const data = readFileSync(new URL(file, root)), length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length)), binary = data.subarray(28 + length);
  const primitives = json.meshes.flatMap((m) => m.primitives);
  const positionAccessors = [...new Set(primitives.map((p) => p.attributes.POSITION))].map((i) => json.accessors[i]);
  const points = positionAccessors.reduce((sum, a) => sum + a.count, 0);
  const min = [0, 1, 2].map((k) => Math.min(...positionAccessors.map((a) => a.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...positionAccessors.map((a) => a.max[k])));
  const expected = [1.1979, 1.0781, 0.75];
  assert(data.length <= 300000, `${short}: exceeds 300 KB`);
  assert(points <= 6000, `${short}: exceeds 6000 points`);
  assert((json.textures?.length || 0) <= 6, `${short}: exceeds six textures`);
  for (let k = 0; k < 3; k++) assert(Math.abs(max[k] - min[k] - expected[k]) < 0.000001, `${short}: wrong axis ${k} size`);
  assert(Math.abs(min[1]) < 0.000001, `${short}: not on floor`);
  assert(Math.abs(min[0] + max[0]) < 0.000001 && Math.abs(min[2] + max[2]) < 0.000001, `${short}: not centred`);
  for (const material of json.materials) {
    const pbr = material.pbrMetallicRoughness;
    assert(pbr.metallicFactor === 0 && pbr.roughnessFactor === 1, `${short}: unexpected shiny material`);
    assert((pbr.baseColorFactor || []).every((v) => v >= 0 && v <= 1), `${short}: invalid colour factor`);
  }
  const images = [];
  for (let i = 0; i < (json.images || []).length; i++) {
    const image = json.images[i], view = json.bufferViews[image.bufferView];
    const bytes = binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    const metadata = await sharp(bytes).metadata();
    assert(metadata.width <= 512 && metadata.height <= 512, `${short}: oversized texture`);
    const hash = createHash('sha256').update(bytes).digest('hex');
    if (i > 0) {
      if (commonTextures.has(i)) assert.equal(hash, commonTextures.get(i), `${short}: shared texture ${i} differs`);
      else commonTextures.set(i, hash);
    }
    images.push(`${metadata.width}×${metadata.height}`);
  }
  const source = original(short);
  const originalColors = {
    rim: source.paint[4].color, ivory: source.paint[5].color, terrain: source.paint[6].color,
    lake: source.lesson[0].color, mountain: source.lesson[1].color, cloud: source.lesson[2].color,
    sun: source.lesson[10].color, rain: source.lesson[13].color,
  };
  console.log(JSON.stringify({ short, bytes: data.length, KB: +(data.length / 1024).toFixed(2), points,
    textures: json.textures.length, images, size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]],
    floor: min[1], centered: true, originalColors }, null, 2));
}
console.log('PASS: all three models meet size, placement, points, bytes, texture and matte-material limits; terrain, ivory and lesson textures are shared.');
