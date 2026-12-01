// Family-scoped serial build, binary audit, and game-loader comparison utility.
import { readFileSync, statSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const TOOLS = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const REFINED = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/nat053`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map((line, index) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, index };
});
const command = process.argv[2], requested = process.argv.slice(3).map(Number);
const selected = requested.length ? requested.map(i => rows[i]) : rows;
function run(args, options = {}) {
  const result = spawnSync(process.execPath, args, { stdio: 'inherit', ...options });
  if (result.status !== 0) process.exit(result.status || 1);
}

if (command === 'build') {
  for (const row of selected) run(['build.mjs', '--asset', row.id], { cwd: TOOLS });
} else if (command === 'render') {
  if (selected.length > 6) throw new Error('Render at most six original/refined pairs at a time.');
  const args = ['ev.cjs', `${RUN}/cmp.png`];
  for (const row of selected) {
    const distance = Math.max(row.w, row.d, row.h * 1.45) * 2.25, look = row.h * .47;
    const camera = `@${distance.toFixed(4)}@${look.toFixed(4)}`;
    args.push(`${row.name} 원본${camera}=orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선${camera}=${REFINED}/${basename(row.path)}`);
  }
  run(args, { cwd: `${SCRATCH}/refine`, env: { ...process.env, VIEWS: process.env.VIEWS || '[["앞",0.55]]' } });
} else if (command === 'audit') {
  const results = [], textureHashes = new Set();
  const { createHash } = await import('node:crypto');
  for (const row of selected) {
    const file = resolve(REFINED, basename(row.path)), data = readFileSync(file);
    const jsonLength = data.readUInt32LE(12), gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
    const bin = data.subarray(28 + jsonLength);
    let points = 0, triangles = 0, min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
      const a = gltf.accessors[primitive.attributes.POSITION], v = gltf.bufferViews[a.bufferView];
      points += a.count; triangles += gltf.accessors[primitive.indices].count / 3;
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const x = bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + (i * 3 + k) * 4);
        if (!Number.isFinite(x)) throw new Error('Non-finite position');
        min[k] = Math.min(min[k], x); max[k] = Math.max(max[k], x);
      }
      const material = gltf.materials[primitive.material];
      if (material.alphaMode && material.alphaMode !== 'OPAQUE') throw new Error(`Transparent ${row.short}`);
      if (material.pbrMetallicRoughness.roughnessFactor !== 1) throw new Error(`Non-matte ${row.short}`);
    }
    const target = [row.w, row.h, row.d], size = max.map((v, k) => v - min[k]);
    if (size.some((v, k) => Math.abs(v - target[k]) > 1e-6) || Math.abs(min[1]) > 1e-7 || Math.abs(min[0] + max[0]) > 1e-7 || Math.abs(min[2] + max[2]) > 1e-7) throw new Error(`Bounds mismatch ${row.short}`);
    if (points > 2500 || data.length > 120 * 1024 || gltf.images.length > 4) throw new Error(`Budget exceeded ${row.short}`);
    for (const image of gltf.images) {
      const view = gltf.bufferViews[image.bufferView], bytes = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
      const meta = await sharp(bytes).metadata();
      if (meta.width < 128 || meta.width > 256 || meta.height < 128 || meta.height > 256 || meta.hasAlpha) throw new Error(`Bad texture ${row.short}`);
      textureHashes.add(createHash('sha256').update(bytes).digest('hex'));
    }
    const entry = readFileSync(resolve(TOOLS, 'props/assets', `${row.short}.mjs`), 'utf8');
    if (entry !== "export { default } from './_family-nat053.mjs';\n") throw new Error(`Entrypoint differs ${row.short}`);
    const manifest = JSON.parse(readFileSync(resolve(REFINED, 'manifest', `asset-${row.short}.json`), 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw new Error(`Manifest mismatch ${row.short}`);
    const result = { index: row.index, name: row.name, kb: +(statSync(file).size / 1024).toFixed(2), points, triangles, textures: gltf.images.length, size: [size[0], size[2], size[1]].map(x => +x.toFixed(7)) };
    results.push(result); console.log(JSON.stringify(result));
  }
  console.log(JSON.stringify({ models: results.length, kb: [Math.min(...results.map(r => r.kb)), Math.max(...results.map(r => r.kb))], points: [Math.min(...results.map(r => r.points)), Math.max(...results.map(r => r.points))], uniqueSharedTextures: textureHashes.size, exactBoundsAndOpaque: true }));
} else throw new Error('Use build, render, or audit, followed by optional zero-based list indices.');
