import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = join(root, 'oc/runs/prp037');
const output = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function render(views) {
  const args = [join(root, 'refine/ev.cjs'), join(run, 'cmp.png')];
  for (const row of rows) {
    args.push(`${row.name} 원본@3.4@0.81=${join(root, 'refine/orig-bld', row.short + '.glb')}`);
    args.push(`${row.name} 개선@3.4@0.81=${join(output, basename(row.path))}`);
  }
  const result = spawnSync(process.execPath, args, { cwd: join(root, 'refine'), env: { ...process.env, VIEWS: JSON.stringify(views) }, stdio: 'inherit' });
  if (result.status !== 0) throw new Error('Comparison render failed: ' + result.status);
}

if (process.argv.includes('--render-all')) {
  render([['앞', 0.55]]);
  const front = readFileSync(join(run, 'cmp.png'));
  render([['뒤', Math.PI + 0.7]]);
  const back = readFileSync(join(run, 'cmp.png'));
  const metadata = await sharp(front).metadata();
  await sharp({ create: { width: metadata.width * 2, height: metadata.height, channels: 3, background: '#e6e5d9' } })
    .composite([{ input: front, left: 0, top: 0 }, { input: back, left: metadata.width, top: 0 }])
    .png().toFile(join(run, 'cmp.png'));
  console.log('Final comparison: original / refined fronts, original / refined backs, all six models.');
  process.exit(0);
}

if (process.argv.includes('--render') || process.argv.includes('--back')) {
  render(process.argv.includes('--back') ? [['뒤', Math.PI + 0.7]] : [['앞', 0.55]]);
  process.exit(0);
}

function glbJson(file) {
  const buffer = readFileSync(file);
  if (buffer.readUInt32LE(0) !== 0x46546c67) throw new Error('Invalid GLB: ' + file);
  return { buffer, json: JSON.parse(buffer.subarray(20, 20 + buffer.readUInt32LE(12)).toString('utf8')) };
}

let failed = false;
const hashes = new Map();
for (const row of rows) {
  const { buffer, json } = glbJson(join(output, basename(row.path)));
  const primitives = json.meshes.flatMap((mesh) => mesh.primitives);
  const positions = primitives.map((p) => json.accessors[p.attributes.POSITION]);
  const points = positions.reduce((sum, a) => sum + a.count, 0);
  const binStart = 20 + buffer.readUInt32LE(12) + 8;
  const min = [0, 1, 2].map((axis) => Math.min(...positions.map((a) => a.min[axis])));
  const max = [0, 1, 2].map((axis) => Math.max(...positions.map((a) => a.max[axis])));
  const vertexMin = [Infinity, Infinity, Infinity], vertexMax = [-Infinity, -Infinity, -Infinity];
  for (const accessor of positions) {
    if (accessor.componentType !== 5126 || accessor.type !== 'VEC3') throw new Error('Unexpected position encoding');
    const view = json.bufferViews[accessor.bufferView];
    const start = binStart + (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
    for (let i = 0; i < accessor.count; i++) for (let axis = 0; axis < 3; axis++) {
      const value = buffer.readFloatLE(start + i * (view.byteStride ?? 12) + axis * 4);
      if (!Number.isFinite(value)) throw new Error('Non-finite exported vertex: ' + row.short);
      vertexMin[axis] = Math.min(vertexMin[axis], value);
      vertexMax[axis] = Math.max(vertexMax[axis], value);
    }
  }
  const exportedVerticesMatch = min.every((n, i) => Math.abs(n - vertexMin[i]) < 1e-6 && Math.abs(max[i] - vertexMax[i]) < 1e-6);
  if (!exportedVerticesMatch) throw new Error('Exported vertex bounds differ from GLB metadata: ' + row.short);
  const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const target = [row.w, row.d, row.h];
  const centered = Math.abs(min[0] + max[0]) < 1e-6 && Math.abs(min[2] + max[2]) < 1e-6;
  const exact = dimensions.every((n, i) => Math.abs(n - target[i]) < 1e-6) && Math.abs(min[1]) < 1e-6;
  const textures = json.textures?.length ?? 0;
  const ok = exact && centered && points <= 6000 && buffer.length <= 300000 && textures <= 6;
  failed ||= !ok;
  const manifest = JSON.parse(readFileSync(join(output, 'manifest', `asset-${row.short}.json`), 'utf8'));
  if (!manifest[row.id] || manifest[row.id].file !== basename(row.path)) throw new Error('Wrong manifest: ' + row.short);
  const imageBuffers = json.images.map((image) => {
    const view = json.bufferViews[image.bufferView];
    return buffer.subarray(binStart + (view.byteOffset ?? 0), binStart + (view.byteOffset ?? 0) + view.byteLength);
  });
  const imageHashes = imageBuffers.map((image) => createHash('sha256').update(image).digest('hex'));
  const textureSizes = [];
  for (const image of imageBuffers) {
    const metadata = await sharp(image).metadata();
    if (metadata.width > 512 || metadata.height > 512) throw new Error('Oversize texture: ' + row.short);
    textureSizes.push([metadata.width, metadata.height]);
  }
  imageHashes.forEach((hash, i) => {
    if (hashes.has(i) && hashes.get(i) !== hash) throw new Error('Texture payload is not shared: ' + i);
    hashes.set(i, hash);
  });
  console.log(JSON.stringify({ short: row.short, bytes: buffer.length, KB: +(buffer.length / 1024).toFixed(2), points, textures, textureSizes, size: dimensions, min, max, centered, exact, exportedVerticesMatch, result: ok ? 'PASS' : 'FAIL' }));
}
console.log(`Shared texture payloads: ${hashes.size}; catalog bounds, floor, centering, manifests and strict budgets ${failed ? 'FAILED' : 'PASS'}.`);
process.exitCode = failed ? 1 : 0;
