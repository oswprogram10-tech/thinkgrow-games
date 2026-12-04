// Read-only checks on the delivered GLBs, including actual accessor counts,
// catalog extents, source door placement, and shared embedded image payloads.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import sharp from 'sharp';
import { readGlb, originalParts } from './_bundle-bld064-source.mjs';

const rowsFile = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld064/list.tsv';
const refined = new URL('../../../', import.meta.url);
let sharedImages;
for (const line of readFileSync(rowsFile, 'utf8').trim().split('\n')) {
  const [id, short, file, name, ws, ds, hs, entry] = line.split('\t');
  const w = +ws, d = +ds, h = +hs, entrance = JSON.parse(entry);
  const { bytes, json, accessor } = readGlb(new URL(basename(file), refined));
  const primitives = json.meshes.flatMap(m => m.primitives);
  const points = primitives.reduce((s, p) => s + json.accessors[p.attributes.POSITION].count, 0);
  assert(points <= 15000, `${short}: ${points} points`);
  assert(bytes.length <= 700 * 1024, `${short}: ${bytes.length} bytes`);
  assert(json.textures.length <= 6);
  const accessors = primitives.map(p => json.accessors[p.attributes.POSITION]);
  const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
  const close = (got, expected, label) => assert(Math.abs(got - expected) < .00002, `${short}: ${label} ${got} != ${expected}`);
  close(max[0] - min[0], w, 'width'); close(max[2] - min[2], d, 'depth'); close(max[1] - min[1], h, 'height');
  close(min[1], 0, 'floor'); close(min[0] + max[0], 0, 'x center'); close(min[2] + max[2], 0, 'z center');
  const originalDoor = originalParts(short).find(p => p.color[0] < .3 && p.box.max[1] < 2.4 && p.box.min[2] > 1);
  const doorMaterial = json.materials.findIndex(m => m.name.startsWith('Retained source')
    && m.pbrMetallicRoughness.baseColorFactor.every((v, k) => Math.abs(v - originalDoor.color[k]) < 1e-6));
  assert(doorMaterial >= 0, `${short}: original door material`);
  const door = primitives.find(p => p.material === doorMaterial), pane = json.accessors[door.attributes.POSITION];
  close(pane.max[2], entrance.z, 'door plane'); close((pane.min[0] + pane.max[0]) / 2, entrance.x, 'door x');
  const normal = accessor(door.attributes.NORMAL), positions = accessor(door.attributes.POSITION);
  assert(positions.some((p, i) => Math.abs(p[2] - entrance.z) < .00002 && normal[i][2] > .99), `${short}: +z door normal`);
  const binStart = 28 + bytes.readUInt32LE(12);
  const hashes = [];
  for (const [i, image] of json.images.entries()) {
    const view = json.bufferViews[image.bufferView];
    const buffer = bytes.subarray(binStart + (view.byteOffset || 0), binStart + (view.byteOffset || 0) + view.byteLength);
    const metadata = await sharp(buffer).metadata();
    assert(metadata.width <= (i === 0 ? 512 : 256) && metadata.height <= 256, `${short}: texture resolution`);
    hashes.push(createHash('sha256').update(buffer).digest('hex'));
  }
  if (sharedImages) assert.deepEqual(hashes, sharedImages, `${short}: shared texture payloads`);
  else sharedImages = hashes;
  const f = v => v.toFixed(3);
  console.log(`${id} (${name}): ${(bytes.length / 1024).toFixed(1)} KB; ${points} points; ${json.textures.length} shared textures`);
  console.log(`  ${f(max[0] - min[0])} x ${f(max[2] - min[2])} x ${f(max[1] - min[1])} (catalog ${w} x ${d} x ${h}), floor at ${f(min[1])}; door +z at (${entrance.x}, ${entrance.z})`);
}
