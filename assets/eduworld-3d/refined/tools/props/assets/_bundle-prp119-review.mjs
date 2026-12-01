import { spawnSync } from 'node:child_process';
import { basename, join } from 'node:path';
import { rows, RUN, ORIGINALS, REFINED } from './_bundle-prp119-audit.mjs';

const refine = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const view = process.argv[2] || 'front', distance = process.argv[3] || '2.4';
const camera = view === 'back' ? ['뒤', Math.PI + 0.7] : view === 'top' ? ['위', 0.55] : ['앞', 0.55];
const args = rows().flatMap(row => [
  `${row.name} 원본@${distance}@0.18=${join(ORIGINALS, row.short + '.glb')}`,
  `${row.name} 개선@${distance}@0.18=${join(REFINED, basename(row.path))}`,
]);
const result = spawnSync(process.execPath, ['ev.cjs', join(RUN, 'cmp.png'), ...args], { cwd: refine, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify([camera]) } });
if (result.error) throw result.error;
process.exitCode = result.status || 0;
