// Read-only final audit for this bundle. Run from tools with:
// node props/assets/_bundle-prp247-check.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { assetRow } from '../../build.mjs';
import { reset, allParts, sizeCheck, bakeOcclusion, writeGlb } from '../../kit.mjs';
import make from './_bundle-prp247.mjs';
import { readOriginal, bounds } from './_bundle-prp247-source.mjs';
import { grainBase } from './_bundle-prp247-texture.mjs';

const shorts = ['donkey', 'pig', 'llama', 'horse', 'cattle', 'alpaca'].map((name) => `a160-${name}-001-v1`);
const textureHashes = new Set();
for (const short of shorts) {
  const row = assetRow(`model:ew3d-${short}`), source = readOriginal(short);
  const file = new URL(`../../../ew3d-${short}.glb`, import.meta.url), bytes = readFileSync(file);
  const jsonLength = bytes.readUInt32LE(12), glb = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const bin = bytes.subarray(28 + jsonLength), positions = [];
  let points = 0;
  const positionIds = new Set();
  for (const mesh of glb.meshes) for (const primitive of mesh.primitives) {
    const id = primitive.attributes.POSITION, accessor = glb.accessors[id], view = glb.bufferViews[accessor.bufferView];
    if (!positionIds.has(id)) { points += accessor.count; positionIds.add(id); }
    const start = (view.byteOffset || 0) + (accessor.byteOffset || 0), stride = view.byteStride || 12;
    for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
      const value = bin.readFloatLE(start + i * stride + k * 4);
      assert(Number.isFinite(value), `${short}: nonfinite position`);
      positions.push(value);
    }
  }
  const box = bounds(positions), target = [row.w, row.h, row.d];
  assert(points <= 6000, `${short}: ${points} points`);
  assert(bytes.length <= 300000, `${short}: ${bytes.length} bytes`);
  assert((glb.textures?.length || 0) <= 6, `${short}: too many textures`);
  for (let k = 0; k < 3; k++) assert(Math.abs(box.size[k] - target[k]) < 0.000002, `${short}: size axis ${k}`);
  assert(Math.abs(box.min[1]) < 0.000001, `${short}: floor`);
  assert(Math.abs(box.center[0]) < 0.000001 && Math.abs(box.center[2]) < 0.000001, `${short}: centering`);
  for (const image of glb.images || []) {
    const view = glb.bufferViews[image.bufferView], data = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const metadata = await sharp(data).metadata();
    assert(metadata.width <= 512 && metadata.height <= 512, `${short}: texture resolution`);
    textureHashes.add(createHash('sha256').update(data).digest('hex'));
  }

  reset();
  const result = await make(row), scale = target.map((value, k) => value / source.box.size[k]);
  let worstPartSize = 0, worstPartCenter = 0;
  for (const component of source.components) {
    const group = allParts().filter((part) => part.sourceIndex === component.index);
    assert(group.length, `${short}: missing source part ${component.index}`);
    const actual = bounds(group.flatMap((part) => part.positions));
    for (let k = 0; k < 3; k++) {
      const expectedSize = component.box.size[k] * scale[k];
      const expectedCenter = (component.box.center[k] - (k === 1 ? source.box.min[k] : source.box.center[k])) * scale[k];
      const sizeError = Math.abs(actual.size[k] / expectedSize - 1);
      const centerError = Math.abs(actual.center[k] - expectedCenter);
      worstPartSize = Math.max(worstPartSize, sizeError);
      worstPartCenter = Math.max(worstPartCenter, centerError);
      assert(sizeError <= 0.030001, `${short}: part ${component.index} changed size`);
      assert(centerError <= Math.max(0.002, expectedSize * 0.03), `${short}: part ${component.index} shifted`);
    }
    // Every measured anatomy component must overlap at least one other source
    // component in space. Render inspection additionally checks curved joins.
    const overlaps = source.components.some((other) => {
      if (other.index === component.index) return false;
      const group = allParts().filter((part) => part.sourceIndex === other.index);
      const b = bounds(group.flatMap((part) => part.positions));
      return [0, 1, 2].every((k) => actual.min[k] <= b.max[k] + 0.002 && actual.max[k] >= b.min[k] - 0.002);
    });
    assert(overlaps, `${short}: isolated anatomy component ${component.index}`);
  }
  for (const component of source.components) {
    const part = allParts().find((part) => part.sourceIndex === component.index);
    assert(result.materials[part.material].texture === 0, `${short}: missing shared material grain`);
    for (let k = 0; k < 3; k++) assert(Math.abs(result.materials[part.material].color[k] * grainBase[k] - component.base[k]) < 0.000002,
      `${short}: source pigment moved or changed on part ${component.index}`);
    if (component.colorCount > 1) for (let k = 0; k < 3; k++) {
      const expected = Math.min(...component.palette.map((color) => color[k])) / component.base[k];
      const actual = Math.min(...part.colors.filter((_, i) => i % 3 === k));
      assert(Math.abs(expected - actual) < 0.00001, `${short}: source patch pigment lost`);
    }
  }
  assert.equal(points, allParts().reduce((sum, part) => sum + part.positions.length / 3, 0), `${short}: stale GLB`);
  bakeOcclusion({ rays: 48, far: Math.max(0.3, Math.min(1.2, row.h * 0.2)), strength: 0.55, ...result.bake });
  const expectedGlb = writeGlb(result.materials, result.textures, {
    name: row.short, extras: { refines: row.id, style: 'refined pastel v1' },
  });
  const digest = (data) => createHash('sha256').update(data).digest('hex');
  assert.equal(digest(bytes), digest(expectedGlb), `${short}: output must match final scripts byte-for-byte`);
  console.log(`${short}: ${(bytes.length / 1024).toFixed(1)} KB (${bytes.length} bytes); ${points} points; ${glb.textures?.length || 0} texture; ${sizeCheck(row).line}; part-size error ${(worstPartSize * 100).toFixed(3)}%, part-center error ${(worstPartCenter * 1000).toFixed(3)} mm`);
}
assert.equal(textureHashes.size, 1, 'All six animals must reuse the same texture');
console.log('PASS: all six final GLBs meet exact catalog bounds, centering, floor, source-part bounds, shared-texture and hard budget checks.');
