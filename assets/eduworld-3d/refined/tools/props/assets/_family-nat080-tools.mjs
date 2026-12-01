// Family-local build, comparison and budget checks; never touches another family.
import { readFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/nat080';
const REF = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function run(script, args, cwd, env = process.env) {
  const result = spawnSync(process.execPath, [script, ...args], { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`${script} exited ${result.status}`);
}
function parse(path) {
  const b = readFileSync(path), j = JSON.parse(b.subarray(20, 20+b.readUInt32LE(12)).toString());
  return { b, j };
}
function audit() {
  let failed = false;
  const out = rows.map(row => {
    const path = `${ROOT}/${basename(row.path)}`, { b, j } = parse(path);
    const prims = j.meshes.flatMap(m => m.primitives), acc = prims.map(p => j.accessors[p.attributes.POSITION]);
    const points = acc.reduce((n, a) => n+a.count, 0), kb = b.length/1024;
    const min = [0, 1, 2].map(k => Math.min(...acc.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...acc.map(a => a.max[k])));
    const dims = [max[0]-min[0], max[2]-min[2], max[1]-min[1]];
    const boundError = Math.max(...dims.map((v, k) => Math.abs(v-[row.w, row.d, row.h][k])), Math.abs(min[1]), Math.abs(min[0]+max[0]), Math.abs(min[2]+max[2]));
    const opaque = j.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
    const wrapper = readFileSync(fileURLToPath(new URL(`./${row.short}.mjs`, import.meta.url)), 'utf8');
    const ok = points <= 6000 && b.length <= 300*1024 && boundError < .00001 && (j.textures?.length ?? 0) <= 4 && opaque && wrapper === "export { default } from './_family-nat080.mjs';\n";
    if (!ok) failed = true;
    return { name: row.name, short: row.short, KB: +kb.toFixed(2), points, size: dims.map(v => +v.toFixed(4)).join(' x '), boundError, textures: j.textures?.length ?? 0, opaque, ok };
  });
  console.table(out.map(({short, boundError, ...r}) => r));
  console.log(JSON.stringify({ models: out.length, KB: [Math.min(...out.map(r => r.KB)), Math.max(...out.map(r => r.KB))], points: [Math.min(...out.map(r => r.points)), Math.max(...out.map(r => r.points))], pass: !failed }));
  if (failed) process.exitCode = 1;
}
const [command, ...args] = process.argv.slice(2);
if (command === 'build') {
  const chosen = args.length ? rows.filter(r => args.some(a => r.short.includes(a))) : rows;
  for (const row of chosen) run('build.mjs', ['--asset', row.id], `${ROOT}/tools`);
} else if (command === 'render') {
  // Exactly five species, original/refined in adjacent columns, at identical camera settings.
  const form = args[0] ?? '001', out = args[1] ?? `${RUN}/cmp.png`;
  const chosen = rows.filter(r => r.short.includes(`-${form}-`));
  const items = chosen.flatMap(r => [
    `${r.name} 원본@11.7@2.25=${REF}/orig-bld/${r.short}.glb`,
    `${r.name} 개선@11.7@2.25=${ROOT}/${basename(r.path)}`,
  ]);
  run(`${REF}/ev.cjs`, [out, ...items], REF, { ...process.env, VIEWS: JSON.stringify([['앞', .55]]) });
  console.log(`Comparison: ${out} (${statSync(out).size} bytes)`);
} else if (command === 'audit') audit();
else if (command === 'originals') {
  for (const row of rows.filter(r => r.short.includes('-001-'))) {
    const { j } = parse(`${REF}/orig-bld/${row.short}.glb`);
    console.log(row.name, JSON.stringify(j.materials));
  }
} else throw new Error('Use build [short-filter...], render [001|002|003] [output], audit, or originals');
