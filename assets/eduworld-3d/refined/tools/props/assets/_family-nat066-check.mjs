// Family-local build, comparison and GLB audit; never touches other families.
import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const ROOT = join(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = join(SCRATCH, 'oc/runs/nat066');
const REFINE = join(SCRATCH, 'refine');
const rows = readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function glb(file) {
  const b = readFileSync(file);
  return { bytes: b.length, json: JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))), bin: b.subarray(28 + b.readUInt32LE(12)) };
}
const command = process.argv[2];
if (command === 'originals') {
  for (const row of rows) {
    const { json, bytes } = glb(join(REFINE, 'orig-bld', row.short + '.glb'));
    console.log(JSON.stringify({ name: row.name, kb: +(bytes / 1024).toFixed(1), materials: json.materials?.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor, texture: m.pbrMetallicRoughness?.baseColorTexture })) }));
  }
} else if (command === 'build') {
  for (const row of rows) {
    const result = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS, stdio: 'inherit' });
    if (result.status !== 0) process.exit(result.status || 1);
  }
} else if (command === 'render') {
  const indices = [0, 2, 4, 6, 8, 10];
  const distances = [3.1, 1.65, 2.2, 2.4, 0.85, 1.02];
  const labels = ['습지사초', '골풀', '왜성부들', '물칸나', '습지미나리아재비', '노랑어리연꽃'];
  const args = [join(REFINE, 'ev.cjs'), join(RUN, 'cmp.png')];
  indices.forEach((index, n) => {
    const row = rows[index];
    const look = Math.max(row.h * 0.42, 0.04);
    args.push(`${labels[n]} 원본@${distances[n]}@${look}=${join(REFINE, 'orig-bld', row.short + '.glb')}`);
    args.push(`${labels[n]} 개선@${distances[n]}@${look}=${join(ROOT, basename(row.path))}`);
  });
  const result = spawnSync(process.execPath, args, { cwd: REFINE, stdio: 'inherit', env: { ...process.env, VIEWS: '[["앞",0.55]]' } });
  process.exit(result.status || 0);
} else if (command === 'clover') {
  const args = [join(REFINE, 'ev.cjs'), join(RUN, 'clover.png')];
  for (const row of rows.slice(11)) {
    args.push(`${row.name} 원본@1.2@0.05=${join(REFINE, 'orig-bld', row.short + '.glb')}`);
    args.push(`${row.name} 개선@1.2@0.05=${join(ROOT, basename(row.path))}`);
  }
  const result = spawnSync(process.execPath, args, { cwd: REFINE, stdio: 'inherit', env: { ...process.env, VIEWS: '[["앞",0.55]]' } });
  process.exit(result.status || 0);
} else if (command === 'audit') {
  const results = [];
  for (const row of rows) {
    const file = join(ROOT, basename(row.path));
    const { json: g, bytes, bin } = glb(file);
    const primitives = g.meshes.flatMap(m => m.primitives);
    const accessors = primitives.map(p => g.accessors[p.attributes.POSITION]);
    const points = accessors.reduce((sum, a) => sum + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const exact = size.every((s, k) => Math.abs(s - [row.w, row.d, row.h][k]) < 1e-6);
    const centered = Math.abs(max[0] + min[0]) < 1e-6 && Math.abs(max[2] + min[2]) < 1e-6 && Math.abs(min[1]) < 1e-6;
    const reexport = readFileSync(join(TOOLS, 'props/assets', row.short + '.mjs'), 'utf8') === "export { default } from './_family-nat066.mjs';\n";
    const opaque = g.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
    const textureSizes = [];
    for (const image of g.images || []) {
      const view = g.bufferViews[image.bufferView];
      const metadata = await sharp(bin.subarray(view.byteOffset, view.byteOffset + view.byteLength)).metadata();
      textureSizes.push([metadata.width, metadata.height, metadata.channels]);
    }
    const textureBudget = textureSizes.length <= 4 && textureSizes.every(([w, h, channels]) => w >= 128 && w <= 256 && h >= 128 && h <= 256 && channels === 3);
    const ok = points <= 2500 && bytes <= 120000 && textureBudget && exact && centered && opaque && reexport;
    const result = { name: row.name, points, kb: +(bytes / 1024).toFixed(2), bytes, size: size.map(v => +v.toFixed(4)), exact, centered, opaque, reexport, textures: textureSizes, ok };
    results.push(result);
    console.log(JSON.stringify(result));
  }
  console.log(JSON.stringify({ pointsRange: [Math.min(...results.map(r => r.points)), Math.max(...results.map(r => r.points))], kbRange: [Math.min(...results.map(r => r.kb)), Math.max(...results.map(r => r.kb))], allPassed: results.every(r => r.ok), comparisonBytes: statSync(join(RUN, 'cmp.png')).size }));
  if (results.some(r => !r.ok)) process.exit(1);
} else {
  throw new Error('Use originals, build, render, clover, or audit.');
}
