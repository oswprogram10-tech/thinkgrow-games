// Bundle-local verification/review; does not modify build helpers or other assets.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/prp187`;
const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const rows = fs.readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, file, name, w, d, h] = line.split('\t');
  return { id, short, file: path.basename(file), name, w: +w, d: +d, h: +h };
});

function glb(file) {
  const data = fs.readFileSync(file), len = data.readUInt32LE(12);
  assert.equal(data.readUInt32LE(0), 0x46546c67);
  return { data, json: JSON.parse(data.subarray(20, 20 + len)), binary: data.subarray(28 + len) };
}
function accessor(g, index) {
  const a = g.json.accessors[index], view = g.json.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
    const at = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * bytes) + k * bytes;
    return a.componentType === 5126 ? g.binary.readFloatLE(at) : a.componentType === 5121 ? g.binary.readUInt8(at) : a.componentType === 5123 ? g.binary.readUInt16LE(at) : g.binary.readUInt32LE(at);
  }));
}
function bounds(points) {
  return { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) };
}
const close = (actual, expected, label, eps = 0.000002) => assert.ok(Math.abs(actual - expected) <= eps, `${label}: ${actual} != ${expected}`);
const linear = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);

async function audit() {
  const hashes = new Set();
  for (const row of rows) {
    const g = glb(`${REFINED}/${row.file}`), original = glb(`${SCRATCH}/refine/orig-bld/${row.short}.glb`);
    const primitives = g.json.meshes.flatMap(m => m.primitives);
    const points = primitives.reduce((n, p) => n + g.json.accessors[p.attributes.POSITION].count, 0);
    assert.ok(points <= 6000, `${row.short}: points ${points}`);
    assert.ok(g.data.length <= 300000, `${row.short}: bytes ${g.data.length}`);
    assert.ok((g.json.textures || []).length <= 6, `${row.short}: texture count`);
    assert.ok(g.json.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE'));
    const ps = primitives.flatMap(p => accessor(g, p.attributes.POSITION)), b = bounds(ps);
    const dims = [b.max[0] - b.min[0], b.max[2] - b.min[2], b.max[1] - b.min[1]];
    [row.w, row.d, row.h].forEach((v, k) => close(dims[k], v, `${row.short}: dimension ${k}`));
    close(b.min[1], 0, `${row.short}: floor`);
    close(b.max[0] + b.min[0], 0, `${row.short}: x centre`);
    close(b.max[2] + b.min[2], 0, `${row.short}: z centre`);
    const images = g.json.images.map(image => {
      const view = g.json.bufferViews[image.bufferView];
      const data = g.binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      hashes.add(createHash('sha256').update(data).digest('hex'));
      return data;
    });
    const textureMeans = [];
    for (const image of images) {
      const meta = await sharp(image).metadata();
      assert.ok(meta.width <= 512 && meta.height <= 512);
      const stats = await sharp(image).stats();
      textureMeans.push(stats.channels.slice(0, 3).map(c => linear(c.mean / 255)));
    }
    // Verify the actual stored positions, not only accessor metadata or build's tolerance.
    const tyres = primitives.filter(p => /tyres/.test(g.json.materials[p.material].name)).flatMap(p => accessor(g, p.attributes.POSITION));
    const wheelNodes = original.json.nodes.filter(n => /^wheel-/.test(n.name));
    const op = original.json.meshes[0].primitives[0];
    const originalPoints = accessor(original, op.attributes.POSITION);
    for (let i = 0; i < wheelNodes.length; i++) {
      const [x, y, z] = wheelNodes[i].translation;
      const actual = bounds(tyres.filter(p => Math.abs(p[0] - x) < 0.066 && Math.abs(p[2] - z) < 0.171));
      const expected = bounds(originalPoints.slice(i * 168, (i + 1) * 168));
      for (const side of ['min', 'max']) for (let k = 0; k < 3; k++) close(actual[side][k], expected[side][k], `${row.short}: wheel ${i} ${side} ${k}`, 0.00001);
      close((actual.min[1] + actual.max[1]) / 2, y, `${row.short}: wheel centre ${i}`);
    }
    // Check the paint against that specific original, accounting for sRGB textures.
    const sourceColors = accessor(original, op.attributes.COLOR_0);
    const colorIndex = row.short.includes('wagon') || row.short.includes('-002-') ? 744 : 708;
    const sourcePaint = sourceColors[colorIndex].slice(0, 3);
    const effective = material => {
      const pbr = g.json.materials[material].pbrMetallicRoughness;
      return pbr.baseColorFactor.slice(0, 3).map((v, k) => v * textureMeans[pbr.baseColorTexture.index][k]);
    };
    const compareColor = (material, rgb, eps = 0.012) => rgb.slice(0, 3).forEach((v, k) => close(effective(material)[k], v, `${row.short}: material ${material} original colour channel ${k}`, eps));
    const effectivePaint = effective(0);
    compareColor(0, sourcePaint); compareColor(1, sourcePaint);
    const brightest = colors => colors.reduce((best, c) => c[0] + c[1] + c[2] > best[0] + best[1] + best[2] ? c : best);
    const ivory = brightest(sourceColors);
    compareColor(2, ivory); compareColor(3, ivory);
    compareColor(4, sourceColors[672]); compareColor(6, sourceColors[0]);
    compareColor(5, brightest(accessor(original, original.json.meshes[0].primitives[1].attributes.COLOR_0)));
    const wood = sourceColors.find(c => c[0] > 0.60 && c[0] < 0.75 && c[0] > c[1] && c[1] > c[2]);
    if (wood) compareColor(7, wood, 0.025);
    const manifest = JSON.parse(fs.readFileSync(`${REFINED}/manifest/asset-${row.short}.json`, 'utf8'));
    assert.equal(manifest[row.id]?.file, row.file, `${row.short}: manifest output`);
    const f = v => v.toFixed(3);
    console.log(JSON.stringify({ short: row.short, bytes: g.data.length, KB: +(g.data.length / 1024).toFixed(1), points, textures: g.json.textures.length,
      sizeLine: `${dims.map(f).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${f(b.min[1])}`,
      exactSize: dims.map(v => +v.toFixed(7)), originalPaint: sourcePaint.map(v => +v.toFixed(5)), effectivePaint: effectivePaint.map(v => +v.toFixed(5)) }));
  }
  assert.equal(hashes.size, 5, 'All models must reuse the same five texture images.');
  console.log('PASS: all six dimensions, centres, floors, original wheel bounds, paint/fabric/ivory/wood/frame/tyre colours, manifests, opaque materials and hard budgets; five shared textures.');
}

async function render() {
  const file = `${RUN}/cmp.png`, args = [];
  for (const row of rows) {
    const kind = row.short.includes('wagon') ? '어린이 웨건' : '유모차';
    const variant = row.short.includes('-001-') ? '기본' : row.short.includes('-002-') ? '확장' : '운반';
    const label = `${kind} · ${variant}`;
    args.push(`${label} 원본@3.4@0.56=orig-bld/${row.short}.glb`, `${label} 개선@3.4@0.56=${REFINED}/${row.file}`);
  }
  execFileSync(process.execPath, ['ev.cjs', file, ...args], { cwd: `${SCRATCH}/refine`, env: { ...process.env, VIEWS: '[["앞",0.55],["뒤",3.84159265359]]' }, stdio: 'inherit' });
  // ev.html lays out original front/back, then refined front/back. Pair each view
  // horizontally, keeping every rendered pixel and label, and overwrite only cmp.png.
  // Chromium's Korean fallback font gives the 14px label an 18px line box.
  const input = fs.readFileSync(file), overlays = [], cellW = 480, cellH = 378;
  for (let model = 0; model < rows.length; model++) for (let view = 0; view < 2; view++) for (let version = 0; version < 2; version++) {
    overlays.push({ input: await sharp(input).extract({ left: view * cellW, top: (model * 2 + version) * cellH, width: cellW, height: cellH }).toBuffer(), left: version * cellW, top: (model * 2 + view) * cellH });
  }
  await sharp({ create: { width: cellW * 2, height: cellH * rows.length * 2, channels: 3, background: '#e6e5d9' } }).composite(overlays).png().toFile(file);
  console.log(`Final front/back comparison: ${file}`);
}

if (process.argv[2] === 'render') await render(); else await audit();
