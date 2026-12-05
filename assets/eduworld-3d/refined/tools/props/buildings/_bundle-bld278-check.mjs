import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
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
if (mode === 'compare') {
  const cmp = join(run, 'cmp.png');
  const items = rows.flatMap(row => {
    // The required 11.8 m comparison was used during both passes. Pull back slightly
    // for the final tall-variant views so the full rooftop gable is visible.
    const framing = row.h > 4 ? '13@2.6' : '11.8@2.29';
    return [
      `${row.name} 원본@${framing}=${join(original, row.short + '.glb')}`,
      `${row.name} 개선@${framing}=${join(refined, basename(row.path))}`,
    ];
  });
  const render = spawnSync(process.execPath, ['ev.cjs', cmp, ...items], {
    cwd: join(original, '..'), stdio: 'inherit',
    env: { ...process.env, VIEWS: '[["앞",0.55],["뒤",3.84159265]]' },
  });
  if (render.status !== 0) throw Error('Comparison render failed');
  const source = readFileSync(cmp);
  const { data, info } = await sharp(source).raw().toBuffer({ resolveWithObject: true });
  // Discover the browser's actual cell height from the black caption lines.
  const captionBands = [];
  for (let y = 360; y < info.height; y++) {
    let black = 0;
    for (let x = 0; x < 480; x++) {
      const i = (y * info.width + x) * info.channels;
      if (data[i] < 25 && data[i + 1] < 25 && data[i + 2] < 25) black++;
    }
    if (black < 4) continue;
    if (!captionBands.length || y - captionBands.at(-1).end > 10) captionBands.push({ start: y, end: y });
    else captionBands.at(-1).end = y;
  }
  if (captionBands.length !== 8) throw Error('Unexpected comparison caption layout: ' + JSON.stringify(captionBands));
  const cellH = captionBands[1].start - captionBands[0].start;
  if (cellH < 370 || cellH > 385) throw Error('Unexpected comparison cell height');
  const composites = [];
  for (let model = 0; model < 4; model++) for (let view = 0; view < 2; view++) for (let version = 0; version < 2; version++) {
    const input = await sharp(source).extract({ left: view * 480, top: (model * 2 + version) * cellH, width: 480, height: cellH }).png().toBuffer();
    composites.push({ input, left: version * 480, top: (model * 2 + view) * cellH });
  }
  await sharp({ create: { width: 960, height: cellH * 8, channels: 3, background: '#e6e5d9' } }).composite(composites).png().toFile(cmp);
  console.log(JSON.stringify({ comparison: cmp, width: 960, height: cellH * 8, models: 4, views: ['front', 'back'], original: 'left', refined: 'right' }));
  process.exit(0);
}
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
let sharedImageHashes;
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
    const vertices = json.meshes.flatMap(m => m.primitives.flatMap(p => values(json, data, p.attributes.POSITION)));
    if (vertices.some(v => v.some(n => !Number.isFinite(n)))) throw Error('Non-finite positions');
    const min = [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k])));
    const max = [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k])));
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const target = [row.w, row.d, row.h];
    const kb = statSync(file).size / 1024;
    if (points > 10000 || kb > 450 || (json.textures?.length ?? 0) > 6) throw Error('Budget exceeded: ' + row.short);
    if (size.some((v, i) => Math.abs(v - target[i]) > 0.00001) || Math.abs(min[1]) > 0.00001 || Math.abs(min[0] + max[0]) > 0.00001 || Math.abs(min[2] + max[2]) > 0.00001) throw Error('Exact bounds failed: ' + row.short + ' ' + JSON.stringify({ size, min, max }));
    const doorVertices = json.meshes.flatMap(m => m.primitives.filter(p => json.materials[p.material].name === 'door').flatMap(p => values(json, data, p.attributes.POSITION)));
    const entranceVerified = [-.39, .39].every(dx => doorVertices.some(p => Math.abs(p[0] - row.entrance.x - dx) < 1e-5 && Math.abs(p[1] - .18) < 1e-5 && Math.abs(p[2] - row.entrance.z) < 1e-5));
    if (!entranceVerified) throw Error('Entrance leaf is not at catalog marker');
    const imageHashes = [], textureSizes = [];
    for (let i = 0; i < json.images.length; i++) {
      const view = json.bufferViews[json.images[i].bufferView], start = 28 + data.readUInt32LE(12) + (view.byteOffset ?? 0);
      const bytes = data.subarray(start, start + view.byteLength), metadata = await sharp(bytes).metadata();
      if (metadata.width > (i === 0 ? 512 : 256) || metadata.height > 256) throw Error('Texture too large');
      textureSizes.push([metadata.width, metadata.height]);
      imageHashes.push(createHash('sha256').update(bytes).digest('hex'));
    }
    sharedImageHashes ??= imageHashes;
    if (JSON.stringify(sharedImageHashes) !== JSON.stringify(imageHashes)) throw Error('Bundle textures are not shared');
    console.log(JSON.stringify({ short: row.short, KB: +kb.toFixed(1), points, textures: json.textures?.length ?? 0, textureSizes, size, floor: min[1], center: [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2], entranceVerified }));
  }
}
