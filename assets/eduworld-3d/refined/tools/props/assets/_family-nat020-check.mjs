// Family-local build, visual comparison, and strict GLB budget verification.
import { readFileSync, statSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const TOOLS = fileURLToPath(new URL('../..', import.meta.url));
const REFINED = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/nat020`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function glb(file) {
  const bytes = readFileSync(file);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw Error(`Invalid GLB: ${file}`);
  const length = bytes.readUInt32LE(12);
  return { bytes, json: JSON.parse(bytes.subarray(20, 20 + length).toString()) };
}
function execute(command, args, cwd = TOOLS) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit' });
  if (result.status !== 0) throw Error(`${command} failed (${result.status})`);
}
const mode = process.argv[2];
const wanted = process.argv.slice(3);
const selected = wanted.length ? rows.filter(r => wanted.some(s => r.short.includes(s))) : rows;
if (mode === 'inspect') {
  for (const row of selected) {
    const { json, bytes } = glb(`${SCRATCH}/refine/orig-bld/${row.short}.glb`);
    console.log(JSON.stringify({ name: row.name, short: row.short, kb: +(bytes.length / 1024).toFixed(1),
      materials: json.materials?.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor, texture: m.pbrMetallicRoughness?.baseColorTexture, alpha: m.alphaMode })),
      meshes: json.meshes?.map(m => m.primitives.map(p => ({ points: json.accessors[p.attributes.POSITION].count, min: json.accessors[p.attributes.POSITION].min, max: json.accessors[p.attributes.POSITION].max }))) }));
  }
} else if (mode === 'build') {
  for (const row of selected) execute(process.execPath, ['build.mjs', '--asset', row.id]);
} else if (mode === 'render' || mode === 'render-originals') {
  const indices = mode === 'render-originals' ? [12, 14, 16, 18, 20, 22] : [0, 2, 4, 8, 12, 20];
  const chosen = wanted.length ? selected.filter(r => r.short.includes('-001-')).slice(0, 6) : indices.map(i => rows[i]);
  const items = chosen.flatMap(row => {
    const original = `${row.name} 원본@${Math.max(1.6, row.h * 3.8).toFixed(2)}@${(row.h * 0.43).toFixed(2)}=${SCRATCH}/refine/orig-bld/${row.short}.glb`;
    const refined = `${row.name} 개선@${Math.max(1.6, row.h * 3.8).toFixed(2)}@${(row.h * 0.43).toFixed(2)}=${REFINED}/${basename(row.path)}`;
    return mode === 'render-originals' ? [original] : [original, refined];
  });
  execute(process.execPath, ['ev.cjs', `${RUN}/cmp.png`, ...items], `${SCRATCH}/refine`);
} else if (mode === 'audit') {
  const sharp = (await import('sharp')).default;
  const results = [];
  for (const row of selected) {
    const file = `${REFINED}/${basename(row.path)}`;
    const { bytes, json } = glb(file);
    const positionIds = [...new Set(json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))];
    const points = positionIds.reduce((sum, id) => sum + json.accessors[id].count, 0);
    const lo = [0, 1, 2].map(k => Math.min(...positionIds.map(id => json.accessors[id].min[k])));
    const hi = [0, 1, 2].map(k => Math.max(...positionIds.map(id => json.accessors[id].max[k])));
    const expected = [row.w, row.h, row.d];
    const errors = expected.map((v, k) => Math.abs(hi[k] - lo[k] - v));
    const centered = Math.abs(hi[0] + lo[0]) < 1e-6 && Math.abs(hi[2] + lo[2]) < 1e-6;
    const grounded = Math.abs(lo[1]) < 1e-6;
    const binStart = 20 + bytes.readUInt32LE(12) + 8;
    const textureSizes = [];
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView];
      const imageBytes = bytes.subarray(binStart + (view.byteOffset || 0), binStart + (view.byteOffset || 0) + view.byteLength);
      const metadata = await sharp(imageBytes).metadata();
      textureSizes.push([metadata.width, metadata.height, metadata.hasAlpha]);
    }
    const forwarder = readFileSync(`${TOOLS}/props/assets/${row.short}.mjs`, 'utf8');
    const validForwarder = forwarder === "export { default } from './_family-nat020.mjs';\n";
    const opaque = json.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
    const textureOk = textureSizes.length <= 4 && textureSizes.every(([w, h, alpha]) => w >= 128 && h >= 128 && w <= 256 && h <= 256 && !alpha);
    const ok = points <= 2500 && statSync(file).size <= 120 * 1024 && Math.max(...errors) < 1e-6 && centered && grounded && opaque && textureOk && validForwarder;
    const result = { short: row.short, kb: +(bytes.length / 1024).toFixed(2), points, dimensions: [hi[0] - lo[0], hi[2] - lo[2], hi[1] - lo[1]].map(n => +n.toFixed(4)), textureSizes, ok };
    results.push(result);
    console.log(JSON.stringify(result));
    if (!ok) console.error({ errors, centered, grounded, opaque, textureOk, validForwarder });
  }
  console.log(JSON.stringify({ count: results.length, kb: [Math.min(...results.map(r => r.kb)), Math.max(...results.map(r => r.kb))], points: [Math.min(...results.map(r => r.points)), Math.max(...results.map(r => r.points))], allPassed: results.every(r => r.ok) }));
  if (!results.every(r => r.ok)) process.exitCode = 1;
} else {
  throw Error('Use inspect, build, render, render-originals, or audit.');
}
