import { execFileSync } from 'node:child_process';
import { join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rows, refineDir, runDir, outputDir } from './_bundle-prp042-audit.mjs';

// Both modes deliberately run one child process at a time on the shared machine.
const mode = process.argv[2];
if (mode === 'build') {
  for (const row of rows()) execFileSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: fileURLToPath(new URL('../../', import.meta.url)), stdio: 'inherit' });
} else if (mode === 'render') {
  const args = rows().flatMap(row => [
    `${row.name} 원본@4.8@0.95=orig-bld/${row.short}.glb`,
    `${row.name} 개선@4.8@0.95=${join(outputDir, basename(row.path))}`,
  ]);
  const views = process.argv.includes('--back') ? [['뒤', Math.PI + 0.7]] : [['앞', 0.55]];
  execFileSync(process.execPath, ['ev.cjs', join(runDir, 'cmp.png'), ...args], { cwd: refineDir, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify(views) } });
} else {
  throw new Error('Use build or render.');
}
