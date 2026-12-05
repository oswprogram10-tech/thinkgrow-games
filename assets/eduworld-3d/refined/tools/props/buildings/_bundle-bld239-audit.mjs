import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const originalDir = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const refinedDir = fileURLToPath(new URL('../../../', import.meta.url));
export const shorts = ['bld-cct-l16-12-a-v1', 'bld-cct-l16-12-b-v1'];

export function glb(file) {
  const buffer = fs.readFileSync(file);
  const length = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + length));
  const binary = buffer.subarray(28 + length);
  return { json, binary, bytes: buffer.length };
}

export function accessor(asset, index) {
  const a = asset.json.accessors[index], v = asset.json.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const format = { 5120: ['readInt8', 1], 5121: ['readUInt8', 1], 5122: ['readInt16LE', 2], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] }[a.componentType];
  const out = [];
  for (let i = 0; i < a.count; i++) for (let j = 0; j < width; j++) {
    out.push(asset.binary[format[0]]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * format[1]) + j * format[1]));
  }
  return out;
}

function summary(file, detailed) {
  const a = glb(file), j = a.json;
  let points = 0;
  for (const m of j.meshes) for (const p of m.primitives) points += j.accessors[p.attributes.POSITION].count;
  const out = { file, KB: +(a.bytes / 1024).toFixed(2), points, textures: j.textures?.length || 0 };
  if (detailed) {
    out.materials = j.materials;
    out.nodes = j.nodes.map((n, i) => ({ i, ...n, mesh: n.mesh === undefined ? undefined : {
      index: n.mesh, name: j.meshes[n.mesh].name,
      primitives: j.meshes[n.mesh].primitives.map(p => ({ material: p.material, count: j.accessors[p.attributes.POSITION].count,
        min: j.accessors[p.attributes.POSITION].min, max: j.accessors[p.attributes.POSITION].max }))
    } }));
  } else {
    const mins = [Infinity, Infinity, Infinity], maxs = [-Infinity, -Infinity, -Infinity];
    for (const m of j.meshes) for (const p of m.primitives) {
      const v = j.accessors[p.attributes.POSITION];
      for (let k = 0; k < 3; k++) { mins[k] = Math.min(mins[k], v.min[k]); maxs[k] = Math.max(maxs[k], v.max[k]); }
    }
    out.min = mins; out.max = maxs;
    out.size = [maxs[0] - mins[0], maxs[2] - mins[2], maxs[1] - mins[1]].map(v => +v.toFixed(6));
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const detailed = process.argv.includes('--originals');
  console.log(JSON.stringify(shorts.map(s => summary(path.join(detailed ? originalDir : refinedDir, `${detailed ? '' : 'ew3d-'}${s}.glb`), detailed)), null, 2));
}
