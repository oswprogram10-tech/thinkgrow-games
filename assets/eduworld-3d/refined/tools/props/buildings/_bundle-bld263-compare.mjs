import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld263';
const refine = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const out = `${run}/cmp.png`;
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => line.split('\t'));
const items = rows.flatMap(([, short, path, name]) => [
  `${name} 원본@11.8@2.29=orig-bld/${short}.glb`,
  `${name} 개선@11.8@2.29=${root}${basename(path)}`,
]);
// One renderer at a time, using the provided game loader and viewing setup.
const rendered = spawnSync(process.execPath, ['ev.cjs', out, ...items], {
  cwd: refine, stdio: 'inherit', timeout: 55000,
  env: { ...process.env, VIEWS: JSON.stringify([['앞', .55], ['뒤', Math.PI + .7]]) },
});
if (rendered.error) throw rendered.error;
if (rendered.status !== 0) process.exit(rendered.status || 1);

// ev.cjs emits front/back next to each other. Reorder those existing cells so
// original/refined are adjacent, with the same view and scale on each row.
// The supplied page's cell is 360 px of image plus an 18 px Korean text line;
// its viewport reserves 380 px. Use the measured cell height when extracting.
const png = readFileSync(out), composites = [], cellHeight = 378;
for (let model = 0; model < rows.length; model++) for (let view = 0; view < 2; view++) for (let refined = 0; refined < 2; refined++) {
  const input = await sharp(png).extract({ left: view * 480, top: (model * 2 + refined) * cellHeight, width: 480, height: cellHeight }).png().toBuffer();
  composites.push({ input, left: refined * 480, top: (model * 2 + view) * 380 });
}
writeFileSync(out, await sharp({ create: { width: 960, height: rows.length * 760, channels: 3, background: '#e6e5d9' } }).composite(composites).png().toBuffer());
console.log(`Final comparison: ${out}`);
