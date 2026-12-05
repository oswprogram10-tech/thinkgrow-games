import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import sharp from 'sharp';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld269';
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const root = new URL('../../../', import.meta.url);
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [, short, path, name, w, d, h] = line.split('\t');
  return { short, path, name, w: +w, d: +d, h: +h };
});
if (!process.argv.includes('--pixels-only')) {
  const args = rows.flatMap(row => [
    `${row.name} 원본@11.2@2.29=orig-bld/${row.short}.glb`,
    `${row.name} 개선@11.2@2.29=${fileURLToPath(new URL(basename(row.path), root))}`,
  ]);
  execFileSync(process.execPath, ['ev.cjs', `${run}/cmp.png`, ...args], { cwd: scratch, stdio: 'inherit' });
}

const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
const norm = a => a.map(v => v / Math.hypot(...a));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function project(point, back) {
  const angle = back ? Math.PI + .7 : .55, pos = [Math.sin(angle) * 11.2, 11.2 * .62, Math.cos(angle) * 11.2];
  const forward = norm([0, 2.29, 0].map((v, i) => v - pos[i])), right = norm(cross(forward, [0, 1, 0])), up = cross(right, forward);
  const v = point.map((x, i) => x - pos[i]), focal = 180 / Math.tan(16 * Math.PI / 180), depth = dot(forward, v);
  return [Math.round(240 + dot(right, v) / depth * focal) + (back ? 480 : 0), Math.round(180 - dot(up, v) / depth * focal)];
}
const { data, info } = await sharp(`${run}/cmp.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { chromium } = createRequire(`${scratch}/ev.cjs`)('playwright');
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
await page.setContent('<style>body{margin:0;font:14px sans-serif}.c{width:480px;text-align:center}.c img{width:480px;height:360px;display:block}</style><div class="c"><img>반려견 유치원 · A · 기본형 개선 · 앞</div>');
const cellHeight = await page.locator('.c').evaluate(e => e.getBoundingClientRect().height);
await browser.close();
console.log(JSON.stringify({ viewerCellHeight: cellHeight }));
function sample(point, row, back) {
  const [px, py] = project(point, back), sum = [0, 0, 0];
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) {
    const at = ((Math.round(row * cellHeight) + py + y) * info.width + px + x) * info.channels;
    for (let k = 0; k < 3; k++) sum[k] += data[at + k];
  }
  return sum.map(v => Math.round(v / 25));
}
for (const [index, row] of rows.entries()) {
  const B = row.h > 4, cx = B ? -.1375 : 0, bw = row.w - (B ? .775 : .5), bd = row.d - 1.75;
  const front = -.625 + bd / 2, back = -.625 - bd / 2;
  const samples = [
    ['front wall', [cx + bw * .35, B ? 2.83 : 2.41, front], false],
    ['rear wall', [cx + .1, B ? 3 : 2, back], true],
    ['side wall', [cx + bw / 2, B ? 3.3 : 2.25, -.5], false],
    ['roof', B ? [cx + .3, 4.26, -.2] : [cx + .7, 2.63 + (row.h - 2.63) * (1 - .5 / ((bd + .5) / 2)), -.125], false],
  ];
  console.log(JSON.stringify({ short: row.short, pixels: samples.map(([surface, point, rear]) => ({ surface,
    original: sample(point, index * 2, rear), refined: sample(point, index * 2 + 1, rear) })) }));
}
