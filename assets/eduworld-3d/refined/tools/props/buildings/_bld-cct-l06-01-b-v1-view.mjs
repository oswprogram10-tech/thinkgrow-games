// This building's fitted comparison, using the supplied viewer and game GLB loader.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld-cct-l06-01-b-v1';
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-bld-cct-l06-01-b-v1.glb';
const require = createRequire(path.join(root, 'view-b.cjs'));
const { chromium } = require('playwright');
const files = new Map();
const list = [];
for (const [label, file] of [['orig', path.join(root, 'orig-bld/bld-cct-l06-01-b-v1.glb')], ...(fs.existsSync(refined) ? [['new', refined]] : [])]) {
  const body = fs.readFileSync(file);
  const name = crypto.createHash('sha256').update(body).digest('hex');
  files.set(name, body);
  list.push({ label, name, dist: 16 });
}
const html = fs.readFileSync(path.join(root, 'view-b.html'), 'utf8')
  .replace('.c{width:480px', '.c{width:800px')
  .replace('.c img{width:480px;height:360px', '.c img{width:800px;height:600px')
  .replace('d*.62', 'd*.5')
  .replace('PerspectiveCamera(32,', 'PerspectiveCamera(46,')
  .replace('cam.lookAt(0,2,0)', 'cam.lookAt(0,2.8,0)');
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) return res.end(files.get(url.slice(3)));
  if (url === '/view-b.html') {
    res.setHeader('Content-Type', 'text/html');
    return res.end(html);
  }
  const file = path.join(root, url.replace(/^\/+/, ''));
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.statusCode = 404;
    return res.end();
  }
  res.setHeader('Content-Type', 'text/javascript');
  fs.createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: list.length * 630 } });
  page.on('pageerror', error => console.error(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate(items => window.draw(items), list);
  await page.screenshot({ path: path.join(run, 'cmp.png'), fullPage: true });
  console.log(path.join(run, 'cmp.png'));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
