import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { rows, RUN, REFINED } from './_bundle-prp103-inspect.mjs';

const refine = path.resolve(RUN, '../../../refine');
const args = ['ev.cjs', path.join(RUN, 'cmp.png')];
for (const row of rows()) {
  const [distance, lookY] = row.short.includes('seasonalvegetation') ? [7.5, 1.78] : row.short.endsWith('001') ? [2.9, 0.20] : row.short.endsWith('002') ? [1.65, 0.25] : [1.95, 0.42];
  args.push(`${row.name} 원본@${distance}@${lookY}=orig-bld/${row.short}.glb`);
  args.push(`${row.name} 개선@${distance}@${lookY}=${path.join(REFINED, path.basename(row.library))}`);
}
const view = process.argv.includes('--back') ? [['뒤', Math.PI + 0.7]] : [['앞', 0.55]];
const result = spawnSync(process.execPath, args, { cwd: refine, env: { ...process.env, VIEWS: JSON.stringify(view) }, stdio: 'inherit' });
if (result.error) throw result.error;
process.exitCode = result.status || 0;
