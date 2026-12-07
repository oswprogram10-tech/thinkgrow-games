// Family-local sequential build/render driver and final exported-GLB budget audit.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const tools = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/tools';
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat111`;
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, library, name, w, d, h] = line.split('\t');
  return { id, short, file: library.split('/').pop(), name, w: +w, d: +d, h: +h };
});
const [mode = 'check', subset = 'all'] = process.argv.slice(2);
const basics = rows.filter(row => row.short.includes('-001-'));
const selected = subset === 'basic' ? basics : rows;
function command(args, cwd, env = process.env) {
  const result = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Command failed (${result.status}): ${args.join(' ')}`);
}
if (mode === 'build') {
  for (const row of selected) command(['build.mjs', '--asset', row.id], tools);
} else if (mode === 'compare') {
  const examples = subset === 'final' ? [...basics, rows[3]] : basics;
  const args = ['ev.cjs', `${run}/cmp.png`];
  for (const row of examples) {
    const camera = `${(Math.max(row.h, row.w, row.d) * 2.6).toFixed(3)}@${(row.h * .49).toFixed(3)}`;
    args.push(`${row.name} 원본@${camera}=${scratch}/refine/orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선@${camera}=${refined}/${row.file}`);
  }
  command(args, `${scratch}/refine`, { ...process.env, VIEWS: JSON.stringify([['앞', .55]]) });
  console.log(`Comparison: ${run}/cmp.png`);
} else if (mode === 'check') {
  const textureHashes = new Set();
  const summary = [];
  for (const row of selected) {
    const file = readFileSync(`${refined}/${row.file}`), jsonLength = file.readUInt32LE(12);
    const gltf = JSON.parse(file.toString('utf8', 20, 20 + jsonLength));
    const bin = file.subarray(28 + jsonLength);
    const primitives = gltf.meshes.flatMap(m => m.primitives);
    const points = primitives.reduce((n, p) => n + gltf.accessors[p.attributes.POSITION].count, 0);
    const triangles = primitives.reduce((n, p) => n + gltf.accessors[p.indices].count / 3, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    let normalDisagreements = 0, shadedVertices = 0, checkedFaces = 0;
    for (const p of primitives) {
      const accessor = gltf.accessors[p.attributes.POSITION], view = gltf.bufferViews[accessor.bufferView];
      const normal = gltf.accessors[p.attributes.NORMAL], normalView = gltf.bufferViews[normal.bufferView];
      const colors = gltf.accessors[p.attributes.COLOR_0], colorView = gltf.bufferViews[colors.bufferView];
      const coordinates = [], normals = [];
      for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
        const v = bin.readFloatLE((view.byteOffset || 0) + (accessor.byteOffset || 0) + i * 12 + k * 4);
        if (!Number.isFinite(v)) throw new Error(`${row.short}: nonfinite position`);
        min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v);
        coordinates.push(v);
        const n = bin.readFloatLE((normalView.byteOffset || 0) + (normal.byteOffset || 0) + i * 12 + k * 4);
        if (!Number.isFinite(n)) throw new Error(`${row.short}: nonfinite normal`);
        normals.push(n);
        if (k === 0 && bin[(colorView.byteOffset || 0) + (colors.byteOffset || 0) + i * 3] < 252) shadedVertices++;
      }
      const index = gltf.accessors[p.indices], indexView = gltf.bufferViews[index.bufferView];
      const stride = index.componentType === 5125 ? 4 : 2;
      const indices = Array.from({ length: index.count }, (_, i) => stride === 4 ? bin.readUInt32LE((indexView.byteOffset || 0) + (index.byteOffset || 0) + i * 4) : bin.readUInt16LE((indexView.byteOffset || 0) + (index.byteOffset || 0) + i * 2));
      if (indices.some(i => i >= accessor.count)) throw new Error(`${row.short}: out-of-range mesh index`);
      for (let i = 0; i < indices.length; i += 3) {
        const ids = indices.slice(i, i + 3).map(v => v * 3);
        const a = ids.map(id => coordinates.slice(id, id + 3));
        const u = a[1].map((v, k) => v - a[0][k]), v = a[2].map((v, k) => v - a[0][k]);
        const face = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        if (Math.hypot(...face) < 1e-9) continue;
        const agreement = face.reduce((sum, n, k) => sum + n * ids.reduce((s, id) => s + normals[id + k], 0), 0);
        checkedFaces++;
        if (agreement < -1e-8) normalDisagreements++;
      }
    }
    if (!shadedVertices) throw new Error(`${row.short}: missing baked contact shade`);
    if (normalDisagreements / checkedFaces > .01) throw new Error(`${row.short}: ${normalDisagreements}/${checkedFaces} faces disagree with vertex normals`);
    const expected = [row.w, row.h, row.d], dims = max.map((v, k) => v - min[k]);
    if (dims.some((v, k) => Math.abs(v - expected[k]) > .00001) || Math.abs(min[1]) > .00001 || Math.abs(min[0] + max[0]) > .00001 || Math.abs(min[2] + max[2]) > .00001) throw new Error(`${row.short}: exact dimensions/floor/centering failed`);
    if (points > 6000 || file.length > 300 * 1024 || gltf.images.length > 4) throw new Error(`${row.short}: over budget`);
    if (gltf.materials.some(m => (m.alphaMode || 'OPAQUE') !== 'OPAQUE' || m.pbrMetallicRoughness.baseColorFactor[3] !== 1)) throw new Error(`${row.short}: transparency`);
    const imageSizes = [];
    for (const image of gltf.images) {
      const view = gltf.bufferViews[image.bufferView], data = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const meta = await sharp(data).metadata();
      if (meta.width < 128 || meta.width > 256 || meta.height < 128 || meta.height > 256 || meta.hasAlpha) throw new Error(`${row.short}: texture dimensions/alpha`);
      imageSizes.push(`${meta.width}x${meta.height}`);
      textureHashes.add(createHash('sha256').update(data).digest('hex'));
    }
    const wrapper = readFileSync(`${tools}/props/assets/${row.short}.mjs`, 'utf8');
    if (wrapper !== "export { default } from './_family-nat111.mjs';\n") throw new Error(`${row.short}: wrapper`);
    const manifest = JSON.parse(readFileSync(`${refined}/manifest/asset-${row.short}.json`, 'utf8'));
    if (manifest[row.id]?.file !== row.file) throw new Error(`${row.short}: manifest mismatch`);
    const result = { short: row.short, KB: +(file.length / 1024).toFixed(2), points, triangles, size: `${dims[0].toFixed(4)} x ${dims[2].toFixed(4)} x ${dims[1].toFixed(4)}`, textures: imageSizes.join(', '), shadedVertices, normalDisagreements };
    summary.push(result); console.log(JSON.stringify(result));
  }
  if (textureHashes.size !== 3) throw new Error(`Expected exactly three textures reused across the family; got ${textureHashes.size}`);
  console.log(JSON.stringify({ models: summary.length, KB: [Math.min(...summary.map(r => r.KB)), Math.max(...summary.map(r => r.KB))], points: [Math.min(...summary.map(r => r.points)), Math.max(...summary.map(r => r.points))], uniqueSharedTextures: textureHashes.size, exactBounds: true, opaque: true }));
} else throw new Error(`Unknown mode ${mode}`);
