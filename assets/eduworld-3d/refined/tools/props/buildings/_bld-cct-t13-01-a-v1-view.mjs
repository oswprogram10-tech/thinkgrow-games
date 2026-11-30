// Same game loader and lighting as view-b; camera framing includes the 8 m mast.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const require = createRequire(path.join(root, 'view-b.cjs'));
const { chromium } = require('playwright');
const [output, ...args] = process.argv.slice(2);
const files = new Map();
const list = args.map(arg => {
  const split = arg.indexOf('=');
  const label = arg.slice(0, split);
  const bytes = fs.readFileSync(arg.slice(split + 1));
  const name = createHash('sha256').update(bytes).digest('hex');
  files.set(name, bytes);
  return { label, name, dist: 15 };
});
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) {
    const bytes = files.get(url.slice(3));
    res.writeHead(bytes ? 200 : 404);
    res.end(bytes);
    return;
  }
  const file = path.join(root, url.replace(/^\/+/, ''));
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end(); return;
  }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  if (file.endsWith('view-b.html')) {
    res.end(fs.readFileSync(file, 'utf8').replace('cam.lookAt(0,2,0)', 'cam.lookAt(0,3.9,0)'));
  } else fs.createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 400 * list.length }, deviceScaleFactor: 2 });
  page.on('pageerror', error => console.error(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate(items => window.draw(items), list);
  if (list.length === 2) await page.evaluate(() => {
    const gallery = document.getElementById('g');
    const cells = Array.from(gallery.children);
    gallery.replaceChildren(cells[0], cells[2], cells[1], cells[3]);
  });
  await page.screenshot({ path: output, fullPage: true });
  console.log(`Rendered ${list.length} model(s), full-height front/back, at 15 m: ${output}`);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
