// Use the supplied game's viewer and lighting; pull back to 13.3 m to include the finial.
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, extname } from 'node:path';
import { createHash } from 'node:crypto';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = join(scratch, 'refine');
const require = createRequire(join(viewer, 'view-b.cjs'));
const { chromium } = require('playwright');
const output = join(scratch, 'oc/runs/bld-mar-lighthouse-001/cmp.png');
const files = new Map();
const list = [
  ['orig', join(viewer, 'orig-bld/bld-mar-lighthouse-001.glb')],
  ['new', '/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-bld-mar-lighthouse-001-v1.glb'],
].map(([label, path]) => {
  const bytes = readFileSync(path);
  const name = createHash('sha256').update(bytes).digest('hex');
  files.set(name, bytes);
  return { label, name, dist: 13.3 };
});
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) {
    const bytes = files.get(url.slice(3));
    res.writeHead(bytes ? 200 : 404);
    res.end(bytes);
    return;
  }
  const path = join(viewer, url.replace(/^\/+/, ''));
  if (!path.startsWith(viewer + '/') || !existsSync(path) || !statSync(path).isFile()) {
    res.writeHead(404); res.end(); return;
  }
  res.writeHead(200, { 'Content-Type': extname(path) === '.html' ? 'text/html' : 'text/javascript' });
  res.end(readFileSync(path));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 800 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate((models) => window.draw(models), list);
  if (errors.length) throw new Error(errors.join('\n'));
  await page.screenshot({ path: output, fullPage: true });
  console.log(JSON.stringify({ comparison: output, distanceMetres: 13.3, models: list.map((v) => v.label) }));
} finally {
  if (browser) await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
