import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { ORIGINAL } from './_bundle-prp145-surfaces.mjs';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = path.resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = path.join(scratch, 'oc/runs/prp145');
const rows = fs.readFileSync(path.join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, library, name, w, d, h] = line.split('\t');
  return { id, short, library, name, w: +w, d: +d, h: +h };
});
function execute(file, args, cwd, env = {}) {
  const r = spawnSync(process.execPath, [file, ...args], { cwd, stdio: 'inherit', env: { ...process.env, ...env } });
  if (r.status !== 0) throw Error(`${file} exited ${r.status}`);
}
function parse(file) {
  const b = fs.readFileSync(file), len = b.readUInt32LE(12);
  return { b, g: JSON.parse(b.subarray(20, 20 + len)), bin: b.subarray(28 + len) };
}
function colors(g, bin, p) {
  const a = g.accessors[p.attributes.COLOR_0], v = g.bufferViews[a.bufferView], channels = a.type === 'VEC4' ? 4 : 3;
  return Array.from({ length: a.count }, (_, j) => Array.from({ length: 3 }, (_, k) => bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + j * (v.byteStride || channels * 4) + k * 4)));
}
function accessor(g, bin, index) {
  const a = g.accessors[index], v = g.bufferViews[a.bufferView], channels = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const width = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  return Array.from({ length: a.count }, (_, j) => Array.from({ length: channels }, (_, k) => bin[read]((v.byteOffset || 0) + (a.byteOffset || 0) + j * (v.byteStride || channels * width) + k * width)));
}
async function audit() {
  let sharedHashes;
  for (const row of rows) {
    const file = path.join(refined, path.basename(row.library)), { b, g, bin } = parse(file);
    const primitives = g.meshes.flatMap(m => m.primitives), counts = primitives.map(p => g.accessors[p.attributes.POSITION].count);
    const points = counts.reduce((a, n) => a + n, 0), textures = g.textures?.length || 0;
    const positions = primitives.flatMap(p => accessor(g, bin, p.attributes.POSITION));
    const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(p => p[k])));
    const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], want = [row.w, row.d, row.h];
    const src = parse(path.join(scratch, 'refine/orig-bld', row.short + '.glb'));
    const sourceColors = colors(src.g, src.bin, src.g.meshes[0].primitives[0]);
    if (!sourceColors.some(c => c.every((v, i) => Math.abs(v - ORIGINAL[row.short][i]) < 1e-7))) throw Error('Original body colour mismatch: ' + row.short);
    let inward = 0;
    for (const p of primitives) {
      const P = accessor(g, bin, p.attributes.POSITION), N = accessor(g, bin, p.attributes.NORMAL), U = accessor(g, bin, p.attributes.TEXCOORD_0), I = accessor(g, bin, p.indices).flat();
      if (P.length !== N.length || P.length !== U.length || P.flat().some(v => !Number.isFinite(v)) || U.flat().some(v => !Number.isFinite(v))) throw Error('Invalid geometry: ' + row.short);
      for (let i = 0; i < I.length; i += 3) {
        const ids = I.slice(i, i + 3);
        if (ids.some(i => i < 0 || i >= P.length)) throw Error('Invalid index: ' + row.short);
        const [a, b, c] = ids.map(j => P[j]), u = b.map((n, k) => n - a[k]), v = c.map((n, k) => n - a[k]);
        const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], area = Math.hypot(...cross);
        if (area < 1e-12) continue;
        const normal = [0, 1, 2].map(k => ids.reduce((s, j) => s + N[j][k], 0) / 3);
        if (cross.reduce((s, x, k) => s + x * normal[k], 0) / area < -0.1) inward++;
      }
    }
    if (inward) throw Error('Inward faces: ' + row.short + ' ' + inward);
    const hashes = [];
    for (const image of g.images || []) {
      const view = g.bufferViews[image.bufferView], data = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength), meta = await sharp(data).metadata();
      if (meta.width > 512 || meta.height > 512) throw Error('Oversize texture: ' + row.short);
      hashes.push(createHash('sha256').update(data).digest('hex'));
    }
    if (sharedHashes && JSON.stringify(hashes) !== JSON.stringify(sharedHashes)) throw Error('Textures were not shared across the bundle');
    sharedHashes = hashes;
    if (g.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error('Transparent material: ' + row.short);
    const ok = points <= 10000 && b.length <= 450000 && textures <= 6 && got.every((v, i) => Math.abs(v - want[i]) < 0.00002) && Math.abs(min[1]) < 0.000001 && Math.abs(max[0] + min[0]) < 0.00002 && Math.abs(max[2] + min[2]) < 0.00002;
    console.log(`${row.short}: ${(b.length / 1024).toFixed(1)} KB (${b.length} bytes), ${points} points, ${textures} textures; ${got.map(v => v.toFixed(4)).join(' x ')} (catalog ${want.join(' x ')}), floor ${min[1].toFixed(6)}; ${ok ? 'PASS' : 'FAIL'}`);
    if (!ok) throw Error('Budget or dimensions: ' + row.short);
  }
  console.log('All faces point outward; all 3 texture images are shared byte-for-byte across the six models and are <=512px.');
}
const action = process.argv[2] || 'audit';
if (action === 'build') for (const row of rows) execute('build.mjs', ['--asset', row.id], tools);
if (action === 'audit' || action === 'build') await audit();
if (action === 'render' || action === 'detail') {
  const args = [path.join(run, action === 'render' ? 'cmp.png' : 'detail.png')];
  const chosen = action === 'render' ? rows : rows.filter(r => r.short.endsWith('003-v1'));
  const distance = action === 'render' ? 8.5 : 6.3;
  for (const row of chosen) {
    args.push(`${row.name} 원본@${distance}@0.83=orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선@${distance}@0.83=${path.join(refined, path.basename(row.library))}`);
  }
  execute('ev.cjs', args, path.join(scratch, 'refine'));
  console.log(args[0]);
}
