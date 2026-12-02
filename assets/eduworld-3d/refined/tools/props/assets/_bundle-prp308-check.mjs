// Bundle-specific deliverable audit. Run after the three sequential builds.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { readGlb, original, bounds } from './_bundle-prp308-source.mjs';

const rows = [
  { short: 'prop-edu-rockminerals-001', w: 1.1, d: .6082, h: 1.2682 },
  { short: 'prop-edu-rockminerals-002', w: 1.05, d: .65, h: .465 },
  { short: 'prop-edu-rockminerals-003', w: .7647, d: .65, h: .4932 },
];
let shared = null;
for (const row of rows) {
  const file = fileURLToPath(new URL('../../../ew3d-' + row.short + '-v1.glb', import.meta.url));
  const { json, binary, bytes, accessor } = readGlb(file);
  const primitives = json.meshes.flatMap((m) => m.primitives);
  const positions = primitives.flatMap((p) => accessor(p.attributes.POSITION));
  const pointCount = primitives.reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0);
  const b = bounds(positions), textures = json.textures?.length || 0;
  assert(bytes.length <= 300000, row.short + ': exceeds 300 KB');
  assert(pointCount <= 6000, row.short + ': exceeds 6000 points');
  assert(textures <= 6, row.short + ': exceeds 6 textures');
  for (const [k, size] of [row.w, row.h, row.d].entries()) assert(Math.abs(b.size[k] - size) < 2e-6, row.short + ': catalog dimension differs');
  assert(Math.abs(b.min[1]) < 1e-7, 'Floor differs from zero');
  assert(Math.abs(b.center[0]) < 1e-7 && Math.abs(b.center[2]) < 1e-7, 'Model is not centred');
  const hashes = json.images.map((image) => {
    const v = json.bufferViews[image.bufferView], data = binary.subarray(v.byteOffset, v.byteOffset + v.byteLength);
    return createHash('sha256').update(data).digest('hex');
  });
  if (shared) assert.deepEqual(hashes, shared, 'Bundle textures must be shared'); else shared = hashes;
  const source = original(row), scientific = source.parts.filter((p) => p.primitive === 2 || (p.primitive === 1 && p.rgb[0] > .5));
  let maxError = 0;
  for (const p of scientific) for (const v of p.positions) {
    const nearest = Math.min(...positions.map((q) => Math.hypot(...q.map((x, k) => x - v[k]))));
    maxError = Math.max(maxError, nearest);
  }
  assert(maxError < .0008, row.short + ': scientific specimen geometry changed');
  // Check each original face colour, including the metallic conversion, appears
  // on the refined scientific geometry at the corresponding original location.
  for (const p of scientific) for (const tri of p.triangles) {
    const v = p.positions[tri[0]], c = p.colors[tri[0]], pbr = p.definition.pbrMetallicRoughness;
    const metal = pbr.metallicFactor > .3 ? 1 - pbr.metallicFactor : 1;
    const expected = c.slice(0, 3).map((x, k) => x * pbr.baseColorFactor[k] * metal);
    assert(primitives.some((out) => {
      const color = json.materials[out.material].pbrMetallicRoughness.baseColorFactor;
      return expected.every((x, k) => Math.abs(x - color[k]) < 1e-6) && accessor(out.attributes.POSITION).some((q) => Math.hypot(...q.map((x, k) => x - v[k])) < .0008);
    }), row.short + ': original scientific face colour moved or changed');
  }
  console.log(`${row.short}: ${(bytes.length / 1024).toFixed(1)} KB (${bytes.length} bytes), ${pointCount} points, ${textures} shared textures; ${b.size[0].toFixed(4)} x ${b.size[2].toFixed(4)} x ${b.size[1].toFixed(4)}, floor ${b.min[1].toFixed(4)}, specimen error ${(maxError * 1000).toFixed(3)} mm`);
}
