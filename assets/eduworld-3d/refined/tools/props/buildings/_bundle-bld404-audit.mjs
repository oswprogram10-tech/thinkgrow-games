// Read-only final audit. Run from tools with:
// node props/buildings/_bundle-bld404-audit.mjs
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';
import { allParts, reset, sizeCheck } from '../../kit.mjs';
import make from './_bundle-bld404.mjs';

const root = new URL('../../../', import.meta.url), hashes = [];
for (const n of [5, 6, 7, 8]) {
  const row = buildingRow(`model:ew3d-bld-res-rural-terrain-00${n}-v1`);
  const file = row.path.split('/').pop(), path = new URL(file, root);
  const data = readFileSync(path), jsonSize = data.readUInt32LE(12);
  const j = JSON.parse(data.subarray(20, 20 + jsonSize).toString());
  const bin = data.subarray(28 + jsonSize), primitives = j.meshes.flatMap(m => m.primitives);
  const positions = [...new Set(primitives.map(p => p.attributes.POSITION))];
  const points = positions.reduce((sum, i) => sum + j.accessors[i].count, 0);
  const min = [Infinity, Infinity, Infinity], max = min.map(() => -Infinity);
  for (const ai of positions) {
    const a = j.accessors[ai], v = j.bufferViews[a.bufferView];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
      const p = bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12) + k * 4);
      if (!Number.isFinite(p)) throw Error(`${file}: invalid position`);
      min[k] = Math.min(min[k], p); max[k] = Math.max(max[k], p);
    }
  }
  const got = max.map((v, k) => v - min[k]), expected = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(got[k] - expected[k]) > 1e-5) throw Error(`${file}: incorrect dimension ${k}: ${got[k]}`);
    if (Math.abs(min[k] - (k === 1 ? 0 : -expected[k] / 2)) > 1e-5) throw Error(`${file}: incorrect origin ${k}`);
  }
  if (points > 10000 || data.length > 450 * 1024 || (j.textures?.length || 0) > 6) throw Error(`${file}: budget exceeded`);
  const textureHashes = [];
  for (const image of j.images || []) {
    const v = j.bufferViews[image.bufferView], img = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    const meta = await sharp(img).metadata();
    if (meta.width > 256 || meta.height > 256) throw Error(`${file}: texture too large`);
    textureHashes.push(createHash('sha256').update(img).digest('hex'));
  }
  hashes.push(textureHashes);
  reset();
  const { materials } = await make(row);
  const ps = allParts(), sourcePoints = ps.reduce((s, p) => s + p.positions.length / 3, 0);
  if (sourcePoints !== points) throw Error(`${file}: build is stale`);
  const doorMaterial = materials.findIndex(m => m.name === 'bld404-door');
  const doorParts = ps.filter(p => p.material === doorMaterial);
  const markerOK = doorParts.some(p => Math.abs((p.box.min[0] + p.box.max[0]) / 2 - row.entrance.x) < 1e-6
    && Math.abs((p.box.min[2] + p.box.max[2]) / 2 - row.entrance.z) < 1e-6
    && p.box.max[1] - p.box.min[1] > .6);
  if (!markerOK) throw Error(`${file}: missing door or gate at entrance marker`);
  console.log(JSON.stringify({ short: row.short, KB: +(data.length / 1024).toFixed(2), points,
    textures: j.textures.length, bounds: { min, max }, size: sizeCheck(row).line,
    entrance: { ...row.entrance, doorOrGateVerified: markerOK }, path: fileURLToPath(path) }));
}
if (hashes.some(h => JSON.stringify(h) !== JSON.stringify(hashes[0]))) throw Error('Bundle textures are not shared');
console.log('PASS: exact dimensions, centred footprints, y=0, entrance markers, budgets, current geometry and two shared textures.');
