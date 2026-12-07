// Family-scoped build, comparison and output checks; never runs two workers at once.
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat004`;
const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = resolve(tools, '..');
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function exec(args, cwd, env = {}) {
  const result = spawnSync(process.execPath, args, { cwd, env: { ...process.env, ...env }, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`Command failed: ${args.join(' ')}`);
}
const action = process.argv[2] || 'check';
const selected = process.argv.slice(3).length ? process.argv.slice(3).map(Number) : rows.map((_, i) => i);
if (action === 'build') {
  for (const index of selected) exec(['build.mjs', '--asset', rows[index].id], tools);
} else if (action === 'render') {
  const chosen = process.argv.slice(3).length ? selected : [0, 2, 4, 6, 10, 20];
  if (chosen.length > 6) throw new Error('Compare at most six species.');
  const args = ['ev.cjs', `${run}/cmp.png`];
  for (const i of chosen) {
    const row = rows[i], name = row.name.split(' · ')[0];
    const distance = Math.max(row.h * 2.65, row.w * 3.1, row.d * 3.0).toFixed(3);
    const label = `${distance}@${(row.h * 0.43).toFixed(3)}`;
    args.push(`${name} 원본@${label}=orig-bld/${row.short}.glb`);
    args.push(`${name} 개선@${label}=${refined}/${basename(row.path)}`);
  }
  exec(args, `${scratch}/refine`, { VIEWS: '[["앞",0.55]]' });
  console.log(`Compared ${chosen.length} original/refined pairs: ${run}/cmp.png`);
} else if (action === 'check') {
  const results = [], textureSets = [];
  for (const row of rows) {
    const wrapper = readFileSync(`${tools}/props/assets/${row.short}.mjs`, 'utf8');
    if (wrapper !== "export { default } from './_family-nat004.mjs';\n") throw new Error(`Unexpected wrapper: ${row.short}`);
    const glb = readFileSync(`${refined}/${basename(row.path)}`);
    if (glb.readUInt32LE(0) !== 0x46546c67 || glb.readUInt32LE(8) !== glb.length) throw new Error(`Invalid GLB: ${row.short}`);
    const jsonLength = glb.readUInt32LE(12);
    const doc = JSON.parse(glb.subarray(20, 20 + jsonLength).toString());
    const bin = glb.subarray(28 + jsonLength);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    let points = 0, triangles = 0;
    const used = new Set();
    for (const mesh of doc.meshes) for (const primitive of mesh.primitives) {
      const accessor = doc.accessors[primitive.attributes.POSITION];
      if (!used.has(primitive.attributes.POSITION)) points += accessor.count;
      used.add(primitive.attributes.POSITION);
      const view = doc.bufferViews[accessor.bufferView], stride = view.byteStride || 12;
      const offset = (view.byteOffset || 0) + (accessor.byteOffset || 0);
      for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
        const value = bin.readFloatLE(offset + i * stride + k * 4);
        if (!Number.isFinite(value)) throw new Error(`Non-finite vertex: ${row.short}`);
        min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      }
      triangles += doc.accessors[primitive.indices].count / 3;
    }
    const size = max.map((v, k) => v - min[k]), expected = [row.w, row.h, row.d];
    if (size.some((v, k) => Math.abs(v - expected[k]) > 0.000001)) throw new Error(`Catalog mismatch: ${row.short}`);
    if (Math.abs(min[1]) > 0.000001 || Math.abs(min[0] + max[0]) > 0.000001 || Math.abs(min[2] + max[2]) > 0.000001) throw new Error(`Placement mismatch: ${row.short}`);
    if (points > 2500 || glb.length > 120 * 1024) throw new Error(`Budget exceeded: ${row.short}`);
    if ((doc.textures?.length || 0) > 4) throw new Error(`Too many textures: ${row.short}`);
    if (doc.materials.some((m) => (m.alphaMode || 'OPAQUE') !== 'OPAQUE' || m.pbrMetallicRoughness.baseColorFactor[3] !== 1 || m.pbrMetallicRoughness.metallicFactor !== 0 || m.pbrMetallicRoughness.roughnessFactor !== 1)) throw new Error(`Non-opaque or non-matte material: ${row.short}`);
    const images = [];
    for (const image of doc.images || []) {
      const view = doc.bufferViews[image.bufferView], data = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const meta = await sharp(data).metadata();
      if (meta.width < 128 || meta.width > 256 || meta.height < 128 || meta.height > 256 || meta.hasAlpha) throw new Error(`Invalid texture: ${row.short}`);
      images.push(data.toString('base64'));
    }
    textureSets.push(images.join('|'));
    const result = { name: row.name, points, triangles, KB: +(glb.length / 1024).toFixed(2) };
    results.push(result);
    console.log(`${row.name}: ${points} points, ${result.KB} KB, exact ${row.w} x ${row.d} x ${row.h}, grounded/centered, ${images.length} opaque textures`);
  }
  if (new Set(textureSets).size !== 1) throw new Error('Textures differ across family.');
  console.log(JSON.stringify({ models: results.length, points: [Math.min(...results.map((r) => r.points)), Math.max(...results.map((r) => r.points))], KB: [Math.min(...results.map((r) => r.KB)), Math.max(...results.map((r) => r.KB))], sharedTextures: true }));
} else throw new Error(`Unknown action: ${action}`);
