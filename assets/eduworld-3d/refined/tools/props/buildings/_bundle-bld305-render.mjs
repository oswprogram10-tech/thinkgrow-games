import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { basename, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const dir = `${scratch}/refine`, run = `${scratch}/oc/runs/bld305`;
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => line.split('\t'));
const low = process.argv.includes('--low'), out = `${run}/${low ? 'street' : 'cmp'}.png`;
const args = [resolve(dir, 'ev.cjs'), out];
for (const [, short, library, name] of rows) {
  args.push(`${name} 원본@21.7@1.64=orig-bld/${short}.glb`);
  args.push(`${name} 개선@21.7@1.64=${resolve(refined, basename(library))}`);
}
const result = spawnSync(process.execPath, args, { cwd: dir, env: {
  ...process.env,
  ...(low ? { VIEWS: JSON.stringify([['낮', .23], ['뒤', Math.PI + .7]]) } : {}),
}, stdio: 'inherit' });
if (result.status !== 0) process.exit(result.status || 1);
// Arrange each matching view as original | refined. Each pair then occupies
// two rows, front followed by back, preserving every ev.cjs render and label.
const image = readFileSync(out), composites = [];
for (let model = 0; model < rows.length; model++) for (let view = 0; view < 2; view++) for (let version = 0; version < 2; version++) {
  const tile = await sharp(image).extract({ left: view * 480, top: (model * 2 + version) * 380, width: 480, height: 380 }).png().toBuffer();
  composites.push({ input: tile, left: version * 480, top: (model * 2 + view) * 380 });
}
await sharp({ create: { width: 960, height: rows.length * 760, channels: 3, background: '#e6e5d9' } })
  .composite(composites).png().toFile(out);
console.log(out);
