import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import { rows, RUN, ORIGINAL, REFINED } from './_bundle-prp087-audit.mjs';

const args = ['ev.cjs', `${RUN}/cmp.png`];
const distance = process.argv.includes('--close') ? 5.2 : 7.6;
for (const row of rows) {
  args.push(`${row.name} 원본@${distance}@0.58=${ORIGINAL}/${row.short}.glb`);
  args.push(`${row.name} 개선@${distance}@0.58=${REFINED}/${basename(row.path)}`);
}
const result = spawnSync('node', args, {
  cwd: '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine',
  stdio: 'inherit',
  env: { ...process.env, ...(process.argv.includes('--front') ? { VIEWS: '[["앞",0.55]]' } : {}) },
});
if (result.status !== 0) process.exit(result.status || 1);
console.log(`${RUN}/cmp.png`);
