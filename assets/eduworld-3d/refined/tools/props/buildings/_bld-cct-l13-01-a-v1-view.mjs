// Wider inspection view using the supplied game loader and lighting, without modifying the shared viewer.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';

const viewer = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const require = createRequire(path.join(viewer, 'view-b.cjs'));
const { chromium } = require('playwright');
const [out, ...args] = process.argv.slice(2);
const files = new Map();
const list = args.map((arg) => {
  const at = arg.indexOf('=');
  const label = arg.slice(0, at), file = arg.slice(at + 1);
  const body = fs.readFileSync(file), name = createHash('sha256').update(body).digest('hex');
  files.set(name, body);
  return { label, name, dist: 23 };
});
const server = http.createServer((req, res) => {
  const route = decodeURIComponent(req.url.split('?')[0]);
  if (route.startsWith('/f/')) {
    const body = files.get(route.slice(3));
    res.writeHead(body ? 200 : 404);
    return res.end(body);
  }
  const file = path.join(viewer, route.replace(/^\/+/, ''));
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); return res.end();
  }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: list.length * 560 } });
  page.on('pageerror', (error) => console.log('pageerror', error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.addStyleTag({ content: '.c{width:720px}.c img{width:720px;height:540px}' });
  await page.evaluate((models) => window.draw(models), list);
  await page.screenshot({ path: out, fullPage: true });
} finally {
  await browser.close();
  server.close();
}
