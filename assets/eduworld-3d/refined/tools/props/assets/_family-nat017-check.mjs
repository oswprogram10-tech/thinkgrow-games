// Local build, visual review, and strict catalog/budget checks for this family only.
import { readFileSync, statSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const REFINED = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/nat017`;
const VIEW = `${SCRATCH}/refine`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const [action = 'validate', ...filter] = process.argv.slice(2);
const selected = filter.length ? rows.filter((r) => filter.some((s) => r.short.includes(s))) : rows;
const sharedImages = new Set();
function run(command, args, cwd, env = process.env) {
  const result = spawnSync(command, args, { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`${command} failed: ${result.status}`);
}
function glb(file) {
  const b = readFileSync(file);
  if (b.readUInt32LE(0) !== 0x46546c67) throw new Error(`Not GLB: ${file}`);
  const jsonLength = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + jsonLength).toString());
  return { b, j, bin: b.subarray(28 + jsonLength), kb: statSync(file).size / 1024 };
}
function inspect(row, original = false) {
  const file = original ? `${VIEW}/orig-bld/${row.short}.glb` : `${REFINED}/${basename(row.path)}`;
  const { j, bin, kb } = glb(file);
  const primitives = j.meshes.flatMap((m) => m.primitives);
  const points = primitives.reduce((n, p) => n + j.accessors[p.attributes.POSITION].count, 0);
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  let invalid = 0;
  for (const p of primitives) {
    const a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView];
    if (a.componentType !== 5126) throw new Error('Expected FLOAT positions');
    for (let n = 0; n < a.count; n++) for (let k = 0; k < 3; k++) {
      const x = bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + n * (v.byteStride || 12) + k * 4);
      if (!Number.isFinite(x)) invalid++;
      low[k] = Math.min(low[k], x); high[k] = Math.max(high[k], x);
    }
  }
  const size = [high[0] - low[0], high[2] - low[2], high[1] - low[1]];
  const target = [row.w, row.d, row.h];
  const error = Math.max(...size.map((v, k) => Math.abs(v - target[k])));
  const center = Math.max(Math.abs(high[0] + low[0]), Math.abs(high[2] + low[2]));
  const opaque = j.materials.every((m) => (!m.alphaMode || m.alphaMode === 'OPAQUE') && (m.pbrMetallicRoughness?.baseColorFactor?.[3] ?? 1) === 1);
  const textureSizes = (j.images || []).map((image) => {
    const v = j.bufferViews[image.bufferView], imageData = bin.subarray(v.byteOffset, v.byteOffset + v.byteLength);
    if (!original) sharedImages.add(createHash('sha256').update(imageData).digest('hex'));
    if (image.mimeType === 'image/png') return [imageData.readUInt32BE(16), imageData.readUInt32BE(20)];
    return null;
  });
  if (!original && (invalid || points > 4000 || kb > 200 || error > 0.000001 || center > 0.000001 || Math.abs(low[1]) > 0.000001 || !opaque || (j.images || []).length > 4 || textureSizes.some((s) => s && s.some((n) => n < 128 || n > 256)))) {
    throw new Error(JSON.stringify({ short: row.short, points, kb, size, target, low, high, invalid, opaque, textureSizes }));
  }
  if (!original) {
    const forwarding = readFileSync(new URL(`${row.short}.mjs`, import.meta.url), 'utf8');
    if (forwarding !== "export { default } from './_family-nat017.mjs';\n") throw new Error(`Unexpected forwarding module: ${row.short}`);
    const manifest = JSON.parse(readFileSync(`${REFINED}/manifest/asset-${row.short}.json`, 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw new Error(`Manifest mismatch: ${row.short}`);
  }
  return { species: row.short.replace('nature-landscape-plus-', ''), name: row.name, kb: +kb.toFixed(2), points, size: size.map((v) => +v.toFixed(6)), floor: +low[1].toFixed(8), textures: (j.images || []).length, ...(original ? { colors: j.materials.map((m) => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor, alpha: m.alphaMode })) } : {}) };
}

if (action === 'originals') {
  for (const row of selected.filter((r) => r.short.includes('-001-'))) console.log(JSON.stringify(inspect(row, true)));
} else if (action === 'build') {
  for (const row of selected) run(process.execPath, ['build.mjs', '--asset', row.id], TOOLS);
} else if (action === 'render' || action === 'render-originals') {
  const species = filter.length ? selected : rows.filter((_, i) => [0, 4, 6, 10, 12, 20].includes(i));
  const sample = species.filter((r) => filter.some((s) => s.includes('-002-')) || r.short.includes('-001-')).slice(0, 6);
  const args = ['ev.cjs', `${RUN}/cmp.png`];
  for (const row of sample) {
    const distance = Math.max(0.9, row.h * 3.15, row.w * 2.55);
    const target = row.h * 0.48;
    args.push(`${row.name} 원본@${distance}@${target}=orig-bld/${row.short}.glb`);
    if (action === 'render') args.push(`${row.name} 개선@${distance}@${target}=${REFINED}/${basename(row.path)}`);
  }
  run(process.execPath, args, VIEW, { ...process.env, VIEWS: process.env.VIEWS || JSON.stringify([['앞', 0.55]]) });
  console.log(`${RUN}/cmp.png`);
} else if (action === 'validate') {
  const result = selected.map((r) => inspect(r));
  for (const row of result) console.log(JSON.stringify(row));
  if (sharedImages.size !== 2) throw new Error(`Expected two shared textures, found ${sharedImages.size}`);
  console.log(JSON.stringify({ models: result.length, kb: [Math.min(...result.map((r) => r.kb)), Math.max(...result.map((r) => r.kb))], points: [Math.min(...result.map((r) => r.points)), Math.max(...result.map((r) => r.points))], exactCatalogBounds: true, centered: true, floor: 0, opaque: true, sharedTextureImages: sharedImages.size, forwardingModulesAndManifests: 'verified' }));
} else throw new Error(`Unknown action: ${action}`);
