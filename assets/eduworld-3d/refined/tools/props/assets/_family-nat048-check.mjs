// Build/review only this family. All builds and renders run sequentially.
import { readFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const tools = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const root = resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat048`;
const viewer = `${scratch}/refine`;
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function glb(file) {
  const b = readFileSync(file);
  if (b.readUInt32LE(0) !== 0x46546c67) throw new Error(`Not GLB: ${file}`);
  const length = b.readUInt32LE(12);
  return { b, j: JSON.parse(b.subarray(20, 20 + length).toString()), bin: 28 + length };
}
function exec(args, cwd, env = process.env) {
  const r = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`Command failed: ${args.join(' ')}`);
}
const mode = process.argv[2] || 'audit';
if (mode === 'geometry') {
  const { reset, allParts } = await import('../../kit.mjs');
  const { default: make } = await import('./_family-nat048.mjs');
  for (const row of rows) {
    reset(); await make(row);
    console.log(row.name, allParts().reduce((sum, p) => sum + p.positions.length / 3, 0), 'points');
  }
} else if (mode === 'originals') {
  for (const row of rows.filter((_, i) => i % 2 === 0)) {
    const { j } = glb(`${viewer}/orig-bld/${row.short}.glb`);
    console.log(row.name, JSON.stringify(j.materials?.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor, alpha: m.alphaMode }))));
  }
} else if (mode === 'build') {
  const wanted = process.argv.slice(3);
  for (const row of rows.filter(row => !wanted.length || wanted.some(s => row.short.includes(s)))) exec(['build.mjs', '--asset', row.id], tools);
} else if (mode === 'render-originals') {
  const selected = rows.filter((_, i) => i % 2 === 0).slice(6);
  exec(['ev.cjs', `${run}/cmp.png`, ...selected.map(row => `${row.name} 원본@${Math.max(row.w, row.h) * 2.75}@${row.h * .48}=${viewer}/orig-bld/${row.short}.glb`)], viewer, { ...process.env, VIEWS: JSON.stringify([['앞', .55]]) });
} else if (mode === 'render') {
  const secondSet = process.argv[3] === 'second';
  const indices = secondSet ? [2, 4, 10, 14, 16, 20] : [0, 6, 8, 12, 18, 22];
  const args = indices.flatMap(i => {
    const row = rows[i + (process.argv[4] === 'spread' ? 1 : 0)];
    const camera = `@${Math.max(row.w, row.h) * 2.6}@${row.h * .47}`;
    return [`${row.name} 원본${camera}=${viewer}/orig-bld/${row.short}.glb`, `${row.name} 개선${camera}=${root}/${basename(row.path)}`];
  });
  exec(['ev.cjs', `${run}/cmp.png`, ...args], viewer, { ...process.env, VIEWS: JSON.stringify([['앞', .55]]) });
  const { data, info } = await sharp(`${run}/cmp.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let rowIndex = 0; rowIndex < indices.length; rowIndex++) {
    const samples = [0, 1].map(column => {
      let saturation = 0, pixels = 0;
      for (let y = rowIndex * 376; y < rowIndex * 376 + 360 && y < info.height; y++) for (let x = column * 480; x < column * 480 + 480; x++) {
        const offset = (y * info.width + x) * info.channels;
        const [r, g, b] = data.subarray(offset, offset + 3);
        if (g > r + 7 && g > b + 9) { saturation += (g - Math.min(r, b)) / g; pixels++; }
      }
      return { greenPixels: pixels, saturation: +(saturation / pixels).toFixed(3) };
    });
    const name = rows[indices[rowIndex]].name.split(' · ')[0];
    if (samples[1].saturation < samples[0].saturation) throw new Error(`Foliage is greyer: ${name}`);
    console.log(JSON.stringify({ name, original: samples[0], refined: samples[1], richerGreen: true }));
  }
} else if (mode === 'audit') {
  const reports = [];
  let familyTextureHashes;
  for (const row of rows) {
    const file = `${root}/${basename(row.path)}`;
    const { b, j, bin } = glb(file);
    const primitives = j.meshes.flatMap(m => m.primitives);
    const points = primitives.reduce((n, p) => n + j.accessors[p.attributes.POSITION].count, 0);
    const min = [Infinity, Infinity, Infinity], max = min.map(() => -Infinity);
    for (const p of primitives) {
      const a = j.accessors[p.attributes.POSITION];
      const v = j.bufferViews[a.bufferView];
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const value = b.readFloatLE(bin + (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12) + k * 4);
        if (!Number.isFinite(value)) throw new Error('Nonfinite position');
        min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      }
      const normals = j.accessors[p.attributes.NORMAL];
      if (normals.count !== a.count) throw new Error('Mismatched normals');
    }
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const error = Math.max(...size.map((v, i) => Math.abs(v - [row.w, row.d, row.h][i])), Math.abs(min[1]), Math.abs(min[0] + max[0]), Math.abs(min[2] + max[2]));
    const imageSizes = [];
    const imageHashes = [];
    for (const image of j.images || []) {
      const view = j.bufferViews[image.bufferView];
      const meta = await sharp(b.subarray(bin + view.byteOffset, bin + view.byteOffset + view.byteLength)).metadata();
      imageHashes.push(createHash('sha256').update(b.subarray(bin + view.byteOffset, bin + view.byteOffset + view.byteLength)).digest('hex'));
      imageSizes.push(`${meta.width}x${meta.height}`);
      if (meta.width < 128 || meta.width > 256 || meta.height < 128 || meta.height > 256 || meta.hasAlpha) throw new Error('Texture budget/opacity');
    }
    if (!familyTextureHashes) familyTextureHashes = JSON.stringify(imageHashes);
    if (familyTextureHashes !== JSON.stringify(imageHashes)) throw new Error('Family textures are not shared');
    if (points > 4000 || b.length > 200 * 1024 || (j.images?.length || 0) > 4 || error > 1e-5 || j.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw new Error(`Budget/dimension failure: ${row.short} ${points} points ${b.length} bytes error ${error}`);
    if (readFileSync(`${tools}/props/assets/${row.short}.mjs`, 'utf8') !== "export { default } from './_family-nat048.mjs';\n") throw new Error('Entry mismatch');
    const manifest = JSON.parse(readFileSync(`${root}/manifest/asset-${row.short}.json`, 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw new Error('Manifest mismatch');
    const report = { name: row.name, KB: +(statSync(file).size / 1024).toFixed(1), points, size: size.map(n => +n.toFixed(4)), textures: imageSizes };
    reports.push(report); console.log(JSON.stringify(report));
  }
  console.log(JSON.stringify({ models: reports.length, KB: [Math.min(...reports.map(r => r.KB)), Math.max(...reports.map(r => r.KB))], points: [Math.min(...reports.map(r => r.points)), Math.max(...reports.map(r => r.points))], exactCenteredGrounded: true, sharedOpaqueTextures: true }));
} else throw new Error(`Unknown mode: ${mode}`);
