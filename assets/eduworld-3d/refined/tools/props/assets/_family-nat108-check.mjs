// Local family-only build, visual comparison, and independent GLB budget audit.
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat108`, viewer = `${scratch}/refine`;
const tools = fileURLToPath(new URL('../../', import.meta.url)), refined = resolve(tools, '..');
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function exec(args, cwd, extra = {}) {
  const r = spawnSync(process.execPath, args, { cwd, stdio: 'inherit', ...extra });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`Command failed (${r.status}): ${args.join(' ')}`);
}
const mode = process.argv[2];
if (mode === 'build') {
  for (const row of rows) exec(['build.mjs', '--asset', row.id], tools);
} else if (mode === 'render') {
  const selected = [rows[0], rows[1], rows[3], rows[4], rows[7], rows[9]];
  const args = ['ev.cjs', `${run}/cmp.png`];
  for (const row of selected) {
    const label = row.name.replace(' · ', ' '), dist = (row.h * 2.25).toFixed(2), ly = (row.h * 0.48).toFixed(2);
    args.push(`${label} 원본@${dist}@${ly}=orig-bld/${row.short}.glb`);
    args.push(`${label} 개선@${dist}@${ly}=${refined}/${basename(row.path)}`);
  }
  exec(args, viewer, { env: { ...process.env, VIEWS: JSON.stringify([['앞', 0.55]]) } });
  console.log(`${run}/cmp.png`);
} else if (mode === 'audit') {
  const sharp = (await import('sharp')).default;
  const records = [], shared = new Map();
  for (const row of rows) {
    const file = `${refined}/${basename(row.path)}`, bytes = readFileSync(file);
    const jsonLength = bytes.readUInt32LE(12), gltf = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength));
    const binStart = 28 + jsonLength;
    const primitives = gltf.meshes.flatMap((m) => m.primitives);
    const accessors = primitives.map((p) => gltf.accessors[p.attributes.POSITION]);
    const points = accessors.reduce((n, a) => n + a.count, 0);
    const min = [0, 1, 2].map((k) => Math.min(...accessors.map((a) => a.min[k])));
    const max = [0, 1, 2].map((k) => Math.max(...accessors.map((a) => a.max[k])));
    const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const wanted = [row.w, row.d, row.h];
    if (dimensions.some((v, k) => Math.abs(v - wanted[k]) > 0.00001)) throw new Error(`Wrong dimensions: ${row.short}`);
    if (Math.abs(min[1]) > 0.00001 || Math.abs(min[0] + max[0]) > 0.00001 || Math.abs(min[2] + max[2]) > 0.00001) throw new Error(`Not grounded/centered: ${row.short}`);
    if (points > 6000 || bytes.length > 300000 || (gltf.textures?.length || 0) > 4) throw new Error(`Budget exceeded: ${row.short} ${points} points, ${bytes.length} bytes`);
    if (gltf.materials.some((m) => (m.alphaMode || 'OPAQUE') !== 'OPAQUE' || m.pbrMetallicRoughness.baseColorFactor[3] !== 1)) throw new Error(`Nonopaque material: ${row.short}`);
    const textureSizes = [];
    for (const image of gltf.images || []) {
      const view = gltf.bufferViews[image.bufferView], data = bytes.subarray(binStart + (view.byteOffset || 0), binStart + (view.byteOffset || 0) + view.byteLength);
      const meta = await sharp(data).metadata();
      if (meta.width < 128 || meta.height < 128 || meta.width > 256 || meta.height > 256 || meta.hasAlpha) throw new Error(`Wrong texture: ${row.short}`);
      textureSizes.push(`${meta.width}x${meta.height}`);
      const hash = createHash('sha256').update(data).digest('hex'); shared.set(hash, (shared.get(hash) || 0) + 1);
    }
    const wrapper = readFileSync(`${tools}/props/assets/${row.short}.mjs`, 'utf8');
    if (wrapper !== "export { default } from './_family-nat108.mjs';\n") throw new Error(`Wrong wrapper: ${row.short}`);
    const manifest = JSON.parse(readFileSync(`${refined}/manifest/asset-${row.short}.json`, 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw new Error(`Wrong manifest: ${row.short}`);
    records.push({ short: row.short, KB: +(bytes.length / 1024).toFixed(1), points, dimensions: dimensions.map((v) => +v.toFixed(4)).join(' x '), textures: textureSizes.join(', ') });
  }
  console.table(records);
  console.log(JSON.stringify({ models: records.length, minKB: Math.min(...records.map((r) => r.KB)), maxKB: Math.max(...records.map((r) => r.KB)), minPoints: Math.min(...records.map((r) => r.points)), maxPoints: Math.max(...records.map((r) => r.points)), uniqueTextures: shared.size, textureReuseCounts: [...shared.values()] }));
} else throw new Error('Use build, render, or audit.');
