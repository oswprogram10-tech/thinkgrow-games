// Family-local build, visual-review, and binary-budget checks. No shared files are changed.
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = join(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = join(scratch, 'oc/runs/nat074');
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function glb(file) {
  const buffer = readFileSync(file);
  const length = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + length).toString().trim());
  const bin = buffer.subarray(28 + length);
  return { buffer, json, bin };
}

function execute(args, cwd = tools, env = process.env) {
  const p = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (p.status !== 0) throw Error(`Command failed (${p.status}): node ${args.join(' ')}`);
}

const [mode = 'audit', ...filters] = process.argv.slice(2);
const selected = filters.length ? rows.filter(r => filters.some(f => r.short.includes(f))) : rows;

if (mode === 'originals') {
  for (const r of selected) {
    const { buffer, json } = glb(join(scratch, 'refine/orig-bld', r.short + '.glb'));
    console.log(JSON.stringify({ short: r.short, kb: +(buffer.length / 1024).toFixed(1),
      materials: json.materials?.map(m => ({ name: m.name, ...m.pbrMetallicRoughness })),
      nodes: json.nodes?.slice(0, 2),
      points: json.meshes.flatMap(m => m.primitives).reduce((s, p) => s + json.accessors[p.attributes.POSITION].count, 0) }));
  }
} else if (mode === 'build') {
  for (const r of selected) execute(['build.mjs', '--asset', r.id]);
} else if (mode === 'render') {
  // All five species plus one asymmetric form; each original is directly beside its replacement.
  const samples = rows.filter((_, i) => i % 3 === 0 || i === 8);
  const items = [];
  for (const r of samples) {
    const dist = (r.h * 2.42).toFixed(2), ly = (r.h * .51).toFixed(2);
    items.push(`${r.name} 원본@${dist}@${ly}=orig-bld/${r.short}.glb`);
    items.push(`${r.name} 개선@${dist}@${ly}=${join(refined, basename(r.path))}`);
  }
  execute(['ev.cjs', join(run, 'cmp.png'), ...items], join(scratch, 'refine'),
    { ...process.env, VIEWS: JSON.stringify([['앞', .55]]) });
  console.log(join(run, 'cmp.png'));
} else if (mode === 'audit') {
  let minKB = Infinity, maxKB = 0, minPoints = Infinity, maxPoints = 0;
  let expectedTextures;
  for (const r of selected) {
    const { buffer, json, bin } = glb(join(refined, basename(r.path)));
    const ps = json.meshes.flatMap(m => m.primitives);
    const points = ps.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const p of ps) {
      const a = json.accessors[p.attributes.POSITION], v = json.bufferViews[a.bufferView];
      const start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || 12;
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const x = bin.readFloatLE(start + i * stride + k * 4);
        if (!Number.isFinite(x)) throw Error('Non-finite position: ' + r.short);
        min[k] = Math.min(min[k], x); max[k] = Math.max(max[k], x);
      }
    }
    const actual = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    if (actual.some((v, i) => Math.abs(v - [r.w, r.d, r.h][i]) > .00001) ||
        Math.abs(min[1]) > .00001 || Math.abs(min[0] + max[0]) > .00001 ||
        Math.abs(min[2] + max[2]) > .00001) throw Error('Incorrect exact box: ' + r.short);
    if (points > 6000 || buffer.length > 300 * 1024 || json.textures.length > 4) throw Error('Budget exceeded: ' + r.short);
    if (json.materials.some(m => (m.alphaMode && m.alphaMode !== 'OPAQUE') || m.pbrMetallicRoughness.baseColorFactor[3] !== 1)) throw Error('Transparent material');
    const textureBytes = [];
    for (const image of json.images) {
      const v = json.bufferViews[image.bufferView], data = bin.subarray(v.byteOffset, v.byteOffset + v.byteLength);
      const meta = await sharp(data).metadata();
      if (meta.width < 128 || meta.height < 128 || meta.width > 256 || meta.height > 256 || meta.hasAlpha) throw Error('Invalid texture');
      textureBytes.push(data.toString('base64'));
    }
    expectedTextures ??= textureBytes;
    if (JSON.stringify(textureBytes) !== JSON.stringify(expectedTextures)) throw Error('Family textures are not reused');
    const wrapper = readFileSync(join(tools, 'props/assets', r.short + '.mjs'), 'utf8');
    if (wrapper !== "export { default } from './_family-nat074.mjs';\n") throw Error('Invalid wrapper');
    const kb = buffer.length / 1024;
    minKB = Math.min(minKB, kb); maxKB = Math.max(maxKB, kb);
    minPoints = Math.min(minPoints, points); maxPoints = Math.max(maxPoints, points);
    console.log(`${r.short}: ${points} points, ${kb.toFixed(1)} KB; ${actual.map(v => v.toFixed(4)).join(' x ')}; y=0, centred; ${json.textures.length} opaque shared textures`);
  }
  console.log(`PASS ${selected.length} models: ${minPoints}–${maxPoints} points; ${minKB.toFixed(1)}–${maxKB.toFixed(1)} KB`);
} else throw Error('Unknown mode: ' + mode);
