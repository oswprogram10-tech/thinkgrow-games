// Bundle-local build/verification entrypoint. Only build.mjs writes the six requested outputs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reset, allParts } from '../../kit.mjs';
import { rows, readGlb, measuredSource } from './_bundle-prp197-source.mjs';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = fileURLToPath(new URL('../../../', import.meta.url));
if (process.argv.includes('--build')) {
  for (const row of rows()) {
    const result = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: tools, stdio: 'inherit' });
    if (result.status !== 0) process.exit(result.status ?? 1);
  }
}

let sharedImages;
for (const row of rows()) {
  const glb = readGlb(`${refined}/${basename(row.path)}`), j = glb.json;
  const accessors = new Set(j.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
  const points = [...accessors].reduce((n, i) => n + j.accessors[i].count, 0);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const i of accessors) for (const p of glb.accessor(i)) for (let k = 0; k < 3; k++) {
    assert(Number.isFinite(p[k])); min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]);
  }
  assert(points <= 6000, `${row.short}: ${points} points`);
  assert(glb.bytes <= 300000, `${row.short}: ${glb.bytes} bytes`);
  assert((j.textures?.length ?? 0) <= 6, `${row.short}: texture budget`);
  const target = [row.w, row.h, row.d];
  target.forEach((x, k) => assert(Math.abs(max[k] - min[k] - x) < 0.000001, `${row.short}: dimension ${k}`));
  assert(Math.abs(min[1]) < 0.000001, `${row.short}: ground contact`);
  assert(Math.abs(min[0] + max[0]) < 0.000001 && Math.abs(min[2] + max[2]) < 0.000001, `${row.short}: centering`);
  const hashes = j.images.map(image => {
    const view = j.bufferViews[image.bufferView];
    return createHash('sha256').update(glb.binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength)).digest('hex');
  });
  if (sharedImages) assert.deepEqual(hashes, sharedImages, `${row.short}: textures must be shared`);
  else sharedImages = hashes;

  reset();
  const make = (await import(`./${row.short}.mjs`)).default;
  const made = await make(row), source = measuredSource(row);
  assert.equal(allParts().reduce((n, p) => n + p.positions.length / 3, 0), points);
  assert.deepEqual(j.materials.map(m => m.pbrMetallicRoughness.baseColorFactor),
    made.materials.map(m => m.color || [1, 1, 1, 1]), `${row.short}: saved material colours`);
  assert.deepEqual(j.materials.map(m => m.pbrMetallicRoughness.baseColorTexture?.index ?? null),
    made.materials.map(m => m.texture ?? null), `${row.short}: saved texture assignments`);
  for (const mesh of j.meshes) for (const p of mesh.primitives) {
    for (const color of glb.accessor(p.attributes.COLOR_0)) assert(color[0] === color[1] && color[1] === color[2], `${row.short}: AO must not tint source hues`);
  }
  let maxPartError = 0;
  for (const p of allParts().filter(p => p.sourceIndex !== undefined)) {
    const original = source.parts[p.sourceIndex], material = made.materials[p.material];
    for (let k = 0; k < 3; k++) {
      const coordinates = p.positions.filter((_, i) => i % 3 === k);
      maxPartError = Math.max(maxPartError, Math.abs(Math.min(...coordinates) - original.min[k]), Math.abs(Math.max(...coordinates) - original.max[k]));
      assert(Math.abs(material.color[k] - original.color[k]) < 0.000001, `${row.short}: source part ${p.sourceIndex} colour`);
    }
  }
  assert(maxPartError < 0.00001, `${row.short}: original component bounds`);
  console.log(JSON.stringify({
    short: row.short, KB: +(glb.bytes / 1024).toFixed(1), bytes: glb.bytes, points, textures: j.textures.length,
    size: `${(max[0] - min[0]).toFixed(4)} x ${(max[2] - min[2]).toFixed(4)} x ${(max[1] - min[1]).toFixed(4)}`,
    catalog: `${row.w} x ${row.d} x ${row.h}`, floor: +min[1].toFixed(6),
    measuredSourceParts: source.parts.length, maxPartErrorMeters: +maxPartError.toFixed(9),
    originalColorsRetained: true, texturesShared: true,
  }));
}
