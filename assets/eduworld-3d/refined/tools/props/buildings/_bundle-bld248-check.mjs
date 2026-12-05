import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';

const root = new URL('../../../', import.meta.url);
let sharedTextures;
for (const number of [153, 154, 155, 156]) {
  const short = `fac-mf-${number}-v1`, row = buildingRow(`model:ew3d-${short}`);
  const file = new URL(`ew3d-${short}.glb`, root), bytes = readFileSync(file);
  const jsonLength = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const bin = bytes.subarray(28 + jsonLength), positions = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
  const points = positions.reduce((n, a) => n + a.count, 0), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const accessor of positions) {
    if (accessor.componentType !== 5126) throw new Error(`Unexpected POSITION encoding: ${short}`);
    const view = json.bufferViews[accessor.bufferView], start = (view.byteOffset || 0) + (accessor.byteOffset || 0), stride = view.byteStride || 12;
    for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
      const value = bin.readFloatLE(start + i * stride + k * 4);
      if (!Number.isFinite(value)) throw new Error(`Invalid position: ${short}`);
      min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
    }
  }
  const got = { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] };
  const images = [], hashes = [];
  for (const image of json.images || []) {
    const v = json.bufferViews[image.bufferView], meta = await sharp(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)).metadata();
    images.push([meta.width, meta.height]);
    hashes.push(createHash('sha256').update(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)).digest('hex'));
  }
  if (sharedTextures && hashes.some((hash, i) => hash !== sharedTextures[i])) throw new Error(`Bundle textures are not reused: ${short}`);
  sharedTextures = hashes;
  if (points > 10000 || bytes.length > 450 * 1024 || images.length > 6) throw new Error(`Budget exceeded: ${short}`);
  for (const k of ['w', 'd', 'h']) if (Math.abs(got[k] - row[k]) > 0.00001) throw new Error(`Exact size mismatch ${short} ${k}: ${got[k]} / ${row[k]}`);
  if (Math.abs(min[1]) > 0.000001 || Math.abs(min[0] + max[0]) > 0.00001 || Math.abs(min[2] + max[2]) > 0.00001) throw new Error(`Floor/centering mismatch: ${short}`);
  console.log(JSON.stringify({ short, file: fileURLToPath(file), KB: +(bytes.length / 1024).toFixed(1), bytes: bytes.length, points, textures: images, min, max,
    sizeLine: `${got.w.toFixed(3)} x ${got.d.toFixed(3)} x ${got.h.toFixed(3)} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(3)}` }));
}
