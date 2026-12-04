// Same game loader, lights and 10.3 m camera as ev.cjs; paired columns aid original/refined review.
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const renderDir = join(scratch, 'refine');
const runDir = join(scratch, 'oc/runs/bld195');
const require = createRequire(join(renderDir, 'ev.cjs'));
const { chromium } = require('playwright');
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const rows = readFileSync(join(runDir, 'list.tsv'), 'utf8').trim().split('\n').map(l => l.split('\t'));
const files = new Map(), list = [];
for (const [, short, library, name] of rows) {
  for (const [view, angle] of [['앞', 0.55], ['뒤', Math.PI + 0.7]]) {
    for (const [version, file] of [['원본', join(renderDir, 'orig-bld', short + '.glb')], ['개선', join(refined, basename(library))]]) {
      const body = readFileSync(file), hash = createHash('sha256').update(body).digest('hex');
      files.set(hash, body);
      list.push({ label: `${name} · ${version}`, name: hash, dist: 10.3, ly: 2.29, views: [[view, angle]] });
    }
  }
}
const server = createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) { const b = files.get(url.slice(3)); res.writeHead(b ? 200 : 404); return res.end(b); }
  const file = join(renderDir, url.replace(/^\/+/, ''));
  if (!existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  res.end(readFileSync(file));
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 3040 } });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/ev.html`);
  await page.evaluate(items => window.draw(items), list);
  if (errors.length) throw Error(errors.join('\n'));
  await page.screenshot({ path: join(runDir, 'cmp.png'), fullPage: true });
  console.log(join(runDir, 'cmp.png'));
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
