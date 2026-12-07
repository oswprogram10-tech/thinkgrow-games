// Family-local build, render, and binary-budget audit. Never starts concurrent jobs.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const HERE = dirname(fileURLToPath(import.meta.url));
const TOOLS = resolve(HERE, '../..'), OUTPUT = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/nat061`, VIEW = `${SCRATCH}/refine`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const [mode = '--audit', ...selection] = process.argv.slice(2);
const selected = selection.length ? selection.map((i) => rows[Number(i) - 1]) : rows;
if (selected.some((r) => !r)) throw new Error('Invalid row selection');

function run(args, cwd, env = process.env) {
  const p = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (p.status !== 0) throw new Error(`Command failed (${p.status}): node ${args.join(' ')}`);
}

function glb(file) {
  const data = readFileSync(file);
  if (data.readUInt32LE(0) !== 0x46546c67 || data.readUInt32LE(8) !== data.length) throw new Error(`Invalid GLB: ${file}`);
  const len = data.readUInt32LE(12), json = JSON.parse(data.subarray(20, 20 + len).toString());
  return { data, json, binary: data.subarray(28 + len) };
}

function attribute(g, id) {
  const a = g.json.accessors[id], v = g.json.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const types = { 5126: ['readFloatLE', 4], 5125: ['readUInt32LE', 4], 5123: ['readUInt16LE', 2], 5121: ['readUInt8', 1] };
  const [method, bytes] = types[a.componentType], stride = v.byteStride || bytes * width;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => g.binary[method]((v.byteOffset || 0) + (a.byteOffset || 0) + i * stride + k * bytes)));
}

if (mode === '--build') {
  for (const row of selected) run(['build.mjs', '--asset', row.id], TOOLS);
} else if (mode === '--render' || mode === '--render-extra') {
  const compare = selected.length > 6 ? [rows[0], rows[3], rows[7], rows[11], rows[14], rows[16]] : selected;
  const args = ['ev.cjs', `${RUN}/${mode === '--render' ? 'cmp.png' : 'cmp-extra.png'}`];
  for (const row of compare) {
    const distance = Math.max(row.w, row.d) * 2.65;
    const label = row.name.split(' · ')[0], focus = row.h * 0.43;
    args.push(`${label} 원본@${distance}@${focus}=orig-bld/${row.short}.glb`);
    args.push(`${label} 개선@${distance}@${focus}=${OUTPUT}/${basename(row.path)}`);
  }
  run(args, VIEW, { ...process.env, VIEWS: JSON.stringify(process.env.NAT061_BACK === '1' ? [['뒤', Math.PI + 0.7]] : [['앞', 0.55]]) });
} else if (mode === '--audit' || mode === '--originals') {
  let minKB = Infinity, maxKB = 0, minPoints = Infinity, maxPoints = 0;
  const textureHashes = new Set();
  for (const row of selected) {
    const original = mode === '--originals';
    const file = original ? `${VIEW}/orig-bld/${row.short}.glb` : `${OUTPUT}/${basename(row.path)}`;
    const g = glb(file), primitives = g.json.meshes.flatMap((m) => m.primitives);
    const points = primitives.reduce((sum, p) => sum + g.json.accessors[p.attributes.POSITION].count, 0);
    const P = primitives.flatMap((p) => attribute(g, p.attributes.POSITION));
    const min = [0, 1, 2].map((k) => Math.min(...P.map((p) => p[k]))), max = [0, 1, 2].map((k) => Math.max(...P.map((p) => p[k])));
    const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const KB = g.data.length / 1024;
    const images = [];
    for (const img of g.json.images || []) {
      const v = g.json.bufferViews[img.bufferView], bytes = g.binary.subarray(v.byteOffset, v.byteOffset + v.byteLength);
      const meta = await sharp(bytes).metadata();
      images.push(`${meta.width}x${meta.height}`);
      textureHashes.add(createHash('sha256').update(bytes).digest('hex'));
      if (!original && (meta.hasAlpha || meta.width < 128 || meta.height < 128 || meta.width > 256 || meta.height > 256)) throw new Error(`Texture size/opacity: ${row.short}`);
    }
    if (!original) {
      if (points > 2500 || g.data.length > 120 * 1024 || images.length > 4) throw new Error(`Budget exceeded: ${row.short}`);
      if (dimensions.some((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) > 0.000001) || Math.abs(min[1]) > 0.000001 || Math.abs(min[0] + max[0]) > 0.000001 || Math.abs(min[2] + max[2]) > 0.000001) throw new Error(`Catalog size or grounding mismatch: ${row.short}`);
      if (g.json.materials.some((m) => (m.alphaMode || 'OPAQUE') !== 'OPAQUE' || m.pbrMetallicRoughness.roughnessFactor !== 1)) throw new Error(`Non-matte or transparent material: ${row.short}`);
      const wrapper = readFileSync(`${HERE}/${row.short}.mjs`, 'utf8');
      if (wrapper !== "export { default } from './_family-nat061.mjs';\n") throw new Error(`Wrapper mismatch: ${row.short}`);
      const manifest = JSON.parse(readFileSync(`${OUTPUT}/manifest/asset-${row.short}.json`, 'utf8'));
      if (manifest[row.id]?.file !== basename(row.path)) throw new Error(`Manifest mismatch: ${row.short}`);
      for (const p of primitives) {
        const normals = attribute(g, p.attributes.NORMAL), positions = attribute(g, p.attributes.POSITION);
        if (normals.some((n) => Math.abs(Math.hypot(...n) - 1) > 0.0001) || positions.some((p) => p.some((v) => !Number.isFinite(v)))) throw new Error(`Invalid vertex data: ${row.short}`);
        const indices = attribute(g, p.indices).flat();
        if (indices.some((i) => i >= positions.length)) throw new Error(`Invalid index: ${row.short}`);
      }
    }
    minKB = Math.min(minKB, KB); maxKB = Math.max(maxKB, KB);
    minPoints = Math.min(minPoints, points); maxPoints = Math.max(maxPoints, points);
    console.log(`${row.name}: ${KB.toFixed(2)} KB; ${points} points; ${dimensions.map((v) => v.toFixed(4)).join(' x ')}; floor=${min[1].toFixed(6)}; textures=${images.join(',')}`);
    if (original) console.log('  colours:', JSON.stringify(g.json.materials.map((m) => m.pbrMetallicRoughness?.baseColorFactor)));
  }
  console.log(`TOTAL: ${selected.length} models; ${minKB.toFixed(2)}–${maxKB.toFixed(2)} KB; ${minPoints}–${maxPoints} points; ${textureHashes.size} unique embedded textures.`);
} else throw new Error(`Unknown mode: ${mode}`);
