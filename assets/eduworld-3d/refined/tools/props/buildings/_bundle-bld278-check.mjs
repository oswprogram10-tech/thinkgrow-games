import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld278';
const original = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
function glb(file) {
  const data = readFileSync(file);
  return { data, json: JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString()) };
}

function values(json, data, index) {
  const a = json.accessors[index], v = json.bufferViews[a.bufferView];
  const binary = 28 + data.readUInt32LE(12), width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const at = binary + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), result = [];
  for (let i = 0; i < a.count; i++) {
    const row = [];
    for (let k = 0; k < width; k++) {
      const offset = at + i * (v.byteStride ?? width * bytes) + k * bytes;
      const n = a.componentType === 5126 ? data.readFloatLE(offset) : a.componentType === 5125 ? data.readUInt32LE(offset) : a.componentType === 5123 ? data.readUInt16LE(offset) : data.readUInt8(offset);
      row.push(a.normalized ? n / (2 ** (bytes * 8) - 1) : n);
    }
    result.push(row);
  }
  return result;
}
const mode = process.argv[2] ?? 'verify';
if (mode === 'pixels') {
  const image = sharp(join(run, 'cmp.png'));
  const samples = [
    ['design-A-side', 367, 255], ['design-B-front', 140, 545],
    ['design-B-side', 387, 534], ['architecture-A-side', 365, 1010],
    ['architecture-B-front', 140, 1305], ['architecture-B-side', 377, 1295],
  ];
  const mean = async (left, top) => {
    const { data, info } = await image.clone().extract({ left, top, width: 8, height: 8 }).raw().toBuffer({ resolveWithObject: true });
    return [0, 1, 2].map(c => {
      let total = 0;
      for (let i = c; i < data.length; i += info.channels) total += data[i];
      return +(total / (info.width * info.height)).toFixed(1);
    });
  };
  for (const [name, left, top] of samples) {
    console.log(JSON.stringify({ name, original: await mean(left, top), refined: await mean(left + 480, top) }));
  }
  process.exit(0);
}
for (const row of rows) {
  const file = mode === 'originals' || mode === 'details' ? join(original, row.short + '.glb') : join(refined, basename(row.path));
  const { json, data } = glb(file);
  if (mode === 'details') {
    console.log('\n' + row.short);
    for (const p of json.meshes[0].primitives) {
      const positions = values(json, data, p.attributes.POSITION), colors = values(json, data, p.attributes.COLOR_0);
      const runs = [];
      for (let i = 0; i < positions.length; i++) {
        const color = colors[i].map(c => +c.toFixed(4)), key = color.join(',');
        if (runs.at(-1)?.key !== key) runs.push({ key, color, points: [] });
        runs.at(-1).points.push(positions[i]);
      }
      console.log('material', p.material, JSON.stringify(runs.map(r => ({ color: r.color, count: r.points.length, min: [0, 1, 2].map(k => +Math.min(...r.points.map(v => v[k])).toFixed(5)), max: [0, 1, 2].map(k => +Math.max(...r.points.map(v => v[k])).toFixed(5)) }))));
    }
    continue;
  }
  if (mode === 'originals') {
    console.log('\n' + row.short, JSON.stringify({ size: [row.w, row.d, row.h], entrance: row.entrance }));
    console.log('materials', JSON.stringify(json.materials.map((m, i) => ({ i, name: m.name, ...m.pbrMetallicRoughness, alpha: m.alphaMode }))));
    console.log('nodes', JSON.stringify(json.nodes));
    console.log('meshes', JSON.stringify(json.meshes.map((mesh, i) => ({ i, name: mesh.name, parts: mesh.primitives.map(p => ({ mat: p.material, count: json.accessors[p.attributes.POSITION].count, min: json.accessors[p.attributes.POSITION].min, max: json.accessors[p.attributes.POSITION].max })) }))));
  } else {
    const positions = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
    const points = positions.reduce((sum, a) => sum + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const target = [row.w, row.d, row.h];
    const kb = statSync(file).size / 1024;
    if (points > 10000 || kb > 450 || (json.textures?.length ?? 0) > 6) throw Error('Budget exceeded: ' + row.short);
    if (size.some((v, i) => Math.abs(v - target[i]) > 0.00001) || Math.abs(min[1]) > 0.00001 || Math.abs(min[0] + max[0]) > 0.00001 || Math.abs(min[2] + max[2]) > 0.00001) throw Error('Exact bounds failed: ' + row.short + ' ' + JSON.stringify({ size, min, max }));
    console.log(JSON.stringify({ short: row.short, KB: +kb.toFixed(1), points, textures: json.textures?.length ?? 0, size, floor: min[1], center: [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2], entrance: row.entrance }));
  }
}
