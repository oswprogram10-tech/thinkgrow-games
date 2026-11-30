// Supplementary full-height comparison, using the supplied game's loader and light.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const require = createRequire(join(root, 'view-b.cjs'));
const { chromium } = require('playwright');
const output = process.argv[2];
if (!output) throw new Error('Supply the comparison PNG path.');
const models = [
  ['orig', join(root, 'orig-bld/bld-cul-cloghouse-001.glb')],
  ['new', '/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-bld-cul-cloghouse-001-v1.glb'],
];
const files = new Map();
const list = models.map(([label, file]) => {
  const bytes = readFileSync(file);
  const name = createHash('sha256').update(bytes).digest('hex');
  files.set(name, bytes);
  return { label, name, dist: 14.5 };
});
const server = createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) {
    const bytes = files.get(url.slice(3));
    res.writeHead(bytes ? 200 : 404);
    res.end(bytes);
    return;
  }
  try {
    const file = join(root, url.replace(/^\/+/, ''));
    res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
    res.end(readFileSync(file));
  } catch {
    res.writeHead(404); res.end();
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 1020 } });
  page.on('pageerror', (e) => { throw e; });
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.addStyleTag({ content: '.c{width:640px}.c img{width:640px;height:480px}' });
  await page.evaluate((items) => window.draw(items), list);
  await page.screenshot({ path: output, fullPage: true });
  console.log(`Saved fully framed 14.5 m comparison: ${output}`);
} finally {
  if (browser) await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
