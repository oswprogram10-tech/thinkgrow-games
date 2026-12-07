// Family-scoped build, comparison, and GLB audit. Never runs builds in parallel.
import { readFileSync, statSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const HERE = dirname(fileURLToPath(import.meta.url)), TOOLS = resolve(HERE, '../..'), REFINED = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = resolve(SCRATCH, 'oc/runs/nat040'), VIEWER = resolve(SCRATCH, 'refine');
const rows = readFileSync(resolve(RUN, 'list.tsv'), 'utf8').trim().split('\n').map((line, index) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { index, id, short, path, name, w: +w, d: +d, h: +h };
});
const [mode = 'audit', ...args] = process.argv.slice(2);
const selected = args.length ? args.map(i => rows[+i]) : rows;
if (selected.some(r => !r)) throw new Error('Unknown nat040 row index.');

function run(command, argv, options = {}) {
  const result = spawnSync(command, argv, { stdio: 'inherit', ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${basename(command)} exited ${result.status}`);
}
function glb(file) {
  const buffer = readFileSync(file);
  if (buffer.readUInt32LE(0) !== 0x46546c67 || buffer.readUInt32LE(4) !== 2 || buffer.readUInt32LE(8) !== buffer.length) throw new Error(`Invalid GLB ${file}`);
  const jsonLength = buffer.readUInt32LE(12), json = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString());
  return { buffer, json, bin: buffer.subarray(28 + jsonLength) };
}
function assert(test, message) { if (!test) throw new Error(message); }

if (mode === 'build') {
  for (const row of selected) run(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS });
} else if (mode === 'render' || mode === 'originals') {
  const sample = args.length ? selected : [0, 2, 4, 8, 10, 18].map(i => rows[i]);
  assert(sample.length <= 6, 'Render at most six species at once.');
  const items = [];
  for (const row of sample) {
    const name = row.name.replace(/ · .*/, ''), distance = (Math.max(row.w, row.d, row.h) * 2.6).toFixed(3), look = (row.h * .43).toFixed(3);
    items.push(`${name} 원본@${distance}@${look}=${resolve(VIEWER, 'orig-bld', row.short + '.glb')}`);
    if (mode === 'render') items.push(`${name} 개선@${distance}@${look}=${resolve(REFINED, basename(row.path))}`);
  }
  run(process.execPath, ['ev.cjs', resolve(RUN, 'cmp.png'), ...items], { cwd: VIEWER, env: { ...process.env, VIEWS: process.env.NAT040_VIEWS || '[["앞",0.55]]' } });
  console.log(`Comparison: ${resolve(RUN, 'cmp.png')}`);
} else if (mode === 'audit') {
  const results = [], textureHashes = new Map();
  for (const row of selected) {
    const file = resolve(REFINED, basename(row.path)), { buffer, json, bin } = glb(file);
    const primitives = json.meshes.flatMap(m => m.primitives), positions = primitives.map(p => json.accessors[p.attributes.POSITION]);
    const points = positions.reduce((s, a) => s + a.count, 0);
    assert(points <= 2500, `${row.short}: ${points} points`);
    assert(buffer.length <= 120000, `${row.short}: ${buffer.length} bytes > 120 KB`);
    const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k]))), max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
    const dims = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    [row.w, row.d, row.h].forEach((v, k) => assert(Math.abs(dims[k] - v) < 2e-6, `${row.short}: dimensions ${dims}`));
    assert(Math.abs(min[1]) < 1e-7 && Math.abs(min[0] + max[0]) < 2e-6 && Math.abs(min[2] + max[2]) < 2e-6, `${row.short}: not grounded/centered`);
    assert((json.textures || []).length <= 4, `${row.short}: texture budget`);
    assert(json.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE'), `${row.short}: transparent material`);
    for (const m of json.materials) {
      assert(m.pbrMetallicRoughness.roughnessFactor === 1 && m.pbrMetallicRoughness.metallicFactor === 0, `${row.short}: non-matte material`);
      assert(m.pbrMetallicRoughness.baseColorFactor[3] === 1, `${row.short}: alpha factor`);
    }
    for (const p of primitives) {
      const accessor = json.accessors[p.attributes.POSITION], view = json.bufferViews[accessor.bufferView], start = (view.byteOffset || 0) + (accessor.byteOffset || 0);
      for (let i = 0; i < accessor.count * 3; i++) assert(Number.isFinite(bin.readFloatLE(start + i * 4)), `${row.short}: invalid position`);
      const na = json.accessors[p.attributes.NORMAL], nv = json.bufferViews[na.bufferView], no = (nv.byteOffset || 0) + (na.byteOffset || 0);
      for (let i = 0; i < na.count; i++) {
        const len = Math.hypot(...[0, 1, 2].map(k => bin.readFloatLE(no + (i * 3 + k) * 4)));
        assert(Math.abs(len - 1) < .002, `${row.short}: invalid normal ${len}`);
      }
      const ia = json.accessors[p.indices], iv = json.bufferViews[ia.bufferView], io = (iv.byteOffset || 0) + (ia.byteOffset || 0);
      for (let i = 0; i < ia.count; i++) assert(bin.readUInt16LE(io + i * 2) < accessor.count, `${row.short}: out-of-range index`);
    }
    for (let i = 0; i < (json.images || []).length; i++) {
      const image = json.images[i], view = json.bufferViews[image.bufferView], bytes = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const meta = await sharp(bytes).metadata(), hash = createHash('sha256').update(bytes).digest('hex');
      assert(meta.width >= 128 && meta.width <= 256 && meta.height >= 128 && meta.height <= 256 && !meta.hasAlpha, `${row.short}: image dimensions/alpha`);
      if (textureHashes.has(i)) assert(textureHashes.get(i) === hash, `${row.short}: texture ${i} not shared across family`);
      else textureHashes.set(i, hash);
    }
    assert(readFileSync(resolve(HERE, row.short + '.mjs'), 'utf8') === "export { default } from './_family-nat040.mjs';\n", `${row.short}: wrapper differs`);
    const manifest = JSON.parse(readFileSync(resolve(REFINED, 'manifest', 'asset-' + row.short + '.json'), 'utf8'));
    assert(manifest[row.id]?.file === basename(row.path), `${row.short}: manifest mismatch`);
    results.push({ name: row.name, points, kb: +(statSync(file).size / 1024).toFixed(2), dims: dims.map(v => +v.toFixed(4)).join(' × ') });
  }
  console.table(results);
  console.log(JSON.stringify({ models: results.length, minKB: Math.min(...results.map(r => r.kb)), maxKB: Math.max(...results.map(r => r.kb)), minPoints: Math.min(...results.map(r => r.points)), maxPoints: Math.max(...results.map(r => r.points)), sharedTextures: textureHashes.size, dimensions: 'exact; centered; y=0', budget: 'PASS (also <=120000 bytes)' }));
} else throw new Error(`Unknown nat040 command ${mode}`);
