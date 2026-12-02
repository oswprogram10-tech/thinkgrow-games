// Bundle-local final audit: hard budgets, catalog envelope, original color and
// lesson-vertex preservation, plus actual image counts and shared image bytes.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readGlb, sourceGroups, SHORTS, bounds, components } from './_bundle-prp327-source.mjs';

const heights = { '003': .8786, '001': .8638, '002': .7886 };
let sharedImages;
const near = (a, b, eps = 3e-6) => Math.abs(a - b) <= eps;
const key = p => p.map(v => Math.round(v * 1e5)).join(',');
for (const short of SHORTS) {
  const file = new URL(`../../../ew3d-${short}-v1.glb`, import.meta.url);
  const model = readGlb(file), original = sourceGroups(short);
  const { json, bytes, accessor } = model;
  const primitives = json.meshes.flatMap(m => m.primitives);
  const points = primitives.reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0);
  const textures = json.textures?.length || 0;
  assert(points <= 6000, `${short}: ${points} points`);
  assert(bytes.length <= 300000, `${short}: ${bytes.length} bytes (strict decimal 300 KB)`);
  assert(textures <= 6 && (json.images?.length || 0) <= 6, `${short}: texture budget`);
  const extent = bounds(primitives.flatMap(p => accessor(p.attributes.POSITION)));
  const expected = [1.2, heights[short.slice(-3)], .57];
  assert(extent.size.every((v, k) => near(v, expected[k], 2e-7)), `${short}: catalog envelope`);
  assert(near(extent.min[1], 0, 1e-8) && near(extent.center[0], 0, 1e-8) && near(extent.center[2], 0, 1e-8), `${short}: grounded/centered`);

  // Main materials are indexed exactly like their own original color groups.
  for (const [i, group] of original.groups.entries()) {
    const m = original.json.materials[group.material].pbrMetallicRoughness.metallicFactor;
    const expectedColor = group.color.map((v, k) => k < 3 && m > .3 ? v * (1 - m) : v);
    const refinedColor = json.materials[i].pbrMetallicRoughness.baseColorFactor;
    assert(expectedColor.every((v, k) => near(v, refinedColor[k], 1e-10)), `${short}: material ${i} changed hue`);
  }
  const lessonGroups = short.endsWith('002') ? [4, 5] : [4, 5, 6];
  for (const i of lessonGroups) {
    const prim = primitives.find(p => p.material === i);
    assert(prim, `${short}: missing lesson material ${i}`);
    const refined = accessor(prim.attributes.POSITION);
    const source = original.groups[i].positions;
    const set = new Set(refined.map(key));
    // Quantization boundaries occasionally split a nearest match: check the
    // actual coordinates only in those rare boundary cases.
    for (const p of source) assert(set.has(key(p)) || refined.some(q => q.every((v, k) => near(v, p[k]))), `${short}: moved lesson vertex ${i} ${p}`);
  }
  if (short.endsWith('001')) {
    const p = primitives.find(p => p.material === 1);
    const group = { positions: accessor(p.attributes.POSITION), indices: accessor(p.indices).flat() };
    const bars = components(group).filter(c => c.size[0] < .02 && c.size[2] > .3);
    assert.equal(bars.length, 19, 'Transverse station must have exactly 19 bars');
    const sourceBars = components(original.groups[1]).filter(c => c.size[0] < .02 && c.size[2] > .3);
    for (const bar of sourceBars) {
      const match = bars.find(c => c.center.every((v, k) => near(v, bar.center[k])));
      assert(match && match.size.every((v, k) => near(v, bar.size[k])), 'Changed a transverse bar position or thickness');
    }
  }
  const binaryStart = 20 + bytes.readUInt32LE(12) + 8;
  const imageHashes = (json.images || []).map(image => {
    const v = json.bufferViews[image.bufferView], b = bytes.subarray(binaryStart + (v.byteOffset || 0), binaryStart + (v.byteOffset || 0) + v.byteLength);
    return createHash('sha256').update(b).digest('hex');
  });
  if (sharedImages) assert.deepEqual(imageHashes, sharedImages, 'Bundle textures must be reused');
  else sharedImages = imageHashes;
  console.log(JSON.stringify({ short, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points, textures, size: `${extent.size[0].toFixed(6)} x ${extent.size[2].toFixed(6)} x ${extent.size[1].toFixed(6)}`, floor: extent.min[1], lessonVertices: 'preserved', colors: 'own-source exact (metal compensation only)' }));
}
