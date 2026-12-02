// Bundle-local audit. No files are written. Run after the six serial builds.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import make from './_bundle-prp214.mjs';
import { loadSource, bounds } from './_bundle-prp214-source.mjs';
import { allParts, reset } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const out = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const neutral = PALETTE.white.map(v => linear(v / 255));
const rows = readFileSync(root + '/oc/runs/prp214/list.tsv', 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t'); return { id, short, path, name, w: +w, d: +d, h: +h };
});
const shared = [];
for (const row of rows) {
  const file = readFileSync(resolve(out, basename(row.path))), jsonSize = file.readUInt32LE(12);
  const gltf = JSON.parse(file.subarray(20, 20 + jsonSize)), bin = 28 + jsonSize;
  const counts = gltf.meshes.flatMap(m => m.primitives).map(p => gltf.accessors[p.attributes.POSITION].count);
  const points = counts.reduce((a, b) => a + b, 0), textures = gltf.textures?.length || 0;
  assert(points <= 6000, `${row.short}: points`); assert(file.length <= 300000, `${row.short}: bytes`); assert(textures <= 6, `${row.short}: textures`);
  const positions = gltf.meshes.flatMap(m => m.primitives).flatMap(p => {
    const a = gltf.accessors[p.attributes.POSITION], v = gltf.bufferViews[a.bufferView], offset = bin + (v.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count * 3 }, (_, i) => file.readFloatLE(offset + i * 4));
  });
  const b = bounds(positions), dimensions = [b.size[0], b.size[2], b.size[1]], expected = [row.w, row.d, row.h];
  dimensions.forEach((v, i) => assert(Math.abs(v - expected[i]) < 0.000001, `${row.short}: dimension ${i}`));
  assert(Math.abs(b.min[1]) < 0.000001); assert(Math.abs(b.centre[0]) < 0.000001); assert(Math.abs(b.centre[2]) < 0.000001);
  const hashes = [];
  for (const image of gltf.images || []) {
    const view = gltf.bufferViews[image.bufferView], data = file.subarray(bin + view.byteOffset, bin + view.byteOffset + view.byteLength), meta = await sharp(data).metadata();
    assert(meta.width <= 512 && meta.height <= 512); hashes.push(createHash('sha256').update(data).digest('hex'));
  }
  shared.push(hashes);
  // Read the build-time sourcePart associations to check the source anatomy and
  // vertex-colour-to-material transfer, including the figure's own hair/skin.
  reset(); const result = await make(row), original = loadSource(row.short, row);
  let maximumBodySizeError = 0, maximumBodyCentreError = 0, colourError = 0;
  for (const p of allParts().filter(p => p.sourcePart)) {
    const source = original.get(p.sourcePart), mat = result.materials[p.material], actual = bounds(p.positions);
    const reconstructed = mat.color.slice(0, 3).map((v, k) => v * (mat.texture === undefined || mat.texture === 3 ? 1 : neutral[k]));
    colourError = Math.max(colourError, ...reconstructed.map((v, k) => Math.abs(v - source.color[k])));
    if (source.primitive === 0 && source.indices.length > 36) {
      maximumBodySizeError = Math.max(maximumBodySizeError, ...actual.size.map((v, k) => Math.abs(v / source.size[k] - 1)));
      maximumBodyCentreError = Math.max(maximumBodyCentreError, ...actual.centre.map((v, k) => Math.abs(v - source.centre[k])));
    }
  }
  assert(maximumBodySizeError < 0.03, `${row.short}: anatomy drift`); assert(maximumBodyCentreError < 0.003, `${row.short}: body centre drift`);
  assert(colourError < 0.00001, `${row.short}: original source colour drift`);
  console.log(JSON.stringify({ short: row.short, bytes: file.length, KB: +(file.length / 1024).toFixed(1), points, textures,
    size: `${dimensions.map(v => v.toFixed(4)).join(' x ')}; floor ${b.min[1].toFixed(4)}; centred`,
    bodySizeErrorPercent: +(maximumBodySizeError * 100).toFixed(4), bodyCentreErrorMm: +(maximumBodyCentreError * 1000).toFixed(4), sourceColourError: colourError }));
}
assert(shared.every(hashes => JSON.stringify(hashes) === JSON.stringify(shared[0])), 'All four texture images must be identical across this bundle');
console.log('PASS: six exact catalog bounds; original anatomy/colours; <=6000 points, <=300000 bytes, <=6 textures; four identical shared maps.');
