// Use the supplied game viewer at 13.5 m so the entire 5.82 m landmark fits.
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import path from 'node:path';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = path.join(scratch, 'refine');
const require = createRequire(path.join(viewer, 'view-b.cjs'));
const { chromium } = require('playwright');
const output = path.join(scratch, 'oc/runs/bld-edu-university-001/cmp.png');
const files = new Map();
const list = [
  ['orig', path.join(viewer, 'orig-bld/bld-edu-university-001.glb')],
  ['new', new URL('../../../ew3d-bld-edu-university-001-v1.glb', import.meta.url)],
].map(([label,file]) => {
  const body = readFileSync(file);
  const name = createHash('sha256').update(body).digest('hex');
  files.set(name, body);
  return { label, name, dist: 13.5 };
});
const resources = new Set(['/view-b.html','/three.min.js','/src/glb-loader.js']);
const server = http.createServer((request,response) => {
  const url = new URL(request.url, 'http://127.0.0.1');
  if (url.pathname.startsWith('/f/')) {
    const body = files.get(url.pathname.slice(3));
    response.writeHead(body ? 200 : 404);
    response.end(body);
  } else if (resources.has(url.pathname)) {
    response.writeHead(200, { 'Content-Type': url.pathname.endsWith('.html') ? 'text/html' : 'text/javascript' });
    response.end(readFileSync(path.join(viewer,url.pathname)));
  } else {
    response.writeHead(404);
    response.end();
  }
});
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 800 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate(items => window.draw(items), list);
  if (errors.length) throw new Error(errors.join('\n'));
  await page.screenshot({ path: output, fullPage: true });
  console.log(`Final front/back comparison at 13.5 m: ${output}`);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
