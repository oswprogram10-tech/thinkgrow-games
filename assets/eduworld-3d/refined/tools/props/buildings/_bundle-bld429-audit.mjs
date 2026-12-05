import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { allParts, reset, sizeCheck } from '../../kit.mjs';
import make from './_bundle-bld429.mjs';

const list = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld429/list.tsv';
const rows = readFileSync(list, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

for (const row of rows) {
  reset();
  const { materials, textures, bake } = await make(row);
  const parts = allParts(), size = sizeCheck(row);
  const bytes = readFileSync(new URL('../../../' + basename(row.path), import.meta.url));
  const jsonLength = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const binary = 28 + jsonLength, primitives = json.meshes.flatMap(mesh => mesh.primitives);
  const points = primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
  const expected = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points !== expected) throw Error(`${row.short}: saved geometry is stale (${points} vs ${expected})`);
  if (points > 15000 || bytes.length > 700 * 1024 || json.textures.length > 6) throw Error(`${row.short}: budget exceeded`);
  if (textures.length !== 4 || json.textures.length !== 4) throw Error(`${row.short}: shared texture count changed`);
  if (!size.ok || bake.strength !== .15) throw Error(`${row.short}: size/bake mismatch`);

  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const primitive of primitives) {
    const accessor = json.accessors[primitive.attributes.POSITION], view = json.bufferViews[accessor.bufferView];
    for (let n = 0; n < accessor.count; n++) for (let k = 0; k < 3; k++) {
      const value = bytes.readFloatLE(binary + (view.byteOffset || 0) + (accessor.byteOffset || 0) + (n * 3 + k) * 4);
      if (!Number.isFinite(value)) throw Error(`${row.short}: invalid vertex`);
      min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
    }
  }
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - lo[k]) > 2e-6 || Math.abs(max[k] - hi[k]) > 2e-6) {
    throw Error(`${row.short}: saved GLB is off-centre or has inexact dimensions`);
  }
  const leaf = parts.find(p => p.material === materials.findIndex(m => m.name === 'door') &&
    Math.abs(p.box.max[2] - row.entrance.z) < 1e-7 && Math.abs(p.box.max[1] - 1.46) < 1e-7 &&
    Math.abs((p.box.min[0] + p.box.max[0]) / 2 - row.entrance.x) < 1e-7);
  if (!leaf || row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error(`${row.short}: door misses its entrance marker`);
  for (const image of json.images) {
    const view = json.bufferViews[image.bufferView], offset = binary + view.byteOffset;
    if (image.mimeType === 'image/png' && (bytes.readUInt32BE(offset + 16) > 512 || bytes.readUInt32BE(offset + 20) > 256)) {
      throw Error(`${row.short}: oversized atlas`);
    }
  }
  console.log(`${row.short}: ${(bytes.length / 1024).toFixed(1)} KB; ${points} points; 4 textures; door (${row.entrance.x}, ${row.entrance.z}) +z`);
  console.log(size.line);
}
