// Family-local build, comparison and GLB budget checks. All subprocesses are serial.
import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const HERE = dirname(fileURLToPath(import.meta.url)), TOOLS = resolve(HERE, '../..'), REFINED = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/nat033`, VIEW = `${SCRATCH}/refine`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t'); return { id, short, path, name, w: +w, d: +d, h: +h };
});
const [command = 'audit', selection] = process.argv.slice(2);
const picked = selection ? selection.split(',').map(i => rows[+i]) : rows;
function run(exe, args, options = {}) {
  const result = spawnSync(exe, args, { stdio: 'inherit', ...options });
  if (result.status !== 0) throw Error(`${exe} exited ${result.status}: ${result.error || ''}`);
}
function glb(file) {
  const bytes = readFileSync(file), length = bytes.readUInt32LE(12);
  return { bytes, json: JSON.parse(bytes.subarray(20, 20 + length).toString()), bin: bytes.subarray(28 + length) };
}
if (command === 'build') {
  for (const row of picked) run(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS });
} else if (command === 'render' || command === 'originals') {
  const args = ['ev.cjs', `${RUN}/cmp.png`];
  for (const row of picked) {
    const label = row.name.split('·')[0].trim(), distance = Math.max(1.02, row.h * 2.65), y = row.h * .49;
    args.push(`${label} 원본@${distance}@${y}=${VIEW}/orig-bld/${row.short}.glb`);
    if (command === 'render') args.push(`${label} 개선@${distance}@${y}=${REFINED}/${basename(row.path)}`);
  }
  run(process.execPath, args, { cwd: VIEW, env: { ...process.env, VIEWS: process.env.VIEWS || JSON.stringify([['앞', .55]]) } });
} else if (command === 'colours') {
  for (const row of picked) {
    const { json } = glb(`${VIEW}/orig-bld/${row.short}.glb`);
    console.log(row.name, JSON.stringify(json.materials.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor }))));
  }
} else if (command === 'audit') {
  let minKB = Infinity, maxKB = 0, minPoints = Infinity, maxPoints = 0;
  const imageSets = new Set();
  for (const row of picked) {
    const { bytes, json, bin } = glb(`${REFINED}/${basename(row.path)}`);
    const positions = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
    const points = positions.reduce((n, a) => n + a.count, 0), kb = bytes.length / 1024;
    const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k]))), max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
    const target = [row.w, row.h, row.d];
    if (points > 2500 || bytes.length > 120 * 1024) throw Error(`Budget exceeded ${row.short}: ${points} points, ${kb} KB`);
    if (min.some((v, k) => Math.abs(v - (k === 1 ? 0 : -target[k] / 2)) > 2e-6) || max.some((v, k) => Math.abs(v - (k === 1 ? target[k] : target[k] / 2)) > 2e-6)) throw Error(`Bounds differ: ${row.short}`);
    const actualMin = [Infinity, Infinity, Infinity], actualMax = [-Infinity, -Infinity, -Infinity];
    for (const accessor of positions) {
      const view = json.bufferViews[accessor.bufferView], offset = (view.byteOffset || 0) + (accessor.byteOffset || 0);
      for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
        const value = bin.readFloatLE(offset + i * (view.byteStride || 12) + k * 4);
        if (!Number.isFinite(value)) throw Error(`Nonfinite geometry ${row.short}`);
        actualMin[k] = Math.min(actualMin[k], value); actualMax[k] = Math.max(actualMax[k], value);
      }
    }
    if (actualMin.some((v, k) => Math.abs(v - min[k]) > 2e-6) || actualMax.some((v, k) => Math.abs(v - max[k]) > 2e-6)) throw Error(`Stored positions differ from bounds ${row.short}`);
    if ((json.textures?.length || 0) > 4 || json.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error(`Texture or opacity error ${row.short}`);
    const dimensions = [], hashes = [];
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView];
      const meta = await sharp(bin.subarray(view.byteOffset, view.byteOffset + view.byteLength)).metadata();
      if (meta.width < 128 || meta.width > 256 || meta.height < 128 || meta.height > 256 || meta.hasAlpha) throw Error(`Texture dimensions/alpha ${row.short}`);
      dimensions.push(`${meta.width}x${meta.height}`);
      hashes.push(createHash('sha256').update(bin.subarray(view.byteOffset, view.byteOffset + view.byteLength)).digest('hex'));
    }
    imageSets.add(hashes.join(','));
    if (readFileSync(`${HERE}/${row.short}.mjs`, 'utf8') !== "export { default } from './_family-nat033.mjs';\n") throw Error(`Wrong entry script ${row.short}`);
    minKB = Math.min(minKB, kb); maxKB = Math.max(maxKB, kb); minPoints = Math.min(minPoints, points); maxPoints = Math.max(maxPoints, points);
    console.log(`${row.name}: ${kb.toFixed(2)} KB; ${points} points; ${row.w} x ${row.d} x ${row.h}; floor 0; ${dimensions.join(', ')}`);
  }
  if (imageSets.size !== 1) throw Error('Family textures are not byte-identical.');
  console.log(`PASS ${picked.length} models; ${minKB.toFixed(2)}–${maxKB.toFixed(2)} KB; ${minPoints}–${maxPoints} points; exact centred bounds and opaque textures.`);
} else throw Error(`Unknown command ${command}`);
