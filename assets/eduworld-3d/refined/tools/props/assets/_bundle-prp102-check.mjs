// Audit the actual emitted GLBs, including decal coordinates that the runner's sizeCheck ignores.
// Usage: node props/assets/_bundle-prp102-check.mjs <list.tsv> [scratch-report.json]
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(process.argv[2], 'utf8').trim().split('\n').map((l) => {
  const [id, short, path, name, w, d, h] = l.split('\t');
  return { id, short, file: basename(path), name, w: +w, d: +d, h: +h };
});
const results = [];
for (const row of rows) {
  const b = readFileSync(refined + row.file);
  assert.equal(b.readUInt32LE(0), 0x46546c67, row.short + ': GLB header');
  assert.equal(b.readUInt32LE(8), b.length, row.short + ': GLB length');
  const length = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + length).toString());
  const bin = 28 + length;
  const primitivePositions = j.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION));
  assert.equal(new Set(primitivePositions).size, primitivePositions.length);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let points = 0, triangles = 0;
  for (const mesh of j.meshes) for (const p of mesh.primitives) {
    const a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView];
    assert.equal(a.componentType, 5126);
    points += a.count;
    triangles += j.accessors[p.indices].count / 3;
    for (let n = 0; n < a.count; n++) for (let k = 0; k < 3; k++) {
      const f = b.readFloatLE(bin + (v.byteOffset || 0) + (a.byteOffset || 0) + n * (v.byteStride || 12) + k * 4);
      assert.ok(Number.isFinite(f), row.short + ': finite coordinates');
      min[k] = Math.min(min[k], f); max[k] = Math.max(max[k], f);
    }
    assert.equal(j.accessors[p.attributes.NORMAL].count, a.count);
    assert.equal(j.accessors[p.attributes.TEXCOORD_0].count, a.count);
    assert.equal(j.accessors[p.attributes.COLOR_0].count, a.count);
  }
  const size = { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] };
  for (const dim of ['w', 'd', 'h']) assert.ok(Math.abs(size[dim] - row[dim]) < 0.00001, `${row.short}: ${dim} ${size[dim]} != ${row[dim]}`);
  assert.ok(Math.abs(min[1]) < 0.00001, row.short + ': on the floor');
  assert.ok(Math.abs(min[0] + max[0]) < 0.00001 && Math.abs(min[2] + max[2]) < 0.00001, row.short + ': centered footprint');
  assert.ok(b.length <= 700 * 1024, row.short + ': 700 KB budget');
  assert.ok(j.textures.length <= 8, row.short + ': eight-texture budget');
  for (const img of j.images) {
    const v = j.bufferViews[img.bufferView];
    const m = await sharp(b.subarray(bin + v.byteOffset, bin + v.byteOffset + v.byteLength)).metadata();
    assert.ok(m.width <= 512 && m.height <= 512, row.short + ': 512px texture budget');
  }
  assert.ok(j.materials.every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE'), row.short + ': opaque materials');
  assert.equal(j.asset.extras.refines, row.id);
  const manifest = JSON.parse(readFileSync(refined + 'manifest/asset-' + row.short + '.json'));
  assert.equal(manifest[row.id].file, row.file);
  const sizeLine = `${size.w.toFixed(3)} x ${size.d.toFixed(3)} x ${size.h.toFixed(3)} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(3)}`;
  const result = { ...row, points, triangles, kb: +(b.length / 1024).toFixed(1), textures: j.textures.length, min, max, size, sizeLine };
  results.push(result);
  console.log(`${row.short}: ${points} POSITION points; ${result.kb} KB; ${result.textures} textures; ${sizeLine}`);
}
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(results, null, 2) + '\n');
