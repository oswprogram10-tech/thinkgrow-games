// Run the supplied game renderer serially, keeping temporary PNGs in memory.
// The final named cmp.png places originals beside refinements, front then back.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/';
const work = scratch + 'refine', run = scratch + 'oc/runs/bld163/', output = run + 'cmp.png';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const args = [];
for (const line of readFileSync(run + 'list.tsv', 'utf8').trim().split('\n')) {
  const [, short, path, name] = line.split('\t');
  const label = name.replace(' · 기본형', '').replace(' · 확장·구조변형', '');
  args.push(`${label} 원본@11.6@2.29=orig-bld/${short}.glb`);
  args.push(`${label} 개선@11.6@2.29=${refined}${path.split('/').at(-1)}`);
}
const images = [];
for (const view of [['앞', .55], ['뒤', Math.PI + .7]]) {
  const process = spawnSync('node', ['ev.cjs', output, ...args], {
    cwd: work, env: { ...globalThis.process.env, VIEWS: JSON.stringify([view]) }, stdio: 'inherit',
  });
  if (process.status !== 0) throw new Error(`Renderer failed: ${process.status}`);
  const input = readFileSync(output), meta = await sharp(input).metadata();
  images.push({ input, width: meta.width, height: meta.height });
}
await sharp({ create: { width: images[0].width, height: images[0].height + images[1].height, channels: 3, background: '#e6e5d9' } })
  .composite([{ input: images[0].input, top: 0, left: 0 }, { input: images[1].input, top: images[0].height, left: 0 }])
  .png().toFile(output);
console.log(output);
