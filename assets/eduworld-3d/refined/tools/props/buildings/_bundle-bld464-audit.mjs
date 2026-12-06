import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { buildingRow } from '../../build.mjs';
import { reset, allParts, sizeCheck } from '../../kit.mjs';
import make, { form } from './_bundle-bld464.mjs';

const R = fileURLToPath(new URL('../../../', import.meta.url));

for (const n of [1, 2, 3]) {
  const short = `bld-res-urban-courtyard-home-00${n}-v1`, row = buildingRow(`model:ew3d-${short}`);
  const data = readFileSync(`${R}/ew3d-${short}.glb`), jsonLength = data.readUInt32LE(12);
  const j = JSON.parse(data.subarray(20, 20 + jsonLength));
  const points = j.meshes.flatMap(m => m.primitives).reduce((sum, p) => sum + j.accessors[p.attributes.POSITION].count, 0);
  const ps = j.meshes.flatMap(m => m.primitives).map(p => j.accessors[p.attributes.POSITION]);
  const min = [0, 1, 2].map(k => Math.min(...ps.map(p => p.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...ps.map(p => p.max[k])));
  assert(points <= 10000, `${short}: point budget`);
  assert(data.length <= 450 * 1024, `${short}: byte budget`);
  assert((j.textures?.length ?? 0) <= 6, `${short}: texture budget`);
  for (const [k, dimension] of [[0, 'w'], [1, 'h'], [2, 'd']]) {
    assert(Math.abs(max[k] - min[k] - row[dimension]) < 1e-5, `${short}: exact ${dimension}`);
  }
  assert(Math.abs(min[1]) < 1e-6, 'grounded');
  assert(Math.abs(max[0] + min[0]) < 1e-6 && Math.abs(max[2] + min[2]) < 1e-6, 'centred');
  reset();
  const result = await make(row), f = form(row, n);
  const wall = result.materials.findIndex(m => m.name.includes('rendered walls'));
  const openX = n === 3 ? 1.20 : 0;
  assert(!allParts().some(p => p.material === wall && p.box.min[0] < openX && p.box.max[0] > openX && p.box.min[2] < f.front && p.box.max[2] >= f.front - .05), 'front courtyard passage stays open');
  const roof = result.materials.findIndex(m => m.name.includes('slate roofs'));
  assert(allParts().filter(p => p.box.max[1] > 2.09 + 1e-6).every(p => n === 1 && p.material === roof), 'no rooftop additions');
  console.log(JSON.stringify({ short, KB: +(data.length / 1024).toFixed(2), bytes: data.length, points, textures: j.textures.length, size: sizeCheck(row).line, min, max }));
}
