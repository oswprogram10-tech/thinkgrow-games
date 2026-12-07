import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import make from './_bundle-prp314.mjs';
import { readOriginal } from './_bundle-prp314-source.mjs';
import { allParts, reset, sizeCheck } from '../../kit.mjs';

const output = new URL('../../../', import.meta.url);
const triangleKey = (positions, indices, i) => indices.slice(i, i + 3).map((v) => positions.slice(v * 3, v * 3 + 3).map((n) => Math.round(n * 1e6)).join(',')).sort().join('|');

function readGlb(file) {
  const bytes = readFileSync(file), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length));
  const binary = bytes.subarray(28 + length);
  const accessor = (id) => {
    const a = json.accessors[id], v = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count * width }, (_, i) => binary[read]((v.byteOffset || 0) + (a.byteOffset || 0) + Math.floor(i / width) * (v.byteStride || width * size) + (i % width) * size));
  };
  return { bytes, json, binary, accessor };
}

let sharedHashes;
for (const [suffix, height] of [['001', 0.535], ['002', 0.895], ['003', 0.585]]) {
  const short = `prop-edu-binarylogic-${suffix}`;
  const row = { short, w: 1.1, d: 0.65, h: height };
  const glb = readGlb(new URL(`ew3d-${short}-v1.glb`, output));
  const primitives = glb.json.meshes.flatMap((m) => m.primitives);
  const pointCount = primitives.reduce((n, p) => n + glb.json.accessors[p.attributes.POSITION].count, 0);
  assert.ok(pointCount <= 6000, `${short}: points ${pointCount}`);
  assert.ok(glb.bytes.length <= 300000, `${short}: bytes ${glb.bytes.length}`);
  assert.ok((glb.json.textures?.length || 0) <= 6, `${short}: textures`);

  const actual = primitives.flatMap((p) => glb.accessor(p.attributes.POSITION));
  const min = [0, 1, 2].map((k) => Math.min(...actual.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...actual.filter((_, i) => i % 3 === k)));
  for (const [k, size] of [[0, row.w], [1, row.h], [2, row.d]]) {
    assert.ok(Math.abs(max[k] - min[k] - size) < 1e-6, `${short}: axis ${k} dimension`);
  }
  assert.ok(Math.abs(min[1]) < 1e-6, `${short}: floor`);
  for (const k of [0, 2]) assert.ok(Math.abs(max[k] + min[k]) < 1e-6, `${short}: centre`);

  const hashes = [];
  for (const image of glb.json.images || []) {
    const view = glb.json.bufferViews[image.bufferView];
    const data = glb.binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    const metadata = await sharp(data).metadata();
    assert.ok(metadata.width <= 512 && metadata.height <= 512, `${short}: texture resolution`);
    hashes.push(createHash('sha256').update(data).digest('hex'));
  }
  if (sharedHashes) assert.deepEqual(hashes, sharedHashes, `${short}: shared textures differ`);
  else sharedHashes = hashes;

  const writtenTriangles = new Set();
  for (const primitive of primitives) {
    const positions = glb.accessor(primitive.attributes.POSITION), indices = glb.accessor(primitive.indices);
    for (let i = 0; i < indices.length; i += 3) writtenTriangles.add(triangleKey(positions, indices, i));
  }
  reset();
  const made = await make(row);
  assert.equal(allParts().reduce((n, p) => n + p.positions.length / 3, 0), pointCount, `${short}: GLB is stale`);
  const { components } = readOriginal(short);
  let preservedLessonParts = 0;
  for (const source of components) {
    const part = allParts().find((p) => p.source === source.id);
    assert.ok(part, `${short}: missing original part ${source.id}`);
    const expected = source.color.map((n, k) => k === 3 ? 1 : n * (source.metallic > 0.3 ? 1 - source.metallic : 1));
    assert.deepEqual(made.materials[part.material].color, expected, `${short}: part ${source.id} colour`);
    const writtenMaterial = glb.json.materials.find((m) => m.name === made.materials[part.material].name);
    assert.deepEqual(writtenMaterial.pbrMetallicRoughness.baseColorFactor, expected, `${short}: written original colour`);
    for (let k = 0; k < 3; k++) {
      const size = part.box.max[k] - part.box.min[k];
      const centre = (part.box.min[k] + part.box.max[k]) / 2;
      assert.ok(Math.abs(size - source.size[k]) <= Math.max(1e-6, source.size[k] * 0.03), `${short}: part ${source.id} thickness`);
      assert.ok(Math.abs(centre - source.center[k]) < 1e-6, `${short}: part ${source.id} placement`);
    }
    const roundedDrum = suffix === '003' && source.sourceMaterial === 2 && source.size[0] > 0.13;
    if ((source.sourceMaterial === 2 || !source.isBox) && !roundedDrum) {
      assert.deepEqual(part.positions, source.positions, `${short}: lesson part ${source.id} positions`);
      assert.deepEqual(part.indices, source.indices, `${short}: lesson part ${source.id} shapes`);
      for (let i = 0; i < source.indices.length; i += 3) {
        assert.ok(writtenTriangles.has(triangleKey(source.positions, source.indices, i)), `${short}: missing written lesson triangle`);
      }
      preservedLessonParts++;
    }
  }
  console.log(`${short}: ${(glb.bytes.length / 1024).toFixed(2)} KB (${glb.bytes.length} bytes), ${pointCount} points, ${hashes.length} shared textures; ${sizeCheck(row).line}; ${preservedLessonParts} lesson/support parts preserved exactly; all original part colours and bounds verified.`);
}
