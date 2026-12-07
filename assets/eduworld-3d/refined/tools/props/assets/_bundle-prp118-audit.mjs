import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp118';
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
export function rows() {
  return readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
    const [id, short, path, name, w, d, h] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h };
  });
}
export function readGlb(file) {
  const buffer = readFileSync(file);
  if (buffer.readUInt32LE(0) !== 0x46546c67) throw Error(`Not a GLB: ${file}`);
  return { buffer, json: JSON.parse(buffer.subarray(20, 20 + buffer.readUInt32LE(12)).toString()) };
}
export function accessorData(glb, index) {
  const a = glb.json.accessors[index], v = glb.json.bufferViews[a.bufferView];
  const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const kinds = { 5126: ['readFloatLE', 4], 5123: ['readUInt16LE', 2], 5121: ['readUInt8', 1], 5125: ['readUInt32LE', 4] };
  const [method, bytes] = kinds[a.componentType], width = widths[a.type];
  const base = 20 + glb.buffer.readUInt32LE(12) + 8 + (v.byteOffset || 0) + (a.byteOffset || 0);
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => glb.buffer[method](base + i * (v.byteStride || width * bytes) + k * bytes)));
}
export function originalColors(short) {
  const glb = readGlb(join(ORIGINALS, short + '.glb')), result = [];
  for (const m of glb.json.meshes) for (const p of m.primitives) {
    const positions = accessorData(glb, p.attributes.POSITION);
    const colors = p.attributes.COLOR_0 === undefined ? positions.map(() => glb.json.materials[p.material].pbrMetallicRoughness.baseColorFactor) : accessorData(glb, p.attributes.COLOR_0);
    const groups = new Map();
    colors.forEach((c, i) => {
      const key = c.map(n => +n.toFixed(5)).join(',');
      if (!groups.has(key)) groups.set(key, { color: c, points: [], material: p.material });
      groups.get(key).points.push(positions[i]);
    });
    for (const group of groups.values()) result.push({ material: group.material, color: group.color, count: group.points.length,
      min: [0, 1, 2].map(k => +Math.min(...group.points.map(v => v[k])).toFixed(5)),
      max: [0, 1, 2].map(k => +Math.max(...group.points.map(v => v[k])).toFixed(5)) });
  }
  return result;
}
function inspect() {
  for (const row of rows()) {
    const { json: j } = readGlb(join(ORIGINALS, row.short + '.glb'));
    console.log(JSON.stringify({ short: row.short, materials: j.materials, nodes: j.nodes,
      meshes: j.meshes.map(m => ({ name: m.name, primitives: m.primitives.map(p => ({ material: p.material, count: j.accessors[p.attributes.POSITION].count, min: j.accessors[p.attributes.POSITION].min, max: j.accessors[p.attributes.POSITION].max })) })) }));
  }
}
function audit() {
  let failed = false;
  let sharedImages;
  for (const row of rows()) {
    const file = join(REFINED, basename(row.path)), glb = readGlb(file), j = glb.json;
    const accessors = j.meshes.flatMap(m => m.primitives.map(p => j.accessors[p.attributes.POSITION]));
    const points = accessors.reduce((sum, a) => sum + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const target = [row.w, row.d, row.h], bytes = statSync(file).size, textures = j.textures?.length || 0;
    const exact = size.every((v, i) => Math.abs(v - target[i]) < 0.000001) && Math.abs(min[1]) < 0.000001 && Math.abs(max[0] + min[0]) < 0.000001 && Math.abs(max[2] + min[2]) < 0.000001;
    const actual = j.meshes.flatMap(m => m.primitives.flatMap(p => accessorData(glb, p.attributes.POSITION)));
    const actualMin = [0, 1, 2].map(k => Math.min(...actual.map(v => v[k]))), actualMax = [0, 1, 2].map(k => Math.max(...actual.map(v => v[k])));
    const actualBoundsMatch = actualMin.every((v, k) => Math.abs(v - min[k]) < 0.000001 && Math.abs(actualMax[k] - max[k]) < 0.000001);
    const originalColorFactors = originalColors(row.short).every(group => j.materials.some(m => group.color.slice(0, 3).every((v, k) => Math.abs(v - m.pbrMetallicRoughness.baseColorFactor[k]) < 0.00000001)));
    const imageHashes = (j.images || []).map(image => {
      const view = j.bufferViews[image.bufferView], offset = 20 + glb.buffer.readUInt32LE(12) + 8 + (view.byteOffset || 0);
      return createHash('sha256').update(glb.buffer.subarray(offset, offset + view.byteLength)).digest('hex');
    });
    sharedImages ||= imageHashes;
    const reusedTextures = JSON.stringify(sharedImages) === JSON.stringify(imageHashes);
    const ok = exact && actualBoundsMatch && originalColorFactors && reusedTextures && points <= 6000 && bytes <= 300000 && textures <= 6;
    failed ||= !ok;
    console.log(JSON.stringify({ short: row.short, KB: +(bytes / 1024).toFixed(2), bytes, points, textures, size, floor: min[1], centered: [max[0] + min[0], max[2] + min[2]], exact, actualBoundsMatch, originalColorFactors, reusedTextures, ok }));
  }
  if (failed) process.exitCode = 1;
}
function render(view = 'front') {
  const refine = join(ORIGINALS, '..');
  const views = view === 'back' ? [['뒤', Math.PI + 0.7]] : [['앞', 0.55]];
  const items = rows().flatMap(row => [
    `${row.name} 원본@2.7@0.57=${join(ORIGINALS, row.short + '.glb')}`,
    `${row.name} 개선@2.7@0.57=${join(REFINED, basename(row.path))}`,
  ]);
  const result = spawnSync(process.execPath, [join(refine, 'ev.cjs'), join(RUN, 'cmp.png'), ...items], { cwd: refine, env: { ...process.env, VIEWS: JSON.stringify(views) }, stdio: 'inherit' });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'inspect') inspect();
  else if (process.argv[2] === 'colors') for (const row of rows()) console.log(JSON.stringify({ short: row.short, colors: originalColors(row.short) }));
  else if (process.argv[2] === 'parts') for (const row of rows()) {
    const glb = readGlb(join(ORIGINALS, row.short + '.glb'));
    console.log(row.short);
    for (const m of glb.json.meshes) for (const p of m.primitives) {
      const points = accessorData(glb, p.attributes.POSITION);
      if (points.length > 900) continue;
      const pieces = [];
      for (let i = 0; i < points.length; i += 36) {
        const ps = points.slice(i, i + 36);
        pieces.push({ from: i, min: [0, 1, 2].map(k => +Math.min(...ps.map(p => p[k])).toFixed(5)), max: [0, 1, 2].map(k => +Math.max(...ps.map(p => p[k])).toFixed(5)) });
      }
      console.log(JSON.stringify({ material: p.material, pieces }));
    }
  }
  else if (process.argv[2] === 'audit') audit();
  else if (process.argv[2] === 'render') render(process.argv[3]);
  else throw Error('Use inspect or audit');
}
