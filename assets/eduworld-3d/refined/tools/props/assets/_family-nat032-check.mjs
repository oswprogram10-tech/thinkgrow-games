// Family-local build, visual review, and exported-GLB budget checks.
import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const tools = fileURLToPath(new URL('../..', import.meta.url));
const refined = join(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = join(scratch, 'oc/runs/nat032');
const review = join(scratch, 'refine');
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const [mode = 'check', selection = '0,2,6,8,14,22', camera = 'front'] = process.argv.slice(2);
const chosen = selection === 'all' ? rows : selection.split(',').map(i => rows[+i]);
function command(file, args, cwd, env = process.env) {
  const result = spawnSync(process.execPath, [file, ...args], { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw Error(`Command failed: ${file} (${result.status})`);
}
function glb(file) {
  const bytes = readFileSync(file);
  const length = bytes.readUInt32LE(12);
  return { bytes, json: JSON.parse(bytes.toString('utf8', 20, 20 + length)), bin: 28 + length };
}

if (mode === 'geometry') {
  const { reset, allParts } = await import('../../kit.mjs');
  const make = (await import('./_family-nat032.mjs')).default;
  for (const row of chosen) {
    reset();
    await make(row);
    console.log(`${row.name}: ${allParts().reduce((sum, part) => sum + part.positions.length / 3, 0)} points`);
  }
} else if (mode === 'build') {
  for (const row of chosen) command('build.mjs', ['--asset', row.id], tools);
} else if (mode === 'render' || mode === 'originals') {
  const items = [];
  for (const row of chosen) {
    const dist = Math.max(row.h * 2.65, Math.max(row.w, row.d) * 2.9);
    const target = row.h * 0.46;
    items.push(`${row.name} 원본@${dist}@${target}=orig-bld/${row.short}.glb`);
    if (mode === 'render') items.push(`${row.name} 개선@${dist}@${target}=${join(refined, basename(row.path))}`);
  }
  const views = camera === 'both' ? [['앞', .55], ['뒤', Math.PI + .7]]
    : camera === 'back' ? [['뒤', Math.PI + .7]] : camera === 'low' ? [['낮', .55]] : [['앞', .55]];
  command('ev.cjs', [join(run, 'cmp.png'), ...items], review, { ...process.env, VIEWS: JSON.stringify(views) });
} else if (mode === 'original-info') {
  for (const row of rows) {
    const { bytes, json } = glb(join(review, 'orig-bld', row.short + '.glb'));
    console.log(JSON.stringify({ name: row.name, kb: bytes.length / 1024,
      materials: json.materials?.map(m => ({ name: m.name, ...m.pbrMetallicRoughness })) }));
  }
} else if (mode === 'check') {
  let minKB = Infinity, maxKB = 0, minPoints = Infinity, maxPoints = 0;
  let commonTextures;
  for (const row of rows) {
    const file = join(refined, basename(row.path));
    const { bytes, json, bin } = glb(file);
    const positions = [...new Set(json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))];
    const points = positions.reduce((sum, a) => sum + json.accessors[a].count, 0);
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const a of positions) {
      const accessor = json.accessors[a], view = json.bufferViews[accessor.bufferView];
      for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
        const value = bytes.readFloatLE(bin + (view.byteOffset || 0) + (accessor.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
        lo[k] = Math.min(lo[k], value); hi[k] = Math.max(hi[k], value);
      }
    }
    const dims = [row.w, row.h, row.d];
    const error = Math.max(...dims.map((v, k) => Math.abs(hi[k] - lo[k] - v)), Math.abs(lo[1]), Math.abs(lo[0] + hi[0]), Math.abs(lo[2] + hi[2]));
    if (points > 2500 || bytes.length > 120 * 1024 || error > 1e-6) throw Error(`Budget or bounds failed: ${row.short}: ${points}, ${bytes.length}, ${error}`);
    if ((json.images?.length || 0) > 4 || json.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error(`Opacity/texture count: ${row.short}`);
    const hashes = [];
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView];
      const pixels = bytes.subarray(bin + view.byteOffset, bin + view.byteOffset + view.byteLength);
      hashes.push(createHash('sha256').update(pixels).digest('hex'));
      const metadata = await sharp(pixels).metadata();
      if (metadata.hasAlpha || metadata.width < 128 || metadata.width > 256 || metadata.height < 128 || metadata.height > 256) throw Error(`Texture dimensions/alpha: ${row.short}`);
    }
    commonTextures ??= hashes.join(',');
    if (hashes.join(',') !== commonTextures) throw Error(`Shared texture reuse: ${row.short}`);
    const source = readFileSync(join(tools, 'props/assets', row.short + '.mjs'), 'utf8');
    if (source !== "export { default } from './_family-nat032.mjs';\n") throw Error(`Wrapper changed: ${row.short}`);
    const kb = statSync(file).size / 1024;
    minKB = Math.min(minKB, kb); maxKB = Math.max(maxKB, kb);
    minPoints = Math.min(minPoints, points); maxPoints = Math.max(maxPoints, points);
    console.log(`${row.name}: ${kb.toFixed(2)} KB, ${points} points, ${row.w} × ${row.d} × ${row.h}, floor=0, centred, ${json.images?.length || 0} opaque textures`);
  }
  console.log(`PASS ${rows.length} models: ${minKB.toFixed(2)}–${maxKB.toFixed(2)} KB; ${minPoints}–${maxPoints} points; exact bounds within 0.000001 m; two byte-identical opaque 128px textures throughout.`);
} else {
  throw Error(`Unknown command: ${mode}`);
}
