import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';
import { allParts, reset, sizeCheck } from '../../kit.mjs';
import make from './_bundle-bld200.mjs';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld200/';
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/';
const rows = readFileSync(run + 'list.tsv', 'utf8').trim().split('\n').map(line => line.split('\t'));
let textureHashes;
const near = (a, b, what, tolerance = 1e-5) => assert(Math.abs(a - b) < tolerance, `${what}: ${a} != ${b}`);

for (const [id, short, path, , w, d, h, entrance] of rows) {
  const row = buildingRow(id);
  near(row.w, +w, 'Catalog width'); near(row.d, +d, 'Catalog depth'); near(row.h, +h, 'Catalog height');
  assert.deepEqual(row.entrance, JSON.parse(entrance));
  reset();
  const made = await make(row), parts = allParts(), size = sizeCheck(row);
  assert(size.ok, size.line);
  assert.equal(made.bake.strength, 0.15);
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  for (const [a, b, what] of [
    [min[0], -row.w / 2, 'Centred left'], [max[0], row.w / 2, 'Centred right'],
    [min[2], -row.d / 2, 'Centred back'], [max[2], row.d / 2, 'Centred front'],
    [min[1], 0, 'Ground'], [max[1], row.h, 'Height'],
  ]) near(a, b, what);
  const doorMaterial = made.materials.findIndex(m => m.name === 'Saturated painted entrance and bins');
  const leaf = parts.find(p => p.material === doorMaterial
    && Math.abs(p.box.max[0] - p.box.min[0] - 0.74) < 1e-6);
  assert(leaf, 'Missing front door leaf');
  near((leaf.box.min[0] + leaf.box.max[0]) / 2, row.entrance.x, 'Entrance x');
  near(leaf.box.max[2], row.entrance.z, 'Entrance z');
  assert.equal(row.entrance.nx, 0); assert.equal(row.entrance.nz, 1);

  let reversed = 0;
  for (const p of parts) for (let t = 0; t < p.indices.length; t += 3) {
    const ids = p.indices.slice(t, t + 3), a = ids.map(i => p.positions.slice(i * 3, i * 3 + 3));
    const u = a[1].map((v, k) => v - a[0][k]), v = a[2].map((n, k) => n - a[0][k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const expected = [0, 1, 2].map(k => ids.reduce((s, i) => s + p.normals[i * 3 + k], 0));
    if (n.reduce((s, value, k) => s + value * expected[k], 0) < -1e-8) reversed++;
  }
  assert.equal(reversed, 0, 'Reversed triangle winding');

  const file = path.split('/').pop(), b = readFileSync(refined + file);
  const jsonLength = b.readUInt32LE(12), g = JSON.parse(b.subarray(20, 20 + jsonLength));
  const binaryStart = 28 + jsonLength;
  const positionAccessors = g.meshes.flatMap(m => m.primitives).map(p => g.accessors[p.attributes.POSITION]);
  const points = positionAccessors.reduce((s, a) => s + a.count, 0);
  assert(points <= 10000, `Point budget: ${points}`);
  assert(b.length <= 450 * 1024, `File budget: ${b.length}`);
  assert(g.textures.length <= 6, 'Texture budget');
  for (let k = 0; k < 3; k++) {
    near(Math.min(...positionAccessors.map(a => a.min[k])), min[k], 'GLB minimum');
    near(Math.max(...positionAccessors.map(a => a.max[k])), max[k], 'GLB maximum');
  }
  const hashes = [];
  for (let i = 0; i < g.images.length; i++) {
    const view = g.bufferViews[g.images[i].bufferView];
    const data = b.subarray(binaryStart + view.byteOffset, binaryStart + view.byteOffset + view.byteLength);
    hashes.push(createHash('sha256').update(data).digest('hex'));
    const metadata = await sharp(data).metadata(), limit = i === 0 ? 512 : 256;
    assert(metadata.width <= limit && metadata.height <= limit, 'Texture resolution budget');
  }
  textureHashes ??= hashes;
  assert.deepEqual(hashes, textureHashes, 'Textures must be shared across all four buildings');
  const manifest = JSON.parse(readFileSync(refined + 'manifest/building-' + short + '.json', 'utf8'));
  assert.equal(manifest[id].file, file);
  console.log(`${short}: ${(b.length / 1024).toFixed(1)} KB; ${points} points; ${g.textures.length} shared textures; ${size.line}; entrance ${row.entrance.x}, ${row.entrance.z} (+z)`);
}
console.log('PASS: exact centred bounds, y=0, catalog door coordinates, outward triangles, manifests, and all budgets.');
