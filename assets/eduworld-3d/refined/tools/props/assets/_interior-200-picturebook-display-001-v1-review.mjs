// Full-height visual check using the supplied game's viewer and lighting.
// Its default camera crops this 1.05 m prop, so only the distance is increased.
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = join(scratch, 'refine');
const run = join(scratch, 'oc/runs/interior-200-picturebook-display-001-v1');
const require = createRequire(join(viewer, 'view.cjs'));
const { chromium } = require('playwright');
const files = [
  ['original', readFileSync(join(viewer, 'orig-bld/interior-200-picturebook-display-001-v1.glb'))],
  ['refined', readFileSync(new URL('../../../ew3d-interior-200-picturebook-display-001-v1.glb', import.meta.url))],
];
const models = new Map();
const list = files.map(([label, data]) => {
  const name = createHash('sha256').update(data).digest('hex');
  models.set(name, data);
  return { label, name, dist: 2.8 };
});
const sources = new Map([
  ['/view.html', ['view.html', 'text/html']],
  ['/three.min.js', ['three.min.js', 'text/javascript']],
  ['/src/glb-loader.js', ['src/glb-loader.js', 'text/javascript']],
]);
const server = http.createServer((req, res) => {
  const path = req.url.split('?')[0];
  if (path.startsWith('/f/')) {
    const data = models.get(path.slice(3));
    res.writeHead(data ? 200 : 404);
    res.end(data);
    return;
  }
  const source = sources.get(path);
  if (!source) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': source[1] });
  res.end(readFileSync(join(viewer, source[0])));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 800 } });
  page.on('pageerror', (error) => { throw error; });
  await page.goto(`http://127.0.0.1:${server.address().port}/view.html`);
  await page.evaluate(async (items) => window.draw(items), list);
  await page.screenshot({ path: join(run, 'cmp.png'), fullPage: true });
  console.log('Full-height original/refined front/back comparison: ' + join(run, 'cmp.png'));
} finally {
  if (browser) await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
