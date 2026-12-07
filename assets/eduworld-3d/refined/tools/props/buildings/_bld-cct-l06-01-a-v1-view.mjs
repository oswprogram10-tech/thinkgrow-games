import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';

const dir = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const require = createRequire(join(dir, 'view-b.cjs'));
const { chromium } = require('playwright');
const [out, ...items] = process.argv.slice(2), files = new Map(), list = [];
for (const item of items) {
  const [label, file] = item.split('='), data = readFileSync(resolve(file));
  const hash = createHash('sha256').update(data).digest('hex');
  files.set(hash, data); list.push({ label, name: hash, dist: 19 });
}
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) { const data = files.get(url.slice(3)); res.writeHead(data ? 200 : 404); return res.end(data); }
  const file = join(dir, url.replace(/^\/+/, ''));
  if (!existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  res.end(readFileSync(file));
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 400 * list.length } });
  page.on('pageerror', error => console.error(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate(list => window.draw(list), list);
  await page.screenshot({ path: out, fullPage: true });
  console.log(`Full silhouette comparison rendered: ${out}`);
} finally { if (browser) await browser.close(); server.close(); }
