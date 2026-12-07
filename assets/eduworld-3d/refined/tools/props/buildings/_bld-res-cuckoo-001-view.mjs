// Additional framing for the complete rooftop bird and the 8 m shop details.
// The required comparison is still rendered separately by the supplied viewer.
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const root = join(scratch, 'refine');
const require = createRequire(join(root, 'view-b.cjs'));
const { chromium } = require('playwright');
const glb = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../../ew3d-bld-res-cuckoo-001-v1.glb'));
const hash = createHash('sha256').update(glb).digest('hex');
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/f/')) { res.writeHead(200); res.end(glb); return; }
  const file = join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
  if (!existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  res.end(readFileSync(file));
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
  page.on('pageerror', e => { throw e; });
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.addStyleTag({ content: '.c{width:640px}.c img{width:640px;height:480px}' });
  await page.evaluate(async hash => {
    window.draw = eval('(' + window.draw.toString().replace('cam.lookAt(0,2,0)', 'cam.lookAt(0,p.aim,0)') + ')');
    await window.draw([
      { label: 'Complete cuckoo house · 13 m', name: hash, dist: 13, aim: 2.8 },
      { label: 'Workshop and household details · 8 m', name: hash, dist: 8, aim: 1.4 },
    ]);
  }, hash);
  await page.screenshot({ path: join(scratch, 'oc/runs/bld-res-cuckoo-001/detail.png'), fullPage: true });
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
