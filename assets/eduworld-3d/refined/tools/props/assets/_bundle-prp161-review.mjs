import { spawnSync } from 'node:child_process';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { catalogRows, readGlb, values, source, RUN, ORIGINALS } from './_bundle-prp161-source.mjs';

const TOOLS = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const REFINED = resolve(TOOLS, '..');
const VIEW = resolve(ORIGINALS, '..');
const rows = catalogRows();
const action = process.argv[2] || 'audit';
if (action === 'build') {
  for (const row of rows) {
    const run = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS, stdio: 'inherit' });
    if (run.status) process.exit(run.status || 1);
  }
} else if (action === 'render' || action === 'close' || action === 'back') {
  const close = action !== 'render';
  const pairs = rows.flatMap(row => {
    const label = row.name, dist = close && row.short.includes('pallet-truck') ? '3.2@0.56' : '7.3@1.46';
    return [`${label} 원본@${dist}=${ORIGINALS}/${row.short}.glb`, `${label} 개선@${dist}=${REFINED}/${basename(row.path)}`];
  });
  const out = `${RUN}/cmp.png`;
  const views = close ? action === 'back' ? [['뒤', Math.PI + 0.7]] : [['앞', 0.55]] : [['앞', 0.55], ['뒤', Math.PI + 0.7]];
  const run = spawnSync(process.execPath, ['ev.cjs', out, ...pairs], { cwd: VIEW, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify(views) } });
  if (run.status) process.exit(run.status || 1);
  if (!close) {
    // The viewer emits front/back for each file. Pair the matching views
    // horizontally so every final row is original (left), refined (right).
    const input = readFileSync(out), metadata = await sharp(input).metadata();
    const width = metadata.width / 2, height = metadata.height / (rows.length * 2), layers = [];
    for (let model = 0; model < rows.length; model++) for (let view = 0; view < 2; view++) for (let refined = 0; refined < 2; refined++) {
      const tile = await sharp(input).extract({ left: view * width, top: (model * 2 + refined) * height, width, height }).toBuffer();
      layers.push({ input: tile, left: refined * width, top: (model * 2 + view) * height });
    }
    writeFileSync(out, await sharp({ create: { width: metadata.width, height: metadata.height, channels: 3, background: '#e6e5d9' } }).composite(layers).png().toBuffer());
  }
} else {
  let failures = 0;
  for (const row of rows) {
    const model = readGlb(`${REFINED}/${basename(row.path)}`), { json, bytes } = model;
    const accessors = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
    const points = accessors.reduce((n, a) => n + a.count, 0), textures = json.textures?.length || 0;
    const positions = json.meshes.flatMap(m => m.primitives.flatMap(p => values(model, p.attributes.POSITION)));
    const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...positions.map(p => p[k])));
    const size = max.map((v, k) => v - min[k]), target = [row.w, row.h, row.d];
    const exact = size.every((n, k) => Math.abs(n - target[k]) < 0.000002) && Math.abs(min[1]) < 0.000001 && [0, 2].every(k => Math.abs(max[k] + min[k]) < 0.000001);
    const original = source(row);
    const hashes = (json.images || []).map(image => { const v = json.bufferViews[image.bufferView]; return createHash('sha256').update(model.binary.subarray(v.byteOffset, v.byteOffset + v.byteLength)).digest('hex').slice(0, 12); });
    const imageSizes = await Promise.all((json.images || []).map(async image => { const v = json.bufferViews[image.bufferView], m = await sharp(model.binary.subarray(v.byteOffset, v.byteOffset + v.byteLength)).metadata(); return [m.width, m.height]; }));
    const opaque = json.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
    const valid = points <= 6000 && bytes.length <= 300000 && textures <= 6 && exact && opaque && positions.every(p => p.every(Number.isFinite)) && imageSizes.every(s => s.every(n => n <= 512));
    if (!valid) failures++;
    console.log(JSON.stringify({ short: row.short, KB: +(bytes.length / 1024).toFixed(2), bytes: bytes.length, points, textures, size: `${size[0].toFixed(4)} x ${size[2].toFixed(4)} x ${size[1].toFixed(4)}`, catalog: `${row.w} x ${row.d} x ${row.h}`, floor: min[1], centered: [max[0] + min[0], max[2] + min[2]], originalBody: original.palette.body, refinedBodyFactor: json.materials[0].pbrMetallicRoughness.baseColorFactor, textureHashes: hashes, imageSizes, opaque, PASS: valid }));
  }
  if (failures) process.exit(1);
}
