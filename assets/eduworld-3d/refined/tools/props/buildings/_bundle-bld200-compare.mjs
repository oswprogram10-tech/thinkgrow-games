import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/';
const run = scratch + 'oc/runs/bld200/', refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/';
const frontOnly = process.argv.includes('--front');
const rows = readFileSync(run + 'list.tsv', 'utf8').trim().split('\n').map(line => line.split('\t'));
const items = rows.flatMap(([, short, path, name]) => [
  `${name} 원본@11.3@2.29=orig-bld/${short}.glb`,
  `${name} 개선@11.3@2.29=${refined}${path.split('/').pop()}`,
]);
const env = { ...process.env };
if (frontOnly) env.VIEWS = JSON.stringify([['앞', 0.55]]);
else delete env.VIEWS;
const out = run + 'cmp.png';
const result = spawnSync(process.execPath, ['ev.cjs', out, ...items], {
  cwd: scratch + 'refine', env, encoding: 'utf8', timeout: 115000,
});
if (result.error) throw result.error;
if (result.status !== 0) throw new Error(result.stderr || result.stdout || 'Comparison render failed');
if (!frontOnly) {
  // Retain the requested renderer's front/back views and labels, but arrange
  // the original and refined views in adjacent columns for direct comparison.
  const input = readFileSync(out), overlays = [];
  for (let model = 0; model < rows.length; model++) for (let view = 0; view < 2; view++) {
    for (let refinedView = 0; refinedView < 2; refinedView++) {
      const sourceRow = model * 2 + refinedView;
      const tile = await sharp(input).extract({ left: view * 480, top: sourceRow * 380, width: 480, height: 380 }).toBuffer();
      overlays.push({ input: tile, left: refinedView * 480, top: (model * 2 + view) * 380 });
    }
  }
  await sharp({ create: { width: 960, height: rows.length * 760, channels: 3, background: '#e6e5d9' } })
    .composite(overlays).png().toFile(out);
}
console.log(`Comparison: ${out} (${frontOnly ? 'front' : 'front and back'}, original left / refined right)`);
