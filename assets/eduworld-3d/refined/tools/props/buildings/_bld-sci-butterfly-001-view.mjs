// Same loader and light as view-b.cjs; a slightly wider frame includes the full
// 5.86 m butterfly emblem as well as the paving. No shared viewer files are edited.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const require = createRequire(path.join(root, 'view-b.cjs'));
const { chromium } = require('playwright');
const [out, ...items] = process.argv.slice(2), files = new Map(), list = [];
for (const item of items) {
  const index = item.indexOf('='), label = item.slice(0, index), file = item.slice(index + 1);
  const body = fs.readFileSync(file), hash = createHash('sha256').update(body).digest('hex');
  files.set(hash, body); list.push({ label, name: hash });
}
const html = fs.readFileSync(path.join(root, 'view-b.html'), 'utf8')
  .replace('const d=p.dist||12', 'const d=p.dist||13.6')
  .replace('cam.lookAt(0,2,0)', 'cam.lookAt(0,2.5,0)');
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) {
    const body = files.get(url.slice(3)); res.writeHead(body ? 200 : 404); return res.end(body);
  }
  if (url === '/view-b.html') { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end(html); }
  const file = path.join(root, url.replace(/^\/+/, ''));
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': 'text/javascript' }); fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 400 * list.length } });
  page.on('pageerror', (error) => { throw error; });
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate((models) => window.draw(models), list);
  await page.screenshot({ path: out, fullPage: true });
} finally {
  await browser?.close();
  server.close();
}
