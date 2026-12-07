import { readFileSync, statSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/nat078';
const REVIEW = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const TOOLS = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = resolve(TOOLS, '..');
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function glb(file) {
  const buffer = readFileSync(file);
  if (buffer.toString('ascii', 0, 4) !== 'glTF') throw Error(`Invalid GLB: ${file}`);
  const jsonSize = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.toString('utf8', 20, 20 + jsonSize));
  return { buffer, json, bin: 28 + jsonSize };
}

function accessorData(asset, index) {
  const a = asset.json.accessors[index], v = asset.json.bufferViews[a.bufferView];
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const fn = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  const offset = asset.bin + (v.byteOffset || 0) + (a.byteOffset || 0);
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: components }, (_, k) => {
    const n = asset.buffer[fn](offset + i * (v.byteStride || bytes * components) + k * bytes);
    return a.normalized ? n / ({ 5121: 255, 5123: 65535 }[a.componentType] || 1) : n;
  }));
}

function run(script, args = [], env = {}) {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd: script === 'build.mjs' ? TOOLS : REVIEW,
    stdio: 'inherit', env: { ...process.env, ...env },
  });
  if (result.status !== 0) throw Error(`${script} failed (${result.status})`);
}

const [mode = 'check', ...filter] = process.argv.slice(2);
const selected = filter.length ? rows.filter((row, i) => filter.includes(String(i + 1)) || filter.includes(row.short)) : rows;
if (mode === 'build') {
  for (const row of selected) run('build.mjs', ['--asset', row.id]);
} else if (mode === 'render') {
  const picks = filter.length ? selected : [rows[0], rows[4], rows[8], rows[10], rows[14]];
  const args = [`${RUN}/cmp.png`];
  for (const row of picks.slice(0, 6)) {
    const dist = Math.max(row.w, row.d, row.h) * 2.35;
    const focus = row.h * 0.48;
    args.push(`${row.name} 원본@${dist}@${focus}=${REVIEW}/orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선@${dist}@${focus}=${OUT}/${basename(row.path)}`);
  }
  run('ev.cjs', args, { VIEWS: JSON.stringify([['앞', 0.55]]) });
} else if (mode === 'originals') {
  for (const row of selected) {
    const asset = glb(`${REVIEW}/orig-bld/${row.short}.glb`);
    console.log(JSON.stringify({ name: row.name, kb: asset.buffer.length / 1024,
      primitives: asset.json.meshes.flatMap(m => m.primitives).map(p => ({
        points: asset.json.accessors[p.attributes.POSITION].count,
        min: asset.json.accessors[p.attributes.POSITION].min,
        max: asset.json.accessors[p.attributes.POSITION].max,
        material: asset.json.materials?.[p.material],
      })), images: asset.json.images?.length || 0 }));
  }
} else {
  const report = [];
  for (const row of selected) {
    const file = `${OUT}/${basename(row.path)}`, asset = glb(file);
    const positions = asset.json.meshes.flatMap(m => m.primitives.flatMap(p => accessorData(asset, p.attributes.POSITION)));
    const positionAccessors = new Set(asset.json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
    const points = [...positionAccessors].reduce((n, i) => n + asset.json.accessors[i].count, 0);
    const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(p => p[k])));
    const dims = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const target = [row.w, row.d, row.h];
    const kb = statSync(file).size / 1024;
    const images = asset.json.images || [];
    const imageSizes = images.map(img => {
      const v = asset.json.bufferViews[img.bufferView], start = asset.bin + (v.byteOffset || 0);
      return img.mimeType === 'image/png' ? [asset.buffer.readUInt32BE(start + 16), asset.buffer.readUInt32BE(start + 20)] : null;
    });
    const opaque = asset.json.materials.every(m => (!m.alphaMode || m.alphaMode === 'OPAQUE') && (m.pbrMetallicRoughness.baseColorFactor?.[3] ?? 1) === 1);
    const entrypoint = readFileSync(`${TOOLS}/props/assets/${row.short}.mjs`, 'utf8');
    const checks = {
      dimensions: dims.every((v, k) => Math.abs(v - target[k]) < 0.00001),
      floor: Math.abs(min[1]) < 0.000001,
      centered: Math.abs(min[0] + max[0]) < 0.000001 && Math.abs(min[2] + max[2]) < 0.000001,
      points: points <= 6000,
      size: kb <= 300 && statSync(file).size <= 300000,
      textures: images.length <= 4 && imageSizes.every(s => s && s.every(n => n >= 128 && n <= 256)),
      opaque,
      entrypoint: entrypoint === "export { default } from './_family-nat078.mjs';\n",
    };
    report.push({ name: row.name, kb: +kb.toFixed(2), points, dimensions: dims.map(n => +n.toFixed(4)), imageSizes, checks });
  }
  for (const item of report) console.log(JSON.stringify(item));
  console.log(JSON.stringify({ models: report.length, kb: [Math.min(...report.map(r => r.kb)), Math.max(...report.map(r => r.kb))], points: [Math.min(...report.map(r => r.points)), Math.max(...report.map(r => r.points))], passed: report.every(r => Object.values(r.checks).every(Boolean)) }));
  if (!report.every(r => Object.values(r.checks).every(Boolean))) process.exitCode = 1;
}
