import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';

// Use the supplied renderer's HTML, loader, lighting, cameras and labels.
// Reorder only its completed comparison cells: original at left, refined at right.
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const dir = `${scratch}/refine`, run = `${scratch}/oc/runs/bld373`;
const { chromium } = createRequire(`${dir}/ev.cjs`)('playwright');
const rows = fs.readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [, short, library, name] = line.split('\t');
  return { short, library, name };
});
const files = new Map(), list = [];
for (const row of rows) {
  for (const original of [true, false]) {
    const file = original ? `${dir}/orig-bld/${row.short}.glb` : path.resolve(import.meta.dirname, '../../..', path.basename(row.library));
    const data = fs.readFileSync(file), key = createHash('sha256').update(data).digest('hex');
    files.set(key, data);
    list.push({ label: `${row.name} · ${original ? '원본' : '개선'}`, name: key, dist: 17.6, ly: 2.38 });
  }
}
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) {
    const data = files.get(url.slice(3)); res.writeHead(data ? 200 : 404); return res.end(data);
  }
  const file = path.join(dir, url.replace(/^\/+/, ''));
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 2280 } });
  page.on('pageerror', error => { throw error; });
  await page.goto(`http://127.0.0.1:${server.address().port}/ev.html`);
  await page.evaluate(async models => {
    await window.draw(models);
    const grid = document.getElementById('g'), cells = [...grid.children];
    grid.replaceChildren();
    for (let i = 0; i < cells.length; i += 4)
      for (const offset of [0, 2, 1, 3]) grid.append(cells[i + offset]);
  }, list);
  await page.screenshot({ path: `${run}/cmp.png`, fullPage: true });
  console.log(`Rendered ${list.length} originals/refinements, front and back: ${run}/cmp.png`);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
