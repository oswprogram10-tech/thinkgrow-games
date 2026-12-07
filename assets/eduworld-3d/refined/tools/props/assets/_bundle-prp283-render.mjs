import http from 'node:http';
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { createRequire } from 'node:module';
import { join, basename } from 'node:path';
import { createHash } from 'node:crypto';

// Use the supplied game's comparison viewer, pairing its front and back cells
// horizontally so each original sits immediately next to its refinement.
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/';
const viewer = join(scratch, 'refine');
const require = createRequire(join(viewer, 'ev.cjs'));
const { chromium } = require('playwright');
const refined = new URL('../../../', import.meta.url).pathname;
const rows = readFileSync(join(scratch, 'oc/runs/prp283/list.tsv'), 'utf8').trim().split('\n').map(line => line.split('\t'));
const files = new Map(), list = [];
for (const [, short, path, name] of rows) {
  for (const [suffix, file] of [
    ['원본', join(viewer, 'orig-bld', short + '.glb')],
    ['개선', join(refined, basename(path))],
  ]) {
    const bytes = readFileSync(file), hash = createHash('sha256').update(bytes).digest('hex');
    files.set(hash, bytes);
    list.push({ label: `${name} ${suffix}`, name: hash, dist: 2.8, ly: 0.68 });
  }
}
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) {
    const bytes = files.get(url.slice(3));
    res.writeHead(bytes ? 200 : 404);
    res.end(bytes);
    return;
  }
  const file = join(viewer, url.replace(/^\/+/, ''));
  if (!existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 2280 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/ev.html`);
  await page.evaluate(items => window.draw(items), list);
  await page.evaluate(() => {
    const grid = document.getElementById('g'), cells = [...grid.children];
    for (let i = 0; i < cells.length; i += 4) {
      for (const index of [i, i + 2, i + 1, i + 3]) grid.append(cells[index]);
    }
  });
  if (errors.length) throw new Error(errors.join('\n'));
  const out = join(scratch, 'oc/runs/prp283/cmp.png');
  await page.screenshot({ path: out, fullPage: true });
  console.log(out);
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
