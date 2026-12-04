// Uses the supplied viewer, loader, lights and camera. Originals and refined
// models sit beside each other, with front and rear comparisons for all four.
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { rows, RUN, ORIGINALS, REFINED } from './_bundle-bld110-source.mjs';

const viewer = path.resolve(ORIGINALS, '..'), require = createRequire(path.join(viewer, 'ev.cjs'));
const { chromium } = require('playwright');
const files = new Map(), list = [];
for (const row of rows()) for (const [view, angle] of [['앞', 0.55], ['뒤', Math.PI + 0.7]]) {
  for (const refined of [false, true]) {
    const data = readFileSync(refined ? new URL(row.path.split('/').pop(), REFINED) : `${ORIGINALS}/${row.short}.glb`);
    const name = createHash('sha256').update(data).digest('hex');
    files.set(name, data);
    list.push({ label: `${row.name.split(' · ')[0]} ${/-b-v1$/.test(row.short) ? 'B' : 'A'} ${refined ? '개선' : '원본'}`, name, dist: 15.3, ly: 2.14, views: [[view, angle]] });
  }
}
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) { const data = files.get(url.slice(3)); res.writeHead(data ? 200 : 404); return res.end(data); }
  const file = path.join(viewer, url.replace(/^\/+/, ''));
  if (!existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  res.end(readFileSync(file));
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 380 * list.length / 2 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/ev.html`);
  await page.evaluate(items => window.draw(items), list);
  if (errors.length) throw Error(errors.join('\n'));
  const out = `${RUN}/cmp.png`;
  await page.screenshot({ path: out, fullPage: true });
  console.log(fileURLToPath(new URL(`file://${out}`)));
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
