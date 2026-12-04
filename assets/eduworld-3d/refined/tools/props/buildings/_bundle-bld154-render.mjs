// Run the supplied game viewer once, then put original/refined views beside one another.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/bld154`, output = `${run}/cmp.png`;
const refined = new URL('../../../', import.meta.url).pathname;
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => line.split('\t'));
const items = rows.flatMap(([, short, path, name]) => [
  `${name} 원본@11.9@1.56=orig-bld/${short}.glb`,
  `${name} 개선@11.9@1.56=${refined}${basename(path)}`,
]);
const env = { ...process.env }; delete env.VIEWS;
const result = spawnSync(process.execPath, ['ev.cjs', output, ...items], { cwd: `${scratch}/refine`, env, stdio: 'inherit' });
if (result.status !== 0) throw Error(`Viewer failed: ${result.status}`);
const png = readFileSync(output), images = [];
for (let model = 0; model < rows.length; model++) for (let view = 0; view < 2; view++) for (let version = 0; version < 2; version++) {
  const input = await sharp(png).extract({ left: view * 480, top: (model * 2 + version) * 380, width: 480, height: 380 }).png().toBuffer();
  images.push({ input, left: version * 480, top: (model * 2 + view) * 380 });
}
await sharp({ create: { width: 960, height: rows.length * 760, channels: 3, background: '#e6e5d9' } }).composite(images).png().toFile(output);
console.log(`Comparison: ${output} (original left; refined right; front and back for all four models)`);
