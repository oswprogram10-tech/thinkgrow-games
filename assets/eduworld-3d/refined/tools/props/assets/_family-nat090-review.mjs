// Family-local sequential build, comparison and strict GLB budget checks.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = path.resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat090`;
const rows = fs.readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, file, name, w, d, h] = line.split('\t');
  return { id, short, file: path.basename(file), name, w: +w, d: +d, h: +h };
});
const [mode, selection] = process.argv.slice(2);
const selected = selection ? selection.split(',').map(Number).map(i => rows[i]) : rows;
function execute(args, cwd, env = process.env) {
  const result = spawnSync(process.execPath, args, { cwd, stdio: 'inherit', env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
if (mode === 'build') {
  for (const row of selected) execute(['build.mjs', '--asset', row.id], tools);
} else if (mode === 'render' || mode === 'backs') {
  const args = ['ev.cjs', `${run}/cmp.png`];
  for (const row of selection ? selected : [rows[0], rows[4], rows[8], rows[10], rows[14]]) {
    const dist = Math.max(row.h * 2.55, row.w * 2.35, row.d * 2.35).toFixed(3), ly = (row.h * .52).toFixed(3);
    args.push(`${row.name} 원본@${dist}@${ly}=${scratch}/refine/orig-bld/${row.short}.glb`, `${row.name} 개선@${dist}@${ly}=${refined}/${row.file}`);
  }
  execute(args, `${scratch}/refine`, { ...process.env, VIEWS: JSON.stringify([[mode === 'backs' ? '뒤' : '앞', mode === 'backs' ? Math.PI + .70 : .55]]) });
} else if (mode === 'check') {
  const results = [], imageHashes = new Set();
  for (const row of selected) {
    const buf = fs.readFileSync(`${refined}/${row.file}`), jsonLength = buf.readUInt32LE(12);
    const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLength));
    const binary = buf.subarray(28 + jsonLength), positions = gltf.meshes.flatMap(m => m.primitives.map(p => gltf.accessors[p.attributes.POSITION]));
    const points = positions.reduce((n, a) => n + a.count, 0), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const accessor of positions) {
      const view = gltf.bufferViews[accessor.bufferView], start = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0), stride = view.byteStride ?? 12;
      for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
        const v = binary.readFloatLE(start + i * stride + k * 4);
        if (!Number.isFinite(v)) throw new Error(`Non-finite position: ${row.short}`);
        min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v);
      }
    }
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const error = Math.max(...size.map((v, k) => Math.abs(v - [row.w, row.d, row.h][k])), Math.abs(min[1]), Math.abs(min[0] + max[0]), Math.abs(min[2] + max[2]));
    const wrapper = fs.readFileSync(`${tools}/props/assets/${row.short}.mjs`, 'utf8');
    if (wrapper !== "export { default } from './_family-nat090.mjs';\n") throw new Error(`Wrong wrapper: ${row.short}`);
    if (points > 6000 || buf.length > 300000 || error > 0.00001) throw new Error(`Budget or bounds: ${row.short}`);
    if (gltf.textures.length > 4 || gltf.materials.some(m => (m.alphaMode && m.alphaMode !== 'OPAQUE') || m.pbrMetallicRoughness.baseColorFactor[3] !== 1 || m.pbrMetallicRoughness.roughnessFactor !== 1)) throw new Error(`Materials: ${row.short}`);
    if (gltf.materials.some(m => m.pbrMetallicRoughness.baseColorFactor.some(v => !Number.isFinite(v) || v < 0 || v > 1))) throw new Error(`Invalid base colour factor: ${row.short}`);
    for (const image of gltf.images) {
      const v = gltf.bufferViews[image.bufferView];
      const imageData = binary.subarray(v.byteOffset, v.byteOffset + v.byteLength), metadata = await sharp(imageData).metadata();
      if (![128, 256].includes(metadata.width) || ![128, 256].includes(metadata.height) || metadata.hasAlpha) throw new Error(`Texture size or alpha: ${row.short}`);
      imageHashes.add(crypto.createHash('sha256').update(imageData).digest('hex'));
    }
    const manifest = JSON.parse(fs.readFileSync(`${refined}/manifest/asset-${row.short}.json`, 'utf8'));
    if (manifest[row.id]?.file !== row.file) throw new Error(`Manifest: ${row.short}`);
    results.push({ short: row.short, KB: +(buf.length / 1024).toFixed(2), points, size: size.map(v => +v.toFixed(4)), maxError: +error.toFixed(9), textures: gltf.textures.length });
  }
  console.log(JSON.stringify({ models: results, range: { KB: [Math.min(...results.map(r => r.KB)), Math.max(...results.map(r => r.KB))], points: [Math.min(...results.map(r => r.points)), Math.max(...results.map(r => r.points))] }, sharedTextureImages: imageHashes.size }, null, 2));
} else {
  throw new Error('Use build [indices], render [indices], backs [indices], or check.');
}
