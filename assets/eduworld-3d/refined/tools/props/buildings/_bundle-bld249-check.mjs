import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';

const root = new URL('../../../', import.meta.url);
let sharedImages;
for (const number of [157, 158, 159, 160]) {
  const short = `fac-mf-${number}-v1`, row = buildingRow(`model:ew3d-${short}`);
  const bytes = readFileSync(new URL(`ew3d-${short}.glb`, root));
  const length = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + length).toString()), bin = bytes.subarray(28 + length);
  const positions = json.meshes.flatMap(mesh => mesh.primitives.map(p => json.accessors[p.attributes.POSITION]));
  const points = positions.reduce((sum, a) => sum + a.count, 0), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const a of positions) {
    if (a.componentType !== 5126) throw new Error(`Unexpected POSITION encoding: ${short}`);
    const view = json.bufferViews[a.bufferView], start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || 12;
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
      const value = bin.readFloatLE(start + i * stride + k * 4);
      if (!Number.isFinite(value)) throw new Error(`Invalid position: ${short}`);
      min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
    }
  }
  const got = { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] }, hashes = [], textures = [];
  for (const image of json.images || []) {
    const view = json.bufferViews[image.bufferView], data = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    const meta = await sharp(data).metadata();
    if (meta.width > 512 || meta.height > 256) throw new Error(`Oversized texture: ${short}`);
    hashes.push(createHash('sha256').update(data).digest('hex')); textures.push([meta.width, meta.height]);
  }
  if (sharedImages && hashes.some((hash, i) => hash !== sharedImages[i])) throw new Error(`Textures differ within bundle: ${short}`);
  sharedImages = hashes;
  if (points > 10000 || bytes.length > 450 * 1024 || textures.length > 6) throw new Error(`Budget exceeded: ${short}`);
  for (const key of ['w', 'd', 'h']) if (Math.abs(got[key] - row[key]) > .00001) throw new Error(`Exact size mismatch: ${short} ${key}`);
  if (Math.abs(min[1]) > .000001 || Math.abs(min[0] + max[0]) > .00001 || Math.abs(min[2] + max[2]) > .00001) throw new Error(`Floor/centering mismatch: ${short}`);
  const glass = json.materials.find(m => m.name === 'bld249-glass');
  if (glass.alphaMode === 'BLEND' || glass.pbrMetallicRoughness.baseColorTexture) throw new Error(`Original flat opaque glazing changed: ${short}`);
  console.log(JSON.stringify({ short, KB: +(bytes.length / 1024).toFixed(1), points, textures, min, max,
    sizeLine: `${got.w.toFixed(3)} x ${got.d.toFixed(3)} x ${got.h.toFixed(3)} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(3)}` }));
}
