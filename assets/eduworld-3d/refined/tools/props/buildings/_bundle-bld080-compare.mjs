// The supplied viewer and game loader, arranged original/refined side by side.
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { SCRATCH, REFINED, rows } from './_bundle-bld080-source.mjs';

const dir = `${SCRATCH}/refine`, require = createRequire(`${dir}/ev.cjs`);
const { chromium } = require('playwright'), files = new Map(), list = [];
const views = process.argv.includes('--front') ? [['앞', 0.55]] : [['앞', 0.55], ['뒤', Math.PI + 0.7]];
for (const row of rows()) for (const refined of [false, true]) {
  const body = readFileSync(refined ? `${REFINED}ew3d-${row.short}.glb` : `${dir}/orig-bld/${row.short}.glb`);
  const name = createHash('sha256').update(body).digest('hex'); files.set(name, body);
  list.push({ name, label: row.name.replace(/ · 기본형| · 확장·구조변형/g, '') + (refined ? ' 개선' : ' 원본'), dist: 16, ly: 1.89, views });
}
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u.startsWith('/f/')) { const body = files.get(u.slice(3)); res.writeHead(body ? 200 : 404); res.end(body); return; }
  const file = join(dir, u.replace(/^\/+/, ''));
  if (!existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' }); res.end(readFileSync(file));
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 380 * 4 * views.length } });
  page.on('pageerror', e => { throw e; });
  await page.goto(`http://127.0.0.1:${server.address().port}/ev.html`);
  await page.evaluate(list => window.draw(list), list);
  await page.evaluate(viewCount => {
    const grid = document.getElementById('g'), cells = [...grid.children];
    for (let b = 0; b < 4; b++) for (let v = 0; v < viewCount; v++) for (let r = 0; r < 2; r++)
      grid.append(cells[b * viewCount * 2 + r * viewCount + v]);
  }, views.length);
  const out = `${SCRATCH}/oc/runs/bld080/cmp.png`;
  await page.screenshot({ path: out, fullPage: true });
  console.log(out);
} finally {
  await browser?.close(); await new Promise(resolve => server.close(resolve));
}
