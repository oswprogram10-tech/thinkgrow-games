import assert from 'node:assert/strict';
import sharp from 'sharp';
import { allParts, reset, sizeCheck } from '../../kit.mjs';
import { assetRow } from '../../build.mjs';
import { bounds, readGlb, components, SHORT } from './_bundle-prp256-source.mjs';
import make from './_bundle-prp256.mjs';

const file = `/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-${SHORT}.glb`;
const row = assetRow(`model:ew3d-${SHORT}`), output = readGlb(file), original = readGlb();
const points = output.doc.meshes.flatMap((m) => m.primitives).reduce((n, p) => n + output.doc.accessors[p.attributes.POSITION].count, 0);
assert(output.bytes <= 300000, `File over 300 KB: ${output.bytes}`);
assert(points <= 6000, `More than 6000 points: ${points}`);
assert((output.doc.textures?.length || 0) <= 6, 'More than six textures');
for (const [k, expected] of [[0, row.w], [1, row.h], [2, row.d]]) assert(Math.abs(output.box.size[k] - expected) < 1e-6, `Wrong extent on ${k}`);
assert(Math.abs(output.box.min[1]) < 1e-7, 'Floor must be y = 0');
assert(Math.abs(output.box.center[0]) < 1e-7 && Math.abs(output.box.center[2]) < 1e-7, 'Must be centered on x and z');
for (const p of output.primitives) {
  assert(p.positions.every(Number.isFinite), 'Invalid coordinates');
  assert(p.normals.every(Number.isFinite), 'Invalid normals');
  assert(p.indices.every((i) => Number.isInteger(i) && i >= 0 && i < p.positions.length / 3), 'Invalid index');
}
reset();
const made = await make(row), parts = allParts(), anatomy = components(original.primitives.find((p) => p.material === 0)), eyes = components(original.primitives.find((p) => p.material === 2));
const sourcePairs = [['body', anatomy[0]], ['neck', anatomy[1]], ['head', anatomy[2]], ['beak', anatomy[3]], ['wattle', anatomy[34]]];
for (const [index, side] of [[4, -1], [11, 1]]) {
  sourcePairs.push([`wing.${side}`, anatomy[index]]);
  for (let i = 1; i <= 3; i++) sourcePairs.push([`ivory-flight-feather.${side}.${i}`, anatomy[index + i]]);
  sourcePairs.push([`leg.${side}`, anatomy[side < 0 ? 8 : 15]], [`front-toes.${side}`, anatomy[side < 0 ? 9 : 16]], [`rear-toe.${side}`, anatomy[side < 0 ? 10 : 17]]);
}
for (let i = 18; i <= 20; i++) sourcePairs.push([`lower-tail.${i - 18}`, anatomy[i]]);
for (let i = 21; i <= 33; i++) sourcePairs.push([`fan.${i - 21}`, anatomy[i]]);
for (let i = 0; i < eyes.length; i++) sourcePairs.push([`eye.${i}`, eyes[i]]);
for (const [name, source] of sourcePairs) {
  const part = parts.find((p) => p.name === name); assert(part, `Missing original part: ${name}`);
  const measured = bounds(part.positions);
  for (let k = 0; k < 3; k++) {
    assert(Math.abs(measured.center[k] - source.box.center[k]) < 0.0001, `Part center changed: ${name}/${k}`);
    assert(Math.abs(measured.size[k] / source.box.size[k] - 1) < 0.001, `Part size changed: ${name}/${k}`);
  }
  assert.deepEqual(made.materials[part.material].color.slice(0, 3), source.colors.slice(0, 3), `Original color changed: ${name}`);
}
for (const [i, t] of made.textures.entries()) {
  const info = await sharp(t.data).metadata();
  assert(info.width <= 512 && info.height <= 512, `Oversized texture ${i}`);
}
assert.equal(parts.reduce((n, p) => n + p.positions.length / 3, 0), points, 'Rebuild changed geometry');
const size = sizeCheck(row); assert(size.ok);
console.log(`${row.name}: ${(output.bytes / 1024).toFixed(2)} KB (${output.bytes} bytes), ${points} points, ${output.doc.textures.length} textures`);
console.log(size.line);
console.log(`Exact original colors and bounds checked on all ${sourcePairs.length} original parts; valid indices/normals; textures <= 512 px.`);
