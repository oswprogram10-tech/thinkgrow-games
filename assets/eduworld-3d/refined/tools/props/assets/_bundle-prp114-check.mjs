// Sequential bundle-only runner; no builds or renders overlap.
import { spawnSync } from 'node:child_process';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rows, audit, RUN, REFINE, OUTPUT } from './_bundle-prp114-audit.mjs';

const tools = fileURLToPath(new URL('../../', import.meta.url));
function run(args, cwd, env = process.env) {
  const result = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw Error('Command failed: node ' + args.join(' '));
}
const mode = process.argv[2];
if (mode === 'build') for (const row of rows()) run(['build.mjs', '--asset', row.id], tools);
if (mode === 'render' || mode === 'front') {
  const args = rows().flatMap(row => [
    `${row.name} 원본@2.4@0.4=orig-bld/${row.short}.glb`,
    `${row.name} 개선@2.4@0.4=${join(OUTPUT, basename(row.path))}`,
  ]);
  run(['ev.cjs', join(RUN, 'cmp.png'), ...args], REFINE,
    mode === 'front' ? { ...process.env, VIEWS: JSON.stringify([['앞', 0.55]]) } : process.env);
}
if (mode === 'check' || mode === 'build') for (const row of rows()) {
  const result = audit(join(OUTPUT, basename(row.path)));
  const correctSize = [row.w, row.d, row.h].every((v, k) => Math.abs(v - result.size[k]) < 0.00003);
  const centered = Math.abs(result.min[0] + result.max[0]) < 0.00002 && Math.abs(result.min[2] + result.max[2]) < 0.00002;
  const pass = result.bytes <= 300000 && result.points <= 6000 && result.textures <= 6 && correctSize && centered && Math.abs(result.min[1]) < 0.00001;
  console.log(JSON.stringify({ short: row.short, ...result, pass }));
  if (!pass) process.exitCode = 1;
}
