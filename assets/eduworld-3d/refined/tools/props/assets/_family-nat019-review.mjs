import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const TOOLS = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const REFINED = resolve(TOOLS, '..');
const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${ROOT}/oc/runs/nat019`, VIEW = `${ROOT}/refine`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const [command, ...args] = process.argv.slice(2);
const select = args.length ? args.map(Number) : rows.map((_, i) => i);
function glb(file) {
  const bytes = readFileSync(file), length = bytes.readUInt32LE(12), doc = JSON.parse(bytes.subarray(20, 20 + length).toString());
  const bin = bytes.subarray(28 + length);
  return { bytes, doc, bin };
}
function run(args, cwd, env = {}) {
  const result = spawnSync(process.execPath, args, { cwd, env: { ...process.env, ...env }, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`Command failed (${result.status}): ${args.join(' ')}`);
}
if (command === 'build') {
  for (const i of select) run(['build.mjs', '--asset', rows[i].id], TOOLS);
} else if (command === 'originals') {
  for (const row of rows) {
    const { bytes, doc } = glb(`${VIEW}/orig-bld/${row.short}.glb`);
    const points = doc.meshes.flatMap(m => m.primitives).reduce((n, p) => n + doc.accessors[p.attributes.POSITION].count, 0);
    console.log(JSON.stringify({ name: row.name, points, KB: +(bytes.length / 1024).toFixed(2), materials: doc.materials?.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor, alpha: m.alphaMode })), textures: doc.images?.length || 0 }));
  }
} else if (command === 'render-a' || command === 'render-b' || command === 'render-back') {
  const selected = args.length ? select : command === 'render-b' ? [4, 8, 10, 14, 16, 18] : [0, 2, 6, 12, 20, 22];
  const items = selected.flatMap(i => {
    const row = rows[i], label = row.name;
    return [`${label} 원본@1.9@${row.h * .45}=${VIEW}/orig-bld/${row.short}.glb`, `${label} 개선@1.9@${row.h * .45}=${REFINED}/${basename(row.path)}`];
  });
  run(['ev.cjs', `${RUN}/cmp.png`, ...items], VIEW, { VIEWS: JSON.stringify([[command === 'render-back' ? '뒤' : '앞', command === 'render-back' ? Math.PI + .7 : .55]]) });
} else if (command === 'audit') {
  const summaries = [], hashes = new Set();
  for (const row of rows) {
    const forwarding = readFileSync(resolve(TOOLS, 'props/assets', `${row.short}.mjs`), 'utf8');
    if (forwarding !== "export { default } from './_family-nat019.mjs';\n") throw new Error(`Unexpected forwarding module: ${row.short}`);
    const { bytes, doc, bin } = glb(`${REFINED}/${basename(row.path)}`);
    const primitives = doc.meshes.flatMap(m => m.primitives), pos = primitives.map(p => doc.accessors[p.attributes.POSITION]);
    const points = pos.reduce((n, p) => n + p.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...pos.map(p => p.min[k]))), max = [0, 1, 2].map(k => Math.max(...pos.map(p => p.max[k])));
    const dims = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], expected = [row.w, row.d, row.h];
    const kb = bytes.length / 1024;
    if (points > 2500 || kb > 120) throw new Error(`${row.short}: budget failed: ${points} pts, ${kb} KB`);
    if (dims.some((x, k) => Math.abs(x - expected[k]) > 1e-6) || Math.abs(min[1]) > 1e-7 || Math.abs(max[0] + min[0]) > 1e-7 || Math.abs(max[2] + min[2]) > 1e-7) throw new Error(`${row.short}: incorrect geometry bounds`);
    if ((doc.images?.length || 0) > 4 || doc.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw new Error(`${row.short}: texture/opacity rules failed`);
    for (const image of doc.images || []) {
      const view = doc.bufferViews[image.bufferView], data = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength), metadata = await sharp(data).metadata();
      if (metadata.width < 128 || metadata.width > 256 || metadata.height < 128 || metadata.height > 256 || metadata.hasAlpha) throw new Error(`${row.short}: invalid texture`);
      hashes.add(createHash('sha256').update(data).digest('hex'));
    }
    const actualMin = [Infinity, Infinity, Infinity], actualMax = [-Infinity, -Infinity, -Infinity];
    for (const primitive of primitives) {
      const a = doc.accessors[primitive.attributes.POSITION], v = doc.bufferViews[a.bufferView];
      for (let j = 0; j < a.count * 3; j++) {
        const x = bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + j * 4), k = j % 3;
        if (!Number.isFinite(x)) throw new Error('Non-finite position');
        actualMin[k] = Math.min(actualMin[k], x); actualMax[k] = Math.max(actualMax[k], x);
      }
      const n = doc.accessors[primitive.attributes.NORMAL], nv = doc.bufferViews[n.bufferView];
      for (let j = 0; j < n.count; j++) {
        const normal = [0, 1, 2].map(k => bin.readFloatLE((nv.byteOffset || 0) + (n.byteOffset || 0) + (j * 3 + k) * 4));
        if (Math.abs(Math.hypot(...normal) - 1) > 1e-5) throw new Error(`${row.short}: invalid normal`);
      }
    }
    const actualDims = [actualMax[0] - actualMin[0], actualMax[2] - actualMin[2], actualMax[1] - actualMin[1]];
    if (actualDims.some((x, k) => Math.abs(x - expected[k]) > 1e-6) || Math.abs(actualMin[1]) > 1e-7 || Math.abs(actualMax[0] + actualMin[0]) > 1e-7 || Math.abs(actualMax[2] + actualMin[2]) > 1e-7) throw new Error(`${row.short}: binary geometry bounds mismatch`);
    const manifest = JSON.parse(readFileSync(`${REFINED}/manifest/asset-${row.short}.json`, 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw new Error('Missing manifest entry');
    summaries.push({ name: row.name, points, KB: +kb.toFixed(2), dimensions: actualDims.map(x => +x.toFixed(4)), textures: doc.images.length });
  }
  console.log(JSON.stringify({ models: summaries, range: { points: [Math.min(...summaries.map(s => s.points)), Math.max(...summaries.map(s => s.points))], KB: [Math.min(...summaries.map(s => s.KB)), Math.max(...summaries.map(s => s.KB))] }, uniqueTexturesAcrossFamily: hashes.size, exactBoundsAndFloor: true, allOpaque: true }, null, 2));
} else throw new Error('Use originals, build [zero-based indices], render-a, render-b, render-back, or audit.');
