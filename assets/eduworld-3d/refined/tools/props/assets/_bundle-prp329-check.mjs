import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import { bounds, components, readGlb, readOriginal } from './_bundle-prp329-source.mjs';

const LIST = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp329/list.tsv';
const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const rows = readFileSync(LIST, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const materialKey = (color, alpha) => JSON.stringify([color.map((v) => +v.toFixed(5)), alpha ?? 'OPAQUE']);
const triangleKey = (positions, indices) => indices.map((i) => positions.slice(i * 3, i * 3 + 3).map((v) => v.toFixed(5)).join(',')).sort().join('|');
const textureHashes = [];
for (const row of rows) {
  const original = readOriginal(row.short), refined = readGlb(`${REFINED}/${basename(row.path)}`);
  const all = bounds(refined.instances.flatMap((p) => p.positions));
  const points = refined.json.meshes.flatMap((mesh) => mesh.primitives).reduce((sum, p) => sum + refined.json.accessors[p.attributes.POSITION].count, 0);
  const textures = refined.json.textures?.length ?? 0;
  assert(points <= 6000, `${row.short}: point budget exceeded`);
  assert(refined.bytes <= 300000, `${row.short}: 300 KB budget exceeded`);
  assert(textures <= 6, `${row.short}: texture budget exceeded`);
  for (const [axis, target] of [[0, row.w], [1, row.h], [2, row.d]]) assert(Math.abs(all.max[axis] - all.min[axis] - target) < 1e-6, `${row.short}: size mismatch`);
  assert(Math.abs(all.min[1]) < 1e-7, `${row.short}: not on floor`);
  assert(Math.abs(all.max[0] + all.min[0]) < 1e-7 && Math.abs(all.max[2] + all.min[2]) < 1e-7, `${row.short}: not centred`);
  const originalBounds = bounds(original.instances.flatMap((p) => p.positions));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (originalBounds.max[k] - originalBounds.min[k]));
  const origin = [(originalBounds.min[0] + originalBounds.max[0]) / 2, originalBounds.min[1], (originalBounds.min[2] + originalBounds.max[2]) / 2];

  const refinedTriangles = new Map();
  for (const part of refined.instances) {
    const material = refined.json.materials[part.material];
    const key = materialKey(material.pbrMetallicRoughness.baseColorFactor, material.alphaMode);
    if (!refinedTriangles.has(key)) refinedTriangles.set(key, new Set());
    const triangles = refinedTriangles.get(key);
    for (let i = 0; i < part.indices.length; i += 3) triangles.add(triangleKey(part.positions, part.indices.slice(i, i + 3)));
  }
  let lessonTriangles = 0, glassTriangles = 0;
  for (const instance of original.instances) for (const part of components(instance)) {
    const material = original.json.materials[part.material], pbr = material.pbrMetallicRoughness;
    const factor = pbr.baseColorFactor ?? [1, 1, 1, 1], vertex = part.colors.slice(0, part.colorSize);
    const correction = pbr.metallicFactor > 0.3 ? 1 - pbr.metallicFactor : 1;
    const color = [0, 1, 2].map((k) => vertex[k] * factor[k] * correction);
    color.push((vertex[3] ?? 1) * factor[3]);
    const key = materialKey(color, material.alphaMode);
    assert(refinedTriangles.has(key), `${row.short}: missing original part colour ${key}`);
    if (part.material < 2) continue;
    const expected = part.positions.map((v, i) => (v - origin[i % 3]) * scale[i % 3]);
    for (let i = 0; i < part.indices.length; i += 3) {
      assert(refinedTriangles.get(key).has(triangleKey(expected, part.indices.slice(i, i + 3))), `${row.short}: altered or missing source lesson triangle, material ${part.material}, triangle ${i / 3}`);
      lessonTriangles++;
      if (material.alphaMode === 'BLEND') glassTriangles++;
    }
  }
  const hashes = refined.json.images.map((image) => {
    const view = refined.json.bufferViews[image.bufferView];
    return createHash('sha256').update(refined.bin.subarray(view.byteOffset, view.byteOffset + view.byteLength)).digest('hex');
  });
  textureHashes.push(hashes);
  console.log(JSON.stringify({
    short: row.short, bytes: refined.bytes, KB: +(refined.bytes / 1024).toFixed(2), points, textures,
    size: `${(all.max[0] - all.min[0]).toFixed(6)} x ${(all.max[2] - all.min[2]).toFixed(6)} x ${(all.max[1] - all.min[1]).toFixed(6)}`,
    floor: all.min[1], originalColours: 'PASS', sourceLessonTriangles: lessonTriangles,
    solidGlassTriangles: glassTriangles, glassAlpha: refined.json.materials.filter((m) => m.alphaMode === 'BLEND').map((m) => m.pbrMetallicRoughness.baseColorFactor[3]),
  }));
}
assert(textureHashes.every((hashes) => JSON.stringify(hashes) === JSON.stringify(textureHashes[0])), 'Bundle textures must be identical and shared');
console.log('PASS: all budgets, catalog dimensions, centred floor placement, own-source colours, exact lesson triangles, and shared textures.');
