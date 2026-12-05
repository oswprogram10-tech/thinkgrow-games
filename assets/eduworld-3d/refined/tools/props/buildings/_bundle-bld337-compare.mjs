import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const refine = `${scratch}/refine`, run = `${scratch}/oc/runs/bld337`;
const output = `${run}/cmp.png`, root = new URL('../../../', import.meta.url).pathname;
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => line.split('\t'));
const args = rows.flatMap(([, short, file, name]) => [
  `${name} 원본@17.8@1.96=orig-bld/${short}.glb`,
  `${name} 개선@17.8@1.96=${root}${file.split('/').pop()}`,
]);
// One renderer process, then arrange matching views in adjacent columns.
execFileSync(process.execPath, ['ev.cjs', output, ...args], { cwd: refine, stdio: 'inherit' });
const image = readFileSync(output), layers = [];
for (let i = 0; i < rows.length; i++) {
  for (const [variant, view, column] of [[0, 0, 0], [1, 0, 1], [0, 1, 2], [1, 1, 3]]) {
    layers.push({ input: await sharp(image).extract({ left: view * 480, top: (i * 2 + variant) * 380, width: 480, height: 380 }).png().toBuffer(),
      left: column * 480, top: i * 380 });
  }
}
await sharp({ create: { width: 1920, height: rows.length * 380, channels: 3, background: '#e6e5d9' } }).composite(layers).png().toFile(output);
console.log(output);
