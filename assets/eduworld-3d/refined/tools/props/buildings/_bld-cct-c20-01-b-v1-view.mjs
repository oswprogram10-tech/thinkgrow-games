import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = join(scratch, 'refine');
const require = createRequire(join(viewer, 'view-b.cjs'));
const { chromium } = require('playwright');
const models = [{ label: 'original · full height', file: join(viewer, 'orig-bld/bld-cct-c20-01-b-v1.glb') }];
if (!process.argv.includes('--original')) models.push({ label: 'refined · full height', file: '/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-bld-cct-c20-01-b-v1.glb' });
const files = new Map();
const list = models.map(({ label, file }) => {
  const bytes = readFileSync(file), name = createHash('sha256').update(bytes).digest('hex');
  files.set(name, bytes); return { label, name };
});
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) { const bytes = files.get(url.slice(3)); res.writeHead(bytes ? 200 : 404); res.end(bytes); return; }
  const file = join(viewer, url.replace(/^\/+/, ''));
  if (!existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  let bytes = readFileSync(file);
  if (file.endsWith('view-b.html')) bytes = Buffer.from(bytes.toString().replace('p.dist||12', 'p.dist||24').replace('cam.lookAt(0,2,0)', 'cam.lookAt(0,5.7,0)'));
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' }); res.end(bytes);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 400 * models.length } });
  page.on('pageerror', (error) => console.log('pageerror:', error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate((items) => window.draw(items), list);
  const out = join(scratch, 'oc/runs/bld-cct-c20-01-b-v1/cmp.png');
  await page.screenshot({ path: out, fullPage: true });
  console.log(out);
} finally { if (browser) await browser.close(); await new Promise((resolve) => server.close(resolve)); }
