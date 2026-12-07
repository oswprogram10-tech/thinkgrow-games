// Same game's loader, lighting and paired views as view-b.cjs; use 15 m so
// the wide B-variant's foundation and recessed entrance fit in both panels.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const dir = path.join(scratch, 'refine');
const require = createRequire(path.join(dir, 'view-b.cjs'));
const { chromium } = require('playwright');
const out = process.argv[2] || path.join(scratch, 'oc/runs/bld-cct-t02-01-b-v1/cmp.png');
const inputs = [
  ['orig', path.join(dir, 'orig-bld/bld-cct-t02-01-b-v1.glb')],
  ['new', '/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-bld-cct-t02-01-b-v1.glb'],
];
const files = new Map();
const list = inputs.map(([label, file]) => {
  const data = fs.readFileSync(file), name = createHash('sha256').update(data).digest('hex');
  files.set(name, data);
  return { label, name, dist: 15 };
});
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) {
    const data = files.get(url.slice(3));
    res.writeHead(data ? 200 : 404); res.end(data); return;
  }
  const file = path.join(dir, url.replace(/^\/+/, ''));
  if (!file.startsWith(dir + '/') || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 800 } });
  page.on('pageerror', e => { throw e; });
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate(items => {
    const lookAt = THREE.PerspectiveCamera.prototype.lookAt;
    THREE.PerspectiveCamera.prototype.lookAt = function (x, y, z) { return lookAt.call(this, x, 1.6, z); };
    return window.draw(items);
  }, list);
  await page.screenshot({ path: out, fullPage: true });
  console.log(`Full-footprint comparison at 15 m: ${out}`);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
