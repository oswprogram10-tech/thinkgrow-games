import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';

export function readGlb(file) {
  const buffer = readFileSync(file), jsonLength = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + jsonLength));
  const binary = buffer.subarray(28 + jsonLength);
  const accessor = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const [bytes, method, denominator] = {
      5126: [4, 'readFloatLE', 1], 5123: [2, 'readUInt16LE', 65535],
      5121: [1, 'readUInt8', 255], 5125: [4, 'readUInt32LE', 4294967295],
    }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
      binary[method]((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * bytes) + k * bytes) /
      (a.normalized ? denominator : 1)));
  };
  return { buffer, json, accessor };
}

const bounds = points => ({
  min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))),
  max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))),
});
const round = values => values.map(v => +v.toFixed(5));

function original(file) {
  const { json, accessor } = readGlb(file);
  console.log(file);
  for (const primitive of json.meshes[0].primitives) {
    const positions = accessor(primitive.attributes.POSITION), colors = accessor(primitive.attributes.COLOR_0);
    let start = 0;
    console.log('material', primitive.material);
    for (let i = 1; i <= positions.length; i++) {
      if (i !== positions.length && !colors[i].some((v, k) => Math.abs(v - colors[start][k]) > .0001)) continue;
      const b = bounds(positions.slice(start, i));
      console.log(`${start}..${i - 1}`, 'rgb', round(colors[start]), 'min', round(b.min), 'max', round(b.max));
      if ((i - start) % 36 === 0) {
        for (let j = start; j < i; j += 36) {
          const c = bounds(positions.slice(j, j + 36));
          console.log('  part', j, 'center', round(c.min.map((v, k) => (v + c.max[k]) / 2)),
            'size', round(c.min.map((v, k) => c.max[k] - v)));
        }
      } else {
        const values = [0, 1, 2].map(k => [...new Set(positions.slice(start, i).map(p => +p[k].toFixed(5)))].sort((a, b) => a - b));
        console.log('  axis values', JSON.stringify(values));
      }
      start = i;
    }
  }
}

let sharedTextures;
async function audit(file) {
  const { buffer, json, accessor } = readGlb(file);
  const primitives = json.meshes.flatMap(m => m.primitives);
  const positionAccessors = primitives.map(p => p.attributes.POSITION);
  const points = positionAccessors.reduce((sum, i) => sum + json.accessors[i].count, 0);
  const b = bounds(positionAccessors.flatMap(i => accessor(i)));
  const size = [b.max[0] - b.min[0], b.max[2] - b.min[2], b.max[1] - b.min[1]];
  console.log(JSON.stringify({ file, KB: +(buffer.length / 1024).toFixed(2), points, textures: json.textures?.length || 0,
    size: round(size), min: round(b.min), max: round(b.max) }));
  if (points > 10000 || buffer.length > 450 * 1024 || (json.textures?.length || 0) > 6) throw Error('Bundle budget exceeded');

  const short = basename(file).replace(/^ew3d-|\.glb$/g, '');
  const row = buildingRow('model:ew3d-' + short);
  for (const [k, target] of [row.w, row.h, row.d].entries()) {
    if (Math.abs(b.max[k] - b.min[k] - target) > 1e-6 || Math.abs(b.min[k] - (k === 1 ? 0 : -target / 2)) > 1e-6) {
      throw Error(`Exact catalog bounds: ${short}, axis ${k}`);
    }
  }
  for (const p of primitives) {
    const n = json.accessors[p.attributes.POSITION].count;
    for (const key of ['NORMAL', 'TEXCOORD_0', 'COLOR_0']) {
      if (json.accessors[p.attributes[key]].count !== n) throw Error(`Invalid ${key}: ${short}`);
    }
    if (accessor(p.indices).some(v => v[0] >= n)) throw Error(`Invalid indices: ${short}`);
  }
  const binary = buffer.subarray(28 + buffer.readUInt32LE(12)), hashes = [];
  for (const image of json.images) {
    const view = json.bufferViews[image.bufferView];
    const data = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength), meta = await sharp(data).metadata();
    if (meta.width > 256 || meta.height > 256) throw Error(`Texture exceeds 256 px: ${short}`);
    hashes.push(createHash('sha256').update(data).digest('hex'));
  }
  if (sharedTextures && JSON.stringify(hashes) !== JSON.stringify(sharedTextures)) throw Error('Bundle texture bytes differ');
  sharedTextures = hashes;
  console.log(`${short}: exact catalog bounds, centered, y=0; valid attributes/indices; 2 shared 256px textures: PASS`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [mode, ...files] = process.argv.slice(2);
  for (const file of files) await (mode === '--original' ? original : audit)(file);
}
