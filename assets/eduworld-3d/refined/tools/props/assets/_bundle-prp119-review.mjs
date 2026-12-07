import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import sharp from 'sharp';
import { rows, RUN, ORIGINALS, REFINED } from './_bundle-prp119-audit.mjs';

const refine = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const view = process.argv[2] || 'front', distance = process.argv[3] || '2.4';
const args = rows().flatMap(row => [
  `${row.name} 원본@${distance}@0.18=${join(ORIGINALS, row.short + '.glb')}`,
  `${row.name} 개선@${distance}@0.18=${join(REFINED, basename(row.path))}`,
]);
function render(which) {
  const camera = which === 'back' ? ['뒤', Math.PI + 0.7] : which === 'top' ? ['위', 0.55] : ['앞', 0.55];
  const result = spawnSync(process.execPath, ['ev.cjs', join(RUN, 'cmp.png'), ...args], { cwd: refine, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify([camera]) } });
  if (result.error) throw result.error;
  if (result.status) throw Error(`Render failed: ${result.status}`);
  return readFileSync(join(RUN, 'cmp.png'));
}
if (view === 'both') {
  const front = render('front'), back = render('back'), { width, height } = await sharp(front).metadata();
  const image = await sharp({ create: { width: width * 2, height, channels: 3, background: '#e6e5d9' } }).composite([{ input: front, left: 0, top: 0 }, { input: back, left: width, top: 0 }]).png().toBuffer();
  writeFileSync(join(RUN, 'cmp.png'), image);
} else render(view);
