// Read-only audit of all three finished GLBs and the lesson geometry they preserve.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { bounds, readGlb, readOriginal } from './_bundle-prp318-source.mjs';

const outputRoot = fileURLToPath(new URL('../../../', import.meta.url));
const list = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp318/list.tsv';
const rows = readFileSync(list, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
let sharedHashes;
for (const row of rows) {
  const file = `${outputRoot}/${row.path.split('/').at(-1)}`, { json, accessor, bytes } = readGlb(file);
  const positions = new Set(json.meshes.flatMap((mesh) => mesh.primitives.map((p) => p.attributes.POSITION)));
  const points = [...positions].reduce((n, a) => n + json.accessors[a].count, 0);
  const allPositions = [...positions].flatMap((a) => accessor(a).values), bb = bounds(allPositions);
  assert(points <= 6000, `${row.short}: ${points} points`);
  assert(bytes <= 300000, `${row.short}: ${bytes} bytes`);
  assert((json.textures?.length || 0) <= 6 && (json.images?.length || 0) <= 6, 'Texture budget');
  [row.w, row.h, row.d].forEach((v, k) => assert(Math.abs(bb.s[k] - v) < 2e-6, `Catalog axis ${k}`));
  assert(Math.abs(bb.min[1]) < 1e-7 && Math.abs(bb.c[0]) < 1e-7 && Math.abs(bb.c[2]) < 1e-7, 'Centred on floor');
  const primitives = json.meshes.flatMap((mesh) => mesh.primitives);
  for (const p of primitives) {
    const n = json.accessors[p.attributes.POSITION].count;
    for (const index of accessor(p.indices).values) assert(Number.isInteger(index) && index >= 0 && index < n, 'Valid indices');
    for (const key of ['POSITION', 'NORMAL', 'TEXCOORD_0']) assert(accessor(p.attributes[key]).values.every(Number.isFinite), key);
  }
  const original = readOriginal(row.short), [painted, metal, lesson] = original.groups;
  const hasColor = (name, expected) => {
    const found = json.materials.find((m) => m.name === name);
    assert(found, name);
    expected.forEach((v, k) => assert(Math.abs(found.pbrMetallicRoughness.baseColorFactor[k] - v) < 1e-7, `${name}: colour ${k}`));
  };
  hasColor('Original variant enamel', painted[4].color);
  hasColor('Original warm ivory learning surface', painted[5].color);
  hasColor('Original navy steel, metallic compensation', metal[0].color.map((v) => v * (1 - metal[0].metallic)));
  if (row.short.endsWith('003')) hasColor('Original ivory motor housing', painted[7].color);
  const sourceBox = bounds(original.groups.flat().flatMap((part) => part.positions));
  const fit = [row.w / sourceBox.s[0], row.h / sourceBox.s[1], row.d / sourceBox.s[2]];
  const bulb = (p) => p.color[0] > 0.95 && p.color[1] > 0.85;
  const knob = (p) => p.s[0] < painted[4].s[0] * 0.05 && p.s[1] > painted[4].s[0] * 0.04 && p.color[0] > 0.7 && p.color[1] < 0.3;
  let copied = 0;
  for (const part of lesson.filter((p) => !bulb(p) && !knob(p))) {
    const expectedColor = part.color.map((v) => v * (part.metallic > 0.3 ? 1 - part.metallic : 1));
    const candidates = primitives.filter((p) => json.materials[p.material].pbrMetallicRoughness.baseColorFactor.slice(0, 3)
      .every((v, k) => Math.abs(v - expectedColor[k]) < 1e-7)).flatMap((p) => {
      const values = accessor(p.attributes.POSITION).values, out = [];
      for (let i = 0; i < values.length; i += 3) out.push(values.slice(i, i + 3));
      return out;
    });
    for (let i = 0; i < part.positions.length; i += 3) {
      const expected = part.positions.slice(i, i + 3).map((v, k) => (v - (k === 1 ? sourceBox.min[1] : sourceBox.c[k])) * fit[k]);
      assert(candidates.some((p) => p.every((v, k) => Math.abs(v - expected[k]) < 2e-6)), 'Original lesson vertex is missing');
      copied++;
    }
  }
  const buffer = readFileSync(file), binary = buffer.subarray(28 + buffer.readUInt32LE(12));
  const hashes = [];
  for (const image of json.images) {
    const view = json.bufferViews[image.bufferView], imageData = binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    const metadata = await sharp(imageData).metadata();
    assert(metadata.width <= 512 && metadata.height <= 512, 'Texture resolution');
    hashes.push(createHash('sha256').update(imageData).digest('hex'));
  }
  if (sharedHashes) assert.deepEqual(hashes, sharedHashes, 'Textures reused across the bundle'); else sharedHashes = hashes;
  const f = (v) => v.toFixed(3);
  console.log(`${row.short}: ${(bytes / 1024).toFixed(2)} KB (${bytes} bytes), ${points} points, ${json.textures.length} shared textures`);
  console.log(`  ${f(bb.s[0])} x ${f(bb.s[2])} x ${f(bb.s[1])} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${f(bb.min[1])}; ${copied} original lesson vertices retained`);
}
