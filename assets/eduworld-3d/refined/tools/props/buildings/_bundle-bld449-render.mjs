import { readFileSync, createReadStream, existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';

// The stock 32-degree camera clips this bundle's 23.54 m tower. Use the same
// viewer, game loader, lighting, distance and target with a 44-degree field of
// view and sufficient far clipping distance. No shared viewer file is changed.
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = join(scratch, 'refine'), run = join(scratch, 'oc/runs/bld449');
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const require = createRequire(join(viewer, 'ev.cjs'));
const { chromium } = require('playwright');
const html = readFileSync(join(viewer, 'ev.html'), 'utf8')
  .replace('PerspectiveCamera(32,4/3,.05,50)', 'PerspectiveCamera(44,4/3,.05,100)');
const files = new Map(), list = [];
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => line.split('\t'));
for (const [, short, library, name] of rows) {
  const versions = [
    ['원본', join(viewer, 'orig-bld', short + '.glb')],
    ['개선', join(refined, basename(library))],
  ].map(([version, file]) => {
    const body = readFileSync(file), hash = createHash('sha256').update(body).digest('hex');
    files.set(hash, body);
    return { label: name.split(' · ').at(-1) + ' ' + version, name: hash, dist: 40, ly: 9.42 };
  });
  for (const view of [['앞', .55], ['뒤', Math.PI + .7]]) {
    for (const version of versions) list.push({ ...version, views: [view] });
  }
}

const server = createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) {
    const body = files.get(url.slice(3));
    res.writeHead(body ? 200 : 404);
    return res.end(body);
  }
  if (url === '/ev.html') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    return res.end(html);
  }
  const file = join(viewer, url.replace(/^\/+/, ''));
  if (!existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': 'text/javascript' });
  createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 380 * rows.length } });
  page.on('pageerror', error => { throw error; });
  await page.goto(`http://127.0.0.1:${server.address().port}/ev.html`);
  await page.evaluate(items => window.draw(items), list);
  await page.screenshot({ path: join(run, 'cmp.png'), fullPage: true });
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
