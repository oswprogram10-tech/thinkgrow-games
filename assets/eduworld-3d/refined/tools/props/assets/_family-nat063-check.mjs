// Family-local build, visual comparison and strict GLB budget verification.
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { spawnSync } from 'node:child_process';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const tools = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/tools';
const refined = join(tools, '..');
const rows = readFileSync(join(scratch, 'oc/runs/nat063/list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function glb(file) {
  const buffer = readFileSync(file);
  const length = buffer.readUInt32LE(12);
  return { buffer, json: JSON.parse(buffer.subarray(20, 20 + length).toString('utf8')), binary: buffer.subarray(28 + length) };
}
function run(args, cwd) {
  const result = spawnSync(process.execPath, args, { cwd, stdio: 'inherit', env: process.env });
  if (result.status !== 0) process.exit(result.status || 1);
}
const mode = process.argv[2];
if (mode === 'originals') {
  for (const row of rows.filter((_, i) => i % 2 === 0)) {
    const { json } = glb(join(scratch, 'refine/orig-bld', row.short + '.glb'));
    console.log(JSON.stringify({ name: row.name, materials: json.materials?.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor })), points: json.meshes.flatMap(m => m.primitives).reduce((s, p) => s + json.accessors[p.attributes.POSITION].count, 0) }));
  }
} else if (mode === 'build') {
  for (const row of rows) run(['build.mjs', '--asset', row.id], tools);
} else if (mode === 'render-missing') {
  const selection = [12, 14, 16, 18, 20];
  run(['ev.cjs', join(scratch, 'oc/runs/nat063/cmp.png'), ...selection.map(i => `${rows[i].name.split(' · ')[0]} 원본@1.7@0.12=${join(scratch, 'refine/orig-bld', rows[i].short + '.glb')}`)], join(scratch, 'refine'));
} else if (mode === 'render' || mode === 'render-other' || mode === 'render-wide') {
  const selection = mode === 'render' ? [0, 2, 8, 12, 16, 20] : mode === 'render-wide' ? [1, 3, 7, 11, 15, 19] : [4, 6, 10, 14, 18];
  const items = selection.flatMap(i => {
    const row = rows[i], name = row.name.split(' · ')[0], distance = Math.max(row.w, row.d) * 1.85 + .2;
    return [`${name} 원본@${distance}@${row.h * .45}=${join(scratch, 'refine/orig-bld', row.short + '.glb')}`, `${name} 개선@${distance}@${row.h * .45}=${join(refined, basename(row.path))}`];
  });
  process.env.VIEWS = JSON.stringify([['앞', .55]]);
  run(['ev.cjs', join(scratch, 'oc/runs/nat063/cmp.png'), ...items], join(scratch, 'refine'));
} else if (mode === 'check') {
  const results = [];
  for (const row of rows) {
    const { buffer, json, binary } = glb(join(refined, basename(row.path)));
    const primitives = json.meshes.flatMap(m => m.primitives);
    const positions = primitives.map(p => json.accessors[p.attributes.POSITION]);
    const points = positions.reduce((sum, a) => sum + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const exact = size.every((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) < 1e-5);
    const centered = Math.abs(min[0] + max[0]) < 1e-5 && Math.abs(min[2] + max[2]) < 1e-5 && Math.abs(min[1]) < 1e-6;
    const textureSizes = (json.images || []).map(image => {
      const view = json.bufferViews[image.bufferView], imageBytes = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
      if (image.mimeType !== 'image/png') throw Error('Expected family opaque PNG textures.');
      return [imageBytes.readUInt32BE(16), imageBytes.readUInt32BE(20)];
    });
    const opaque = json.materials.every(m => (!m.alphaMode || m.alphaMode === 'OPAQUE') && (m.pbrMetallicRoughness.baseColorFactor?.[3] ?? 1) === 1);
    const source = readFileSync(join(tools, 'props/assets', row.short + '.mjs'), 'utf8');
    const wrapper = source === "export { default } from './_family-nat063.mjs';\n";
    const ok = points <= 2500 && buffer.length <= 120 * 1024 && (json.textures?.length || 0) <= 4 && textureSizes.every(s => s.every(n => n >= 128 && n <= 256)) && exact && centered && opaque && wrapper;
    const result = { short: row.short, name: row.name, KB: +(buffer.length / 1024).toFixed(2), points, dimensions: size.map(v => +v.toFixed(4)), textures: textureSizes, exact, centered, opaque, wrapper, ok };
    results.push(result);
    console.log(JSON.stringify(result));
  }
  console.log(JSON.stringify({ total: results.length, KB: [Math.min(...results.map(r => r.KB)), Math.max(...results.map(r => r.KB))], points: [Math.min(...results.map(r => r.points)), Math.max(...results.map(r => r.points))], allPassed: results.every(r => r.ok) }));
  if (results.some(r => !r.ok)) process.exit(1);
} else throw Error('Use originals, build, render-missing, render, render-other, render-wide, or check.');
