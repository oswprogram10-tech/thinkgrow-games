import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/bld230`, viewer = `${scratch}/refine`;
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => line.split('\t'));
const items = rows.flatMap(([, short, path, name]) => [
  `${name} 원본@11.9@2.29=orig-bld/${short}.glb`,
  `${name} 개선@11.9@2.29=${resolve(refined, basename(path))}`,
]);
const output = `${run}/cmp.png`, env = { ...process.env };
delete env.VIEWS;
execFileSync(process.execPath, [`${viewer}/ev.cjs`, output, ...items], { cwd: viewer, env, stdio: 'inherit' });

// Keep the viewer's front and rear views, arranging each as original | refined.
// Chromium's Korean fallback font makes an 18 px caption below each 360 px image.
const input = readFileSync(output), cells = [], cellHeight = 378;
for (let model = 0; model < rows.length; model++) for (let i = 0; i < 4; i++) {
  const source = model * 4 + [0, 2, 1, 3][i], target = model * 4 + i;
  cells.push({ input: await sharp(input).extract({ left: source % 2 * 480, top: Math.floor(source / 2) * cellHeight, width: 480, height: cellHeight }).png().toBuffer(),
    left: target % 2 * 480, top: Math.floor(target / 2) * cellHeight });
}
await sharp({ create: { width: 960, height: rows.length * cellHeight * 2, channels: 3, background: '#e6e5d9' } })
  .composite(cells).png().toFile(output);
console.log(output);
