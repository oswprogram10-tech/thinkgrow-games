import { readFileSync, existsSync, createReadStream } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import path from 'node:path';
import { createHash } from 'node:crypto';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const original = `${root}/refine/orig-bld/bld-cct-c19-01-b-v1.glb`;
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-bld-cct-c19-01-b-v1.glb';

function inspect(file, verbose) {
  const bytes = readFileSync(file);
  const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  const primitiveList = gltf.meshes.flatMap(m => m.primitives);
  const positions = primitiveList.map(p => gltf.accessors[p.attributes.POSITION]);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  const report = { file, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2),
    points: positions.reduce((s, a) => s + a.count, 0), textures: gltf.textures?.length || 0,
    bounds: { min, max }, size: max.map((v, k) => +(v - min[k]).toFixed(5)) };
  if (verbose) report.meshes = gltf.meshes.map(m => ({ name: m.name, primitives: m.primitives.map(p => ({
    material: gltf.materials?.[p.material]?.name,
    ...gltf.accessors[p.attributes.POSITION],
  })) }));
  if (process.argv.includes('--boxes')) {
    const binary = 20 + bytes.readUInt32LE(12) + 8;
    report.groups = primitiveList.map(p => {
      const a = gltf.accessors[p.attributes.POSITION], v = gltf.bufferViews[a.bufferView];
      const floats = Array.from({ length: a.count * 3 }, (_, i) => bytes.readFloatLE(binary + v.byteOffset + (a.byteOffset || 0) + i * 4));
      return { material: gltf.materials?.[p.material]?.name,
        groups: Array.from({ length: Math.floor(a.count / 36) }, (_, i) => {
          const group = floats.slice(i * 108, (i + 1) * 108);
          return [0, 1, 2].map(k => [Math.min(...group.filter((_, j) => j % 3 === k)), Math.max(...group.filter((_, j) => j % 3 === k))].map(n => +n.toFixed(3)));
        }) };
    });
  }
  console.log(JSON.stringify(report, null, 2));
}

if (process.argv[2] === 'audit') {
  inspect(process.argv[3] === 'original' ? original : refined, process.argv.includes('--verbose'));
} else if (process.argv[2] === 'render') {
  const dir = `${root}/refine`;
  const require = createRequire(`${dir}/view-b.cjs`);
  const { chromium } = require('playwright');
  const originalOnly = process.argv.includes('--original');
  const street = process.argv.includes('--street');
  const files = new Map();
  const list = (originalOnly ? [['orig', original]] : [['orig', original], ['new', refined]]).map(([label, file]) => {
    const bytes = readFileSync(file), hash = createHash('sha256').update(bytes).digest('hex');
    files.set(hash, bytes); return { label, name: hash, dist: street ? 20 : 22 };
  });
  const server = createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    if (url.startsWith('/f/')) { const b = files.get(url.slice(3)); res.writeHead(b ? 200 : 404); return res.end(b); }
    const file = path.join(dir, url.replace(/^\/+/, ''));
    if (!existsSync(file)) { res.writeHead(404); return res.end(); }
    if (file.endsWith('.html') && street) {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      return res.end(readFileSync(file, 'utf8').replace('d*.62', 'd*.32')
        .replaceAll('width:480px', 'width:960px').replace('height:360px', 'height:720px'));
    }
    res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
    createReadStream(file).pipe(res);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const page = await browser.newPage({ viewport: { width: street ? 1920 : 960, height: street ? 1600 : originalOnly ? 400 : 800 } });
    page.on('pageerror', e => console.log(e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
    await page.evaluate(list => window.draw(list), list);
    const output = `${root}/oc/runs/bld-cct-c19-01-b-v1/cmp.png`;
    await page.screenshot({ path: output, fullPage: true });
    console.log(output);
  } finally {
    await browser?.close(); server.close();
  }
} else throw new Error('Use audit [original] [--verbose], or render [--original].');
