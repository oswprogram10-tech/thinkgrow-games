// Scoped bundle inspection: source geometry, catalog bounds and final GLB budgets.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { allParts, reset, sizeCheck } from '../../kit.mjs';
import make from './_bundle-bld162.mjs';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld162';
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
let failed = false;
const imageHashes = [];
for (const row of rows) {
  reset();
  const result = await make(row), parts = allParts();
  const min = [0,1,2].map(k => Math.min(...parts.flatMap(p => p.positions.filter((_,i) => i%3 === k))));
  const max = [0,1,2].map(k => Math.max(...parts.flatMap(p => p.positions.filter((_,i) => i%3 === k))));
  const targetMin = [-row.w/2,0,-row.d/2], targetMax = [row.w/2,row.h,row.d/2];
  const exact = min.every((v,k) => Math.abs(v-targetMin[k]) < 0.00002)
    && max.every((v,k) => Math.abs(v-targetMax[k]) < 0.00002);
  const points = parts.reduce((n,p) => n+p.positions.length/3,0);
  console.log(row.short, sizeCheck(row).line);
  console.log(JSON.stringify({ exact, min, max, sourcePoints: points, sourceTextures: result.textures.length,
    entrance: row.entrance, bake: result.bake ?? { strength: 0.55 } }));
  if (!exact || points > 10000 || result.textures.length > 6) failed = true;
  if (process.argv.includes('--source')) continue;
  const file = new URL(`../../../${row.path.split('/').pop()}`, import.meta.url);
  const b = readFileSync(file), length = b.readUInt32LE(12);
  const j = JSON.parse(b.toString('utf8',20,20+length)), binOffset = 28+length;
  const glbPoints = j.meshes.reduce((n,m) => n+m.primitives.reduce((s,p) => s+j.accessors[p.attributes.POSITION].count,0),0);
  const hashes = (j.images ?? []).map(image => {
    const view = j.bufferViews[image.bufferView];
    return createHash('sha256').update(b.subarray(binOffset+view.byteOffset,binOffset+view.byteOffset+view.byteLength)).digest('hex');
  });
  imageHashes.push(hashes);
  console.log(JSON.stringify({ file: file.pathname, KB: +(b.length/1024).toFixed(2), points: glbPoints,
    textures: j.textures?.length ?? 0, bytes: b.length }));
  if (b.length > 450*1024 || glbPoints > 10000 || glbPoints !== points) failed = true;
}
if (imageHashes.length) {
  const shared = imageHashes.every(hashes => hashes.every((h,i) => h === imageHashes[0][i]));
  console.log('All four textures identical across the bundle:', shared);
  if (!shared) failed = true;
}
process.exitCode = failed ? 1 : 0;
