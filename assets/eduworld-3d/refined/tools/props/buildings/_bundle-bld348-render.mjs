import http from 'node:http';
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = join(scratch, 'refine'), run = join(scratch, 'oc/runs/bld348');
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const require = createRequire(join(viewer, 'ev.cjs'));
const { chromium } = require('playwright');
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [, short, path, name] = line.split('\t');
  return { short, file: basename(path), name: name.replace(' · 기본형', '').replace(' · 확장·구조변형', '') };
});
const files = new Map(), list = [];
for (const row of rows) for (const view of [['앞', .55], ['뒤', Math.PI + .7]]) {
  for (const original of [true, false]) {
    const file = original ? join(viewer, 'orig-bld', row.short + '.glb') : join(refined, row.file);
    const body = readFileSync(file), hash = createHash('sha256').update(body).digest('hex');
    files.set(hash, body);
    list.push({ label: row.name + (original ? ' 원본' : ' 개선'), name: hash, dist: 11, ly: 2.08, views: [view] });
  }
}
// Use the unchanged comparison viewer, arranging equal views side by side.
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) { res.writeHead(200); res.end(files.get(url.slice(3))); return; }
  const file = join(viewer, url.replace(/^\/+/, ''));
  try {
    res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
    res.end(readFileSync(file));
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 380 * list.length / 2 } });
  page.on('pageerror', error => { throw error; });
  await page.goto(`http://127.0.0.1:${server.address().port}/ev.html`);
  await page.evaluate(items => window.draw(items), list);
  const layout = await page.evaluate(() => [...document.querySelectorAll('.c')].map(c => ({ y: c.offsetTop, h: c.offsetHeight })));
  console.log(JSON.stringify({ comparisonRows: layout.filter((_, i) => i % 2 === 0) }));
  await page.screenshot({ path: join(run, 'cmp.png'), fullPage: true });
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
