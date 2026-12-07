// Local, family-only build / visual review / GLB budget checks.
import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = join(ROOT, 'oc/runs/nat044');
const TOOLS = fileURLToPath(new URL('../..', import.meta.url));
const REFINED = fileURLToPath(new URL('../../..', import.meta.url));
const rows = readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: 'inherit', ...options });
  if (result.status !== 0) throw Error(`${command} exited ${result.status}`);
}
function glb(path) {
  const bytes = readFileSync(path), length = bytes.readUInt32LE(12);
  return { bytes, json: JSON.parse(bytes.subarray(20, 20 + length)), bin: bytes.subarray(28 + length) };
}
function render(indices, compare = true, view = '앞') {
  const items = [];
  for (const index of indices) {
    const row = rows[index], dist = Math.max(row.w, row.d) * 2.8 + .12;
    const label = row.name.split(' · ')[0];
    items.push(`${label} 원본@${dist}@${row.h * .43}=orig-bld/${row.short}.glb`);
    if (compare) items.push(`${label} 개선@${dist}@${row.h * .43}=${join(REFINED, basename(row.path))}`);
  }
  run('node', ['ev.cjs', join(RUN, 'cmp.png'), ...items], {
    cwd: join(ROOT, 'refine'),
    env: { ...process.env, VIEWS: JSON.stringify([[view, view === '뒤' ? Math.PI + .7 : .55]]) },
  });
}

const mode = process.argv[2];
if (mode === 'build') {
  const selected = process.argv.length > 3 ? process.argv.slice(3).map(Number) : rows.map((_, i) => i);
  for (const i of selected) run('node', ['build.mjs', '--asset', rows[i].id], { cwd: TOOLS });
} else if (mode === 'originals') {
  render([8, 10, 12, 14, 16, 18], false);
} else if (mode === 'compare') {
  render(process.argv.length > 3 ? process.argv.slice(3).map(Number) : [0, 2, 4, 6, 8, 14]);
} else if (mode === 'back') {
  render([1, 3, 7, 11, 13, 17], true, '뒤');
} else if (mode === 'inspect-originals') {
  for (const row of rows.filter((_, i) => i % 2 === 0)) {
    const { json } = glb(join(ROOT, 'refine/orig-bld', row.short + '.glb'));
    console.log(row.name, JSON.stringify(json.materials.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor }))));
  }
} else if (mode === 'verify') {
  const all = [], textureHashes = new Set();
  for (const row of rows) {
    const path = join(REFINED, basename(row.path));
    const { bytes, json, bin } = glb(path);
    const primitives = json.meshes.flatMap(m => m.primitives);
    const points = primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
    const mins = [Infinity, Infinity, Infinity], maxs = [-Infinity, -Infinity, -Infinity];
    for (const p of primitives) {
      const a = json.accessors[p.attributes.POSITION], v = json.bufferViews[a.bufferView];
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const x = bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + i * 12 + k * 4);
        if (!Number.isFinite(x)) throw Error(`Non-finite vertex ${row.short}`);
        mins[k] = Math.min(mins[k], x); maxs[k] = Math.max(maxs[k], x);
      }
    }
    const dims = maxs.map((v, k) => v - mins[k]), targets = [row.w, row.h, row.d];
    if (dims.some((v, k) => Math.abs(v - targets[k]) > 1e-6) || Math.abs(mins[1]) > 1e-7 || Math.abs(mins[0] + maxs[0]) > 1e-7 || Math.abs(mins[2] + maxs[2]) > 1e-7) throw Error(`Dimensions or placement ${row.short}`);
    if (points > 3000 || bytes.length > 150000 || (json.textures?.length || 0) > 4) throw Error(`Budget ${row.short}`);
    if (json.materials.some(m => (m.alphaMode && m.alphaMode !== 'OPAQUE') || m.pbrMetallicRoughness.baseColorFactor[3] !== 1 || m.pbrMetallicRoughness.roughnessFactor !== 1)) throw Error(`Material ${row.short}`);
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView];
      const imageBytes = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
      const hash = createHash('sha256').update(imageBytes).digest('hex');
      if (!textureHashes.has(hash)) {
        const metadata = await sharp(imageBytes).metadata();
        if (metadata.width < 128 || metadata.width > 256 || metadata.height < 128 || metadata.height > 256 || metadata.hasAlpha) throw Error(`Texture dimensions or alpha ${row.short}`);
      }
      textureHashes.add(hash);
    }
    const stub = readFileSync(join(TOOLS, 'props/assets', row.short + '.mjs'), 'utf8');
    if (stub !== "export { default } from './_family-nat044.mjs';\n") throw Error(`Forwarder ${row.short}`);
    const manifest = JSON.parse(readFileSync(join(REFINED, 'manifest', 'asset-' + row.short + '.json')));
    if (manifest[row.id]?.file !== basename(path)) throw Error(`Manifest ${row.short}`);
    const kb = statSync(path).size / 1024;
    all.push({ short: row.short, points, kb });
    console.log(`${row.name}: ${dims[0].toFixed(4)} x ${dims[2].toFixed(4)} x ${dims[1].toFixed(4)}, y=0; ${points} points; ${kb.toFixed(2)} KB; ${json.textures?.length || 0} textures`);
  }
  console.log(`ALL ${all.length} PASS. ${Math.min(...all.map(r => r.kb)).toFixed(2)}–${Math.max(...all.map(r => r.kb)).toFixed(2)} KB; ${Math.min(...all.map(r => r.points))}–${Math.max(...all.map(r => r.points))} points; ${textureHashes.size} unique family textures.`);
} else {
  throw Error('Choose build, originals, inspect-originals, compare, back, or verify');
}
