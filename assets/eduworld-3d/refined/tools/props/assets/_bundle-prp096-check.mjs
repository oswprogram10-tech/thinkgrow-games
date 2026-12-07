import { spawnSync } from 'node:child_process';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { rows, readGlb, original, originalParts, RUN, ORIGINALS } from './_bundle-prp096-source.mjs';

const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const REFINED = resolve(TOOLS, '..');
const REFINE = resolve(ORIGINALS, '..');
const models = rows();

async function comparisonCells() {
  const require = createRequire(`${REFINE}/ev.cjs`), { chromium } = require('playwright');
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 1000 } });
    const labels = models.flatMap(row => ['원본', '개선'].flatMap(kind => ['앞', '뒤'].map(view => `${row.name} ${kind} · ${view}`)));
    await page.setContent('<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#e6e5d9;font:14px sans-serif}#g{display:flex;flex-wrap:wrap}.c{width:480px;text-align:center}.c img{width:480px;height:360px;display:block}</style></head><body><div id="g">' + labels.map(label => `<div class="c"><img>${label}</div>`).join('') + '</div></body></html>');
    await page.evaluate(() => document.fonts.ready);
    return await page.locator('.c').evaluateAll(cells => cells.map(cell => {
      const r = cell.getBoundingClientRect();
      return { left: Math.round(r.left), top: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) };
    }));
  } finally { await browser.close(); }
}

function execute(command, args, options = {}) {
  const p = spawnSync(command, args, { stdio: 'inherit', ...options });
  if (p.status !== 0) throw new Error(`${command} exited ${p.status}`);
}

if (process.argv.includes('--build')) {
  for (const row of models) execute(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS });
}

if (process.argv.includes('--render') || process.argv.includes('--back') || process.argv.includes('--all')) {
  const views = process.argv.includes('--back') ? [['뒤', Math.PI + .7]] : [['앞', .55]];
  const args = ['ev.cjs', `${RUN}/cmp.png`];
  for (const row of models) args.push(`${row.name} 원본@3.1@0.7=${ORIGINALS}/${row.short}.glb`, `${row.name} 개선@3.1@0.7=${REFINED}/${basename(row.path)}`);
  const env = { ...process.env, VIEWS: JSON.stringify(views) };
  if (process.argv.includes('--all')) delete env.VIEWS;
  execute(process.execPath, args, { cwd: REFINE, env });
  if (process.argv.includes('--all')) {
    const image = await sharp(`${RUN}/cmp.png`).toBuffer();
    const tiles = [];
    // Measure the real Korean caption line boxes, including fallback-font metrics.
    const cells = await comparisonCells();
    const cellHeight = Math.max(...cells.map(cell => cell.height));
    for (let i = 0; i < models.length; i++) {
      for (const [sourceOffset, outputColumn] of [[0, 0], [2, 1], [1, 2], [3, 3]]) {
        const input = await sharp(image).extract(cells[i * 4 + sourceOffset]).toBuffer();
        tiles.push({ input, left: outputColumn * 480, top: i * cellHeight });
      }
    }
    await sharp({ create: { width: 1920, height: models.length * cellHeight, channels: 3, background: '#e6e5d9' } }).composite(tiles).png().toFile(`${RUN}/cmp.png`);
  }
}

let failed = false;
const textureUse = new Map();
for (const row of models) {
  const glb = readGlb(`${REFINED}/${basename(row.path)}`), { json } = glb;
  const accessors = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
  const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k]))), max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
  const points = accessors.reduce((sum, a) => sum + a.count, 0);
  const actual = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const expected = [row.w, row.d, row.h];
  const exact = actual.every((v, k) => Math.abs(v - expected[k]) < .00001);
  const centered = Math.abs(min[0] + max[0]) < .00001 && Math.abs(min[2] + max[2]) < .00001;
  const textures = json.textures?.length || 0;
  const textureDimensions = [];
  for (const image of json.images || []) {
    const view = json.bufferViews[image.bufferView], data = glb.bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    const { width, height } = await sharp(data).metadata();
    textureDimensions.push([width, height]);
    const hash = createHash('sha256').update(data).digest('hex');
    if (!textureUse.has(hash)) textureUse.set(hash, new Set());
    textureUse.get(hash).add(row.short);
  }
  const opaque = json.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
  const pass = points <= 6000 && glb.bytes <= 300000 && textures <= 6 && textureDimensions.every(([w, h]) => w <= 512 && h <= 512) && opaque && exact && centered && Math.abs(min[1]) < .00001;
  if (!pass) failed = true;
  const source = originalParts(original(row.short));
  const sourceColours = [...new Set(source.map(p => JSON.stringify(p.colour)))].map(c => JSON.parse(c));
  const srgb = v => 255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055);
  const mainTextures = row.short.includes('slatwall') ? [[0, source[0].colour], [1, source[2].colour], [2, source[3].colour]] : [[0, source[0].colour], [1, source.find(p => p.material === 0 && p.colour[0] > .8).colour]];
  const colourChecks = [];
  for (const [texture, colour] of mainTextures) {
    const image = json.images[json.textures[texture].source], view = json.bufferViews[image.bufferView];
    const stats = await sharp(glb.bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength)).stats();
    const expectedRGB = colour.slice(0, 3).map(srgb), meanRGB = stats.channels.slice(0, 3).map(c => c.mean);
    const maxDelta = Math.max(...expectedRGB.map((v, k) => Math.abs(v - meanRGB[k])));
    colourChecks.push({ texture, expectedRGB: expectedRGB.map(v => +v.toFixed(2)), meanRGB: meanRGB.map(v => +v.toFixed(2)), maxDelta: +maxDelta.toFixed(2), pass: maxDelta < 5 });
    if (maxDelta >= 5) failed = true;
  }
  console.log(JSON.stringify({ short: row.short, KB: +(glb.bytes / 1024).toFixed(1), bytes: glb.bytes, points, textures, textureDimensions, opaque, size: actual.map(v => +v.toFixed(7)), expected, min, max, exact, centered, pass, sourceColours, colourChecks }));
}
console.log(JSON.stringify({ uniqueBundleTextures: textureUse.size, sharedAcrossAllSix: [...textureUse.values()].filter(set => set.size === models.length).length, allChecksPassed: !failed }));
if (failed) process.exitCode = 1;
