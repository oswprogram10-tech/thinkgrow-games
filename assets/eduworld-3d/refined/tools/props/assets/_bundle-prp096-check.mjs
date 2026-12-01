import { spawnSync } from 'node:child_process';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rows, readGlb, original, originalParts, RUN, ORIGINALS } from './_bundle-prp096-source.mjs';

const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const REFINED = resolve(TOOLS, '..');
const REFINE = resolve(ORIGINALS, '..');
const models = rows();

function execute(command, args, options = {}) {
  const p = spawnSync(command, args, { stdio: 'inherit', ...options });
  if (p.status !== 0) throw new Error(`${command} exited ${p.status}`);
}

if (process.argv.includes('--build')) {
  for (const row of models) execute(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS });
}

if (process.argv.includes('--render') || process.argv.includes('--back')) {
  const views = process.argv.includes('--back') ? [['뒤', Math.PI + .7]] : [['앞', .55]];
  const args = ['ev.cjs', `${RUN}/cmp.png`];
  for (const row of models) args.push(`${row.name} 원본@3.1@0.7=${ORIGINALS}/${row.short}.glb`, `${row.name} 개선@3.1@0.7=${REFINED}/${basename(row.path)}`);
  execute(process.execPath, args, { cwd: REFINE, env: { ...process.env, VIEWS: JSON.stringify(views) } });
}

let failed = false;
for (const row of models) {
  const glb = readGlb(`${REFINED}/${basename(row.path)}`), { json } = glb;
  const accessors = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
  const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k]))), max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
  const points = accessors.reduce((sum, a) => sum + a.count, 0);
  const actual = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const expected = [row.w, row.d, row.h];
  const exact = actual.every((v, k) => Math.abs(v - expected[k]) < .00001);
  const centered = Math.abs(min[0] + max[0]) < .00001 && Math.abs(min[2] + max[2]) < .00001;
  const textures = json.textures?.length || 0;
  const pass = points <= 6000 && glb.bytes <= 300000 && textures <= 6 && exact && centered && Math.abs(min[1]) < .00001;
  if (!pass) failed = true;
  const source = originalParts(original(row.short));
  const sourceColours = [...new Set(source.map(p => JSON.stringify(p.colour)))].map(c => JSON.parse(c));
  console.log(JSON.stringify({ short: row.short, KB: +(glb.bytes / 1024).toFixed(1), bytes: glb.bytes, points, textures, size: actual.map(v => +v.toFixed(7)), expected, min, max, exact, centered, pass, sourceColours }));
}
if (failed) process.exitCode = 1;
