// Inspect the deliverables, rather than relying on the build runner's looser limits.
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { readOriginal } from './_bundle-prp294-geometry.mjs';

const textureHashes = [];
for (const number of ['001', '002', '003']) {
  const short = `prop-edu-foodweb-${number}`, file = new URL(`../../../ew3d-${short}-v1.glb`, import.meta.url);
  const bytes = await readFile(file), jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength)), bin = bytes.subarray(28 + jsonLength);
  const primitives = json.meshes.flatMap(m => m.primitives), positions = primitives.map(p => json.accessors[p.attributes.POSITION]);
  const points = positions.reduce((sum, p) => sum + p.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p.min[k]))), max = [0, 1, 2].map(k => Math.max(...positions.map(p => p.max[k])));
  const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], expected = [1.3235, .9, .6724];
  const images = await Promise.all(json.images.map(async image => {
    const view = json.bufferViews[image.bufferView], data = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength), metadata = await sharp(data).metadata();
    return { width: metadata.width, height: metadata.height, hash: createHash('sha256').update(data).digest('hex') };
  }));
  const original = await readOriginal(short), refinedColors = json.materials.map(m => m.pbrMetallicRoughness.baseColorFactor);
  const originalColors = new Map();
  for (const group of original.groups.flat()) {
    const pbr = group.originalMaterial.pbrMetallicRoughness, scale = pbr.metallicFactor > .3 ? 1 - pbr.metallicFactor : 1;
    for (const color of group.colors) {
      const corrected = color.map((v, i) => i < 3 ? v * scale : v);
      originalColors.set(corrected.map(v => v.toFixed(6)).join(','), corrected);
    }
  }
  const missingColors = [...originalColors.values()].filter(c => !refinedColors.some(r => c.every((v, i) => Math.abs(v - r[i]) < .00001)));
  const failures = [
    points > 6000 && 'points', bytes.length > 300000 && 'bytes', json.textures.length > 6 && 'texture count',
    images.some(i => Math.max(i.width, i.height) > 512) && 'texture dimensions',
    dimensions.some((n, i) => Math.abs(n - expected[i]) > .000001) && 'catalog dimensions',
    Math.abs(min[1]) > .000001 && 'floor', Math.abs(max[0] + min[0]) > .000001 && 'x centre', Math.abs(max[2] + min[2]) > .000001 && 'z centre',
    missingColors.length > 0 && 'original colours',
  ].filter(Boolean);
  textureHashes.push(images.map(i => i.hash));
  console.log(JSON.stringify({
    short, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points, textures: json.textures.length,
    size: dimensions.map(n => n.toFixed(6)).join(' x '), floor: min[1].toFixed(6),
    originalColors: originalColors.size, preservedOriginalColors: originalColors.size - missingColors.length,
    textureSizes: images.map(i => `${i.width}x${i.height}`), failures,
  }));
  if (failures.length) process.exitCode = 1;
}
const shared = textureHashes.every(hashes => hashes.every((hash, i) => hash === textureHashes[0][i]));
console.log(`All five texture images shared identically across bundle: ${shared}`);
if (!shared) process.exitCode = 1;
