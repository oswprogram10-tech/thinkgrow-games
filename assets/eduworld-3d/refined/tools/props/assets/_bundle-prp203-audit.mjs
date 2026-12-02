// Independent checks against the actual written GLBs. This script is read-only.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp203/';
const ORIGINAL = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const widths = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };

function open(file) {
  const bytes = readFileSync(file);
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
  assert.equal(bytes.readUInt32LE(8), bytes.length);
  const length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.toString('utf8', 20, 20 + length));
  const bin = bytes.subarray(28 + length);
  const accessor = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: components[a.type] }, (_, k) => {
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || widths[a.componentType] * components[a.type]) + k * widths[a.componentType];
      let value;
      if (a.componentType === 5126) value = bin.readFloatLE(offset);
      else if (a.componentType === 5125) value = bin.readUInt32LE(offset);
      else if (a.componentType === 5123) value = bin.readUInt16LE(offset);
      else if (a.componentType === 5122) value = bin.readInt16LE(offset);
      else if (a.componentType === 5121) value = bin.readUInt8(offset);
      else if (a.componentType === 5120) value = bin.readInt8(offset);
      else throw Error(`unsupported type ${a.componentType}`);
      if (a.normalized) value /= 2 ** (widths[a.componentType] * 8) - 1;
      return value;
    }));
  };
  return { bytes, json, bin, accessor };
}

const key = color => color.slice(0, 3).map(v => Math.round(v * 255)).join('/');
const rows = readFileSync(`${RUN}list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
let sharedHashes;
for (const row of rows) {
  const original = open(`${ORIGINAL}${row.short}.glb`);
  const refined = open(`${REFINED}${basename(row.path)}`);
  const { json, accessor } = refined;
  const primitives = json.meshes.flatMap(mesh => mesh.primitives);
  const positionAccessors = new Set(primitives.map(p => p.attributes.POSITION));
  const points = [...positionAccessors].reduce((sum, index) => sum + json.accessors[index].count, 0);
  assert.equal(points, primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0), 'unexpected shared POSITION accessor');
  assert(points <= 6000, `${row.short}: exceeds 6000 points`);
  assert(refined.bytes.length <= 300000, `${row.short}: exceeds 300000 bytes`);
  assert((json.textures?.length || 0) <= 6, `${row.short}: exceeds six textures`);

  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const primitive of primitives) {
    const p = accessor(primitive.attributes.POSITION), n = accessor(primitive.attributes.NORMAL);
    assert.equal(p.length, n.length);
    assert.equal(p.length, json.accessors[primitive.attributes.TEXCOORD_0].count);
    assert.equal(p.length, json.accessors[primitive.attributes.COLOR_0].count);
    for (const point of p) point.forEach((v, k) => {
      assert(Number.isFinite(v), 'nonfinite POSITION');
      lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v);
    });
    const indices = accessor(primitive.indices).flat();
    assert(indices.every(i => i >= 0 && i < p.length), 'index out of bounds');
    for (const normal of n) assert(Math.abs(Math.hypot(...normal) - 1) < 0.001, 'non-unit normal');
  }
  const actual = [hi[0] - lo[0], hi[2] - lo[2], hi[1] - lo[1]];
  const expected = [row.w, row.d, row.h];
  actual.forEach((v, k) => assert(Math.abs(v - expected[k]) < 0.000001, `${row.short}: catalog dimension mismatch`));
  assert(Math.abs(lo[1]) < 1e-7, 'not on floor');
  assert(Math.abs(lo[0] + hi[0]) < 1e-7 && Math.abs(lo[2] + hi[2]) < 1e-7, 'not centered');

  // A source color must still be present exactly as a refined material factor.
  // Texture multipliers add neutral weave/grain without swapping source hues.
  const sourcePalette = new Set();
  for (const primitive of original.json.meshes.flatMap(mesh => mesh.primitives)) {
    const factor = original.json.materials[primitive.material].pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    for (const color of original.accessor(primitive.attributes.COLOR_0)) sourcePalette.add(key(color.map((v, k) => v * factor[k])));
  }
  const outputPalette = new Set(json.materials.filter(m => m.name?.startsWith('source color ')).map(m => key(m.pbrMetallicRoughness.baseColorFactor)));
  for (const color of sourcePalette) assert(outputPalette.has(color), `${row.short}: missing original color ${color}`);
  for (const color of outputPalette) assert(sourcePalette.has(color), `${row.short}: foreign source color ${color}`);
  for (const material of json.materials) assert(!material.alphaMode || material.alphaMode === 'OPAQUE', 'transparent material');

  const textureHashes = [], dimensions = [];
  for (const image of json.images || []) {
    const view = json.bufferViews[image.bufferView];
    const data = refined.bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    textureHashes.push(createHash('sha256').update(data).digest('hex'));
    const metadata = await sharp(data).metadata();
    assert(metadata.width <= 512 && metadata.height <= 512, 'texture larger than 512 px');
    const stats = await sharp(data).stats();
    assert(stats.isOpaque, 'texture contains transparent pixels');
    dimensions.push(`${metadata.width}x${metadata.height}`);
  }
  if (sharedHashes) assert.deepEqual(textureHashes, sharedHashes, 'bundle textures are not reused');
  else sharedHashes = textureHashes;
  const manifest = JSON.parse(readFileSync(`${REFINED}manifest/asset-${row.short}.json`, 'utf8'));
  assert.equal(manifest[row.id].file, basename(row.path));
  console.log(JSON.stringify({ short: row.short, bytes: refined.bytes.length, KB: +(refined.bytes.length / 1024).toFixed(1), points, textures: textureHashes.length, textureDimensions: dimensions, size: actual.map(v => +v.toFixed(4)).join(' x '), floor: lo[1], centered: true, originalColors: sourcePalette.size, colorsPreserved: true }));
}
console.log('PASS: all six GLBs satisfy size, centering, floor, source palettes, shared opaque textures, and all three hard budgets.');
