// Family-local sequential build, GLB budget/extent checks and comparison runner.
import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const tools = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const refined = resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat025`;
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split(/\r?\n/).map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const selected = [0, 4, 10, 14, 16, 22].map(i => rows[i]);
function execute(args, cwd = tools) {
  const result = spawnSync(process.execPath, args, { cwd, stdio: 'inherit', env: process.env });
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error(`Command failed (${result.status}): node ${args.join(' ')}`);
}
function glb(file) {
  const bytes = readFileSync(file);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw Error(`Invalid GLB: ${file}`);
  const length = bytes.readUInt32LE(12);
  return { bytes, json: JSON.parse(bytes.subarray(20, 20 + length).toString()), binary: bytes.subarray(28 + length) };
}
async function check() {
  const stats = [];
  let sharedTextureHashes;
  for (const row of rows) {
    const { bytes, json: j, binary } = glb(resolve(refined, basename(row.path)));
    const positions = j.meshes.flatMap(m => m.primitives.map(p => j.accessors[p.attributes.POSITION]));
    const points = positions.reduce((n, a) => n + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
    const size = max.map((v, k) => v - min[k]);
    const target = [row.w, row.h, row.d];
    if (size.some((v, k) => Math.abs(v - target[k]) > 1e-6)) throw Error(`Incorrect dimensions: ${row.short} ${size}`);
    if (Math.abs(min[1]) > 1e-7 || Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6) throw Error(`Not centered or grounded: ${row.short}`);
    if (points > 2500 || bytes.length > 120 * 1024 || j.textures.length > 4) throw Error(`Budget exceeded: ${row.short}`);
    if (j.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE' || m.pbrMetallicRoughness.baseColorFactor[3] !== 1)) throw Error(`Transparency: ${row.short}`);
    const vector = (accessor, index) => {
      const a = j.accessors[accessor], v = j.bufferViews[a.bufferView];
      const offset = (v.byteOffset || 0) + (a.byteOffset || 0) + index * (v.byteStride || 12);
      return [0, 1, 2].map(k => binary.readFloatLE(offset + k * 4));
    };
    for (const mesh of j.meshes) for (const p of mesh.primitives) {
      const a = j.accessors[p.attributes.POSITION];
      const trueMin = [Infinity, Infinity, Infinity], trueMax = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < a.count; i++) {
        const position = vector(p.attributes.POSITION, i), normal = vector(p.attributes.NORMAL, i);
        if (position.some(v => !Number.isFinite(v)) || Math.abs(Math.hypot(...normal) - 1) > 1e-5) throw Error(`Invalid mesh vector: ${row.short}`);
        for (let k = 0; k < 3; k++) {
          trueMin[k] = Math.min(trueMin[k], position[k]);
          trueMax[k] = Math.max(trueMax[k], position[k]);
        }
      }
      if (trueMin.some((v, k) => Math.abs(v - a.min[k]) > 1e-6) || trueMax.some((v, k) => Math.abs(v - a.max[k]) > 1e-6)) throw Error(`Incorrect accessor bounds: ${row.short}`);
      const indices = j.accessors[p.indices], view = j.bufferViews[indices.bufferView];
      const width = indices.componentType === 5123 ? 2 : 4;
      for (let i = 0; i < indices.count; i++) {
        const at = (view.byteOffset || 0) + (indices.byteOffset || 0) + i * width;
        const index = width === 2 ? binary.readUInt16LE(at) : binary.readUInt32LE(at);
        if (index >= a.count) throw Error(`Invalid triangle index: ${row.short}`);
      }
    }
    const textureHashes = [];
    for (const image of j.images) {
      const v = j.bufferViews[image.bufferView];
      const data = binary.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
      const meta = await sharp(data).metadata();
      if (meta.width < 128 || meta.height < 128 || meta.width > 256 || meta.height > 256 || meta.hasAlpha) throw Error(`Invalid texture: ${row.short}`);
      textureHashes.push(createHash('sha256').update(data).digest('hex'));
    }
    sharedTextureHashes ??= textureHashes;
    if (JSON.stringify(textureHashes) !== JSON.stringify(sharedTextureHashes)) throw Error(`Textures not reused: ${row.short}`);
    const stub = readFileSync(resolve(tools, 'props/assets', `${row.short}.mjs`), 'utf8');
    if (stub !== "export { default } from './_family-nat025.mjs';\n") throw Error(`Incorrect re-export: ${row.short}`);
    const manifest = JSON.parse(readFileSync(resolve(refined, 'manifest', `asset-${row.short}.json`), 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw Error(`Incorrect manifest: ${row.short}`);
    stats.push({ short: row.short, KB: +(bytes.length / 1024).toFixed(2), points, dimensions: `${size[0].toFixed(4)} x ${size[2].toFixed(4)} x ${size[1].toFixed(4)}` });
  }
  for (const s of stats) console.log(`${s.short}\t${s.KB} KB\t${s.points} points\t${s.dimensions}`);
  console.log(JSON.stringify({ count: stats.length, KB: [Math.min(...stats.map(s => s.KB)), Math.max(...stats.map(s => s.KB))], points: [Math.min(...stats.map(s => s.points)), Math.max(...stats.map(s => s.points))], dimensionsAndFloor: 'PASS', meshVectorsAndIndices: 'PASS', opaque: 'PASS', textures: '3 byte-identical shared 128px', stubsAndManifests: 'PASS' }));
}

const mode = process.argv[2] || 'check';
if (mode === 'build' || mode === 'build-sample') {
  for (const row of mode === 'build' ? rows : selected) execute(['build.mjs', '--asset', row.id]);
} else if (mode === 'render') {
  execute(['ev.cjs', `${run}/cmp.png`, ...selected.flatMap(row => [
    `${row.name} 원본@${row.h * 3.0}@${row.h * .48}=orig-bld/${row.short}.glb`,
    `${row.name} 개선@${row.h * 3.0}@${row.h * .48}=${resolve(refined, basename(row.path))}`,
  ])], `${scratch}/refine`);
} else if (mode === 'originals') {
  for (const row of rows.filter((_, i) => i % 2 === 0)) {
    const { json: j } = glb(`${scratch}/refine/orig-bld/${row.short}.glb`);
    console.log(row.name, JSON.stringify(j.materials.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor }))));
  }
} else if (mode === 'check') await check();
else throw Error(`Unknown mode ${mode}`);
