import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import make from './_bundle-prp260.mjs';
import { allParts, reset, sizeCheck } from '../../kit.mjs';
import { readGlb, components } from './_bundle-prp260-source.mjs';
import { surface } from './_bundle-prp260-geometry.mjs';

const row = { id: 'model:ew3d-a160-cobra-001-v1', w: 0.6249, d: 0.6207, h: 0.91 };
const file = fileURLToPath(new URL('../../../ew3d-a160-cobra-001-v1.glb', import.meta.url));
const built = readGlb(file), original = readGlb();
const primitives = built.doc.meshes.flatMap((m) => m.primitives);
const points = primitives.reduce((n, p) => n + built.doc.accessors[p.attributes.POSITION].count, 0);
const textures = built.doc.textures?.length || 0;
assert.ok(points <= 6000, `${points} points exceeds 6000`);
assert.ok(built.bytes <= 300000, `${built.bytes} bytes exceeds even the decimal 300 KB limit`);
assert.ok(textures <= 6, `${textures} textures exceeds 6`);
for (const [k, expected] of [row.w, row.h, row.d].entries()) {
  assert.ok(Math.abs(built.box.size[k] - expected) < 2e-7, `Incorrect size on axis ${k}`);
  assert.ok(Math.abs(built.box.center[k] - (k === 1 ? row.h / 2 : 0)) < 2e-7, `Incorrect centre on axis ${k}`);
}
assert.ok(Math.abs(built.box.min[1]) < 1e-8, 'Model must stand on y = 0');
for (const p of primitives) {
  const count = built.doc.accessors[p.attributes.POSITION].count;
  for (const attribute of ['NORMAL', 'TEXCOORD_0', 'COLOR_0']) assert.equal(built.doc.accessors[p.attributes[attribute]].count, count, `Incorrect ${attribute} count`);
  assert.ok(built.accessor(p.attributes.POSITION).every(Number.isFinite), 'Invalid position');
  assert.ok(built.accessor(p.attributes.NORMAL).every(Number.isFinite), 'Invalid normal');
  assert.ok(built.accessor(p.indices).every((i) => i >= 0 && i < count), 'Invalid index');
}
const textureSizes = [];
for (const image of built.doc.images || []) {
  const view = built.doc.bufferViews[image.bufferView];
  const data = built.binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
  const info = await sharp(data).metadata();
  assert.ok(info.width <= 512 && info.height <= 512, 'Texture is too large');
  textureSizes.push(`${info.width}x${info.height}`);
}

reset();
await make(row);
const parts = allParts(), anatomy = components(original.primitives.find((p) => p.material === 0)), eyes = components(original.primitives.find((p) => p.material === 2));
assert.equal(parts.reduce((n, p) => n + p.positions.length / 3, 0), points, 'GLB differs from the current script');
const pairs = [['coil', anatomy[0]], ['neck', anatomy[1]], ['hood', anatomy[2]], ['head', anatomy[3]], ...eyes.map((p, i) => [`eye.${i}`, p])];
let maxSizeError = 0, maxCenterError = 0;
for (const [name, source] of pairs) {
  const actual = parts.find((p) => p.name === name);
  assert.ok(actual, `Missing original body part: ${name}`);
  for (let k = 0; k < 3; k++) {
    const sizeError = Math.abs(actual.box.size[k] / source.box.size[k] - 1);
    const centerError = Math.abs(actual.box.center[k] - source.box.center[k]) / source.box.size[k];
    maxSizeError = Math.max(maxSizeError, sizeError); maxCenterError = Math.max(maxCenterError, centerError);
    assert.ok(sizeError < 0.03 && centerError < 0.03, `Changed ${name} proportions/position`);
  }
}
for (const [material, source] of [[0, anatomy[0]], [1, anatomy[2]], [2, anatomy[3]], [4, eyes[0]], [5, eyes[1]]]) {
  const factor = built.doc.materials[material].pbrMetallicRoughness.baseColorFactor;
  for (let k = 0; k < 3; k++) assert.ok(Math.abs(factor[k] - source.colors[k]) < 1e-8, `Changed original colour for material ${material}`);
}
const head = parts.find((p) => p.name === 'head');
for (const i of [0, 2]) {
  const eye = parts.find((p) => p.name === `eye.${i}`), socket = parts.find((p) => p.name === `eye-socket.${i}`);
  const front = surface(head, 2, 1, eye.box.center)[2];
  assert.ok(socket.box.min[2] < front && socket.box.max[2] > eye.box.min[2], 'Eye socket does not join the head and eye');
}
console.log(`${row.id}: ${(built.bytes / 1024).toFixed(2)} KB (${built.bytes} bytes), ${points} points, ${textures} textures (${textureSizes.join(', ')})`);
console.log(sizeCheck(row).line);
console.log(`Exact measured width/depth/height: ${built.box.size[0].toFixed(7)} x ${built.box.size[2].toFixed(7)} x ${built.box.size[1].toFixed(7)}; x/z centre: ${built.box.center[0]}, ${built.box.center[2]}`);
console.log(`All 8 original body/eye parts match: maximum size error ${(maxSizeError * 100).toFixed(4)}%, centre error ${(maxCenterError * 100).toFixed(4)}% of part size; original colours and eye connections pass.`);
