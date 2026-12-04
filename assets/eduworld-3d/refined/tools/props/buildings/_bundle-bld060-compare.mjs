// Run the supplied viewer with a process-local far clipping fix for 40 m towers.
// No shared viewer, loader, lighting, or model files are modified.
import fs from 'node:fs';
import { Readable } from 'node:stream';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { rows, SCRATCH, REFINED } from './_bundle-bld060-source.mjs';

if (process.env.BLD060_CAMERA_PATCH === '1') {
  const stream = fs.createReadStream;
  fs.createReadStream = function(file, ...args) {
    if (String(file) === `${SCRATCH}/refine/ev.html`) return Readable.from([fs.readFileSync(file, 'utf8').replace('PerspectiveCamera(32,4/3,.05,50)', 'PerspectiveCamera(40,4/3,.05,250)')]);
    return stream.call(this, file, ...args);
  };
} else {
  const originalOnly = process.argv.includes('--original'), street = process.argv.includes('--street'), final = process.argv.includes('--final');
  const output = `${SCRATCH}/oc/runs/bld060/cmp.png`;
  async function render(close) {
    const views = close ? [['입구', .28], ['후면 설비', Math.PI + .65]] : [['앞', .55], ['뒤', Math.PI + .7]];
    const camera = close ? '@10.2@1.7' : '@68@16';
    const items = rows.flatMap(row => originalOnly ? [`${row.name} 원본${camera}=orig-bld/${row.short}.glb`] : [
      `${row.name} 원본${camera}=orig-bld/${row.short}.glb`, `${row.name} 개선${camera}=${REFINED}ew3d-${row.short}.glb`,
    ]);
    const result = spawnSync(process.execPath, ['--import', fileURLToPath(import.meta.url), 'ev.cjs', output, ...items], {
      cwd: `${SCRATCH}/refine`, stdio: 'inherit', env: { ...process.env, BLD060_CAMERA_PATCH: '1', VIEWS: JSON.stringify(views) },
    });
    if (result.status) process.exit(result.status);
    return sharp(output).raw().toBuffer({ resolveWithObject: true });
  }
  const overview = await render(street);
  if (!originalOnly) {
    // Final sheet includes both the required 68 m views and street details.
    // Each viewer invocation completes before the next starts.
    const sources = final ? [overview, await render(true)] : [overview], cells = [];
    for (let detail = 0; detail < sources.length; detail++) {
      const source = sources[detail];
      for (let b = 0; b < 4; b++) for (let view = 0; view < 2; view++) for (let version = 0; version < 2; version++) {
        const index = b * 4 + version * 2 + view;
        const input = await sharp(source.data, { raw: source.info }).extract({ left: index % 2 * 480, top: Math.floor(index / 2) * 380, width: 480, height: 380 }).png().toBuffer();
        cells.push({ input, left: detail * 960 + version * 480, top: (b * 2 + view) * 380 });
      }
    }
    const image = await sharp({ create: { width: final ? 1920 : 960, height: 3040, channels: 3, background: '#e6e5d9' } }).composite(cells).png().toBuffer();
    await sharp(image).toFile(output);
  }
  console.log(output);
}
