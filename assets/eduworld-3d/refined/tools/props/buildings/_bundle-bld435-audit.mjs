import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld435';
const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(resolve(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
let textureHashes;

for (const row of rows) {
  const glb = readFileSync(resolve(REFINED, basename(row.path))), jsonLength = glb.readUInt32LE(12);
  const gltf = JSON.parse(glb.subarray(20, 20 + jsonLength)), binary = glb.subarray(28 + jsonLength);
  const primitives = gltf.meshes.flatMap(m => m.primitives);
  const positions = p => {
    const a = gltf.accessors[p.attributes.POSITION], v = gltf.bufferViews[a.bufferView];
    const start = (v.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count * 3 }, (_, i) => binary.readFloatLE(start + i * 4));
  };
  const pointCount = primitives.reduce((sum, p) => sum + gltf.accessors[p.attributes.POSITION].count, 0);
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (const p of primitives) for (const [i, v] of positions(p).entries()) {
    assert(Number.isFinite(v), 'Non-finite position');
    low[i % 3] = Math.min(low[i % 3], v); high[i % 3] = Math.max(high[i % 3], v);
  }
  const expectedLow = [-row.w / 2, 0, -row.d / 2], expectedHigh = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    assert(Math.abs(low[k] - expectedLow[k]) < .000002, `${row.short}: minimum axis ${k}`);
    assert(Math.abs(high[k] - expectedHigh[k]) < .000002, `${row.short}: maximum axis ${k}`);
  }
  const doorMaterial = gltf.materials.findIndex(m => m.name === 'door');
  const door = primitives.filter(p => p.material === doorMaterial).flatMap(positions);
  for (const x of [-.41, .41]) for (const y of [.16, 1.46]) {
    assert(door.some((_, i) => i % 3 === 0 && Math.abs(door[i] - row.entrance.x - x) < .000002 &&
      Math.abs(door[i + 1] - y) < .000002 && Math.abs(door[i + 2] - row.entrance.z) < .000002), 'Door must meet the catalog entrance plane');
  }
  assert(pointCount <= 15000, 'Point budget exceeded');
  assert(glb.length <= 700 * 1024, 'File budget exceeded');
  assert(gltf.images.length <= 6, 'Texture budget exceeded');
  const hashes = [];
  for (const [i, image] of gltf.images.entries()) {
    const view = gltf.bufferViews[image.bufferView], data = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const meta = await sharp(data).metadata();
    assert(meta.width <= (i === 0 ? 512 : 256) && meta.height <= 256, 'Oversized texture');
    hashes.push(createHash('sha256').update(data).digest('hex'));
  }
  if (textureHashes) assert.deepEqual(hashes, textureHashes, 'Bundle textures must be reused');
  else textureHashes = hashes;
  const manifest = JSON.parse(readFileSync(resolve(REFINED, 'manifest', `building-${row.short}.json`), 'utf8'));
  assert.equal(manifest[row.id].file, basename(row.path));
  console.log(`${row.short}: ${(glb.length / 1024).toFixed(1)} KB; ${pointCount} points; ${gltf.images.length} shared textures; entrance (${row.entrance.x}, ${row.entrance.z}) +z verified`);
  console.log(`${(high[0] - low[0]).toFixed(3)} x ${(high[2] - low[2]).toFixed(3)} x ${(high[1] - low[1]).toFixed(3)} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${low[1].toFixed(3)}`);
}
