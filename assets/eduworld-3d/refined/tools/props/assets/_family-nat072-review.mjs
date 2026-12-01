// Local-only build, comparison and binary budget checks for this family's fifteen assets.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const HERE = dirname(fileURLToPath(import.meta.url));
const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = join(SCRATCH, 'oc/runs/nat072');
const rows = readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

const mode = process.argv[2] || 'check';
if (mode === 'build') {
  for (const row of rows) execFileSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS, stdio: 'inherit' });
} else if (mode === 'render') {
  const args = [join(RUN, 'cmp.png')];
  for (const i of [0, 4, 8, 9, 13, 2]) {
    const row = rows[i], view = `@${Math.max(row.w, row.d, row.h) * 1.95}@${row.h * .52}`;
    args.push(`${row.name} 원본${view}=${join(SCRATCH, 'refine/orig-bld', row.short + '.glb')}`);
    args.push(`${row.name} 개선${view}=${join(REFINED, basename(row.path))}`);
  }
  execFileSync(process.execPath, ['ev.cjs', ...args], {
    cwd: join(SCRATCH, 'refine'), stdio: 'inherit',
    env: { ...process.env, VIEWS: process.env.VIEWS || '[["앞",0.55]]' },
  });
} else if (mode === 'check') {
  const results = [], imageHashes = new Set();
  let sharedHashes;
  for (const row of rows) {
    const b = readFileSync(join(REFINED, basename(row.path))), size = b.readUInt32LE(12);
    const j = JSON.parse(b.subarray(20, 20 + size)), bin = b.subarray(28 + size);
    if (b.readUInt32LE(8) !== b.length) throw Error('Bad GLB length: ' + row.short);
    const primitives = j.meshes.flatMap(m => m.primitives), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    let points = 0, triangles = 0;
    for (const p of primitives) {
      const a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView], stride = v.byteStride || 12;
      points += a.count;
      triangles += j.accessors[p.indices].count / 3;
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const n = bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + i * stride + k * 4);
        if (!Number.isFinite(n)) throw Error('Nonfinite vertex: ' + row.short);
        min[k] = Math.min(min[k], n); max[k] = Math.max(max[k], n);
      }
      if (j.accessors[p.attributes.NORMAL].count !== a.count || j.accessors[p.attributes.COLOR_0].count !== a.count) throw Error('Missing normals or baked shade');
      const index = j.accessors[p.indices], view = j.bufferViews[index.bufferView];
      for (let i = 0; i < index.count; i++) {
        if (bin.readUInt16LE((view.byteOffset || 0) + (index.byteOffset || 0) + i * 2) >= a.count) throw Error('Index out of bounds');
      }
    }
    const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const target = [row.w, row.d, row.h], dimensionError = Math.max(...got.map((v, i) => Math.abs(v - target[i])));
    const centerError = Math.max(Math.abs(min[0] + max[0]), Math.abs(min[2] + max[2]), Math.abs(min[1]));
    if (dimensionError > .000002 || centerError > .000002) throw Error('Dimension or floor error: ' + row.short);
    if (points > 4000 || b.length > 200000 || j.textures.length > 4) throw Error('Budget exceeded: ' + row.short);
    if (j.materials.some(m => (m.alphaMode || 'OPAQUE') !== 'OPAQUE' || m.pbrMetallicRoughness.baseColorFactor[3] !== 1 || m.pbrMetallicRoughness.roughnessFactor !== 1)) throw Error('Nonopaque or nonmatte material');
    const hashes = [];
    for (const image of j.images) {
      const v = j.bufferViews[image.bufferView], imageBytes = bin.subarray(v.byteOffset, v.byteOffset + v.byteLength);
      const meta = await sharp(imageBytes).metadata();
      if (meta.width < 128 || meta.width > 256 || meta.height < 128 || meta.height > 256 || meta.hasAlpha) throw Error('Invalid texture');
      const hash = createHash('sha256').update(imageBytes).digest('hex');
      imageHashes.add(hash); hashes.push(hash);
    }
    if (sharedHashes && hashes.join() !== sharedHashes) throw Error('Texture reuse mismatch');
    sharedHashes = hashes.join();
    const entrypoint = readFileSync(join(HERE, row.short + '.mjs'), 'utf8');
    if (entrypoint !== "export { default } from './_family-nat072.mjs';\n") throw Error('Invalid entrypoint');
    const manifest = JSON.parse(readFileSync(join(REFINED, 'manifest', 'asset-' + row.short + '.json')));
    if (manifest[row.id]?.file !== basename(row.path)) throw Error('Manifest mismatch');
    const item = { short: row.short, points, triangles, bytes: b.length, KB: +(b.length / 1024).toFixed(1), size: got.map(v => +v.toFixed(4)), dimensionError };
    results.push(item); console.log(JSON.stringify(item));
  }
  console.log(JSON.stringify({ models: results.length, points: [Math.min(...results.map(r => r.points)), Math.max(...results.map(r => r.points))], KB: [Math.min(...results.map(r => r.KB)), Math.max(...results.map(r => r.KB))], uniqueSharedTextures: imageHashes.size, maxDimensionError: Math.max(...results.map(r => r.dimensionError)), allChecksPassed: true }));
} else throw Error('Use build, render, or check');
