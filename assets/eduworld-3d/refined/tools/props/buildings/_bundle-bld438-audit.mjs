import assert from 'node:assert/strict';
import { basename } from 'node:path';
import { buildingRow } from '../../build.mjs';
import { readModel, original, colorGroups } from './_bundle-bld438-source.mjs';

const ROOT = new URL('../../../', import.meta.url);
const vector = a => a.map(x => +x.toFixed(5));
const key = (p, i) => p.slice(i * 3, i * 3 + 3).map(x => x.toFixed(4)).join(',');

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

  const doorMaterial = model.json.materials.findIndex(m => m.name.includes('entrance leaf'));
  const door = model.parts.find(p => p.material === doorMaterial);
  const corners = new Set(Array.from({ length: door.positions.length / 3 }, (_, i) => key(door.positions, i)));
  for (const x of [-.41, .41]) for (const y of [.16, 1.46])
    assert(corners.has([x + row.entrance.x, y, row.entrance.z].map(v => v.toFixed(4)).join(',')), `${short}: entrance door corner`);

  const roofs = colorGroups(original(short)).filter(g => g.sourceMaterial === 1 && g.color[0] < .13);
  const roofMaterial = model.json.materials.findIndex(m => m.name.includes('flat dark slate'));
  const roof = model.parts.find(p => p.material === roofMaterial);
  const roofPoints = new Set(Array.from({ length: roof.positions.length / 3 }, (_, i) => key(roof.positions, i)));
  const sourcePoints = new Set(roofs.flatMap(p => Array.from({ length: p.positions.length / 3 }, (_, i) => key(p.positions, i))));
  assert.deepEqual(roofPoints, sourcePoints, `${short}: exact original roof geometry`);
  const glass = model.json.materials.find(m => m.name.includes('opaque mint'));
  assert.deepEqual(glass.pbrMetallicRoughness.baseColorFactor, [.34670, .62396, .55834, 1]);

  console.log(`${short}: ${(model.bytes / 1024).toFixed(1)} KB; ${points} points; ${model.json.images.length} textures`);
  console.log(`  ${got[0].toFixed(3)} x ${got[2].toFixed(3)} x ${got[1].toFixed(3)} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${model.box.min[1].toFixed(3)}`);
  console.log(`  min=${vector(model.box.min)} max=${vector(model.box.max)}; exact entrance and original roof PASS`);
}
