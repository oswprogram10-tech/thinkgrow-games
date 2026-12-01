// Local, serial build/review and strict GLB budget checks for this family only.
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = join(ROOT, 'oc/runs/nat081');
const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const OUT = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function glb(path) {
  const bytes = readFileSync(path);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw Error(`Invalid GLB: ${path}`);
  const n = bytes.readUInt32LE(12);
  return { bytes, json: JSON.parse(bytes.subarray(20, 20 + n).toString()), binary: bytes.subarray(28 + n) };
}
function execute(args, cwd, env = {}) {
  const result = spawnSync(process.execPath, args, { cwd, env: { ...process.env, ...env }, stdio: 'inherit' });
  if (result.status !== 0) throw Error(`Command failed (${result.status}): node ${args.join(' ')}`);
}
async function audit(originals = false) {
  const reports = [];
  const textureHashes = new Set();
  const { createHash } = await import('node:crypto');
  for (const row of rows) {
    const file = originals ? join(ROOT, 'refine/orig-bld', row.short + '.glb') : join(OUT, basename(row.path));
    const { bytes, json: j, binary } = glb(file);
    let points = 0;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const mesh of j.meshes) for (const p of mesh.primitives) {
      const a = j.accessors[p.attributes.POSITION];
      points += a.count;
      if (!originals) {
        const view = j.bufferViews[a.bufferView];
        for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
          const value = binary.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
          min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
        }
        for (const index of Object.values(p.attributes)) if (j.accessors[index].count !== a.count) throw Error(`Mismatched attributes: ${row.short}`);
      }
    }
    const images = [];
    for (const image of j.images || []) {
      if (image.bufferView === undefined) continue;
      const view = j.bufferViews[image.bufferView];
      const imageBytes = binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const metadata = await sharp(imageBytes).metadata();
      images.push([metadata.width, metadata.height, metadata.channels]);
      textureHashes.add(createHash('sha256').update(imageBytes).digest('hex'));
      if (!originals && (metadata.width < 128 || metadata.width > 256 || metadata.height < 128 || metadata.height > 256 || metadata.hasAlpha)) throw Error(`Invalid opaque texture: ${row.short}`);
    }
    const report = { short: row.short, KB: +(bytes.length / 1024).toFixed(2), points, textures: images };
    if (originals) report.materials = j.materials.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor }));
    else {
      const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
      report.size = got.map(v => +v.toFixed(6));
      report.floor = +min[1].toFixed(8);
      if (got.some((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) > 0.00001) || Math.abs(min[1]) > 0.000001 || Math.abs(max[0] + min[0]) > 0.000001 || Math.abs(max[2] + min[2]) > 0.000001) throw Error(`Size, centering or floor mismatch: ${row.short}`);
      if (points > 6000 || bytes.length > 300000 || images.length > 4) throw Error(`Budget exceeded: ${row.short}`);
      if (j.materials.some(m => (m.alphaMode && m.alphaMode !== 'OPAQUE') || (m.pbrMetallicRoughness?.baseColorFactor?.[3] ?? 1) !== 1)) throw Error(`Nonopaque material: ${row.short}`);
      if (readFileSync(new URL(row.short + '.mjs', import.meta.url), 'utf8') !== "export { default } from './_family-nat081.mjs';\n") throw Error(`Wrapper mismatch: ${row.short}`);
      if (!j.meshes.every(m => m.primitives.every(p => p.attributes.COLOR_0 !== undefined))) throw Error(`Missing baked shading: ${row.short}`);
      const manifest = JSON.parse(readFileSync(join(OUT, 'manifest', 'asset-' + row.short + '.json'), 'utf8'));
      if (manifest[row.id]?.file !== basename(row.path)) throw Error(`Manifest mismatch: ${row.short}`);
    }
    console.log(JSON.stringify(report)); reports.push(report);
  }
  console.log(JSON.stringify({ models: reports.length, KB: [Math.min(...reports.map(r => r.KB)), Math.max(...reports.map(r => r.KB))], points: [Math.min(...reports.map(r => r.points)), Math.max(...reports.map(r => r.points))], uniqueTextureImages: textureHashes.size }));
}
const mode = process.argv[2];
if (mode === 'originals') await audit(true);
else if (mode === 'audit') await audit();
else if (mode === 'build') {
  const selected = process.argv.slice(3);
  for (const row of rows.filter((_, i) => !selected.length || selected.includes(String(i)))) execute(['build.mjs', '--asset', row.id], TOOLS);
} else if (mode === 'render' || mode === 'forms') {
  const selected = mode === 'forms' ? [1, 2, 5, 7, 11, 14] : [0, 4, 8, 9, 13, 2];
  const args = [];
  for (const index of selected) {
    const row = rows[index];
    const label = row.name;
    const distance=Math.max(15.5,Math.max(row.w,row.d,row.h)*2.32);
    const targetY=row.h*.53;
    args.push(`${label} 원본@${distance}@${targetY}=${join(ROOT, 'refine/orig-bld', row.short + '.glb')}`,
      `${label} 개선@${distance}@${targetY}=${join(OUT, basename(row.path))}`);
  }
  execute(['ev.cjs', join(RUN, 'cmp.png'), ...args], join(ROOT, 'refine'), { VIEWS: '[["앞",0.55]]' });
} else if (mode) throw Error(`Unknown mode: ${mode}`);
