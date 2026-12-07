import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import { rows, ORIG, REFINED, RUN } from './_bundle-prp088-inspect.mjs';

const viewer = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const detail = process.argv.includes('--detail'), back = process.argv.includes('--back');
const args = ['ev.cjs', `${RUN}/cmp.png`];
for (const row of rows) {
  const distance = detail && row.short.startsWith('path-paving-') ? 5.9 : 22.8;
  args.push(`${row.name} 원본@${distance}@0.05=${ORIG}/${row.short}.glb`);
  args.push(`${row.name} 개선@${distance}@0.05=${REFINED}/${basename(row.path)}`);
}
// One common view puts each original directly beside its refinement.
const result = spawnSync(process.execPath, args, {
  cwd: viewer,
  env: { ...process.env, VIEWS: JSON.stringify([[back ? '뒤' : '앞', back ? Math.PI + .7 : .55]]) },
  stdio: 'inherit',
});
process.exit(result.status ?? 1);
