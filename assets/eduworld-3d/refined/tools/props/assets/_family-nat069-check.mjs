// Family-local build/render/audit driver. Runs one build or render at a time, offline.
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { reset, allParts } from '../../kit.mjs';
import make from './_family-nat069.mjs';

const tools = fileURLToPath(new URL('../..', import.meta.url));
const refined = resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat069`, viewer = `${scratch}/refine`;
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function execute(args, cwd, env = process.env) {
  const p = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (p.error) throw p.error;
  if (p.status !== 0) throw Error(`${args[0]} exited ${p.status}`);
}
function parse(file) {
  const data = readFileSync(file), length = data.readUInt32LE(12);
  if (data.readUInt32LE(0) !== 0x46546c67 || data.readUInt32LE(8) !== data.length) throw Error('Invalid GLB');
  return { data, gltf: JSON.parse(data.subarray(20, 20 + length).toString().trim()), bin: data.subarray(28 + length) };
}

const mode = process.argv[2] || 'check';
if (mode === 'preview') {
  for (const row of rows) {
    reset(); await make(row);
    console.log(`${row.short}: ${allParts().reduce((s, p) => s + p.positions.length / 3, 0)} points, ${allParts().length} parts`);
  }
} else if (mode === 'build') {
  for (const row of rows) execute(['build.mjs', '--asset', row.id], tools);
} else if (mode === 'compare') {
  const args = ['ev.cjs', `${run}/cmp.png`];
  for (const index of [0, 4, 8, 9, 13, 14]) {
    const row = rows[index], camera = Math.max(row.w, row.d, row.h) * 2.31, label = row.name;
    args.push(`${label} 원본@${camera}@${row.h * .51}=${viewer}/orig-bld/${row.short}.glb`);
    args.push(`${label} 개선@${camera}@${row.h * .51}=${refined}/${basename(row.path)}`);
  }
  execute(args, viewer, { ...process.env, VIEWS: JSON.stringify([['앞', .55]]) });
  console.log(`Comparison: ${run}/cmp.png`);
} else if (mode === 'check') {
  const results = [], textureHashes = new Map();
  for (const row of rows) {
    const source = readFileSync(resolve(tools, 'props/assets', `${row.short}.mjs`), 'utf8');
    if (source !== "export { default } from './_family-nat069.mjs';\n") throw Error(`Unexpected re-export ${row.short}`);
    const { data, gltf: g, bin } = parse(resolve(refined, basename(row.path)));
    const primitives = g.meshes.flatMap(m => m.primitives);
    const points = primitives.reduce((sum, p) => sum + g.accessors[p.attributes.POSITION].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    let triangles = 0;
    for (const p of primitives) {
      const a = g.accessors[p.attributes.POSITION], v = g.bufferViews[a.bufferView], start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || 12;
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const n = bin.readFloatLE(start + i * stride + k * 4);
        if (!Number.isFinite(n)) throw Error('Non-finite position');
        min[k] = Math.min(min[k], n); max[k] = Math.max(max[k], n);
      }
      triangles += g.accessors[p.indices].count / 3;
    }
    const actual = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const expected = [row.w, row.d, row.h];
    if (actual.some((v, k) => Math.abs(v - expected[k]) > .00001) || Math.abs(min[1]) > .00001 || Math.abs(min[0] + max[0]) > .00001 || Math.abs(min[2] + max[2]) > .00001) throw Error(`Bounds mismatch ${row.short}`);
    if (points > 6000 || data.length > 300000) throw Error(`Budget exceeded: ${row.short}: ${points} points, ${data.length} bytes`);
    if (g.textures.length > 4) throw Error('Too many textures');
    if (g.materials.some(m => (m.alphaMode || 'OPAQUE') !== 'OPAQUE' || m.pbrMetallicRoughness.baseColorFactor[3] !== 1)) throw Error('Transparent material');
    for (const image of g.images) {
      const v = g.bufferViews[image.bufferView], imageData = bin.subarray(v.byteOffset, v.byteOffset + v.byteLength), meta = await sharp(imageData).metadata();
      if (meta.width < 128 || meta.height < 128 || meta.width > 256 || meta.height > 256 || meta.hasAlpha) throw Error('Unexpected texture size or alpha');
      const hash = createHash('sha256').update(imageData).digest('hex'); textureHashes.set(hash, (textureHashes.get(hash) || 0) + 1);
    }
    results.push({ short: row.short, points, triangles, KB: +(data.length / 1024).toFixed(2), dimensions: actual.map(v => +v.toFixed(4)), floor: +min[1].toFixed(6), textures: g.textures.length });
  }
  for (const r of results) console.log(JSON.stringify(r));
  if (textureHashes.size !== 4 || [...textureHashes.values()].some(n => n !== 15)) throw Error('Family textures are not shared consistently');
  console.log(JSON.stringify({ models: results.length, KB: [Math.min(...results.map(r => r.KB)), Math.max(...results.map(r => r.KB))], points: [Math.min(...results.map(r => r.points)), Math.max(...results.map(r => r.points))], sharedOpaqueTextures: textureHashes.size, exactBoundsAndFloor: true }));
} else throw Error(`Unknown mode ${mode}`);
