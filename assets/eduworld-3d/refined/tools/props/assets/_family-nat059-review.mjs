// Family-scoped sequential build, visual review, and binary budget checks.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { allParts, reset } from '../../kit.mjs';
import make from './_family-nat059.mjs';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/nat059';
const REFINE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const OUT = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const action = process.argv[2], select = process.argv[3];
const selected = select ? select.split(',').map(Number).map(i => rows[i]) : rows;

if (action === 'build') {
  for (const row of selected) {
    const result = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS, stdio: 'inherit' });
    if (result.status !== 0) process.exit(result.status || 1);
  }
} else if (action === 'geometry') {
  for (const row of selected) {
    reset();
    await make(row);
    const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
    console.log(`${row.short}: ${points} points, ${allParts().length} pieces`);
    if (points > 4000) process.exitCode = 1;
  }
} else if (action === 'render') {
  const args = ['ev.cjs', `${RUN}/cmp.png`];
  for (const row of selected) {
    const name = row.name.replaceAll(' · ', ' '), distance = Math.max(2.35, Math.max(row.w, row.d) * 2.35), look = row.h * .48;
    args.push(`${name} 원본@${distance}@${look}=${REFINE}/orig-bld/${row.short}.glb`);
    args.push(`${name} 개선@${distance}@${look}=${OUT}/${basename(row.path)}`);
  }
  const views = process.env.VIEWS || '[["앞",0.55]]';
  const result = spawnSync(process.execPath, args, { cwd: REFINE, stdio: 'inherit', env: { ...process.env, VIEWS: views } });
  if (result.status !== 0) process.exit(result.status || 1);
  console.log(`Comparison: ${RUN}/cmp.png`);
} else if (action === 'check') {
  const summary = [];
  let bad = false;
  for (const row of selected) {
    const file = `${OUT}/${basename(row.path)}`, buffer = readFileSync(file);
    const jsonSize = buffer.readUInt32LE(12), gltf = JSON.parse(buffer.subarray(20, 20 + jsonSize).toString());
    const points = gltf.meshes.reduce((sum, mesh) => sum + mesh.primitives.reduce((n, p) => n + gltf.accessors[p.attributes.POSITION].count, 0), 0);
    const positions = gltf.meshes.flatMap(m => m.primitives.map(p => gltf.accessors[p.attributes.POSITION]));
    const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k]))), max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
    const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const expected = [row.w, row.d, row.h];
    const exact = dimensions.every((v, k) => Math.abs(v - expected[k]) < 1e-6) && Math.abs(min[1]) < 1e-7 && Math.abs(min[0] + max[0]) < 1e-7 && Math.abs(min[2] + max[2]) < 1e-7;
    let texturesOK = true;
    const binStart = 20 + jsonSize + 8, imageSizes = [];
    for (const image of gltf.images || []) {
      const view = gltf.bufferViews[image.bufferView], bytes = buffer.subarray(binStart + view.byteOffset, binStart + view.byteOffset + view.byteLength);
      const metadata = await sharp(bytes).metadata();
      imageSizes.push(`${metadata.width}x${metadata.height}`);
      texturesOK &&= [metadata.width, metadata.height].every(n => n >= 128 && n <= 256) && !metadata.hasAlpha;
    }
    const opaque = gltf.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
    const forwarding = readFileSync(fileURLToPath(new URL(`./${row.short}.mjs`, import.meta.url)), 'utf8') === "export { default } from './_family-nat059.mjs';\n";
    const ok = points <= 4000 && buffer.length <= 200 * 1024 && (gltf.textures?.length || 0) <= 4 && exact && opaque && texturesOK && forwarding;
    bad ||= !ok;
    summary.push({ short: row.short, points, KB: +(buffer.length / 1024).toFixed(2), dimensions: dimensions.map(v => +v.toFixed(4)), exact, textures: imageSizes, opaque, forwarding, ok });
  }
  for (const r of summary) console.log(JSON.stringify(r));
  console.log(JSON.stringify({ total: summary.length, points: [Math.min(...summary.map(r => r.points)), Math.max(...summary.map(r => r.points))], KB: [Math.min(...summary.map(r => r.KB)), Math.max(...summary.map(r => r.KB))], allPassed: !bad }));
  process.exitCode = bad ? 1 : 0;
} else throw new Error('Use build, geometry, render, or check; optional zero-based comma-separated row indices.');
