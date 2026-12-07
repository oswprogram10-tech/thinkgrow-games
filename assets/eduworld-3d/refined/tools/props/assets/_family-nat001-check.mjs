// Family-local sequential build/render and strict output audit. No shared files
// are modified beyond build.mjs's own family outputs and the requested cmp.png.
import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const TOOLS = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const REFINED = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = resolve(SCRATCH, 'oc/runs/nat001');
const VIEW = resolve(SCRATCH, 'refine');
const rows = readFileSync(resolve(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const command = process.argv[2] || 'audit';
const selected = process.argv.slice(3).length ? process.argv.slice(3).map(Number) : rows.map((_, i) => i);
function run(program, args, cwd, env = process.env) {
  const result = spawnSync(program, args, { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`${program} failed: ${result.status}`);
}

if (command === 'build') {
  for (const i of selected) run(process.execPath, ['build.mjs', '--asset', rows[i].id], TOOLS);
} else if (command === 'compare') {
  const indices = process.argv.slice(3).length ? selected : [0, 2, 8, 16, 18, 20];
  if (indices.length > 6) throw new Error('At most six comparison species per render.');
  const args = ['ev.cjs', resolve(RUN, 'cmp.png')];
  for (const i of indices) {
    const row = rows[i], label = row.name.replace(/ · .*/, ''), dist = Math.max(1.05, row.h * 2.8).toFixed(2), eye = (row.h * .49).toFixed(2);
    args.push(`${label} 원본@${dist}@${eye}=${resolve(VIEW, 'orig-bld', row.short + '.glb')}`);
    args.push(`${label} 개선@${dist}@${eye}=${resolve(REFINED, basename(row.path))}`);
  }
  run(process.execPath, args, VIEW, { ...process.env, VIEWS: process.env.VIEWS || '[["앞",0.55]]' });
} else if (command === 'audit') {
  const results = [], atlasHashes = new Set();
  for (const row of rows) {
    const forwarding = readFileSync(resolve(TOOLS, 'props/assets', row.short + '.mjs'), 'utf8');
    if (forwarding !== "export { default } from './_family-nat001.mjs';\n") throw new Error(`Incorrect forwarding module: ${row.short}`);
    const buffer = readFileSync(resolve(REFINED, basename(row.path)));
    if (buffer.readUInt32LE(0) !== 0x46546c67 || buffer.readUInt32LE(8) !== buffer.length) throw new Error(`Invalid GLB: ${row.short}`);
    const jsonLength = buffer.readUInt32LE(12), gltf = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString());
    const binary = buffer.subarray(28 + jsonLength), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    let points = 0, triangles = 0;
    for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
      const accessor = gltf.accessors[primitive.attributes.POSITION];
      points += accessor.count; triangles += gltf.accessors[primitive.indices].count / 3;
      const positionView = gltf.bufferViews[accessor.bufferView];
      for (let i = 0; i < accessor.count * 3; i++) {
        const value = binary.readFloatLE((positionView.byteOffset || 0) + i * 4), k = i % 3;
        if (!Number.isFinite(value)) throw new Error(`Nonfinite position: ${row.short}`);
        if (value < accessor.min[k] - 1e-6 || value > accessor.max[k] + 1e-6) throw new Error(`Incorrect accessor bounds: ${row.short}`);
        min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      }
      const normal = gltf.accessors[primitive.attributes.NORMAL], normalView = gltf.bufferViews[normal.bufferView];
      for (let i = 0; i < normal.count; i++) {
        const n = [0, 1, 2].map(k => binary.readFloatLE((normalView.byteOffset || 0) + (i * 3 + k) * 4));
        if (!n.every(Number.isFinite) || Math.abs(Math.hypot(...n) - 1) > .002) throw new Error(`Invalid normal: ${row.short}, vertex ${i}`);
      }
    }
    const expected = [row.w, row.h, row.d], error = Math.max(...expected.map((v, k) => Math.abs(max[k] - min[k] - v)), Math.abs(min[1]), Math.abs(min[0] + max[0]), Math.abs(min[2] + max[2]));
    if (error > 1e-6) throw new Error(`Catalog bounds mismatch: ${row.short}, ${error}`);
    if (points > 2500 || buffer.length > 120000) throw new Error(`Budget exceeded: ${row.short}`);
    if (gltf.materials.some(m => (m.alphaMode && m.alphaMode !== 'OPAQUE') || m.pbrMetallicRoughness.baseColorFactor[3] !== 1 || m.pbrMetallicRoughness.roughnessFactor !== 1)) throw new Error(`Nonopaque/nonmatte material: ${row.short}`);
    if ((gltf.textures || []).length > 4) throw new Error(`Texture budget: ${row.short}`);
    for (const image of gltf.images || []) {
      const view = gltf.bufferViews[image.bufferView], data = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
      const meta = await sharp(data).metadata();
      if (meta.width < 128 || meta.width > 256 || meta.height < 128 || meta.height > 256 || meta.hasAlpha) throw new Error(`Texture format: ${row.short}`);
      atlasHashes.add(createHash('sha256').update(data).digest('hex'));
    }
    const manifest = JSON.parse(readFileSync(resolve(REFINED, 'manifest', `asset-${row.short}.json`), 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw new Error(`Manifest mismatch: ${row.short}`);
    results.push({ name: row.name, points, triangles, bytes: buffer.length, KB: +(buffer.length / 1024).toFixed(2), size: `${row.w} x ${row.d} x ${row.h}`, error });
  }
  console.table(results.map(({ error, ...row }) => row));
  console.log(JSON.stringify({ models: results.length, points: [Math.min(...results.map(r => r.points)), Math.max(...results.map(r => r.points))], KB: [Math.min(...results.map(r => r.KB)), Math.max(...results.map(r => r.KB))], maxBytes: Math.max(...results.map(r => r.bytes)), maxBoundsError: Math.max(...results.map(r => r.error)), uniqueAtlases: atlasHashes.size, textureSize: '256 x 256', texturesPerModel: 1 }, null, 2));
} else throw new Error(`Unknown command ${command}`);
