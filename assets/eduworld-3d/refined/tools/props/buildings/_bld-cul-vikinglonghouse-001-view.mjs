// Supplemental full-height inspection. The required view-b comparison is run last.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const dir = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const require = createRequire(path.join(dir, 'view-b.cjs'));
const { chromium } = require('playwright');
const [out, ...items] = process.argv.slice(2), files = new Map(), list = [];
for (const item of items) {
  const [label, file] = item.split('='), body = fs.readFileSync(file), hash = crypto.createHash('sha256').update(body).digest('hex');
  files.set(hash, body);
  list.push({ label, name: hash, dist: 14 });
}
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) return res.end(files.get(url.slice(3)));
  const file = path.join(dir, url.replace(/^\/+/, ''));
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  if (url.endsWith('.html')) {
    res.setHeader('Content-Type', 'text/html');
    return res.end(fs.readFileSync(file, 'utf8').replace('cam.lookAt(0,2,0)', 'cam.lookAt(0,2.9,0)'));
  }
  res.setHeader('Content-Type', 'text/javascript');
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 400 * list.length } });
  page.on('pageerror', (error) => { throw error; });
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate((models) => window.draw(models), list);
  await page.screenshot({ path: out, fullPage: true });
} finally {
  await browser.close();
  server.close();
}
