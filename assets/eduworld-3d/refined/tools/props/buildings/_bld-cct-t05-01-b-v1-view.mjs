// The shared building viewer and game loader, framed at 15 m so the whole B-wing is visible.
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = join(scratch, 'refine');
const require = createRequire(join(viewer, 'view-b.cjs'));
const { chromium } = require('playwright');
const models = [
  ['orig', join(viewer, 'orig-bld/bld-cct-t05-01-b-v1.glb')],
  ['new', '/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-bld-cct-t05-01-b-v1.glb'],
];
const files = new Map();
const list = models.map(([label, path]) => {
  const body = readFileSync(path), name = createHash('sha256').update(body).digest('hex');
  files.set(name, body);
  return { label, name, dist: 15 };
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
  createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 800 } });
  page.on('pageerror', (error) => { throw error; });
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate(async (models) => {
    const lookAt = THREE.PerspectiveCamera.prototype.lookAt;
    THREE.PerspectiveCamera.prototype.lookAt = function (x, y, z) {
      return lookAt.call(this, x, y === 2 ? 1.72 : y, z);
    };
    try { await window.draw(models); }
    finally { THREE.PerspectiveCamera.prototype.lookAt = lookAt; }
  }, list);
  await page.screenshot({ path: join(scratch, 'oc/runs/bld-cct-t05-01-b-v1/cmp.png'), fullPage: true });
} finally {
  if (browser) await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
