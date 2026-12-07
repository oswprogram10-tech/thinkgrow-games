// Same ev.html/game loader and cameras, with each original directly alongside
// its refinement, both front and back. Only this bundle's cmp.png is written.
import http from 'node:http';
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const viewer = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const out = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp308/cmp.png';
const { chromium } = createRequire(join(viewer, 'ev.cjs'))('playwright');
const files = new Map(), list = [];
for (const n of ['001', '002', '003']) for (const view of [['앞', .55], ['뒤', Math.PI + .7]]) {
  for (const refined of [false, true]) {
    const file = refined ? fileURLToPath(new URL('../../../ew3d-prop-edu-rockminerals-' + n + '-v1.glb', import.meta.url))
      : join(viewer, 'orig-bld', 'prop-edu-rockminerals-' + n + '.glb');
    const body = readFileSync(file), hash = createHash('sha256').update(body).digest('hex');
    files.set(hash, body);
    list.push({ label: `${n} 암석·광물 표본 진열장 ${refined ? '개선' : '원본'}`, name: hash, dist: 2.4, ly: .57, views: [view] });
  }
}
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) {
    const data = files.get(url.slice(3)); res.writeHead(data ? 200 : 404); res.end(data); return;
  }
  const file = join(viewer, url.replace(/^\/+/, ''));
  if (!existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 2280 } }), errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/ev.html`);
  await page.evaluate((items) => window.draw(items), list);
  if (errors.length) throw Error(errors.join('\n'));
  await page.screenshot({ path: out, fullPage: true });
  console.log('Final comparison: ' + out);
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
