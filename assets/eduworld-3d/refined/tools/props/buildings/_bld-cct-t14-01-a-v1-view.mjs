// Same game loader and lighting as view-b.cjs, framed to show the entire 9 m
// warehouse from 14.5 m. No shared viewer or building files are changed.
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve, join, extname } from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const viewer = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const require = createRequire(join(viewer, 'view-b.cjs'));
const { chromium } = require('playwright');
const [out, ...args] = process.argv.slice(2);
if (!out || args.length !== 2) throw Error('Usage: node _bld-cct-t14-01-a-v1-view.mjs out.png orig=file.glb new=file.glb');
const files = new Map();
const list = args.map(arg => {
  const split = arg.indexOf('='), label = arg.slice(0, split), file = arg.slice(split + 1);
  const bytes = readFileSync(resolve(file)), name = createHash('sha256').update(bytes).digest('hex');
  files.set(name, bytes);
  return { label, name, dist: 14.5 };
});
const html = readFileSync(join(viewer, 'view-b.html'), 'utf8')
  .replaceAll('width:480px', 'width:720px')
  .replaceAll('height:360px', 'height:540px')
  .replace('c.width=960;c.height=720', 'c.width=1440;c.height=1080')
  .replace("['앞',0.55]", "['앞',0.45]")
  .replace('PerspectiveCamera(32', 'PerspectiveCamera(40')
  .replace('d*.62', 'd*.43');
const server = createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) {
    const bytes = files.get(url.slice(3));
    res.writeHead(bytes ? 200 : 404);
    return res.end(bytes);
  }
  if (url === '/' || url === '/view-b.html') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    return res.end(html);
  }
  const file = resolve(viewer, url.slice(1));
  if (!file.startsWith(viewer + '/') || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404);
    return res.end();
  }
  res.writeHead(200, { 'Content-Type': extname(file) === '.js' ? 'text/javascript' : 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise(accept => server.listen(0, '127.0.0.1', accept));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1130 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => { throw error; });
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate(async list => {
    await window.draw(list);
    const grid = document.getElementById('g'), cells = [...grid.children];
    for (const i of [0, 2, 1, 3]) grid.append(cells[i]);
    document.body.style.font = '16px sans-serif';
    document.querySelectorAll('.c').forEach(cell => { cell.style.paddingBottom = '12px'; });
  }, list);
  await page.screenshot({ path: resolve(out), fullPage: true });
  console.log(`Whole-building comparison: ${out}`);
} finally {
  await browser?.close();
  await new Promise(accept => server.close(accept));
}
