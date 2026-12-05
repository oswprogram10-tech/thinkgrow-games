import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';
import { readModel, original, colorGroups, planes } from './_bundle-bld438-source.mjs';

const ROOT = new URL('../../../', import.meta.url);
const vector = a => a.map(x => +x.toFixed(5));
const key = (p, i) => p.slice(i * 3, i * 3 + 3).map(x => x.toFixed(4)).join(',');
let sharedImages;

for (const kind of [1, 2, 4, 5]) {
  const short = `bld-res-urban-slab-00${kind}-v1`, row = buildingRow(`model:ew3d-${short}`);
  const model = readModel(new URL(basename(row.path), ROOT));
  const points = model.json.meshes.flatMap(m => m.primitives).reduce((n, p) => n + model.json.accessors[p.attributes.POSITION].count, 0);
  const got = model.box.max.map((v, k) => v - model.box.min[k]);
  for (const [k, expected] of [[0, row.w], [1, row.h], [2, row.d]]) {
    assert(Math.abs(got[k] - expected) < .00001, `${short}: exact catalog dimension ${k}`);
    if (k !== 1) assert(Math.abs(model.box.max[k] + model.box.min[k]) < .00001, `${short}: centered axis ${k}`);
  }
  assert(Math.abs(model.box.min[1]) < .00001, `${short}: floor is y=0`);
  assert(points <= 15000, `${short}: ${points} exceeds 15000 points`);
  assert(model.bytes <= 700 * 1024, `${short}: exceeds 700 KB`);
  assert((model.json.images?.length || 0) <= 6, `${short}: exceeds six textures`);
  const imageHashes = [];
  for (const image of model.json.images) {
    const view = model.json.bufferViews[image.bufferView], data = model.binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    const meta = await sharp(data).metadata();
    assert(meta.width <= 256 && meta.height <= 256, `${short}: oversized texture`);
    imageHashes.push(createHash('sha256').update(data).digest('hex'));
  }
  if (sharedImages) assert.deepEqual(imageHashes, sharedImages, `${short}: textures reused across bundle`);
  else sharedImages = imageHashes;
  assert(model.parts.every(p => [...p.positions, ...p.normals, ...p.uvs].every(Number.isFinite)), `${short}: finite geometry`);

  const doorMaterial = model.json.materials.findIndex(m => m.name.includes('entrance leaf'));
  const door = model.parts.find(p => p.material === doorMaterial);
  const corners = new Set(Array.from({ length: door.positions.length / 3 }, (_, i) => key(door.positions, i)));
  for (const x of [-.41, .41]) for (const y of [.16, 1.46])
    assert(corners.has([x + row.entrance.x, y, row.entrance.z].map(v => v.toFixed(4)).join(',')), `${short}: entrance door corner`);

  const originalGroups = colorGroups(original(short));
  const roofs = originalGroups.filter(g => g.sourceMaterial === 1 && g.color[0] < .13);
  const roofMaterial = model.json.materials.findIndex(m => m.name.includes('flat dark slate'));
  const roof = model.parts.find(p => p.material === roofMaterial);
  const roofPoints = new Set(Array.from({ length: roof.positions.length / 3 }, (_, i) => key(roof.positions, i)));
  const sourcePoints = new Set(roofs.flatMap(p => Array.from({ length: p.positions.length / 3 }, (_, i) => key(p.positions, i))));
  assert.deepEqual(roofPoints, sourcePoints, `${short}: exact original roof geometry`);
  for (const [name, matches] of [
    ['pale cream solid plaster', g => g.sourceMaterial === 0 && g.color[0] > .86 && g.color[0] < .87],
    ['slate-blue stair projection', g => g.color[0] > .144 && g.color[0] < .145],
  ]) {
    const material = model.json.materials.findIndex(m => m.name.includes(name)), p = model.parts.find(p => p.material === material);
    const actual = new Set(Array.from({ length: p.positions.length / 3 }, (_, i) => key(p.positions, i)));
    const expected = new Set(originalGroups.filter(matches).flatMap(p => Array.from({ length: p.positions.length / 3 }, (_, i) => key(p.positions, i))));
    if (name.includes('plaster')) {
      for (const vertex of expected) assert(actual.has(vertex), `${short}: original wall corner retained`);
      const faces = originalGroups.filter(matches).flatMap(planes);
      for (let i = 0; i < p.positions.length / 3; i++) {
        const at = p.positions.slice(i * 3, i * 3 + 3), n = p.normals.slice(i * 3, i * 3 + 3);
        assert(faces.some(face => n.every((v, k) => Math.abs(v - face.normals[k]) < .0001)
          && at.every((v, k) => v >= face.box.min[k] - .00001 && v <= face.box.max[k] + .00001)), `${short}: subdivided vertex remains on an original wall face`);
      }
    } else assert.deepEqual(actual, expected, `${short}: exact original ${name} geometry`);
  }
  const glass = model.json.materials.find(m => m.name.includes('opaque mint'));
  assert.deepEqual(glass.pbrMetallicRoughness.baseColorFactor, [.34670, .62396, .55834, 1]);

  console.log(`${short}: ${(model.bytes / 1024).toFixed(1)} KB; ${points} points; ${model.json.images.length} textures`);
  console.log(`  ${got[0].toFixed(3)} x ${got[2].toFixed(3)} x ${got[1].toFixed(3)} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${model.box.min[1].toFixed(3)}`);
  console.log(`  min=${vector(model.box.min)} max=${vector(model.box.max)}; exact entrance, walls, stair/canopy/rails and roofs PASS`);
}

if (process.argv.includes('--image')) {
  const file = process.argv[process.argv.indexOf('--image') + 1];
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  console.log(`Wall-colour review (${info.width} x ${info.height} comparison image):`);
  for (const [i, kind] of [1, 2, 4, 5].entries()) {
    const modes = [];
    for (const variant of [0, 1]) {
      const counts = new Map(), y0 = (i * 2 + variant) * 380;
      for (let y = y0; y < y0 + 360; y++) for (let x = 0; x < 480; x++) {
        const p = (y * info.width + x) * 3, [r, g, b] = data.subarray(p, p + 3);
        if (r < 165 || r > 239 || g < 160 || r - g < 0 || r - g > 18 || g - b < 18 || g - b > 45) continue;
        const color = [r, g, b].map(c => Math.round(c / 2) * 2).join(',');
        counts.set(color, (counts.get(color) || 0) + 1);
      }
      modes.push([...counts].sort((a, b) => b[1] - a[1]).slice(0, 2));
    }
    console.log(`  ${kind}: original ${JSON.stringify(modes[0])}; refined ${JSON.stringify(modes[1])}`);
  }
}
