// Family-only sequential builder, comparison renderer, and strict GLB audit.
import { readFileSync, statSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/nat064';
const VIEW = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const OUT = resolve(TOOLS, '..');
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map((line, index) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, index };
});
const original = row => `${VIEW}/orig-bld/${row.short}.glb`;
const refined = row => `${OUT}/${basename(row.path)}`;
function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: 'inherit', ...options });
  if (result.status !== 0) throw new Error(`${command} exited ${result.status}`);
}
const [mode = 'audit', selection = 'a', angle = 'front'] = process.argv.slice(2);
if (mode === 'build') {
  const chosen = selection === 'a' || selection === 'all' ? rows : rows.filter(r => selection.split(',').map(Number).includes(r.index));
  for (const row of chosen) run(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS });
} else if (mode === 'compare' || mode === 'originals') {
  const groups = { a: [0, 1, 3, 5, 15, 17], b: [7, 9, 11, 13, 19, 16], c: [2, 4, 6, 8, 10, 12], d: [14, 16, 18, 20, 0, 3] };
  const chosen = (mode === 'originals' ? [11, 13, 15, 17, 19] : groups[selection]).map(i => rows[i]);
  const items = chosen.flatMap(row => {
    const label = row.name.split(' · ')[0];
    const dist = Math.max(1.35, Math.max(row.w, row.d) * 2.3);
    return mode === 'originals' ? [`${label} 원본@${dist}@${row.h * .45}=${original(row)}`] : [
      `${label} 원본@${dist}@${row.h * .45}=${original(row)}`,
      `${label} 개선@${dist}@${row.h * .45}=${refined(row)}`,
    ];
  });
  run(process.execPath, ['ev.cjs', `${RUN}/cmp.png`, ...items], {
    cwd: VIEW, env: { ...process.env, VIEWS: JSON.stringify([[angle === 'back' ? '뒤' : '앞', angle === 'back' ? Math.PI + .7 : .55]]) },
  });
  console.log(`${RUN}/cmp.png`);
} else if (mode === 'audit' || mode === 'inspect-originals') {
  const summaries = [];
  let familyImageHashes;
  for (const row of rows) {
    const file = mode === 'audit' ? refined(row) : original(row);
    const buffer = readFileSync(file);
    if (buffer.readUInt32LE(0) !== 0x46546c67) throw new Error(`Not a GLB: ${file}`);
    const jsonLength = buffer.readUInt32LE(12);
    const gltf = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString('utf8'));
    const positions = [...new Set(gltf.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))];
    const points = positions.reduce((n, index) => n + gltf.accessors[index].count, 0);
    const kb = statSync(file).size / 1024;
    const min = [0, 1, 2].map(k => Math.min(...positions.map(i => gltf.accessors[i].min[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(i => gltf.accessors[i].max[k])));
    if (mode === 'audit') {
      const target = [row.w, row.h, row.d];
      if (points > 2500 || kb > 120) throw new Error(`${row.short}: over budget, ${points} points ${kb} KB`);
      if (min.some((v, k) => Math.abs(v - (k === 1 ? 0 : -target[k] / 2)) > 2e-6)
          || max.some((v, k) => Math.abs(v - (k === 1 ? target[k] : target[k] / 2)) > 2e-6)) {
        throw new Error(`${row.short}: incorrect exact bounds ${JSON.stringify({ min, max, target })}`);
      }
      if ((gltf.textures?.length || 0) > 4) throw new Error('Too many textures');
      if (gltf.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw new Error('Transparency used');
      const binary = buffer.subarray(28 + jsonLength);
      const actualMin = [Infinity, Infinity, Infinity], actualMax = [-Infinity, -Infinity, -Infinity];
      for (const index of positions) {
        const accessor = gltf.accessors[index], view = gltf.bufferViews[accessor.bufferView];
        const offset = (view.byteOffset || 0) + (accessor.byteOffset || 0);
        for (let vertex = 0; vertex < accessor.count; vertex++) for (let k = 0; k < 3; k++) {
          const value = binary.readFloatLE(offset + vertex * (view.byteStride || 12) + k * 4);
          if (!Number.isFinite(value)) throw new Error('Non-finite position');
          actualMin[k] = Math.min(actualMin[k], value); actualMax[k] = Math.max(actualMax[k], value);
        }
      }
      if (actualMin.some((v, k) => Math.abs(v - min[k]) > 2e-6) || actualMax.some((v, k) => Math.abs(v - max[k]) > 2e-6)) throw new Error('Actual vertex bounds differ');
      const imageHashes = [];
      for (const image of gltf.images || []) {
        const view = gltf.bufferViews[image.bufferView];
        const bytes = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
        const metadata = await sharp(bytes).metadata();
        if (metadata.width < 128 || metadata.width > 256 || metadata.height < 128 || metadata.height > 256 || metadata.hasAlpha) throw new Error('Invalid texture');
        imageHashes.push(createHash('sha256').update(bytes).digest('hex'));
      }
      if (familyImageHashes && JSON.stringify(imageHashes) !== JSON.stringify(familyImageHashes)) throw new Error('Family textures differ');
      familyImageHashes = imageHashes;
      if (readFileSync(new URL(`./${row.short}.mjs`, import.meta.url), 'utf8') !== "export { default } from './_family-nat064.mjs';\n") throw new Error('Incorrect forwarding module');
      const manifest = JSON.parse(readFileSync(`${OUT}/manifest/asset-${row.short}.json`, 'utf8'));
      if (manifest[row.id]?.file !== basename(row.path)) throw new Error('Incorrect asset manifest');
    }
    const summary = { index: row.index, name: row.name, kb: +kb.toFixed(2), points, textures: gltf.textures?.length || 0 };
    if (mode === 'inspect-originals') summary.materials = gltf.materials.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor }));
    summaries.push(summary);
    console.log(JSON.stringify(summary));
  }
  console.log(JSON.stringify({ models: summaries.length, kb: [Math.min(...summaries.map(s => s.kb)), Math.max(...summaries.map(s => s.kb))], points: [Math.min(...summaries.map(s => s.points)), Math.max(...summaries.map(s => s.points))], exactBounds: mode === 'audit', identicalOpaque128pxTextures: familyImageHashes?.length }));
} else throw new Error(`Unknown mode: ${mode}`);
