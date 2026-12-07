// Serial builds and visual/binary inspection, scoped to the seventeen nat058 shrubs.
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = join(scratch, 'oc/runs/nat058');
const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = join(tools, '..');
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const samples = [0, 1, 4, 5, 8, 16].map(i => rows[i]);
function execute(args, env = {}) {
  const result = spawnSync(process.execPath, args, { cwd: tools, stdio: 'inherit', env: { ...process.env, ...env } });
  if (result.status !== 0) throw Error(`Command failed: ${args.join(' ')}`);
}
function parse(file) {
  const buffer = readFileSync(file), jsonLength = buffer.readUInt32LE(12);
  return { buffer, json: JSON.parse(buffer.subarray(20, 20 + jsonLength).toString()), start: 28 + jsonLength };
}
const mode = process.argv[2];
if (mode === 'originals') {
  for (const row of rows) {
    const { json: g } = parse(join(scratch, 'refine/orig-bld', row.short + '.glb'));
    console.log(JSON.stringify({ name: row.name, materials: g.materials?.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor })) }));
  }
} else if (mode === 'build') {
  const chosen = process.argv[3] === 'samples' ? samples : process.argv[3] ? rows.filter(r => r.short === process.argv[3]) : rows;
  if (!chosen.length) throw Error('No matching shrubs');
  for (const row of chosen) execute([join(tools, 'build.mjs'), '--asset', row.id]);
} else if (['compare', 'remaining', 'original-remaining', 'gallery', 'back'].includes(mode)) {
  const chosen = mode === 'remaining' || mode === 'original-remaining' ? [9, 11, 13].map(i => rows[i]) : mode === 'gallery' ? rows : samples;
  const args = [];
  for (const row of chosen) {
    const label = row.name.split(' · ')[0] + (row.name.includes('비대칭') ? ' 무리형' : ' 기본형');
    const distance = Math.max(row.w, row.d, row.h * 1.15) * 2.45;
    if (mode !== 'gallery') args.push(`${label} 원본@${distance}@${row.h * .46}=${join(scratch, 'refine/orig-bld', row.short + '.glb')}`);
    if (mode !== 'original-remaining') args.push(`${label} 개선@${distance}@${row.h * .46}=${join(refined, basename(row.path))}`);
  }
  const views = mode === 'back' ? [['뒤', Math.PI + .7]] : [['앞', .55]];
  execute([join(scratch, 'refine/ev.cjs'), join(run, mode === 'compare' ? 'cmp.png' : `${mode}.png`), ...args], { VIEWS: JSON.stringify(views) });
} else if (mode === 'audit') {
  let failed = false;
  const report = [], atlasHashes = new Set();
  for (const row of rows) {
    const { json: g, buffer, start } = parse(join(refined, basename(row.path)));
    const primitives = g.meshes.flatMap(m => m.primitives);
    const points = primitives.reduce((sum, p) => sum + g.accessors[p.attributes.POSITION].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const p of primitives) {
      const a = g.accessors[p.attributes.POSITION], v = g.bufferViews[a.bufferView];
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const x = buffer.readFloatLE(start + (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12) + k * 4);
        if (!Number.isFinite(x)) throw Error('Nonfinite position: ' + row.short);
        min[k] = Math.min(min[k], x); max[k] = Math.max(max[k], x);
      }
    }
    const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const sizeOK = got.every((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) < 1e-6) && Math.abs(min[1]) < 1e-7 && Math.abs(max[0] + min[0]) < 1e-7 && Math.abs(max[2] + min[2]) < 1e-7;
    const imageSizes = (g.images || []).map(image => {
      const v = g.bufferViews[image.bufferView], b = buffer.subarray(start + v.byteOffset, start + v.byteOffset + v.byteLength);
      atlasHashes.add(createHash('sha256').update(b).digest('hex'));
      if (image.mimeType !== 'image/png') throw Error('Expected the shared opaque PNG atlas');
      return [b.readUInt32BE(16), b.readUInt32BE(20)];
    });
    const wrapper = readFileSync(join(tools, 'props/assets', row.short + '.mjs'), 'utf8');
    const ok = points <= 4000 && buffer.length <= 200 * 1024 && sizeOK && (g.textures?.length || 0) <= 4 && imageSizes.every(s => s.every(x => x >= 128 && x <= 256)) && g.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE') && wrapper === "export { default } from './_family-nat058.mjs';\n";
    failed ||= !ok;
    const result = { short: row.short, KB: +(buffer.length / 1024).toFixed(2), points, size: got.map(x => +x.toFixed(4)), floor: +min[1].toFixed(7), textures: imageSizes, ok };
    report.push(result); console.log(JSON.stringify(result));
  }
  console.log(JSON.stringify({ models: report.length, KB: [Math.min(...report.map(r => r.KB)), Math.max(...report.map(r => r.KB))], points: [Math.min(...report.map(r => r.points)), Math.max(...report.map(r => r.points))], distinctTexturesAcrossFamily: atlasHashes.size, passed: !failed }));
  if (failed) process.exitCode = 1;
} else throw Error('Use originals, build [samples|short], compare, remaining, original-remaining, gallery, back, or audit.');
