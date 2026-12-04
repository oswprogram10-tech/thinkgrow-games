import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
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
  // Measure the same document's cells, including the Korean fallback font's
  // line metrics. The renderer's 380 px viewport allocation is not a cell size.
  const require = createRequire(scratch + 'refine/ev.cjs');
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 960, height: 3040 } });
  const html = readFileSync(scratch + 'refine/ev.html', 'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
  await page.setContent(html);
  const cells = await page.evaluate(labels => {
    const grid = document.getElementById('g');
    for (const name of labels) for (const view of ['앞', '뒤']) {
      const cell = document.createElement('div'); cell.className = 'c';
      cell.append(new Image(), document.createTextNode(name + ' · ' + view)); grid.append(cell);
    }
    return [...grid.children].map(cell => {
      const r = cell.getBoundingClientRect();
      return { left: Math.round(r.x), top: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) };
    });
  }, items.map(item => item.split('@')[0]));
  await browser.close();
  const input = readFileSync(out), overlays = [];
  let top = 0;
  for (let model = 0; model < rows.length; model++) for (let view = 0; view < 2; view++) {
    let height = 0;
    for (let refinedView = 0; refinedView < 2; refinedView++) {
      const cell = cells[model * 4 + refinedView * 2 + view];
      const tile = await sharp(input).extract(cell).toBuffer();
      overlays.push({ input: tile, left: refinedView * 480, top });
      height = Math.max(height, cell.height);
    }
    top += height;
  }
  await sharp({ create: { width: 960, height: top, channels: 3, background: '#e6e5d9' } })
    .composite(overlays).png().toFile(out);
}
console.log(`Comparison: ${out} (${frontOnly ? 'front' : 'front and back'}, original left / refined right)`);
