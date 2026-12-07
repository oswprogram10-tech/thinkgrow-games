// Run the supplied game renderer serially, then put each original/refinement
// beside one another for both views. Only the requested cmp.png is written.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/';
const run = `${scratch}oc/runs/prp089/`, cwd = `${scratch}refine/`, output = `${run}cmp.png`;
const mode = process.argv[2] || 'both';
const rows = readFileSync(`${run}list.tsv`, 'utf8').trim().split('\n').map(line => line.split('\t'));
const args = [output];
for (const [, short, library, name] of rows) {
  const file = library.split('/').pop();
  args.push(`${name} 원본@11.4@0.78=orig-bld/${short}.glb`);
  args.push(`${name} 개선@11.4@0.78=/home/user/thinkgrow-games/assets/eduworld-3d/refined/${file}`);
}
const env = { ...process.env };
delete env.VIEWS;
if (mode === 'front') env.VIEWS = JSON.stringify([['앞', 0.55]]);
if (mode === 'back') env.VIEWS = JSON.stringify([['뒤', Math.PI + 0.7]]);
const result = spawnSync(process.execPath, ['ev.cjs', ...args], { cwd, env, stdio: 'inherit' });
if (result.status !== 0) process.exit(result.status || 1);
if (mode === 'both') {
  const source = readFileSync(output), cells = [];
  // ev.cjs makes 480 x 380 CSS-pixel cells. Reorder OF,OB,RF,RB -> OF,RF,OB,RB.
  for (let model = 0; model < rows.length; model++) {
    for (let i = 0; i < 4; i++) {
      const sourceCell = model * 4 + [0, 2, 1, 3][i], targetCell = model * 4 + i;
      const input = await sharp(source).extract({ left: sourceCell % 2 * 480, top: Math.floor(sourceCell / 2) * 380, width: 480, height: 380 }).png().toBuffer();
      cells.push({ input, left: targetCell % 2 * 480, top: Math.floor(targetCell / 2) * 380 });
    }
  }
  await sharp({ create: { width: 960, height: rows.length * 760, channels: 3, background: '#e6e5d9' } }).composite(cells).png().toFile(output);
}
console.log(`Rendered ${rows.length} original/refined pairs (${mode}) to ${output}`);
