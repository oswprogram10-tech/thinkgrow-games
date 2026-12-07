// Family-local runner: builds and renders strictly one job at a time; audits the actual GLBs.
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const TOOLS = fileURLToPath(new URL('../..', import.meta.url));
const REFINED = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/nat013`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split(/\r?\n/).map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const [command = 'audit', ...numbers] = process.argv.slice(2);
const chosen = numbers.length ? numbers.map(n => rows[+n]) : rows;
if (chosen.some(r => !r)) throw new Error('Invalid row index');
function run(file, args, cwd, env = process.env) {
  const result = spawnSync(process.execPath, [file, ...args], { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`${file} exited ${result.status}: ${result.error || ''}`);
}
if (command === 'build') {
  for (const row of chosen) run('build.mjs', ['--asset', row.id], TOOLS);
} else if (command === 'render' || command === 'render-back') {
  if (chosen.length > 6) throw new Error('Render at most six species at a time');
  const args = [`${RUN}/cmp.png`];
  for (const row of chosen) {
    const distance = Math.max(row.h * 2.0, row.w * 1.75, row.d * 1.75).toFixed(3);
    const target = (row.h * .46).toFixed(3);
    args.push(`${row.name} 원본@${distance}@${target}=orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선@${distance}@${target}=${REFINED}/${basename(row.path)}`);
  }
  run('ev.cjs', args, `${SCRATCH}/refine`, { ...process.env, VIEWS: JSON.stringify([[command === 'render-back' ? '뒤' : '앞', command === 'render-back' ? Math.PI + .7 : .55]]) });
  console.log(`Comparison: ${RUN}/cmp.png`);
} else if (command === 'audit') {
  let minPoints = Infinity, maxPoints = 0, minBytes = Infinity, maxBytes = 0, maxError = 0;
  const shared = [new Set(), new Set(), new Set()];
  for (const row of chosen) {
    const wrapper = readFileSync(resolve(TOOLS, 'props/assets', `${row.short}.mjs`), 'utf8');
    if (wrapper !== "export { default } from './_family-nat013.mjs';\n") throw new Error(`Bad wrapper ${row.short}`);
    const file = resolve(REFINED, basename(row.path)), b = readFileSync(file);
    const jsonLength = b.readUInt32LE(12), gltf = JSON.parse(b.subarray(20, 20 + jsonLength).toString());
    const bin = b.subarray(28 + jsonLength), positions = [...new Set(gltf.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))];
    const points = positions.reduce((n, a) => n + gltf.accessors[a].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const index of positions) {
      const accessor = gltf.accessors[index], view = gltf.bufferViews[accessor.bufferView];
      if (accessor.componentType !== 5126) throw new Error('Expected float32 positions');
      const offset = (view.byteOffset || 0) + (accessor.byteOffset || 0);
      for (let v = 0; v < accessor.count; v++) for (let k = 0; k < 3; k++) {
        const x = bin.readFloatLE(offset + v * (view.byteStride || 12) + k * 4);
        if (!Number.isFinite(x)) throw new Error(`Invalid position ${row.short}`);
        min[k] = Math.min(min[k], x); max[k] = Math.max(max[k], x);
      }
    }
    const dims = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const error = Math.max(...dims.map((x, k) => Math.abs(x - [row.w, row.d, row.h][k])), Math.abs(min[1]), Math.abs(max[0] + min[0]), Math.abs(max[2] + min[2]));
    if (points > 4000 || b.length > 200 * 1024 || error > .000002) throw new Error(`Budget or bounds failed: ${row.short}`);
    if ((gltf.textures?.length || 0) > 4 || gltf.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw new Error(`Texture/alpha violation ${row.short}`);
    for (let i = 0; i < gltf.images.length; i++) {
      const image = gltf.images[i], view = gltf.bufferViews[image.bufferView];
      const data = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const metadata = await sharp(data).metadata();
      if (metadata.width < 128 || metadata.width > 256 || metadata.height < 128 || metadata.height > 256 || metadata.hasAlpha) throw new Error(`Texture size/alpha failed ${row.short}`);
      shared[i].add(data.toString('base64'));
    }
    const manifest = JSON.parse(readFileSync(resolve(REFINED, 'manifest', `asset-${row.short}.json`), 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw new Error(`Manifest mismatch ${row.short}`);
    console.log(`${row.name}: ${(b.length / 1024).toFixed(1)} KB; ${points} points; ${dims.map(v => v.toFixed(4)).join(' x ')}; floor ${min[1].toFixed(6)}`);
    minPoints = Math.min(minPoints, points); maxPoints = Math.max(maxPoints, points);
    minBytes = Math.min(minBytes, b.length); maxBytes = Math.max(maxBytes, b.length); maxError = Math.max(maxError, error);
  }
  if (shared.some(set => set.size !== 1)) throw new Error('Family textures are not identical');
  console.log(JSON.stringify({ models: chosen.length, points: [minPoints, maxPoints], KB: [minBytes / 1024, maxBytes / 1024], maxBoundsErrorMetres: maxError, sharedTextures: shared.map(set => set.size) }));
} else throw new Error(`Unknown command ${command}`);
