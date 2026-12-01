// Scoped, serial build/render and binary budget inspection for this family only.
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = join(root, 'oc/runs/nat055');
const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = join(tools, '..');
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const samples = [0, 1, 4, 9, 12, 14].map(i => rows[i]);
function execute(args, env = {}) {
  const result = spawnSync(process.execPath, args, { cwd: tools, stdio: 'inherit', env: { ...process.env, ...env } });
  if (result.status !== 0) throw Error(`Command failed: ${args.join(' ')}`);
}
function parse(file) {
  const buffer = readFileSync(file);
  const jsonLength = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString());
  const start = 28 + jsonLength;
  return { buffer, json, start };
}
const mode = process.argv[2];
if (mode === 'originals') {
  for (const row of rows) {
    const { json: g } = parse(join(root, 'refine/orig-bld', row.short + '.glb'));
    console.log(JSON.stringify({ name: row.name, materials: g.materials?.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor })), meshes: g.meshes?.length }));
  }
} else if (mode === 'build') {
  const chosen = process.argv[3] === 'samples' ? samples : rows;
  for (const row of chosen) execute([join(tools, 'build.mjs'), '--asset', row.id]);
} else if (mode === 'compare' || mode === 'remaining-originals' || mode === 'gallery') {
  const selected = mode === 'remaining-originals' ? [5, 7, 11, 13, 15, 17].map(i => rows[i]) : mode === 'gallery' ? rows : samples;
  const args = [];
  for (const row of selected) {
    const label = row.name.split(' · ')[0];
    const distance = Math.max(row.w, row.d, row.h) * 2.6;
    if (mode !== 'gallery') args.push(`${label} 원본@${distance}@${row.h * 0.44}=${join(root, 'refine/orig-bld', row.short + '.glb')}`);
    if (mode !== 'remaining-originals') args.push(`${label} 개선@${distance}@${row.h * 0.44}=${join(refined, basename(row.path))}`);
  }
  execute([join(root, 'refine/ev.cjs'), join(run, mode === 'compare' ? 'cmp.png' : mode + '.png'), ...args], { VIEWS: JSON.stringify([['앞', 0.55]]) });
} else if (mode === 'audit') {
  let failed = false;
  const report = [];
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
      const v = g.bufferViews[image.bufferView];
      const b = buffer.subarray(start + v.byteOffset, start + v.byteOffset + v.byteLength);
      if (image.mimeType === 'image/png') return [b.readUInt32BE(16), b.readUInt32BE(20)];
      for (let i = 2; i < b.length - 9;) {
        if (b[i] !== 255) { i++; continue; }
        const marker = b[i + 1];
        if ([192, 193, 194].includes(marker)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
        i += 2 + b.readUInt16BE(i + 2);
      }
      return [0, 0];
    });
    const wrapper = readFileSync(join(tools, 'props/assets', row.short + '.mjs'), 'utf8');
    const ok = points <= 2500 && buffer.length <= 120 * 1024 && sizeOK && (g.textures?.length || 0) <= 4 && imageSizes.every(s => s.every(x => x >= 128 && x <= 256)) && g.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE') && wrapper === "export { default } from './_family-nat055.mjs';\n";
    failed ||= !ok;
    const result = { short: row.short, KB: +(buffer.length / 1024).toFixed(2), points, size: got.map(x => +x.toFixed(4)), floor: +min[1].toFixed(7), textures: imageSizes, ok };
    report.push(result); console.log(JSON.stringify(result));
  }
  console.log(JSON.stringify({ models: report.length, KB: [Math.min(...report.map(r => r.KB)), Math.max(...report.map(r => r.KB))], points: [Math.min(...report.map(r => r.points)), Math.max(...report.map(r => r.points))], passed: !failed }));
  if (failed) process.exitCode = 1;
} else throw Error('Use originals, build [samples], compare, remaining-originals, gallery, or audit.');
