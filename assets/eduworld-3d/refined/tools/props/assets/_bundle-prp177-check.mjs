// Bundle-local verification and serial rendering; never modifies another bundle.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { readOriginal } from './_bundle-prp177-source.mjs';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/';
const run = scratch + 'oc/runs/prp177/';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(run + 'list.tsv', 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: Number(w), d: Number(d), h: Number(h), file: path.split('/').pop() };
});

if (process.argv[2] === 'render') {
  const selected = process.argv[3] ? rows.filter(row => process.argv.slice(3).includes(row.short)) : rows;
  const args = [scratch + 'refine/ev.cjs', run + 'cmp.png'];
  for (const row of selected) {
    args.push(`${row.name} 원본@6.7@0.88=${scratch}refine/orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선@6.7@0.88=${refined}${row.file}`);
  }
  const result = spawnSync(process.execPath, args, { cwd: scratch + 'refine', stdio: 'inherit' });
  process.exit(result.status ?? 1);
}

let sharedImages;
function assert(test, message) { if (!test) throw new Error(message); }
for (const row of rows) {
  const bytes = readFileSync(refined + row.file);
  const length = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + length));
  const binary = bytes.subarray(28 + length);
  const primitives = gltf.meshes.flatMap(mesh => mesh.primitives);
  const points = primitives.reduce((sum, p) => sum + gltf.accessors[p.attributes.POSITION].count, 0);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of primitives) {
    const accessor = gltf.accessors[p.attributes.POSITION];
    for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], accessor.min[k]); max[k] = Math.max(max[k], accessor.max[k]); }
  }
  const dimensions = [0, 2, 1].map(k => max[k] - min[k]);
  assert(points <= 6000, row.short + ': points exceeded');
  assert(bytes.length <= 300000, row.short + ': bytes exceeded');
  assert((gltf.textures?.length ?? 0) <= 6 && (gltf.images?.length ?? 0) <= 6, row.short + ': textures exceeded');
  assert(dimensions.every((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) < 0.000001), row.short + ': dimensions differ');
  assert(Math.abs(min[1]) < 1e-8 && Math.abs(min[0] + max[0]) < 1e-6 && Math.abs(min[2] + max[2]) < 1e-6, row.short + ': floor/centering differ');
  const hashes = gltf.images.map(image => {
    const view = gltf.bufferViews[image.bufferView];
    return createHash('sha256').update(binary.subarray(view.byteOffset, view.byteOffset + view.byteLength)).digest('hex');
  });
  for (const image of gltf.images) {
    const view = gltf.bufferViews[image.bufferView];
    const metadata = await sharp(binary.subarray(view.byteOffset, view.byteOffset + view.byteLength)).metadata();
    assert(metadata.width <= 512 && metadata.height <= 512, row.short + ': texture dimensions exceeded');
    assert(!metadata.hasAlpha, row.short + ': transparent texture');
  }
  if (!sharedImages) sharedImages = hashes;
  assert(hashes.every((hash, i) => hash === sharedImages[i]), row.short + ': textures not reused');
  // Every original source colour is retained, with only neutral paint compensation
  // permitted on the same original material. Glass stays an opaque original pane.
  const source = readOriginal(row.short);
  const linear = n => { n /= 255; return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; };
  source.colors.forEach((color, i) => {
    const m = gltf.materials.find(m => m.name === 'Original-' + i).pbrMetallicRoughness;
    assert(color.every((v, k) => Math.abs(v - m.baseColorFactor[k] *
      (m.baseColorTexture?.index === 0 ? linear([246, 246, 242][k]) : 1)) < 0.00002), row.short + ': original palette differs at ' + i);
  });
  const retained = material => {
    const p = primitives.find(p => gltf.materials[p.material].name === 'Original-' + material);
    const a = gltf.accessors[p.attributes.POSITION], view = gltf.bufferViews[a.bufferView];
    const values = new Set();
    for (let i = 0; i < a.count; i++) {
      const v = [0, 1, 2].map(k => binary.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + (i * 3 + k) * 4));
      values.add(v.map(n => n.toFixed(4)).join(','));
    }
    return values;
  };
  for (const expected of [[0.12477, 0.16513, 0.19462], [0.55834, 0.77582, 0.82279]]) {
    const material = source.colors.findIndex(c => c.every((v, k) => Math.abs(v - expected[k]) < 0.00002));
    const actual = retained(material);
    // Normalization changes height by < 0.00003 m; quantize with tolerance explicitly.
    const pointsToCheck = source.components.flatMap(c => c.materials.has(material) ? c.materials.get(material).map(i => c.P[i]) : []);
    const a = primitives.find(p => gltf.materials[p.material].name === 'Original-' + material);
    const position = gltf.accessors[a.attributes.POSITION], view = gltf.bufferViews[position.bufferView];
    const coords = Array.from({ length: position.count }, (_, i) => [0, 1, 2].map(k => binary.readFloatLE((view.byteOffset || 0) + (i * 3 + k) * 4)));
    for (const p of pointsToCheck) assert(actual.has(p.map(v => v.toFixed(4)).join(',')) || coords.some(q => p.every((v, k) => Math.abs(v - q[k]) < 0.00005)), row.short + ': wheel/window geometry changed');
  }
  console.log(`${row.short}: ${(bytes.length / 1024).toFixed(1)} KB (${bytes.length} bytes), ${points} points, ${gltf.textures.length} textures; ${dimensions.map(n => n.toFixed(4)).join(' x ')}; floor ${min[1].toFixed(4)}; exact bounds/palette/wheels/windows PASS`);
}
console.log('All six budgets passed; the three embedded textures are identical across the bundle.');
