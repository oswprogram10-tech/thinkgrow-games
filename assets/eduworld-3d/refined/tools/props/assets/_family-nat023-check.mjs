// Family-only sequential build, comparison and GLB budget checks.
import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/nat023';
const review = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const tools = resolve(dirname(fileURLToPath(import.meta.url)), '../..'), refined = resolve(tools, '..');
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t'); return { id, short, path, name, w: +w, d: +d, h: +h };
});
function glb(file) {
  const data = readFileSync(file), jsonLength = data.readUInt32LE(12), json = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  return { data, json, binary: data.subarray(28 + jsonLength) };
}
function execute(args, cwd, env = {}) {
  const result = spawnSync(process.execPath, args, { cwd, stdio: 'inherit', env: { ...process.env, ...env } });
  if (result.status !== 0) throw new Error(`Command failed (${result.status}): ${args.join(' ')}`);
}
const mode = process.argv[2] || 'check';
const selection = process.argv[3] ? process.argv[3].split(',').map(Number) : [0, 2, 4, 8, 10, 20];
if (mode === 'build') {
  for (const row of rows) execute(['build.mjs', '--asset', row.id], tools);
} else if (mode === 'render') {
  const items = selection.flatMap((index) => {
    const row = rows[index], label = row.name.split(' · ')[0], dist = row.w > 0.8 ? 1.8 : 1.25;
    return [`${label} 원본@${dist}@${row.h / 2}=orig-bld/${row.short}.glb`, `${label} 개선@${dist}@${row.h / 2}=${refined}/${basename(row.path)}`];
  });
  execute(['ev.cjs', `${run}/cmp.png`, ...items], review, { VIEWS: '[["앞",0.55]]' });
  console.log(`Comparison: ${run}/cmp.png`);
} else if (mode === 'originals') {
  for (const row of rows.filter((_, i) => i % 2 === 0)) {
    const { json } = glb(`${review}/orig-bld/${row.short}.glb`);
    console.log(row.name, JSON.stringify(json.materials.map((m) => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor }))));
  }
} else if (mode === 'check') {
  const stats = [];
  for (const row of rows) {
    const { data, json, binary } = glb(`${refined}/${basename(row.path)}`);
    const positions = json.meshes.flatMap((mesh) => mesh.primitives.map((p) => json.accessors[p.attributes.POSITION]));
    const points = positions.reduce((n, a) => n + a.count, 0), kb = data.length / 1024;
    const min = [0, 1, 2].map((k) => Math.min(...positions.map((a) => a.min[k]))), max = [0, 1, 2].map((k) => Math.max(...positions.map((a) => a.max[k])));
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], expected = [row.w, row.d, row.h];
    const dims = size.every((v, k) => Math.abs(v - expected[k]) < 0.000002);
    const centered = Math.abs(min[1]) < 0.000002 && Math.abs(min[0] + max[0]) < 0.000002 && Math.abs(min[2] + max[2]) < 0.000002;
    const textureOK = (json.images?.length || 0) <= 4 && (json.images || []).every((im) => {
      const view = json.bufferViews[im.bufferView], png = binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      return im.mimeType === 'image/png' && [128, 256].includes(png.readUInt32BE(16)) && [128, 256].includes(png.readUInt32BE(20)) && png[25] !== 6;
    });
    const opaque = json.materials.every((m) => (!m.alphaMode || m.alphaMode === 'OPAQUE') && m.pbrMetallicRoughness.baseColorFactor[3] === 1);
    const wrapper = readFileSync(`${tools}/props/assets/${row.short}.mjs`, 'utf8') === "export { default } from './_family-nat023.mjs';\n";
    const valid = dims && centered && textureOK && opaque && wrapper && points <= 2500 && data.length <= 120 * 1024;
    console.log(`${valid ? 'PASS' : 'FAIL'} ${row.name}: ${points} points, ${kb.toFixed(2)} KB, ${size.map((v) => v.toFixed(4)).join(' x ')}; textures=${json.images?.length || 0}`);
    if (!valid) throw new Error(JSON.stringify({ short: row.short, dims, centered, textureOK, opaque, wrapper, points, kb }));
    stats.push({ points, kb });
  }
  console.log(`ALL ${stats.length} PASS; ${Math.min(...stats.map((s) => s.points))}–${Math.max(...stats.map((s) => s.points))} points; ${Math.min(...stats.map((s) => s.kb)).toFixed(2)}–${Math.max(...stats.map((s) => s.kb)).toFixed(2)} KB`);
} else throw new Error(`Unknown mode: ${mode}`);
