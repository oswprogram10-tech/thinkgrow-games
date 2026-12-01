import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = join(scratch, 'oc/runs/nat099');
const tools = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/tools';
const refined = join(tools, '..');
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function glb(file) {
  const bytes = readFileSync(file);
  const length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length).toString());
  return { bytes, json, bin: bytes.subarray(28 + length) };
}
function execute(command, args, cwd, env = {}) {
  const result = spawnSync(command, args, { cwd, env: { ...process.env, ...env }, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`${command} failed (${result.status})`);
}
const mode = process.argv[2];
if (mode === 'originals') {
  for (const row of rows.filter((_, i) => i % 2 === 0)) {
    const { bytes, json } = glb(join(scratch, 'refine/orig-bld', `${row.short}.glb`));
    console.log(JSON.stringify({ short: row.short, kb: bytes.length / 1024, nodes: json.nodes?.map(n => ({ name: n.name, mesh: n.mesh, scale: n.scale, translation: n.translation })), materials: json.materials, points: json.meshes.flatMap(m => m.primitives).reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0) }));
  }
} else if (mode === 'build') {
  const first = +(process.argv[3] ?? 0), end = +(process.argv[4] ?? rows.length);
  for (const row of rows.slice(first, end)) execute('node', ['build.mjs', '--asset', row.id], tools);
} else if (mode === 'render') {
  const selected = [0, 2, 4, 6, 8, 9];
  const args = [join(scratch, 'refine/ev.cjs'), join(run, 'cmp.png')];
  for (const index of selected) {
    const row = rows[index];
    args.push(`${row.name} 원본@17.3@3.33=orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선@17.3@3.33=${join(refined, basename(row.path))}`);
  }
  execute('node', args, join(scratch, 'refine'), { VIEWS: JSON.stringify([['앞', 0.55]]) });
  console.log(join(run, 'cmp.png'));
} else if (mode === 'audit') {
  const textureHashes = new Set();
  for (const row of rows) {
    const file = join(refined, basename(row.path));
    const { bytes, json, bin } = glb(file);
    const primitives = json.meshes.flatMap(m => m.primitives);
    const points = primitives.reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const p of primitives) {
      const a = json.accessors[p.attributes.POSITION], v = json.bufferViews[a.bufferView];
      const offset = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), stride = v.byteStride ?? 12;
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const value = bin.readFloatLE(offset + i * stride + 4 * k);
        if (!Number.isFinite(value)) throw new Error(`Invalid point in ${row.short}`);
        min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      }
    }
    const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const expected = [row.w, row.d, row.h];
    const maxError = Math.max(...dimensions.map((n, i) => Math.abs(n - expected[i])), Math.abs(min[1]), Math.abs(min[0] + max[0]), Math.abs(min[2] + max[2]));
    if (points > 6000 || bytes.length > 300000 || maxError > 0.00001 || (json.images?.length ?? 0) > 4) throw new Error(`Budget/dimension failure: ${row.short}`);
    if (json.materials.some(m => (m.alphaMode && m.alphaMode !== 'OPAQUE') || (m.pbrMetallicRoughness.baseColorFactor?.[3] ?? 1) !== 1)) throw new Error('Transparency found');
    const images = [];
    for (const image of json.images ?? []) {
      const view = json.bufferViews[image.bufferView];
      const data = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
      textureHashes.add(createHash('sha256').update(data).digest('hex'));
      const meta = await sharp(data).metadata();
      if (meta.width < 128 || meta.width > 256 || meta.height < 128 || meta.height > 256 || meta.hasAlpha) throw new Error('Invalid texture size/alpha');
      images.push(`${meta.width}x${meta.height}`);
    }
    const wrapper = readFileSync(join(tools, 'props/assets', row.short + '.mjs'), 'utf8');
    if (wrapper !== "export { default } from './_family-nat099.mjs';\n") throw new Error('Incorrect wrapper');
    const manifest = JSON.parse(readFileSync(join(refined, 'manifest', 'asset-' + row.short + '.json'), 'utf8'));
    if (manifest[row.id]?.file !== basename(file)) throw new Error('Incorrect manifest');
    console.log(JSON.stringify({ short: row.short, bytes: bytes.length, kb: +(bytes.length / 1024).toFixed(2), points, dimensions: dimensions.map(n => +n.toFixed(6)), floor: min[1], centered: [min[0] + max[0], min[2] + max[2]], maxError, textures: images }));
  }
  console.log(JSON.stringify({ models: rows.length, uniqueTextureImagesAcrossFamily: textureHashes.size, comparisonBytes: statSync(join(run, 'cmp.png')).size }));
} else throw new Error('Use originals, build [first end], render, or audit');
