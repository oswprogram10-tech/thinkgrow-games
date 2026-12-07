// The supplied 12 m view crops this 10.84 m building. Use its identical loader,
// lighting and front/rear views at 15 m so the entrance and roof edges fit.
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const dir = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const require = createRequire(path.join(dir, 'view-b.cjs'));
const { chromium } = require('playwright');
const [out, ...items] = process.argv.slice(2);
const files = new Map();
const list = items.map((item) => {
  const split = item.indexOf('='), label = item.slice(0, split), file = item.slice(split + 1);
  const bytes = readFileSync(file), name = createHash('sha256').update(bytes).digest('hex');
  files.set(name, bytes);
  return { label, name, dist: 15 };
});
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) {
    const data = files.get(url.slice(3));
    res.writeHead(data ? 200 : 404);
    return res.end(data);
  }
  const file = path.join(dir, url.replace(/^\/+/, ''));
  if (!existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  res.end(readFileSync(file));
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
  console.log(`Rendered ${list.length} original/refined model rows at 15 m: ${out}`);
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
