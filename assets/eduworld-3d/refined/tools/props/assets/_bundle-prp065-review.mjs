import { spawnSync } from 'node:child_process';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCRATCH, REFINED, rows } from './_bundle-prp065-check.mjs';

const backward = process.argv.includes('--back');
if (process.argv.includes('--build')) {
  for (const row of rows) {
    const result = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], {
      cwd: fileURLToPath(new URL('../../', import.meta.url)), stdio: 'inherit',
    });
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status ?? 1);
  }
}
const args = rows.flatMap((row) => [
  `${row.name} 원본@2.4@0.37=orig-bld/${row.short}.glb`,
  `${row.name} 개선@2.4@0.37=${join(REFINED, basename(row.path))}`,
]);
const result = spawnSync(process.execPath, ['ev.cjs', join(SCRATCH, 'oc/runs/prp065/cmp.png'), ...args], {
  cwd: join(SCRATCH, 'refine'),
  env: { ...process.env, VIEWS: JSON.stringify([[backward ? '뒤' : '앞', backward ? Math.PI + .7 : .55]]) },
  stdio: 'inherit',
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
