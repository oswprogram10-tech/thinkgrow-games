// Bundle-only version of ev.cjs: same game loader, lights and cameras, with
// a far plane that can actually encompass the 22–32 m landmark models.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const require = createRequire(path.join(root, 'ev.cjs'));
const { chromium } = require('playwright');
const [out, ...items] = process.argv.slice(2);
const files = new Map();
const list = items.map((item) => {
  const [label, file] = item.split('=');
  const body = fs.readFileSync(path.resolve(root, file));
  const name = createHash('sha256').update(body).digest('hex');
  files.set(name, body);
  const [text, distance = '54.9', lookY = '12.92'] = label.split('@');
  return {
    label: text, name, dist: Number(distance), ly: Number(lookY),
    ...(process.env.VIEWS ? { views: JSON.parse(process.env.VIEWS) } : {}),
  };
});

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) {
    const body = files.get(url.slice(3));
    res.writeHead(body ? 200 : 404);
    res.end(body);
    return;
  }
  const file = path.join(root, url.replace(/^\/+/, ''));
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end(); return;
  }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  if (file.endsWith('/ev.html')) {
    // Nothing in the shared viewer is edited on disk.
    res.end(fs.readFileSync(file, 'utf8')
      .replace('4/3,.05,50)', '4/3,.05,250)')
      .replace('PerspectiveCamera(32,', 'PerspectiveCamera(d > 40 ? 39 : 32,'));
  } else fs.createReadStream(file).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const count = process.env.VIEWS ? JSON.parse(process.env.VIEWS).length : 2;
  const page = await browser.newPage({ viewport: { width: 960, height: 380 * Math.ceil(list.length * count / 2) } });
  page.on('pageerror', (error) => console.error(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/ev.html`);
  await page.evaluate((models) => window.draw(models), list);
  if (count === 2 && list.length === 8) await page.evaluate(() => {
    const grid = document.getElementById('g'), cells = [...grid.children];
    for (let i = 0; i < cells.length; i += 4) for (const k of [0, 2, 1, 3]) grid.append(cells[i + k]);
  });
  await page.screenshot({ path: out, fullPage: true });
  console.log(out);
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
