// Family-only build, comparison and GLB audit helper. Child processes always run sequentially.
import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const HERE = dirname(fileURLToPath(import.meta.url));
const TOOLS = resolve(HERE, '../..'), REFINED = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = resolve(SCRATCH, 'oc/runs/nat100'), VIEW = resolve(SCRATCH, 'refine');
const rows = readFileSync(resolve(RUN, 'list.tsv'), 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const mode = process.argv[2] || 'verify';
const filter = process.argv[3];
const selected = filter ? rows.filter((row) => row.short.includes(filter)) : rows;
function run(args, cwd, env = {}) {
  const child = spawnSync(process.execPath, args, { cwd, stdio: 'inherit', env: { ...process.env, ...env } });
  if (child.status !== 0) throw new Error(`Failed: node ${args.join(' ')} (${child.status})`);
}
if (mode === 'build') {
  for (const row of selected) run(['build.mjs', '--asset', row.id], TOOLS);
} else if (mode === 'render' || mode === 'detail' || mode === 'forms') {
  const sample = mode === 'forms' ? rows.filter((row) => /-002-v1$/.test(row.short)) : rows.filter((row) => /-001-v1$/.test(row.short));
  const items = sample.flatMap((row) => {
    const name = row.name.replace(' · 기본 수형', '').replace(' · 성장·가지 확장 수형', ' 성장형');
    const camera = mode === 'detail' ? '@12.8@3.4' : '@16.6@3.2';
    return [`${name} 원본${camera}=${resolve(VIEW, 'orig-bld', row.short + '.glb')}`, `${name} 개선${camera}=${resolve(REFINED, basename(row.path))}`];
  });
  run(['ev.cjs', resolve(RUN, mode === 'render' ? 'cmp.png' : mode === 'forms' ? 'cmp-expanded.png' : 'cmp-detail.png'), ...items], VIEW, { VIEWS: JSON.stringify([['앞', .55]]) });
} else if (mode === 'verify') {
  const textureHashes = new Map(), stats = [];
  for (const row of selected) {
    const entry = readFileSync(resolve(HERE, row.short + '.mjs'), 'utf8');
    if (entry !== "export { default } from './_family-nat100.mjs';\n") throw new Error(`Wrong wrapper: ${row.short}`);
    const file = resolve(REFINED, basename(row.path)), data = readFileSync(file);
    const jsonLength = data.readUInt32LE(12), json = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
    const bin = data.subarray(28 + jsonLength), primitives = json.meshes.flatMap((m) => m.primitives);
    const points = primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    let degenerate = 0, badNormals = 0;
    const floats = (index) => {
      const a = json.accessors[index], v = json.bufferViews[a.bufferView], offset = (v.byteOffset || 0) + (a.byteOffset || 0), count = a.count * (a.type === 'VEC3' ? 3 : 2);
      return Array.from({ length: count }, (_, i) => bin.readFloatLE(offset + i * 4));
    };
    for (const p of primitives) {
      const a = json.accessors[p.attributes.POSITION], positions = floats(p.attributes.POSITION), normals = floats(p.attributes.NORMAL);
      if (!positions.every(Number.isFinite)) throw new Error(`Non-finite position: ${row.short}`);
      for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
      }
      for (let i = 0; i < normals.length; i += 3) if (Math.abs(Math.hypot(...normals.slice(i, i + 3)) - 1) > .002) badNormals++;
      const ia = json.accessors[p.indices], iv = json.bufferViews[ia.bufferView], off = (iv.byteOffset || 0) + (ia.byteOffset || 0);
      for (let i = 0; i < ia.count; i += 3) {
        const indices = [0, 1, 2].map((k) => bin.readUInt16LE(off + (i + k) * 2));
        if (indices.some((i) => i >= a.count)) throw new Error(`Index out of range: ${row.short}`);
        const [x, y, z] = indices.map((i) => positions.slice(i * 3, i * 3 + 3));
        const u = y.map((v, k) => v - x[k]), v = z.map((q, k) => q - x[k]);
        if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) < 1e-10) degenerate++;
      }
    }
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], expected = [row.w, row.d, row.h];
    if (size.some((v, i) => Math.abs(v - expected[i]) > 0.000002)) throw new Error(`Catalog dimensions differ: ${row.short}`);
    if (Math.abs(min[1]) > .000002 || Math.abs(max[0] + min[0]) > .000002 || Math.abs(max[2] + min[2]) > .000002) throw new Error(`Not centered/on floor: ${row.short}`);
    if (points > 6000 || data.length > 300 * 1024) throw new Error(`Over budget: ${row.short}: ${points} points, ${data.length} bytes`);
    if (badNormals || degenerate) throw new Error(`Invalid geometry: ${row.short}: ${badNormals} normals, ${degenerate} zero-area triangles`);
    if ((json.textures?.length || 0) > 4 || json.materials.some((m) => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw new Error(`Opacity/texture budget: ${row.short}`);
    const hashes = [];
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView], bytes = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const meta = await sharp(bytes).metadata();
      if (meta.width < 128 || meta.width > 256 || meta.height < 128 || meta.height > 256 || meta.hasAlpha) throw new Error(`Bad texture: ${row.short}: ${JSON.stringify(meta)}`);
      hashes.push(createHash('sha256').update(bytes).digest('hex'));
    }
    textureHashes.set(row.short, hashes.join(':'));
    const manifest = JSON.parse(readFileSync(resolve(REFINED, 'manifest', 'asset-' + row.short + '.json'), 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw new Error(`Missing manifest mapping: ${row.short}`);
    stats.push({ name: row.name, short: row.short, kb: +(data.length / 1024).toFixed(1), points, size: size.map((v) => v.toFixed(4)).join(' x '), floor: +min[1].toFixed(6), textures: hashes.length });
  }
  if (new Set(textureHashes.values()).size !== 1) throw new Error('Textures are not reused identically across this family');
  stats.forEach((s) => console.log(JSON.stringify(s)));
  console.log(JSON.stringify({ models: stats.length, kb: [Math.min(...stats.map((s) => s.kb)), Math.max(...stats.map((s) => s.kb))], points: [Math.min(...stats.map((s) => s.points)), Math.max(...stats.map((s) => s.points))], exactCatalogBounds: true, allOpaque: true, sharedTextures: 3 }));
} else {
  throw new Error(`Unknown mode: ${mode}`);
}
