// Wider companion to the required 12 m comparison, using the same game loader and lighting.
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const viewer = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const require = createRequire(join(viewer, 'view-b.cjs'));
const { chromium } = require('playwright');
const original = join(viewer, 'orig-bld/bld-cct-l04-01-b-v1.glb');
const refined = new URL('../../../ew3d-bld-cct-l04-01-b-v1.glb', import.meta.url);
const files = new Map();
const models = [['Original', original], ['Refined', refined]].map(([label, path]) => {
  const body = readFileSync(path), name = createHash('sha256').update(body).digest('hex');
  files.set(name, body);
  return { label, name, dist: 19 };
});
const output = process.argv[2];
if (!output) throw Error('Pass an output PNG path.');
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/f/')) { res.end(files.get(url.pathname.slice(3))); return; }
  const relative = url.pathname.slice(1);
  if (!['view-b.html', 'three.min.js', 'src/glb-loader.js'].includes(relative)) { res.writeHead(404).end(); return; }
  res.setHeader('Content-Type', relative.endsWith('.html') ? 'text/html' : 'text/javascript');
  res.end(readFileSync(join(viewer, relative)));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 770 } });
  page.on('pageerror', (error) => { throw error; });
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate((list) => window.draw(list), models);
  await page.screenshot({ path: output, fullPage: true });
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
