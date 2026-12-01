// Family-scoped build/render/binary audit runner. Builds and renders are sequential.
import { readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = dirname(tools.replace(/\/$/, ''));
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = join(scratch, 'oc/runs/nat077'), viewer = join(scratch, 'refine');
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function exec(args, options = {}) {
  const r = spawnSync(process.execPath, args, { stdio: 'inherit', ...options });
  if (r.error) throw r.error;
  if (r.status !== 0) throw Error(`Command failed (${r.status}): ${args.join(' ')}`);
}
const mode = process.argv[2] || 'check';
if (mode === 'build') {
  const selected = process.argv[3] ? rows.filter(r => r.short.includes(process.argv[3])) : rows;
  for (const row of selected) exec(['build.mjs', '--asset', row.id], { cwd: tools });
} else if (mode === 'compare') {
  const chosen = [0, 4, 8, 10, 14, 2].map(i => rows[i]);
  const args = ['ev.cjs', join(run, 'cmp.png')];
  for (const row of chosen) {
    const label = row.name.replace(' · 기본 수형', '').replace(' · 넓어진 성장 수형', ' 넓은 수형').replace(' · 갈라진 줄기·비대칭 수형', ' 갈라진 줄기');
    const camera = `@14@${(row.h * .50).toFixed(2)}`;
    args.push(`${label} 원본${camera}=orig-bld/${row.short}.glb`, `${label} 개선${camera}=${join(refined, basename(row.path))}`);
  }
  exec(args, { cwd: viewer, env: { ...process.env, VIEWS: JSON.stringify([['앞', .55]]) } });
  console.log(`Final comparison: ${join(run, 'cmp.png')}`);
} else if (mode === 'check') {
  let minKB = Infinity, maxKB = 0, minPoints = Infinity, maxPoints = 0;
  const imageHashes = new Set();
  const { createHash } = await import('node:crypto');
  for (const row of rows) {
    const file = join(refined, basename(row.path)), data = readFileSync(file), jsonLength = data.readUInt32LE(12);
    const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString()), binaryOffset = 28 + jsonLength;
    const points = gltf.meshes.flatMap(m => m.primitives).reduce((n, p) => n + gltf.accessors[p.attributes.POSITION].count, 0);
    const kb = data.length / 1024, prims = gltf.meshes.flatMap(m => m.primitives);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const p of prims) {
      const a = gltf.accessors[p.attributes.POSITION], bv = gltf.bufferViews[a.bufferView];
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const v = data.readFloatLE(binaryOffset + (bv.byteOffset || 0) + (a.byteOffset || 0) + i * (bv.byteStride || 12) + k * 4);
        if (!Number.isFinite(v)) throw Error(`Invalid coordinate: ${row.short}`);
        min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v);
      }
    }
    const actual = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const wanted = [row.w, row.d, row.h];
    if (actual.some((v, k) => Math.abs(v - wanted[k]) > .00001) || Math.abs(min[1]) > .00001 || Math.abs(min[0] + max[0]) > .00001 || Math.abs(min[2] + max[2]) > .00001) throw Error(`Catalog bounds mismatch: ${row.short}`);
    if (points > 6000 || data.length > 300000 || (gltf.textures || []).length > 4) throw Error(`Budget exceeded: ${row.short}`);
    if (gltf.materials.some(m => (m.alphaMode && m.alphaMode !== 'OPAQUE') || m.pbrMetallicRoughness.baseColorFactor[3] !== 1)) throw Error(`Nonopaque material: ${row.short}`);
    const wrapper = readFileSync(join(tools, 'props/assets', `${row.short}.mjs`), 'utf8');
    if (wrapper !== "export { default } from './_family-nat077.mjs';\n") throw Error(`Unexpected wrapper: ${row.short}`);
    for (const image of gltf.images || []) {
      const bv = gltf.bufferViews[image.bufferView], imageData = data.subarray(binaryOffset + bv.byteOffset, binaryOffset + bv.byteOffset + bv.byteLength);
      const metadata = await sharp(imageData).metadata();
      if (metadata.width < 128 || metadata.width > 256 || metadata.height < 128 || metadata.height > 256) throw Error(`Texture dimension: ${row.short}`);
      imageHashes.add(createHash('sha256').update(imageData).digest('hex'));
    }
    const manifest = JSON.parse(readFileSync(join(refined, 'manifest', `asset-${row.short}.json`), 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw Error(`Manifest mismatch: ${row.short}`);
    console.log(`${row.short}: ${kb.toFixed(1)} KB; ${points} points; ${actual.map(v => v.toFixed(4)).join(' × ')}; floor ${min[1].toFixed(5)}; ${gltf.textures.length} opaque textures`);
    minKB = Math.min(minKB, kb); maxKB = Math.max(maxKB, kb); minPoints = Math.min(minPoints, points); maxPoints = Math.max(maxPoints, points);
  }
  if (imageHashes.size !== 3) throw Error(`Expected exactly 3 shared texture payloads, got ${imageHashes.size}`);
  console.log(`PASS all ${rows.length}: ${minKB.toFixed(1)}–${maxKB.toFixed(1)} KB; ${minPoints}–${maxPoints} points; exact centered bounds; 3 shared 128–256px opaque textures.`);
} else throw Error(`Unknown mode: ${mode}`);
