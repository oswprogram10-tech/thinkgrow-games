// Local review runner for this family only. Builds and renders are deliberately sequential.
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat094`;
const refined = resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const tools = `${refined}/tools`;
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function exec(file, args, cwd, env = {}) {
  const result = spawnSync(process.execPath, [file, ...args], {
    cwd, env: { ...process.env, ...env }, stdio: 'inherit', timeout: 180000,
  });
  if (result.error || result.status !== 0) throw result.error || Error(`Exit ${result.status}: ${file}`);
}
function glb(file) {
  const data = readFileSync(file);
  const jsonSize = data.readUInt32LE(12);
  const json = JSON.parse(data.toString('utf8', 20, 20 + jsonSize));
  return { data, json, binStart: 28 + jsonSize };
}
const mode = process.argv[2] || 'audit';
if (mode === 'build') {
  for (const row of rows) exec(`${tools}/build.mjs`, ['--asset', row.id], tools);
} else if (mode === 'render') {
  const group = process.argv[3] || 'a';
  const chosen = (group === 'a' ? [1, 3, 6, 8, 9, 12] : [2, 4, 5, 7, 10, 11]).map(i => rows[i - 1]);
  const args = [`${run}/${group === 'a' ? 'cmp' : 'cmp-other'}.png`];
  for (const row of chosen) {
    const dist = row.h > 1 ? 3.3 : row.w > 1.8 ? 3.15 : 2.85;
    const look = row.h > 1 ? 0.52 : row.h < 0.6 ? 0.28 : 0.39;
    args.push(`${row.name} 원본@${dist}@${look}=${scratch}/refine/orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선@${dist}@${look}=${refined}/${basename(row.path)}`);
  }
  exec(`${scratch}/refine/ev.cjs`, args, `${scratch}/refine`, { VIEWS: '[["앞",0.55]]' });
} else if (mode === 'originals') {
  for (const row of rows) {
    const { data, json } = glb(`${scratch}/refine/orig-bld/${row.short}.glb`);
    console.log(JSON.stringify({ name: row.name, kb: +(data.length / 1024).toFixed(1),
      colors: json.materials?.map(m => m.pbrMetallicRoughness?.baseColorFactor),
      points: json.meshes.flatMap(m => m.primitives).reduce((s, p) => s + json.accessors[p.attributes.POSITION].count, 0),
    }));
  }
} else if (mode === 'audit') {
  let minKb = Infinity, maxKb = 0, minPoints = Infinity, maxPoints = 0, maxError = 0;
  const sharedTextures = new Set();
  for (const row of rows) {
    const { data, json, binStart } = glb(`${refined}/${basename(row.path)}`);
    const primitives = json.meshes.flatMap(m => m.primitives);
    const points = primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
    const kb = data.length / 1024;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const primitive of primitives) {
      const accessor = json.accessors[primitive.attributes.POSITION], view = json.bufferViews[accessor.bufferView];
      const offset = binStart + (view.byteOffset || 0) + (accessor.byteOffset || 0);
      for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
        const value = data.readFloatLE(offset + i * (view.byteStride || 12) + k * 4);
        if (!Number.isFinite(value)) throw Error(`${row.short}: non-finite point`);
        min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      }
    }
    const error = Math.max(Math.abs(max[0] - min[0] - row.w), Math.abs(max[1] - min[1] - row.h),
      Math.abs(max[2] - min[2] - row.d), Math.abs(min[1]), Math.abs(min[0] + max[0]), Math.abs(min[2] + max[2]));
    if (error > 0.000002 || points > 3000 || data.length > 150 * 1024 || (json.images?.length || 0) > 4) throw Error(`${row.short}: failed bounds/budget`);
    if (json.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE' || m.pbrMetallicRoughness.baseColorFactor[3] !== 1
      || m.pbrMetallicRoughness.metallicFactor !== 0 || m.pbrMetallicRoughness.roughnessFactor !== 1)) throw Error(`${row.short}: non-matte/opaque`);
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView];
      const buffer = data.subarray(binStart + view.byteOffset, binStart + view.byteOffset + view.byteLength);
      const metadata = await sharp(buffer).metadata();
      if (metadata.width < 128 || metadata.width > 256 || metadata.height < 128 || metadata.height > 256 || metadata.hasAlpha) throw Error('texture dimensions or alpha');
      sharedTextures.add(createHash('sha256').update(buffer).digest('hex'));
    }
    const stub = readFileSync(`${tools}/props/assets/${row.short}.mjs`, 'utf8');
    if (stub !== "export { default } from './_family-nat094.mjs';\n") throw Error(`Incorrect re-export: ${row.short}`);
    const manifest = JSON.parse(readFileSync(`${refined}/manifest/asset-${row.short}.json`, 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw Error(`Manifest mismatch: ${row.short}`);
    console.log(`${row.name}: ${kb.toFixed(1)} KB, ${points} points, ${json.images.length} textures; ${[max[0] - min[0], max[2] - min[2], max[1] - min[1]].map(n => n.toFixed(4)).join(' × ')}; floor ${min[1].toFixed(6)}`);
    minKb = Math.min(minKb, kb); maxKb = Math.max(maxKb, kb);
    minPoints = Math.min(minPoints, points); maxPoints = Math.max(maxPoints, points); maxError = Math.max(maxError, error);
  }
  console.log(JSON.stringify({ models: rows.length, kb: [minKb, maxKb].map(v => +v.toFixed(1)), points: [minPoints, maxPoints], uniqueFamilyTextures: sharedTextures.size, maxBoundsError: maxError }));
} else throw Error(`Unknown review mode: ${mode}`);
