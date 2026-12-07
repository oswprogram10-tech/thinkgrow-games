import { spawnSync } from 'node:child_process';
import { basename, join } from 'node:path';
import { rows, RUN, REFINED } from './_bundle-prp067-check.mjs';

const TOOLS = join(REFINED, 'tools');
const VIEWER = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
function run(args, cwd) {
  const result = spawnSync(process.execPath, args, { cwd, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}
if (process.argv[2] === 'build') {
  for (const row of rows()) run(['build.mjs', '--asset', row.id], TOOLS);
} else if (process.argv[2] === 'render') {
  const items = rows().flatMap((row) => [
    `${row.name} 원본@5.8@0.76=orig-bld/${row.short}.glb`,
    `${row.name} 개선@5.8@0.76=${join(REFINED, basename(row.path))}`,
  ]);
  run(['ev.cjs', join(RUN, 'cmp.png'), ...items], VIEWER);
}
