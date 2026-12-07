// Full-bench comparison using the supplied viewer and the game's own loader.
// The viewer's default camera crops wide benches, so only its distance changes.
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = join(scratch, 'refine');
const out = join(scratch, 'oc/runs/interior-200-open-lab-bench-001-v1/cmp.png');
const require = createRequire(join(viewer, 'view.cjs'));
const { chromium } = require('playwright');
const refined = fileURLToPath(new URL('../../../ew3d-interior-200-open-lab-bench-001-v1.glb', import.meta.url));
const files = new Map();
const models = [
  ['orig', join(viewer, 'orig-bld/interior-200-open-lab-bench-001-v1.glb')],
  ['new', refined],
].map(([label, path]) => {
  const bytes = readFileSync(path), name = createHash('sha256').update(bytes).digest('hex');
  files.set(name, bytes);
  return { label, name, dist: 3.0 };
});
const server = createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) {
    const b = files.get(url.slice(3));
    res.writeHead(b ? 200 : 404); res.end(b); return;
  }
  const f = resolve(viewer, url.replace(/^\/+/, ''));
  if (!f.startsWith(viewer + '/') || !existsSync(f) || statSync(f).isDirectory()) {
    res.writeHead(404); res.end(); return;
  }
  res.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : 'text/javascript' });
  createReadStream(f).pipe(res);
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 800 }, deviceScaleFactor: 1.5 });
  page.on('pageerror', (e) => { throw e; });
  await page.goto(`http://127.0.0.1:${server.address().port}/view.html`);
  await page.evaluate((items) => window.draw(items), models);
  await page.screenshot({ path: out, fullPage: true });
  console.log(out);
} finally {
  if (browser) await browser.close();
  server.close();
}
