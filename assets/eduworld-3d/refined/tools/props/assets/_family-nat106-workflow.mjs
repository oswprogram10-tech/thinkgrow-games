// Serial build and comparison rendering only; no shared tooling is modified.
import { spawnSync } from 'node:child_process';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rows, runDir, refineDir, outputDir } from './_family-nat106-audit.mjs';

const toolsDir = fileURLToPath(new URL('../../', import.meta.url));
const mode = process.argv[2];
if (mode === 'build') {
  const wanted = process.argv[3] ? process.argv[3].split(',').map(Number) : rows.map((_, i) => i);
  for (const i of wanted) {
    const result = spawnSync(process.execPath, ['build.mjs', '--asset', rows[i].id], { cwd: toolsDir, stdio: 'inherit' });
    if (result.status !== 0) process.exit(result.status || 1);
  }
} else if (mode === 'render' || mode === 'render-grown') {
  const indices = mode === 'render-grown' ? [1, 3, 5, 7, 9] : [0, 2, 4, 6, 8, 9];
  const items = [];
  for (const index of indices) {
    const row = rows[index], distance = (row.h * 2.23).toFixed(2), target = (row.h * 0.48).toFixed(2);
    const label = row.name;
    items.push(`${label} 원본@${distance}@${target}=${join(refineDir, 'orig-bld', row.short + '.glb')}`);
    items.push(`${label} 개선@${distance}@${target}=${join(outputDir, basename(row.path))}`);
  }
  const output = join(runDir, mode === 'render-grown' ? 'cmp-grown.png' : 'cmp.png');
  const views = mode === 'render-grown' ? [['뒤', Math.PI + 0.70]] : [['앞', 0.55]];
  const result = spawnSync(process.execPath, ['ev.cjs', output, ...items], { cwd: refineDir, env: { ...process.env, VIEWS: JSON.stringify(views) }, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
  console.log(output);
} else {
  throw new Error('Use build [comma-separated indices], render, or render-grown');
}
