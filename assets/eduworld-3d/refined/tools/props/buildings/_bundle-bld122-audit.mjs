// Read-only verification of this bundle's generated GLBs and authored bounds.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';
import { allParts, reset } from '../../kit.mjs';
import make from './_bundle-bld122.mjs';

const shorts = ['06-a', '06-b', '07-a', '07-b'].map(s => `bld-cct-l18-${s}-v1`);
const details = process.argv.includes('--details');
const textureSets = [];
let failed = false;
for (const short of shorts) {
  const row = buildingRow(`model:ew3d-${short}`);
  const buf = readFileSync(new URL(`../../../${basename(row.path)}`, import.meta.url));
  const len = buf.readUInt32LE(12), j = JSON.parse(buf.subarray(20, 20 + len));
  const bin = buf.subarray(28 + len), positions = j.meshes.flatMap(m => m.primitives.map(p => j.accessors[p.attributes.POSITION]));
  const points = positions.reduce((n, a) => n + a.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const expected = [row.w, row.d, row.h];
  const exact = size.every((v, i) => Math.abs(v - expected[i]) < 1e-5) && Math.abs(min[1]) < 1e-6
    && Math.abs(max[0] + min[0]) < 1e-5 && Math.abs(max[2] + min[2]) < 1e-5;
  const textures = await Promise.all((j.images || []).map(async image => {
    const v = j.bufferViews[image.bufferView], data = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    const metadata = await sharp(data).metadata();
    return { dimensions: `${metadata.width}x${metadata.height}`, hash: createHash('sha256').update(data).digest('hex') };
  }));
  textureSets.push(textures.map(t => t.hash).join());
  const pass = exact && points <= 10000 && buf.length <= 450 * 1024 && textures.length <= 6;
  failed ||= !pass;
  console.log(JSON.stringify({ short, KB: +(buf.length / 1024).toFixed(2), points, size, min, max,
    exact, textures: textures.map(t => t.dimensions), pass }));
  if (details || !exact) {
    reset();
    const authored = await make(row), lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
    for (const [index, part] of allParts().entries()) {
      const beyond = [0, 1, 2].some(k => part.box.min[k] < lo[k] - 1e-5 || part.box.max[k] > hi[k] + 1e-5);
      if (beyond) console.log(JSON.stringify({ index, material: authored.materials[part.material].name, decal: !!part.decal, box: part.box }));
    }
  }
}
const shared = textureSets.every(t => t === textureSets[0]);
console.log(`Five identical shared textures in every model: ${shared}`);
if (!shared) failed = true;
process.exitCode = failed ? 1 : 0;
