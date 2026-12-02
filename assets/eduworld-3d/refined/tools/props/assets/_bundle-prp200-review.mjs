// Bundle-only budget / colour audit and the requested ev.cjs comparison render.
import { basename, join } from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import { rows, readGlb, readOriginal, RUN, ORIGINALS, colorKey } from './_bundle-prp200-source.mjs';
import { bounds } from './_bundle-prp200-geometry.mjs';

const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const VIEWER = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const linear = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;

async function audit() {
  const shared = new Map();
  for (const row of rows()) {
    const file = join(REFINED, basename(row.path)), { bytes, json, bin, accessor } = readGlb(file);
    const primitives = json.meshes.flatMap(m => m.primitives);
    const points = primitives.reduce((s, p) => s + json.accessors[p.attributes.POSITION].count, 0);
    const count = json.textures?.length || 0, P = primitives.flatMap(p => accessor(p.attributes.POSITION).flat());
    const b = bounds(P), got = [b.max[0] - b.min[0], b.max[2] - b.min[2], b.max[1] - b.min[1]];
    const expected = [row.w, row.d, row.h];
    if (got.some((v, k) => Math.abs(v - expected[k]) > 1e-6) || Math.abs(b.min[1]) > 1e-7 || Math.abs(b.max[0] + b.min[0]) > 1e-6 || Math.abs(b.max[2] + b.min[2]) > 1e-6) throw Error(`${row.short}: bounds mismatch`);
    if (points > 6000 || bytes.length > 300 * 1024 || count > 6) throw Error(`${row.short}: HARD BUDGET EXCEEDED`);
    const imageMeans = [];
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView], encoded = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const metadata = await sharp(encoded).metadata();
      if (metadata.width > 512 || metadata.height > 512) throw Error(`${row.short}: oversized texture`);
      const hash = createHash('sha256').update(encoded).digest('hex');
      shared.set(hash, (shared.get(hash) || 0) + 1);
      const { data, info } = await sharp(encoded).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const mean = [0, 0, 0];
      for (let i = 0; i < data.length; i += info.channels) for (let k = 0; k < 3; k++) mean[k] += linear(data[i + k]);
      imageMeans.push(mean.map(v => v / (info.width * info.height)));
    }
    const original = readOriginal(row.short);
    let maxColourError = 0;
    // All main original colours must still be present as source materials. Check
    // the decoded texture mean in linear colour space as well as the factor.
    for (const c of original.components) {
      const signature = `(${colorKey(c.color)})`;
      const m = json.materials.find(m => m.name.startsWith('source ') && m.name.endsWith(signature));
      if (!m) throw Error(`${row.short}: missing source colour ${signature}`);
      const pbr = m.pbrMetallicRoughness, factor = pbr.baseColorFactor;
      const mean = pbr.baseColorTexture ? imageMeans[json.textures[pbr.baseColorTexture.index].source] : [1, 1, 1];
      maxColourError = Math.max(maxColourError, ...c.color.map((v, k) => Math.abs(v - factor[k] * mean[k])));
    }
    if (maxColourError > .018) throw Error(`${row.short}: source colour drift ${maxColourError}`);
    console.log(`${row.short}\t${(bytes.length / 1024).toFixed(1)} KB (${bytes.length} bytes)\t${points} points\t${count} textures\t${got.map(v => v.toFixed(4)).join(' x ')} (catalog ${expected.join(' x ')}), floor ${b.min[1].toFixed(4)}\tmax colour error ${maxColourError.toFixed(5)}`);
  }
  console.log(`Shared image payloads: ${shared.size}; reuse counts ${[...shared.values()].join(', ')}`);
}

function render(selected) {
  const items = selected.flatMap(row => [
    `${row.name} 원본@3.5@0.82=${join(ORIGINALS, `${row.short}.glb`)}`,
    `${row.name} 개선@3.5@0.82=${join(REFINED, basename(row.path))}`,
  ]);
  const out = `${RUN}cmp.png`;
  execFileSync(process.execPath, ['ev.cjs', out, ...items], { cwd: VIEWER, stdio: 'inherit', timeout: 120000 });
  return out;
}

async function pairViews(file, selected) {
  // ev.cjs draws front/back in 480px columns. Reorder its unchanged renders so
  // every row compares the same view: original left, refined right.
  // Korean fallback fonts have taller lines than Latin text. Measure the same
  // viewer CSS and captions rather than assuming a fixed caption line height.
  const require = createRequire(join(VIEWER, 'ev.cjs')), { chromium } = require('playwright');
  const browser = await chromium.launch({ args: ['--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 760 } });
  const css = readFileSync(join(VIEWER, 'ev.html'), 'utf8').match(/<style>([\s\S]*?)<\/style>/)[1];
  await page.setContent(`<style>${css}</style><div id="g"></div>`);
  const captions = selected.flatMap(row => ['원본', '개선'].flatMap(kind => ['앞', '뒤'].map(view => `${row.name} ${kind} · ${view}`)));
  const cells = await page.evaluate(captions => {
    const g = document.getElementById('g');
    for (const text of captions) {
      const c = document.createElement('div'); c.className = 'c';
      c.append(new Image(), document.createTextNode(text)); g.append(c);
    }
    return [...g.children].map(c => { const r = c.getBoundingClientRect(); return { left: Math.round(r.left), top: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) }; });
  }, captions);
  await browser.close();
  const image = readFileSync(file), cellW = 480, cellH = Math.max(...cells.map(c => c.height)), parts = [];
  for (let i = 0; i < selected.length; i++) for (let view = 0; view < 2; view++) for (let refined = 0; refined < 2; refined++) {
    const region = cells[i * 4 + refined * 2 + view];
    const input = await sharp(image).extract(region).png().toBuffer();
    parts.push({ input, left: refined * cellW, top: (i * 2 + view) * cellH });
  }
  const buffer = await sharp({ create: { width: cellW * 2, height: selected.length * 2 * cellH, channels: 3, background: '#e6e5d9' } }).composite(parts).png().toBuffer();
  writeFileSync(file, buffer);
  console.log(`Comparison: ${file} (${selected.length} pairs, front and back; measured cell height ${cellH})`);
}

if (process.argv[2] === 'inspect') {
  const file = `${RUN}cmp.png`, image = readFileSync(file), metadata = await sharp(image).metadata();
  const rowHeight = metadata.height / 12, indices = (process.argv[3] || '0,2,4').split(',').map(Number), parts = [];
  for (const [i, index] of indices.entries()) {
    const input = await sharp(image).extract({ left: 0, top: index * 2 * rowHeight, width: metadata.width, height: rowHeight }).png().toBuffer();
    parts.push({ input, left: 0, top: i * rowHeight });
  }
  writeFileSync(file, await sharp({ create: { width: metadata.width, height: indices.length * rowHeight, channels: 3, background: '#e6e5d9' } }).composite(parts).png().toBuffer());
  console.log('Focused front comparison:', indices.map(i => rows()[i].short).join(', '));
} else if (process.argv[2] === 'render') {
  const selected = process.argv[3] === undefined ? rows() : [rows()[+process.argv[3]]];
  await pairViews(render(selected), selected);
} else if (process.argv[2] === 'build') {
  for (const row of rows()) execFileSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: join(REFINED, 'tools'), stdio: 'inherit', timeout: 120000 });
}
else await audit();
