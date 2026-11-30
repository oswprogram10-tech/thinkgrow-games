// Use the supplied game's viewer with a camera that includes the full 3.4 m tree.
// Viewer sources stay untouched; only the HTTP response is adjusted in memory.
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';

const viewer = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const require = createRequire(join(viewer, 'view.cjs'));
const { chromium } = require('playwright');
const [out, ...items] = process.argv.slice(2);
if (!out || !items.length) throw Error('Expected output.png and label=model.glb arguments');
const files = new Map();
const list = items.map((item) => {
  const split = item.indexOf('='), label = item.slice(0, split), file = item.slice(split + 1);
  const body = readFileSync(resolve(file)), name = createHash('sha256').update(body).digest('hex');
  files.set(name, body);
  return { label, name, dist: 6.75 };
});
const server = createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) {
    const body = files.get(url.slice(3));
    res.writeHead(body ? 200 : 404);
    return res.end(body);
  }
  const file = join(viewer, url.replace(/^\/+/, ''));
  if (!existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  let body = readFileSync(file);
  if (file.endsWith('view.html')) body = body.toString()
    .replaceAll('width:480px', 'width:640px')
    .replace('height:360px', 'height:480px')
    .replace('c.width=960;c.height=720', 'c.width=1280;c.height=960')
    .replace('d*.62', '1.7+d*.25')
    .replace('cam.lookAt(0,.36,0)', 'cam.lookAt(0,1.7,0)');
  res.end(body);
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 510 * list.length } });
  page.on('pageerror', (error) => console.error(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/view.html`);
  await page.evaluate((models) => window.draw(models), list);
  if (list.length === 2) await page.evaluate(() => {
    const grid = document.getElementById('g'), cells = [...grid.children];
    for (const index of [0, 2, 1, 3]) grid.append(cells[index]);
  });
  await page.screenshot({ path: out, fullPage: true });
  console.log(`Full-height front/back comparison: ${out}`);
} finally {
  await browser?.close();
  await new Promise((done) => server.close(done));
}
