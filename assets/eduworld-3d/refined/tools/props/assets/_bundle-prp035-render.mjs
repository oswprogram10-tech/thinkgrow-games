import { spawnSync } from 'node:child_process';
import { join, basename } from 'node:path';
import { ROOT, REFINED, rows } from './_bundle-prp035-check.mjs';

const back = process.argv.includes('--back');
const args = rows.flatMap(row => [
  `${row.name} 원본@3.3@0.41=orig-bld/${row.short}.glb`,
  `${row.name} 개선@3.3@0.41=${join(REFINED, basename(row.path))}`,
]);
const output = join(ROOT, 'oc/runs/prp035/cmp.png');
const result = spawnSync(process.execPath, ['ev.cjs', output, ...args], {
  cwd: join(ROOT, 'refine'), stdio: 'inherit',
  env: { ...process.env, VIEWS: JSON.stringify([[back ? '뒤' : '앞', back ? Math.PI + .7 : .55]]) },
});
if (result.status !== 0) throw Error(`Comparison render failed: ${result.status}`);
console.log(`${back ? 'Back' : 'Front'} original / refined comparison: ${output}`);
