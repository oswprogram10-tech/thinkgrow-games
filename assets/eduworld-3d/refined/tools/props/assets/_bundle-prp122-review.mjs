// One build/render process at a time; writes only this bundle's authorised outputs.
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';
import { ROWS, ROOT, REFINE, RUN, check } from './_bundle-prp122-check.mjs';
import { basename, resolve } from 'node:path';

function run(command, args, options) {
  const result = spawnSync(command, args, { stdio: 'inherit', ...options });
  if (result.status !== 0) throw Error(`${command} exited ${result.status}`);
}

if (process.argv.includes('--build')) {
  for (const row of ROWS) run(process.execPath, ['build.mjs', '--asset', row.id], { cwd: resolve(ROOT, 'tools') });
  check();
}
if (process.argv.includes('--render')) {
  const close = process.argv.includes('--close'), back = process.argv.includes('--back');
  const args = ROWS.flatMap((row) => {
    const distance = close ? (row.short.includes('food') ? 1.05 : 1.75) : 2.4, ly = close ? (row.h * 0.4) : 0.35;
    return [`${row.name} 원본@${distance}@${ly}=orig-bld/${row.short}.glb`, `${row.name} 개선@${distance}@${ly}=${resolve(ROOT, basename(row.path))}`];
  });
  const output = `${RUN}/cmp.png`;
  run(process.execPath, ['ev.cjs', output, ...args], { cwd: REFINE, env: { ...process.env, VIEWS: JSON.stringify(back ? [['앞', 0.55], ['뒤', Math.PI + 0.7]] : [['앞', 0.55]]) } });
  if (back) {
    // Align original/refined horizontally in both views, for all six pairs.
    const source = await sharp(output).toBuffer(), cells = [];
    for (let row = 0; row < ROWS.length; row++) for (let v = 0; v < 2; v++) for (let version = 0; version < 2; version++) {
      const input = await sharp(source).extract({ left: v * 480, top: (row * 2 + version) * 380, width: 480, height: 380 }).toBuffer();
      cells.push({ input, left: version * 480, top: (row * 2 + v) * 380 });
    }
    await sharp({ create: { width: 960, height: ROWS.length * 2 * 380, channels: 3, background: '#e6e5d9' } }).composite(cells).png().toFile(output);
  }
  console.log(`Comparison: ${output}`);
}
