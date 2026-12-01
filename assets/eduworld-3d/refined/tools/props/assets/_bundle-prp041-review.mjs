// Bundle-local runner. Synchronous children guarantee just one build or renderer at a time.
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const HERE = fileURLToPath(new URL('../../', import.meta.url));
const REFINED = resolve(HERE, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/prp041`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name] = line.split('\t');
  return { id, short, path, name };
});
function run(args, cwd, env = process.env) {
  const child = spawnSync(process.execPath, args, { cwd, stdio: 'inherit', env });
  if (child.error) throw child.error;
  if (child.status !== 0) process.exit(child.status || 1);
}
if (process.argv[2] === 'build') {
  for (const row of rows) run(['build.mjs', '--asset', row.id], HERE);
} else if (process.argv[2] === 'render') {
  const args = rows.flatMap(row => [
    `${row.name} 원본@3.4@0.81=orig-bld/${row.short}.glb`,
    `${row.name} 개선@3.4@0.81=${REFINED}/${basename(row.path)}`,
  ]);
  run(['ev.cjs', `${RUN}/cmp.png`, ...args], `${SCRATCH}/refine`, { ...process.env, VIEWS: '[["앞",0.55]]' });
} else if (process.argv[2] === 'back') {
  run(['ev.cjs', `${RUN}/back.png`, ...rows.map(row => `${row.name}@3.4@0.81=${REFINED}/${basename(row.path)}`)],
    `${SCRATCH}/refine`, { ...process.env, VIEWS: '[["뒤",3.84]]' });
} else {
  throw Error('Use build, render, or back');
}
