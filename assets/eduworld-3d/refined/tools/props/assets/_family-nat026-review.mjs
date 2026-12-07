// Scoped sequential build, visual review, and binary-budget audit for nat026 only.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const tools = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const refined = resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat026`;
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const groups = {
  a: [0, 3, 6, 13, 20, 23],
  b: [4, 9, 10, 15, 16, 19],
};
const chosen = (group) => group === 'all' ? rows : groups[group].map((i) => rows[i]);
function execute(args, cwd, extraEnv = {}) {
  const result = spawnSync(process.execPath, args, { cwd, stdio: 'inherit', env: { ...process.env, ...extraEnv } });
  if (result.status !== 0) throw new Error(`Command failed (${result.status}): node ${args.join(' ')}`);
}
const [action = 'check', group = 'a'] = process.argv.slice(2);
if (action === 'design') {
  const { default: make } = await import('./_family-nat026.mjs');
  const { reset, allParts, writeGlb } = await import('../../kit.mjs');
  for (const row of rows) {
    reset();
    const { materials, textures } = await make(row);
    const points = allParts().reduce((n, part) => n + part.positions.length / 3, 0);
    const bytes = writeGlb(materials, textures).length;
    console.log(`${row.short}: ${points} points, ${(bytes / 1024).toFixed(2)} KB`);
    if (points > 2500 || bytes > 120000) throw new Error('Design exceeds family budget');
  }
} else if (action === 'build') {
  for (const row of chosen(group)) execute(['build.mjs', '--asset', row.id], tools);
} else if (action === 'render') {
  const args = ['ev.cjs', `${run}/cmp.png`];
  for (const row of chosen(group)) {
    const name = row.name.replace(' · ', ' '), distance = Math.max(1.7, Math.max(row.w, row.d, row.h) * 2.55);
    args.push(`${name} 원본@${distance}@${row.h * .40}=orig-bld/${row.short}.glb`);
    args.push(`${name} 개선@${distance}@${row.h * .40}=${refined}/${basename(row.path)}`);
  }
  execute(args, `${scratch}/refine`, { VIEWS: JSON.stringify([[group === 'b' ? '뒤' : '앞', group === 'b' ? Math.PI + .7 : .55]]) });
  console.log(`Final comparison: ${run}/cmp.png`);
} else if (action === 'check') {
  const results = [], imageHashes = new Set();
  for (const row of rows) {
    const file = resolve(refined, basename(row.path)), bytes = readFileSync(file), length = bytes.readUInt32LE(12);
    const gltf = JSON.parse(bytes.subarray(20, 20 + length).toString('utf8'));
    const bin = bytes.subarray(20 + length + 8);
    const positions = gltf.meshes.flatMap((mesh) => mesh.primitives.map((p) => gltf.accessors[p.attributes.POSITION]));
    const points = positions.reduce((sum, a) => sum + a.count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const accessor of positions) {
      const view = gltf.bufferViews[accessor.bufferView];
      if (accessor.componentType !== 5126) throw new Error('Unexpected POSITION encoding');
      for (let v = 0; v < accessor.count; v++) for (let k = 0; k < 3; k++) {
        const value = bin.readFloatLE((view.byteOffset || 0) + (accessor.byteOffset || 0) + v * (view.byteStride || 12) + k * 4);
        if (!Number.isFinite(value)) throw new Error(`${row.short}: non-finite geometry`);
        min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      }
    }
    const actual = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const expected = [row.w, row.d, row.h];
    if (points > 2500 || bytes.length > 120000) throw new Error(`${row.short}: OVER BUDGET ${points} points / ${bytes.length} bytes`);
    if (actual.some((v, k) => Math.abs(v - expected[k]) > 1e-6) || Math.abs(min[1]) > 1e-7 || Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6) throw new Error(`${row.short}: dimensions, centring, or floor mismatch`);
    if (gltf.textures.length > 4 || gltf.materials.some((m) => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw new Error(`${row.short}: texture or alpha violation`);
    for (const image of gltf.images) {
      const view = gltf.bufferViews[image.bufferView], imageBytes = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
      const metadata = await sharp(imageBytes).metadata();
      if (metadata.width < 128 || metadata.width > 256 || metadata.height < 128 || metadata.height > 256 || metadata.hasAlpha) throw new Error(`${row.short}: image format violation`);
      imageHashes.add(createHash('sha256').update(imageBytes).digest('hex'));
    }
    const source = readFileSync(resolve(tools, 'props/assets', `${row.short}.mjs`), 'utf8');
    if (source !== "export { default } from './_family-nat026.mjs';\n") throw new Error(`${row.short}: wrapper does not match the requested exact contents`);
    const manifest = JSON.parse(readFileSync(resolve(refined, 'manifest', `asset-${row.short}.json`), 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw new Error(`${row.short}: manifest mismatch`);
    results.push({ short: row.short, points, KB: +(bytes.length / 1024).toFixed(2), size: actual.map((v) => v.toFixed(4)).join(' x ') });
  }
  console.table(results);
  console.log(JSON.stringify({ models: results.length, points: [Math.min(...results.map((r) => r.points)), Math.max(...results.map((r) => r.points))], KB: [Math.min(...results.map((r) => r.KB)), Math.max(...results.map((r) => r.KB))], uniqueSharedTextures: imageHashes.size, exactDimensions: true, centered: true, floorY: 0 }));
} else throw new Error(`Unknown action: ${action}`);
