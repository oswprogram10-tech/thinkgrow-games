// Scoped build / render / GLB verification utility for nat054 only.
import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const HERE = dirname(fileURLToPath(import.meta.url));
const TOOLS = resolve(HERE, '../..'), REFINED = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/nat054`, VIEW = `${SCRATCH}/refine`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function exec(script, args, cwd, env = {}) {
  const p = spawnSync(process.execPath, [script, ...args], { cwd, env: { ...process.env, ...env }, encoding: 'utf8', stdio: 'inherit' });
  if (p.status !== 0) throw Error(`${script} failed with status ${p.status}`);
}

function glb(file) {
  const bytes = readFileSync(file);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw Error(`Bad GLB: ${file}`);
  const n = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + n).toString());
  const binary = bytes.subarray(28 + n);
  return { bytes, json, binary };
}

function verify() {
  const summary = [], textureHashes = new Set();
  for (const row of rows) {
    const { bytes, json, binary } = glb(`${REFINED}/${basename(row.path)}`);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    let points = 0;
    for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
      const a = json.accessors[primitive.attributes.POSITION], b = json.bufferViews[a.bufferView];
      points += a.count;
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const v = binary.readFloatLE((b.byteOffset || 0) + (a.byteOffset || 0) + i * (b.byteStride || 12) + k * 4);
        if (!Number.isFinite(v)) throw Error(`Non-finite position: ${row.short}`);
        min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v);
      }
      const normal = json.accessors[primitive.attributes.NORMAL], nb = json.bufferViews[normal.bufferView];
      for (let i = 0; i < normal.count; i++) {
        const n = [0, 1, 2].map(k => binary.readFloatLE((nb.byteOffset || 0) + i * 12 + k * 4));
        if (Math.abs(Math.hypot(...n) - 1) > .002) throw Error(`Invalid normal: ${row.short}`);
      }
    }
    const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    if (dimensions.some((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) > 1e-6)) throw Error(`Catalog dimensions differ: ${row.short}`);
    if (Math.abs(min[1]) > 1e-7 || Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6) throw Error(`Not grounded or centred: ${row.short}`);
    if (points > 2500 || bytes.length > 120 * 1024) throw Error(`Budget exceeded: ${row.short}`);
    if (json.textures.length > 4 || json.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error(`Texture/opacity problem: ${row.short}`);
    const sizes = [];
    for (const image of json.images) {
      const b = json.bufferViews[image.bufferView], data = binary.subarray(b.byteOffset, b.byteOffset + b.byteLength);
      textureHashes.add(createHash('sha256').update(data).digest('hex'));
      if (image.mimeType !== 'image/png') throw Error('Expected opaque RGB PNG atlases');
      const width = data.readUInt32BE(16), height = data.readUInt32BE(20);
      if (width < 128 || width > 256 || height < 128 || height > 256) throw Error('Texture size out of bounds');
      sizes.push(`${width}x${height}`);
    }
    const wrapper = readFileSync(`${HERE}/${row.short}.mjs`, 'utf8');
    if (wrapper !== "export { default } from './_family-nat054.mjs';\n") throw Error(`Wrapper differs: ${row.short}`);
    const manifest = JSON.parse(readFileSync(`${REFINED}/manifest/asset-${row.short}.json`, 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw Error(`Manifest mismatch: ${row.short}`);
    summary.push({ name: row.name, KB: +(bytes.length / 1024).toFixed(2), points, dimensions: dimensions.map(v => +v.toFixed(4)).join(' x '), textures: sizes.join(',') });
  }
  console.table(summary);
  console.log(JSON.stringify({ models: summary.length, KB: [Math.min(...summary.map(s => s.KB)), Math.max(...summary.map(s => s.KB))], points: [Math.min(...summary.map(s => s.points)), Math.max(...summary.map(s => s.points))], uniqueSharedTextures: textureHashes.size }));
  if (textureHashes.size !== 2) throw Error('Atlases are not shared across all models');
}

const mode = process.argv[2] || 'verify';
const selection = process.argv[3] ? process.argv[3].split(',').map(Number) : null;
if (mode === 'build') {
  for (const [i, row] of rows.entries()) if (!selection || selection.includes(i)) exec('build.mjs', ['--asset', row.id], TOOLS);
} else if (mode === 'render' || mode === 'originals') {
  const indices = selection || [0, 4, 6, 10, 12, 16];
  const args = [`${RUN}/${mode === 'render' ? 'cmp.png' : 'orig-extra.png'}`];
  for (const i of indices) {
    const row = rows[i], distance = Math.max(row.w, row.d, row.h) * 2.7, look = row.h * .43;
    args.push(`${row.name} 원본@${distance}@${look}=${VIEW}/orig-bld/${row.short}.glb`);
    if (mode === 'render') args.push(`${row.name} 개선@${distance}@${look}=${REFINED}/${basename(row.path)}`);
  }
  exec('ev.cjs', args, VIEW, { VIEWS: process.env.VIEWS || '[["앞",0.55]]' });
} else if (mode === 'verify') verify();
else throw Error(`Unknown mode ${mode}`);
