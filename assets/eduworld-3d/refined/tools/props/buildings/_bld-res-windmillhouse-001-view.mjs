// Use the supplied game's loader, lighting and view function, only moving the
// camera back to include the original model's otherwise-cropped upper sail.
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const runs = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld-res-windmillhouse-001';
const require = createRequire(join(root, 'view-b.cjs'));
const { chromium } = require('playwright');
const models = [
  ['original', join(root, 'orig-bld/bld-res-windmillhouse-001.glb')],
  ['refined', new URL('../../../ew3d-bld-res-windmillhouse-001-v1.glb', import.meta.url)],
];
const files = new Map();
const list = models.map(([label, file]) => {
  const body = readFileSync(file);
  const name = createHash('sha256').update(body).digest('hex');
  files.set('/f/' + name, body);
  return { label, name, dist: 14.5 };
});
const staticFiles = new Map([
  ['/view-b.html', ['text/html', readFileSync(join(root, 'view-b.html'))]],
  ['/three.min.js', ['text/javascript', readFileSync(join(root, 'three.min.js'))]],
  ['/src/glb-loader.js', ['text/javascript', readFileSync(join(root, 'src/glb-loader.js'))]],
]);
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  const model = files.get(url), asset = staticFiles.get(url);
  if (model) { res.writeHead(200); res.end(model); }
  else if (asset) { res.writeHead(200, { 'Content-Type': asset[0] }); res.end(asset[1]); }
  else { res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 800 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate(items => window.draw(items), list);
  if (errors.length) throw new Error(errors.join('; '));
  const output = join(runs, 'cmp-full.png');
  await page.screenshot({ path: output, fullPage: true });
  console.log('Complete-sail comparison: ' + output);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
