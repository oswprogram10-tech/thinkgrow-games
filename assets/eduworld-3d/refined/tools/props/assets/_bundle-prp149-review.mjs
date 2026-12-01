import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { SOURCES, srgbToLinear } from './_bundle-prp149-source.mjs';
import { M } from './_bundle-prp149-surfaces.mjs';
import { PALETTE } from '../../style.mjs';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = path.resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = path.join(scratch, 'oc/runs/prp149');
const rows = fs.readFileSync(path.join(run, 'list.tsv'), 'utf8').trim().split('\n').map(l => {
  const [id, short, library, name, w, d, h] = l.split('\t');
  return { id, short, library, name, w: +w, d: +d, h: +h };
});
const action = process.argv[2] || 'audit';

if (action === 'build') {
  for (const row of rows) {
    const result = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: tools, stdio: 'inherit' });
    if (result.status !== 0) process.exit(result.status || 1);
  }
} else if (action === 'render') {
  const selected = process.argv[3] ? rows.filter(row => row.short === process.argv[3]) : rows;
  const distance = process.argv[4] || '8.1';
  const args = ['ev.cjs', path.join(run, 'cmp.png')];
  for (const row of selected) args.push(`${row.name} 원본@${distance}@0.73=orig-bld/${row.short}.glb`, `${row.name} 개선@${distance}@0.73=${path.join(refined, path.basename(row.library))}`);
  const result = spawnSync(process.execPath, args, { cwd: path.join(scratch, 'refine'), stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
  // The viewer emits original front/back, then refined front/back. Put each
  // original beside its corresponding refined view, in one final comparison.
  const image = fs.readFileSync(path.join(run, 'cmp.png')), layers = [];
  for (let pair = 0; pair < selected.length; pair++) for (let cell = 0; cell < 4; cell++) {
    const target = [0, 2, 1, 3][cell];
    const input = await sharp(image).extract({ left: cell % 2 * 480, top: (pair * 2 + Math.floor(cell / 2)) * 380, width: 480, height: 380 }).png().toBuffer();
    layers.push({ input, left: target % 2 * 480, top: (pair * 2 + Math.floor(target / 2)) * 380 });
  }
  const output = await sharp({ create: { width: 960, height: selected.length * 760, channels: 3, background: '#e6e5d9' } }).composite(layers).png().toBuffer();
  fs.writeFileSync(path.join(run, 'cmp.png'), output);
  console.log(path.join(run, 'cmp.png'));
} else if (action === 'audit') {
  let failed = false;
  const sharedImages = new Set();
  for (const row of rows) {
    const file = path.join(refined, path.basename(row.library)), b = fs.readFileSync(file), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n));
    const accessors = [...new Set(j.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))].map(i => j.accessors[i]);
    const points = accessors.reduce((n, a) => n + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k]))), max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
    const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], textureCount = j.textures?.length || 0;
    const exact = dimensions.every((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) < 1e-5) && Math.abs(min[1]) < 1e-6 && Math.abs(min[0] + max[0]) < 1e-6 && Math.abs(min[2] + max[2]) < 1e-6;
    const size = `${dimensions.map(v => v.toFixed(4)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(4)}`;
    const byteLimit = b.length <= 450000; // also passes the looser 450 KiB interpretation
    const binary = b.subarray(28 + n);
    let textureSizes = true;
    for (const image of j.images || []) {
      const view = j.bufferViews[image.bufferView], data = binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      sharedImages.add(createHash('sha256').update(data).digest('hex'));
      const metadata = await sharp(data).metadata();
      textureSizes &&= metadata.width <= 512 && metadata.height <= 512;
    }
    // Re-read this asset's original colours independently for final hue auditing.
    const original = fs.readFileSync(path.join(scratch, 'refine/orig-bld', row.short + '.glb'));
    const on = original.readUInt32LE(12), oj = JSON.parse(original.subarray(20, 20 + on)), ob = original.subarray(28 + on), palette = [];
    for (const mesh of oj.meshes) for (const p of mesh.primitives) {
      const a = oj.accessors[p.attributes.COLOR_0], view = oj.bufferViews[a.bufferView];
      if (a.componentType !== 5126) throw Error('Unexpected original colour encoding');
      for (let i = 0; i < a.count; i++) palette.push([0, 1, 2].map(k => ob.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || (a.type === 'VEC4' ? 16 : 12)) + k * 4)));
    }
    const source = SOURCES[row.short], neutral = PALETTE.white.map(v => srgbToLinear(v / 255));
    const mapping = { paint: M.body, tyre: M.tyre, chassis: M.chassis, steel: M.steel, ivory: M.ivory, glass: M.glass, handle: M.handle, tail: M.tail, head: M.head, trim: M.trim };
    let originalColours = true;
    for (const [key, index] of Object.entries(mapping)) {
      const target = source[key], material = j.materials[index].pbrMetallicRoughness;
      originalColours &&= palette.some(c => c.every((v, k) => Math.abs(v - target[k]) < 1e-6));
      const base = material.baseColorFactor.slice(0, 3).map((v, k) => v * (material.baseColorTexture ? neutral[k] : 1));
      originalColours &&= base.every((v, k) => Math.abs(v - target[k]) < 1e-6);
    }
    const validFactors = j.materials.every(m => m.pbrMetallicRoughness.baseColorFactor.every(v => v >= 0 && v <= 1));
    const checks = { points: points <= 10000, bytes: byteLimit, textures: textureCount <= 6, exact, originalColours, textureSizes, validFactors };
    failed ||= Object.values(checks).some(v => !v);
    console.log(JSON.stringify({ short: row.short, KB: +(b.length / 1024).toFixed(1), bytes: b.length, points, textures: textureCount, size, checks }));
  }
  console.log(JSON.stringify({ bundle: 'prp149', uniqueSharedTextureImages: sharedImages.size, models: rows.length }));
  if (failed) process.exit(1);
} else throw Error('Expected build, render, or audit');
