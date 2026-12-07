// Family-local build, comparison and budget checks. Does not mutate shared tools.
import { readFileSync, statSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const HERE = dirname(fileURLToPath(import.meta.url));
const TOOLS = resolve(HERE, '../..');
const OUTPUT = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/nat091`;
const VIEW = `${SCRATCH}/refine`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function parse(file) {
  const buffer = readFileSync(file);
  if (buffer.readUInt32LE(0) !== 0x46546c67) throw new Error(`Not a GLB: ${file}`);
  const jsonLength = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString());
  return { json, bin: buffer.subarray(28 + jsonLength), bytes: buffer.length };
}

function positionAccessors(json) {
  return [...new Set(json.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION)))].map((i) => json.accessors[i]);
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: 'inherit', ...options });
  if (result.status !== 0) throw new Error(`${command} failed with status ${result.status}`);
}

const mode = process.argv[2] || 'verify';
const selected = process.argv[3] ? process.argv[3].split(',').map((n) => rows[+n - 1]) : rows;
if (selected.some((r) => !r)) throw new Error('Unknown row index');

if (mode === 'inspect') {
  for (const row of selected) {
    const { json, bytes } = parse(`${VIEW}/orig-bld/${row.short}.glb`);
    console.log(JSON.stringify({ name: row.name, KB: +(bytes / 1024).toFixed(1), points: positionAccessors(json).reduce((sum, a) => sum + a.count, 0), materials: json.materials.map((m) => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor, texture: m.pbrMetallicRoughness?.baseColorTexture })) }));
  }
} else if (mode === 'build') {
  for (const row of selected) run(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS });
} else if (mode === 'compare') {
  const sample = process.argv[3] ? selected : [rows[0], rows[4], rows[8], rows[9], rows[12], rows[2]];
  if (sample.length > 6) throw new Error('At most six comparison pairs');
  const args = [`${VIEW}/ev.cjs`, `${RUN}/cmp.png`];
  for (const row of sample) {
    const camera = `${(Math.max(row.w, row.d) * 1.83).toFixed(3)}@${(row.h * 0.54).toFixed(3)}`;
    args.push(`${row.name} 원본@${camera}=${VIEW}/orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선@${camera}=${OUTPUT}/${basename(row.path)}`);
  }
  run(process.execPath, args, { cwd: VIEW, env: { ...process.env, VIEWS: JSON.stringify([['앞', 0.55]]) } });
  console.log(`Comparison: ${RUN}/cmp.png`);
} else if (mode === 'verify') {
  const reports = [];
  for (const row of selected) {
    const file = `${OUTPUT}/${basename(row.path)}`;
    const { json, bin, bytes } = parse(file);
    const accessors = positionAccessors(json);
    const points = accessors.reduce((sum, a) => sum + a.count, 0);
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const a of accessors) {
      const view = json.bufferViews[a.bufferView];
      const start = (view.byteOffset || 0) + (a.byteOffset || 0);
      const stride = view.byteStride || 12;
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const v = bin.readFloatLE(start + i * stride + k * 4);
        if (!Number.isFinite(v)) throw new Error(`${row.short}: nonfinite vertex`);
        lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v);
      }
    }
    const target = [row.w, row.h, row.d];
    for (let k = 0; k < 3; k++) if (Math.abs(hi[k] - lo[k] - target[k]) > 0.00001) throw new Error(`${row.short}: size mismatch`);
    if (Math.abs(lo[1]) > 0.000001 || Math.abs(hi[0] + lo[0]) > 0.000001 || Math.abs(hi[2] + lo[2]) > 0.000001) throw new Error(`${row.short}: floor/centering mismatch`);
    if (points > 6000 || bytes > 300 * 1024 || bytes > 300000) throw new Error(`${row.short}: budget exceeded`);
    if ((json.textures?.length || 0) > 4) throw new Error(`${row.short}: texture budget exceeded`);
    const textureSizes = [];
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView];
      const metadata = await sharp(bin.subarray(view.byteOffset, view.byteOffset + view.byteLength)).metadata();
      if (metadata.width < 128 || metadata.height < 128 || metadata.width > 256 || metadata.height > 256 || metadata.hasAlpha) throw new Error(`${row.short}: texture dimensions/alpha`);
      textureSizes.push(`${metadata.width}x${metadata.height}`);
    }
    for (const m of json.materials) if ((m.alphaMode && m.alphaMode !== 'OPAQUE') || m.pbrMetallicRoughness.baseColorFactor[3] !== 1 || m.pbrMetallicRoughness.roughnessFactor !== 1) throw new Error(`${row.short}: material must be opaque/matte`);
    const wrapper = readFileSync(`${HERE}/${row.short}.mjs`, 'utf8');
    if (wrapper !== "export { default } from './_family-nat091.mjs';\n") throw new Error(`${row.short}: wrapper mismatch`);
    statSync(`${OUTPUT}/manifest/asset-${row.short}.json`);
    const report = { short: row.short, name: row.name, KB: +(bytes / 1024).toFixed(2), bytes, points, size: [hi[0] - lo[0], hi[2] - lo[2], hi[1] - lo[1]].map((v) => +v.toFixed(4)), floor: lo[1], textures: textureSizes };
    reports.push(report);
    console.log(JSON.stringify(report));
  }
  console.log(JSON.stringify({ models: reports.length, KB: [Math.min(...reports.map((r) => r.KB)), Math.max(...reports.map((r) => r.KB))], points: [Math.min(...reports.map((r) => r.points)), Math.max(...reports.map((r) => r.points))], allChecksPassed: true }));
} else throw new Error(`Unknown check mode: ${mode}`);
