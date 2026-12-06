import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';
import { reset, allParts, sizeCheck } from '../../kit.mjs';
import make, { form } from './_bundle-bld446.mjs';

const output = fileURLToPath(new URL('../../../', import.meta.url));
const near = (a, b) => Math.abs(a - b) < 1e-5;
const assert = (condition, message) => { if (!condition) throw Error(message); };
let sharedImages;

for (let kind = 1; kind <= 3; kind++) {
  const row = buildingRow(`model:ew3d-bld-res-urban-corridor-00${kind}-v1`);
  const file = basename(row.path), data = readFileSync(`${output}/${file}`), length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length)), bin = data.subarray(28 + length);
  const primitives = json.meshes.flatMap(m => m.primitives);
  const points = primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of primitives) {
    const a = json.accessors[p.attributes.POSITION], view = json.bufferViews[a.bufferView];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
      const value = bin.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + (view.byteStride || 12) * i + k * 4);
      assert(Number.isFinite(value), `${file}: nonfinite position`);
      min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
    }
  }
  assert(points <= 10000, `${file}: ${points} points`);
  assert(data.length <= 450 * 1024, `${file}: over 450 KB`);
  assert((json.textures?.length || 0) <= 6, `${file}: too many textures`);
  const expectedMin = [-row.w / 2, 0, -row.d / 2], expectedMax = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    assert(near(min[k], expectedMin[k]) && near(max[k], expectedMax[k]), `${file}: incorrect actual GLB bounds on axis ${k}`);
  }
  const hashes = [], images = [];
  for (const image of json.images || []) {
    const view = json.bufferViews[image.bufferView], buffer = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    const meta = await sharp(buffer).metadata();
    assert(meta.width <= 256 && meta.height <= 256, `${file}: oversized texture`);
    images.push(`${meta.width}x${meta.height}`);
    hashes.push(createHash('sha256').update(buffer).digest('hex'));
  }
  if (sharedImages) assert(hashes.every((hash, i) => hash === sharedImages[i]), `${file}: textures differ across the bundle`);
  else sharedImages = hashes;
  const manifest = JSON.parse(readFileSync(`${output}/manifest/building-${row.short}.json`));
  assert(manifest[row.id]?.file === file, `${file}: manifest points elsewhere`);
  reset();
  const made = await make(row), f = form(row, kind), parts = allParts();
  const name = index => made.materials[index].name;
  const leaf = parts.find(p => name(p.material) === 'door' && near(p.box.max[2], row.entrance.z) &&
    near(p.box.max[0] - p.box.min[0], .82) && near(p.box.max[1] - p.box.min[1], 1.30));
  assert(leaf && near((leaf.box.min[0] + leaf.box.max[0]) / 2, row.entrance.x), `${file}: door leaf is not at entrance`);
  const roofParts = parts.filter(p => !p.decal && p.box.min[1] >= f.top - 1e-6);
  assert(roofParts.length === (kind === 3 ? 10 : 11), `${file}: unexpected rooftop parts`);
  assert(roofParts.every(p => ['slate', 'wall', 'trim'].includes(name(p.material))), `${file}: added rooftop object`);
  assert(made.bake?.strength === .15, `${file}: wrong shade strength`);
  console.log(JSON.stringify({ model: row.short, KB: +(data.length / 1024).toFixed(2), points,
    size: sizeCheck(row).line, textures: images, entrance: row.entrance, originalRoofParts: roofParts.length }));
}
