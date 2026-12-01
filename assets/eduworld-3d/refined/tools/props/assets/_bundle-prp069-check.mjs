import { readFileSync, statSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${ROOT}/oc/runs/prp069`;
const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const REFINED = resolve(TOOLS, '..');
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function parse(file) {
  const b = readFileSync(file);
  return { b, g: JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))) };
}
function run(args, cwd) {
  const p = spawnSync(process.execPath, args, { cwd, stdio: 'inherit' });
  if (p.status !== 0) process.exit(p.status || 1);
}
const mode = process.argv[2];
if (mode === '--original') {
  for (const r of rows) {
    const { g } = parse(`${ROOT}/refine/orig-bld/${r.short}.glb`);
    console.log(JSON.stringify({ short: r.short, materials: g.materials,
      nodes: g.nodes,
      meshes: g.meshes.map(m => ({ name: m.name, parts: m.primitives.map(p => {
        const a = g.accessors[p.attributes.POSITION];
        return { mat: p.material, points: a.count, min: a.min, max: a.max };
      }) })) }));
  }
} else if (mode === '--build') {
  for (const r of rows) run(['build.mjs', '--asset', r.id], TOOLS);
} else if (mode === '--compare') {
  const args = ['ev.cjs', `${RUN}/cmp.png`];
  for (const r of rows) args.push(`${r.name} 원본@3.2@0.76=orig-bld/${r.short}.glb`,
    `${r.name} 개선@3.2@0.76=${REFINED}/${basename(r.path)}`);
  run(args, `${ROOT}/refine`);
  console.log(`${RUN}/cmp.png`);
} else if (mode === '--report') {
  for (const r of rows) {
    const path = `${REFINED}/${basename(r.path)}`;
    const { g } = parse(path);
    const positions = g.meshes.flatMap(m => m.primitives.map(p => g.accessors[p.attributes.POSITION]));
    const points = positions.reduce((s, a) => s + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const target = [r.w, r.d, r.h];
    const centered = Math.abs(min[0] + max[0]) < 1e-6 && Math.abs(min[2] + max[2]) < 1e-6;
    const exact = size.every((v, i) => Math.abs(v - target[i]) < 1e-6) && Math.abs(min[1]) < 1e-6 && centered;
    const bytes = statSync(path).size;
    const result = { short: r.short, KB: +(bytes / 1024).toFixed(2), bytes, points,
      textures: g.textures?.length || 0, size, catalog: target, floor: min[1], centered, exact,
      materials: g.materials.map(m => ({ name: m.name, color: m.pbrMetallicRoughness.baseColorFactor })) };
    console.log(JSON.stringify(result));
    if (!exact || points > 6000 || bytes > 300000 || (g.textures?.length || 0) > 6) process.exitCode = 1;
  }
} else throw new Error('Use --original, --build, --compare, or --report');
