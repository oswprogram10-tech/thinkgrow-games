import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/nat073';
const REF = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const OUT = join(TOOLS, '..');
const rows = readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function glb(path) {
  const buffer = readFileSync(path);
  const length = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.toString('utf8', 20, 20 + length));
  const bin = buffer.subarray(28 + length);
  return { buffer, json, bin };
}
const mode = process.argv[2] || 'audit';
if (mode === 'originals') {
  for (const row of rows.filter((_, i) => i % 3 === 0)) {
    const { json, buffer } = glb(join(REF, 'orig-bld', `${row.short}.glb`));
    console.log(JSON.stringify({ name: row.name, kb: buffer.length / 1024,
      points: json.meshes.flatMap(m => m.primitives).reduce((s, p) => s + json.accessors[p.attributes.POSITION].count, 0),
      materials: json.materials.map(m => ({name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor})),
      nodes: json.nodes.map(n => ({name:n.name,mesh:n.mesh,scale:n.scale,translation:n.translation})).slice(0, 7) }));
  }
} else if (mode === 'build') {
  const selected = process.argv.slice(3);
  for (const row of rows.filter(r => !selected.length || selected.some(s => r.short.includes(s)))) {
    const result = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS, stdio: 'inherit' });
    if (result.status !== 0) process.exit(result.status || 1);
  }
} else if (mode === 'render') {
  const suffix = process.argv[3] || '';
  const picks = rows.filter((_, i) => [0, 4, 8, 9, 12, 14].includes(i));
  const args = [join(REF, 'ev.cjs'), join(RUN, `cmp${suffix}.png`)];
  for (const row of picks) {
    const camera = `@${Math.max(row.w, row.d, row.h) * 2.45}@${row.h * 0.49}`;
    args.push(`${row.name} 원본${camera}=${join(REF, 'orig-bld', `${row.short}.glb`)}`);
    args.push(`${row.name} 개선${camera}=${join(OUT, basename(row.path))}`);
  }
  const result = spawnSync(process.execPath, args, { cwd: REF, stdio: 'inherit',
    env: { ...process.env, VIEWS: JSON.stringify([['앞', 0.55]]) } });
  if (result.status !== 0) process.exit(result.status || 1);
  console.log(join(RUN, `cmp${suffix}.png`));
} else if (mode === 'audit') {
  const summaries = [];
  let textureHashes;
  for (const row of rows) {
    const file = join(OUT, basename(row.path));
    const { buffer, json, bin } = glb(file);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    let points = 0, triangles = 0;
    const primitives = json.meshes.flatMap(mesh => mesh.primitives);
    for (const primitive of primitives) {
      const a = json.accessors[primitive.attributes.POSITION], view = json.bufferViews[a.bufferView];
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0);
      points += a.count;
      triangles += json.accessors[primitive.indices].count / 3;
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const n = bin.readFloatLE(offset + i * (view.byteStride || 12) + k * 4);
        if (!Number.isFinite(n)) throw new Error(`${row.short}: nonfinite position`);
        min[k] = Math.min(min[k], n); max[k] = Math.max(max[k], n);
      }
    }
    const size = [max[0]-min[0], max[2]-min[2], max[1]-min[1]];
    const expected = [row.w, row.d, row.h];
    if (size.some((s, i) => Math.abs(s - expected[i]) > 0.00002)) throw new Error(`${row.short}: inaccurate size ${size}`);
    if (Math.abs(min[1]) > 0.00001 || Math.abs(max[0]+min[0]) > 0.00001 || Math.abs(max[2]+min[2]) > 0.00001) throw new Error(`${row.short}: off floor / center`);
    if (points > 6000 || buffer.length > 300*1024) throw new Error(`${row.short}: exceeds budget`);
    if (json.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw new Error(`${row.short}: transparent material`);
    if ((json.textures || []).length > 4) throw new Error(`${row.short}: too many textures`);
    const images = [];
    const hashes = [];
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView];
      const pixels = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0)+view.byteLength);
      const metadata = await sharp(pixels).metadata();
      if (![128,256].includes(metadata.width) || ![128,256].includes(metadata.height) || metadata.hasAlpha) throw new Error(`${row.short}: image format`);
      images.push(`${metadata.width}x${metadata.height}`);
      hashes.push(createHash('sha256').update(pixels).digest('hex'));
    }
    if(textureHashes && JSON.stringify(textureHashes)!==JSON.stringify(hashes)) throw new Error(`${row.short}: family texture mismatch`);
    textureHashes=hashes;
    const wrapper = readFileSync(join(TOOLS, 'props', 'assets', `${row.short}.mjs`), 'utf8');
    if (wrapper !== "export { default } from './_family-nat073.mjs';\n") throw new Error(`${row.short}: wrapper contents`);
    const summary = { name: row.name, short: row.short, kb: +(statSync(file).size/1024).toFixed(1), points, triangles, size: size.map(n => +n.toFixed(4)), textures: images };
    summaries.push(summary); console.log(JSON.stringify(summary));
  }
  console.log(JSON.stringify({ verified: summaries.length, kb: [Math.min(...summaries.map(s => s.kb)), Math.max(...summaries.map(s => s.kb))], points: [Math.min(...summaries.map(s => s.points)), Math.max(...summaries.map(s => s.points))] }));
} else if (mode === 'colors') {
  const image=await sharp(join(RUN,'cmp.png')).removeAlpha().raw().toBuffer({resolveWithObject:true});
  const width=image.info.width;
  const picks=rows.filter((_,i)=>[0,4,8,9,12,14].includes(i));
  function greenStats(x,y) {
    let count=0,saturation=0;
    for(let yy=y;yy<y+360;yy++) for(let xx=x;xx<x+480;xx++) {
      const k=(yy*width+xx)*3,[r,g,b]=image.data.subarray(k,k+3);
      if(g>r*1.055 && g>b*1.12) {count++;saturation+=(g-Math.min(r,b))/g;}
    }
    return {pixels:count,saturation:saturation/count};
  }
  for(let i=0;i<picks.length;i++) {
    const original=greenStats(0,i*380),refined=greenStats(480,i*380);
    if(refined.saturation<original.saturation) throw new Error(`${picks[i].name}: refined color is less saturated`);
    console.log(JSON.stringify({name:picks[i].name,originalSaturation:+original.saturation.toFixed(3),refinedSaturation:+refined.saturation.toFixed(3),greenCoverageRatio:+(refined.pixels/original.pixels).toFixed(2)}));
  }
} else {
  throw new Error(`Unknown mode ${mode}`);
}
