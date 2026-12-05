// Regenerate the full bundle comparison, with original/refined next to each
// other for both front and rear views. Only cmp.png is written.
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const refine = `${scratch}/refine`, run = `${scratch}/oc/runs/bld425`;
const output = `${run}/cmp.png`, root = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const rows = (await readFile(`${run}/list.tsv`, 'utf8')).trim().split('\n').map(line => line.split('\t'));
const items = rows.flatMap(([, short, path, name]) => [
  `${name} 원본@10.9@2.56=orig-bld/${short}.glb`,
  `${name} 개선@10.9@2.56=${root}/${path.split('/').at(-1)}`,
]);
const child = spawnSync(process.execPath, ['ev.cjs', output, ...items], { cwd: refine, stdio: 'inherit' });
if (child.status !== 0) throw Error(`Comparison render failed: ${child.status}`);
const input = await readFile(output), { width, height } = await sharp(input).metadata();
const cellW = width / 2, cellH = height / (rows.length * 2), layers = [];
for (let building = 0; building < rows.length; building++) {
  for (let view = 0; view < 2; view++) for (let variant = 0; variant < 2; variant++) {
    const cell = await sharp(input).extract({ left: view * cellW, top: (building * 2 + variant) * cellH,
      width: cellW, height: cellH }).png().toBuffer();
    layers.push({ input: cell, left: variant * cellW, top: (building * 2 + view) * cellH });
  }
}
await sharp({ create: { width, height, channels: 3, background: '#e6e5d9' } }).composite(layers).png().toFile(output);
console.log(output);
