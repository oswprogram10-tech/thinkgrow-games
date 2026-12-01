// Family-scoped, sequential build/render and binary GLB verification.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve, basename } from 'node:path';
import sharp from 'sharp';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = resolve(scratch, 'oc/runs/nat092');
const viewer = resolve(scratch, 'refine');
const rows = readFileSync(resolve(run, 'list.tsv'), 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function execute(args, cwd, env = process.env) {
  const result = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw Error(`${args.join(' ')} failed (${result.status})`);
}
const command = process.argv[2] || 'check';
if (command === 'build') {
  for (const row of rows) execute(['build.mjs', '--asset', row.id], tools);
} else if (command === 'render') {
  const args = ['ev.cjs', resolve(run, 'cmp.png')];
  for (const i of [0, 4, 6, 9, 12, 14]) {
    const row = rows[i], dist = Math.max(row.w, row.d, row.h) * 2.25, look = row.h * 0.49;
    args.push(`${row.name} 원본@${dist}@${look}=${resolve(viewer, 'orig-bld', row.short + '.glb')}`);
    args.push(`${row.name} 개선@${dist}@${look}=${resolve(refined, basename(row.path))}`);
  }
  execute(args, viewer, { ...process.env, VIEWS: '[["앞",0.55]]' });
} else if (command === 'check') {
  const summary = [];
  for (const row of rows) {
    const data = readFileSync(resolve(refined, basename(row.path)));
    const jsonLength = data.readUInt32LE(12), gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString('utf8'));
    const binStart = 28 + jsonLength, binary = data.subarray(binStart);
    const prims = gltf.meshes.flatMap((m) => m.primitives);
    const points = prims.reduce((n, p) => n + gltf.accessors[p.attributes.POSITION].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const p of prims) {
      const a = gltf.accessors[p.attributes.POSITION], view = gltf.bufferViews[a.bufferView];
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const v = binary.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
        if (!Number.isFinite(v)) throw Error(`${row.short}: non-finite geometry`);
        min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v);
      }
    }
    const target = [row.w, row.h, row.d];
    if (target.some((v, k) => Math.abs(v - (max[k] - min[k])) > 0.00001) || Math.abs(min[1]) > 0.000001 || Math.abs(min[0] + max[0]) > 0.00001 || Math.abs(min[2] + max[2]) > 0.00001) throw Error(`${row.short}: catalog bounds failed`);
    if (points > 6000 || data.length > 300 * 1024) throw Error(`${row.short}: budget exceeded`);
    if (gltf.materials.some((m) => (m.alphaMode || 'OPAQUE') !== 'OPAQUE' || m.pbrMetallicRoughness.baseColorFactor[3] !== 1)) throw Error(`${row.short}: nonopaque material`);
    if (gltf.images.length > 4) throw Error(`${row.short}: too many textures`);
    for (const image of gltf.images) {
      const view = gltf.bufferViews[image.bufferView];
      const info = await sharp(binary.subarray(view.byteOffset, view.byteOffset + view.byteLength)).metadata();
      if (info.width < 128 || info.height < 128 || info.width > 256 || info.height > 256 || info.hasAlpha) throw Error(`${row.short}: texture format failed`);
    }
    const module = readFileSync(resolve(tools, 'props/assets', row.short + '.mjs'), 'utf8');
    if (module !== "export { default } from './_family-nat092.mjs';\n") throw Error(`${row.short}: entrypoint mismatch`);
    const manifest = JSON.parse(readFileSync(resolve(refined, 'manifest', 'asset-' + row.short + '.json'), 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw Error(`${row.short}: manifest mismatch`);
    summary.push({ species: row.name, points, KB: +(data.length / 1024).toFixed(1), textures: gltf.images.length, size: `${row.w} × ${row.d} × ${row.h}` });
  }
  console.table(summary);
  console.log(JSON.stringify({ models: summary.length, points: [Math.min(...summary.map((r) => r.points)), Math.max(...summary.map((r) => r.points))], KB: [Math.min(...summary.map((r) => r.KB)), Math.max(...summary.map((r) => r.KB))], verified: 'exact bounds, centered, floor y=0, opaque materials, RGB 128px textures, budgets, entrypoints, manifests' }));
} else throw Error(`Unknown family review command: ${command}`);
