// Read-only verification of the four finished GLBs and retained source landmarks.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { basename } from 'node:path';
import sharp from 'sharp';
import make from './_bundle-bld058.mjs';
import { reset, allParts, sizeCheck } from '../../kit.mjs';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld058';
const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
const near = (a, b, tolerance = 1e-5) => Math.abs(a - b) <= tolerance;
function requireCheck(ok, message) { if (!ok) throw Error(message); }
function sourcePart(center, size) {
  return allParts().some((p) => !p.decal && [0, 1, 2].every((k) => near((p.box.min[k] + p.box.max[k]) / 2, center[k]) && near(p.box.max[k] - p.box.min[k], size[k])));
}
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

let textureHashes;
for (const row of rows) {
  const file = basename(row.path), bytes = readFileSync(`${REFINED}/${file}`), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length)), bin = bytes.subarray(28 + length);
  const primitives = json.meshes.flatMap((m) => m.primitives);
  const positionAccessors = primitives.map((p) => json.accessors[p.attributes.POSITION]);
  const points = positionAccessors.reduce((sum, a) => sum + a.count, 0), KB = bytes.length / 1024;
  const min = [0, 1, 2].map((k) => Math.min(...positionAccessors.map((a) => a.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...positionAccessors.map((a) => a.max[k])));
  const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  requireCheck(points <= 10000 && KB <= 450, `${row.short}: geometry budget exceeded`);
  requireCheck(dimensions.every((v, k) => near(v, [row.w, row.d, row.h][k])), `${row.short}: catalog size mismatch`);
  requireCheck(near(min[1], 0) && near(min[0] + max[0], 0) && near(min[2] + max[2], 0), `${row.short}: floor or center mismatch`);
  requireCheck(json.textures.length <= 6, `${row.short}: texture budget exceeded`);
  const hashes = [], textureSizes = [];
  for (const [i, image] of json.images.entries()) {
    const view = json.bufferViews[image.bufferView], imageBytes = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    const metadata = await sharp(imageBytes).metadata(), limit = i === 3 ? 512 : 256;
    requireCheck(metadata.width <= limit && metadata.height <= limit, `${row.short}: texture ${i} too large`);
    hashes.push(createHash('sha256').update(imageBytes).digest('hex'));
    textureSizes.push(`${metadata.width}x${metadata.height}`);
  }
  if (textureHashes) requireCheck(JSON.stringify(hashes) === JSON.stringify(textureHashes), `${row.short}: textures are not shared`);
  textureHashes = hashes;
  const glass = json.materials.find((m) => m.name === 'Original clean green glass');
  requireCheck(glass && !glass.alphaMode && glass.pbrMetallicRoughness.baseColorFactor.every((v, k) => near(v, [.3467, .624, .5583, 1][k])), `${row.short}: source glass changed`);
  const manifest = JSON.parse(readFileSync(`${REFINED}/manifest/building-${row.short}.json`, 'utf8'));
  requireCheck(manifest[row.id]?.file === file && manifest[row.id]?.path === row.path, `${row.short}: manifest mismatch`);

  reset(); const made = await make(row), type = Number(row.short.match(/mf-(\d+)/)[1]);
  const configs = { 255: [.2166, 5.6, 4.2, -2.245], 256: [0, 5.6, 4.2, -2.245], 257: [0, 5.6, 4.2, -2.5275], 258: [-.17055, 4.6, 3.6, -1.945] };
  const [cx, W, D, back] = configs[type];
  requireCheck(sourcePart([cx, 2.70, back + D * .24], [W + .18, .16, D * .48]), `${row.short}: original roof strip changed`);
  requireCheck(sourcePart([cx, .06, back + D / 2], [W, .12, D]), `${row.short}: original room slab changed`);
  requireCheck(made.bake.strength === .15, `${row.short}: bake strength mismatch`);
  if (type === 255) {
    requireCheck(sourcePart([-1.8666, .19375, .0125], [2.48, .3875, 2.015]), 'Sterilizer platform changed');
    for (const x of [-2.9516, -.7816]) requireCheck(sourcePart([x, 1.27875, -.53], [.1085, 2.5575, .93]), 'Sterilizer post thickness changed');
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) requireCheck(sourcePart([-1.8666 + (c - 1) * .6076, .62 + r * .93, -.53], [.5425, .527, .651]), 'Sterile carton missing');
  }
  if (type === 256) for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) requireCheck(sourcePart([-1.55 + c * .775, .6975 + r * .62, -.096], [.651, .465, .5425]), 'Dispensing drawer missing');
  if (type === 257) {
    for (const x of [-1.55, 0, 1.55]) {
      requireCheck(sourcePart([x, .93, .7065], [1.3175, 1.55, 1.24]), 'Laundry machine missing');
      requireCheck(sourcePart([x, 1.0075, 1.373], [.837, .837, .0775]), 'Laundry porthole changed');
    }
    for (let i = 0; i < 7; i++) requireCheck(sourcePart([-1.333 + i * .4443333333, 1.23225, 2.2565], [.155, .0465, .93]), 'Laundry roller missing');
  }
  if (type === 258) {
    requireCheck(sourcePart([-1.88175, .6975, -.01], [1.1625, .279, 2.2475]), 'Hospice bed changed');
    requireCheck(sourcePart([.23555, 1.054, .269], [.124, 1.86, 1.86]), 'Hospice privacy partition changed');
    requireCheck(sourcePart([1.39805, .062, .269], [2.325, .124, 1.86]), 'Hospice workstation wing changed');
  }
  console.log(`${row.short}: ${KB.toFixed(2)} KB; ${points} points; ${json.textures.length} shared textures (${textureSizes.join(', ')})`);
  console.log(sizeCheck(row).line);
}
console.log('PASS: exact centered bounds, y=0, budgets, byte-identical textures, original glass, roof strips, equipment dimensions, and manifests.');
