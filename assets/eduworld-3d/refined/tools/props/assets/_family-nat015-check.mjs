// Family-local build, original inspection, comparison, and binary budget checks.
import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const tools = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const refined = resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat015`;
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const args = process.argv.slice(2);
const selected = args.slice(1).length ? rows.filter(r => args.slice(1).some(s => r.short.includes(s))) : rows;
function glb(path) {
  const b = readFileSync(path);
  const length = b.readUInt32LE(12);
  return { b, j: JSON.parse(b.toString('utf8', 20, 20 + length)), bin: 28 + length };
}
function exec(command, argv, options = {}) {
  const result = spawnSync(command, argv, { stdio: 'inherit', ...options });
  if (result.status !== 0) throw Error(`${command} failed (${result.status})`);
}
if (args[0] === 'inspect') {
  for (const row of selected.filter(r => r.short.includes('-001-'))) {
    const { j, b } = glb(`${scratch}/refine/orig-bld/${row.short}.glb`);
    const primitives = j.meshes.flatMap(m => m.primitives);
    console.log(JSON.stringify({ name: row.name, kb: +(b.length / 1024).toFixed(1),
      points: primitives.reduce((s, p) => s + j.accessors[p.attributes.POSITION].count, 0),
      materials: j.materials.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor,
        texture: m.pbrMetallicRoughness?.baseColorTexture })),
      nodes: j.nodes.map(n => ({ name: n.name, translation: n.translation, scale: n.scale })) }));
  }
} else if (args[0] === 'build') {
  for (const row of selected) exec(process.execPath, ['build.mjs', '--asset', row.id], { cwd: tools });
} else if (args[0] === 'originals') {
  const missing = ['bouteloua-gracilis', 'bouteloua-curtipendula', 'muhlenbergia-capillaris', 'muhlenbergia-rigens', 'muhlenbergia-dubia'];
  const items = missing.map(s => rows.find(r => r.short.includes(s) && r.short.includes('-001-')))
    .map(r => `${r.name}@${Math.max(1.5, r.h * 2.7)}@${r.h * 0.45}=orig-bld/${r.short}.glb`);
  exec(process.execPath, ['ev.cjs', `${run}/cmp.png`, ...items], { cwd: `${scratch}/refine` });
} else if (['compare', 'compare-extra', 'compare-wide', 'compare-basic-extra'].includes(args[0])) {
  const main = ['panicum-amarum', 'schizachyrium-scoparium', 'andropogon-gerardii', 'sorghastrum-nutans', 'bouteloua-gracilis', 'muhlenbergia-capillaris'];
  const extra = ['panicum-coloratum', 'andropogon-virginicus', 'bouteloua-curtipendula', 'muhlenbergia-rigens', 'muhlenbergia-dubia'];
  const isExtra = args[0].includes('extra');
  const alternate = ['compare-wide', 'compare-basic-extra'].includes(args[0]);
  const wide = isExtra !== alternate;
  const items = (isExtra ? extra : main).flatMap(s => {
    const r = rows.find(r => r.short.includes(s) && r.short.includes(wide ? '-002-' : '-001-'));
    const camera = `@${Math.max(1.32, r.h * 2.7)}@${r.h * 0.46}`;
    return [`${r.name} 원본${camera}=orig-bld/${r.short}.glb`,
      `${r.name} 개선${camera}=${refined}/${basename(r.path)}`];
  });
  const output = { compare: 'cmp', 'compare-extra': 'cmp-extra', 'compare-wide': 'cmp-wide', 'compare-basic-extra': 'cmp-basic-extra' }[args[0]];
  exec(process.execPath, ['ev.cjs', `${run}/${output}.png`, ...items], {
    cwd: `${scratch}/refine`, env: { ...process.env, VIEWS: JSON.stringify(alternate ? [['뒤', Math.PI + .7]] : [['앞', .55]]) },
  });
} else if (args[0] === 'audit') {
  let maxPoints = 0, minPoints = Infinity, maxKb = 0, minKb = Infinity;
  const imageHashes = new Set();
  for (const row of selected) {
    const file = `${refined}/${basename(row.path)}`;
    const { j, b, bin } = glb(file);
    const primitives = j.meshes.flatMap(m => m.primitives);
    const accessors = primitives.map(p => j.accessors[p.attributes.POSITION]);
    const points = accessors.reduce((sum, a) => sum + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
    const actual = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const target = [row.w, row.d, row.h];
    const error = Math.max(...actual.map((x, i) => Math.abs(x - target[i])), Math.abs(min[1]),
      Math.abs((max[0] + min[0]) / 2), Math.abs((max[2] + min[2]) / 2));
    if (error > 0.000002) throw Error(`Bounds mismatch ${row.short}: ${actual} error ${error}`);
    if (points > 4000 || b.length > 200 * 1024) throw Error(`Budget exceeded ${row.short}`);
    if (j.images.length > 4 || j.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error('Texture/alpha budget');
    for (const image of j.images) {
      const view = j.bufferViews[image.bufferView];
      const imageBuffer = b.subarray(bin + (view.byteOffset || 0), bin + (view.byteOffset || 0) + view.byteLength);
      const meta = await sharp(imageBuffer).metadata();
      if (meta.width < 128 || meta.width > 256 || meta.height < 128 || meta.height > 256 || meta.hasAlpha) throw Error('Invalid texture size/alpha');
      imageHashes.add((await import('node:crypto')).createHash('sha256').update(imageBuffer).digest('hex'));
    }
    const wrapper = readFileSync(`${tools}/props/assets/${row.short}.mjs`, 'utf8');
    if (wrapper !== "export { default } from './_family-nat015.mjs';\n") throw Error(`Unexpected wrapper ${row.short}`);
    const manifest = JSON.parse(readFileSync(`${refined}/manifest/asset-${row.short}.json`, 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw Error('Manifest mismatch');
    const kb = b.length / 1024;
    maxPoints = Math.max(maxPoints, points); minPoints = Math.min(minPoints, points);
    maxKb = Math.max(maxKb, kb); minKb = Math.min(minKb, kb);
    console.log(`${row.short}: ${points} points; ${kb.toFixed(1)} KB; ${actual.map(x => x.toFixed(4)).join(' x ')}; floor ${min[1].toFixed(6)}; opaque textures ${j.images.length}`);
  }
  console.log(`PASS ${selected.length} models; points ${minPoints}–${maxPoints}; KB ${minKb.toFixed(1)}–${maxKb.toFixed(1)}; ${imageHashes.size} unique textures across family; exact bounds and wrappers`);
} else {
  throw Error('Use inspect, originals, build, compare, compare-extra, or audit');
}
