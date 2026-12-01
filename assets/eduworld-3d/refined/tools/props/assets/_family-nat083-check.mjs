// Family-only sequential build, comparison and binary GLB validation.
import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const TOOLS = resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const OUTPUT = resolve(TOOLS,'..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = SCRATCH+'/oc/runs/nat083';
const REFINE = SCRATCH+'/refine';
const rows = readFileSync(RUN+'/list.tsv','utf8').trim().split('\n').map(line => {
  const [id,short,path,name,w,d,h] = line.split('\t');
  return {id,short,path,name,w:+w,d:+d,h:+h};
});

function run(file,args,cwd,env = {}) {
  const result = spawnSync(process.execPath,[file,...args],{cwd,env:{...process.env,...env},stdio:'inherit'});
  if (result.status !== 0) throw new Error('Command failed: '+[file,...args].join(' '));
}

function parse(file) {
  const data = readFileSync(file);
  if (data.readUInt32LE(0)!==0x46546c67) throw new Error('Invalid GLB '+file);
  const jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20,20+jsonLength).toString());
  const bin = data.subarray(28+jsonLength);
  return {data,json,bin};
}

const mode = process.argv[2] || 'check';
const selected = process.argv.slice(3).filter(s => /^\d+$/.test(s)).map(Number);
const selection = selected.length ? selected.map(i => rows[i]) : rows;
if (mode === 'build') {
  for (const row of selection) run(resolve(TOOLS,'build.mjs'),['--asset',row.id],TOOLS);
} else if (mode === 'render') {
  const indices = selected.length ? selected : [0,4,8,9,14];
  const args = [RUN+'/cmp.png'];
  for (const index of indices) {
    const row = rows[index], label = row.name.replace(' · ',' ');
    const dist = Math.max(row.w,row.d,row.h)*2.55;
    args.push(`${label} 원본@${dist}@${row.h*.49}=${REFINE}/orig-bld/${row.short}.glb`,
      `${label} 개선@${dist}@${row.h*.49}=${OUTPUT}/${basename(row.path)}`);
  }
  run(REFINE+'/ev.cjs',args,REFINE,{VIEWS:JSON.stringify([['앞',.55]])});
} else if (mode === 'check' || mode === 'originals') {
  const results = [], textureHashes = new Map();
  for (const row of selection) {
    const file = mode === 'originals' ? `${REFINE}/orig-bld/${row.short}.glb` : `${OUTPUT}/${basename(row.path)}`;
    const {data,json,bin} = parse(file);
    const min = [Infinity,Infinity,Infinity], max = [-Infinity,-Infinity,-Infinity];
    let points = 0, triangles = 0;
    const positionAccessors = new Set();
    for (const mesh of json.meshes || []) for (const p of mesh.primitives) {
      const a = json.accessors[p.attributes.POSITION];
      if (!positionAccessors.has(p.attributes.POSITION)) { points += a.count; positionAccessors.add(p.attributes.POSITION); }
      triangles += (p.indices === undefined ? a.count : json.accessors[p.indices].count)/3;
      const view = json.bufferViews[a.bufferView], stride = view.byteStride || 12;
      if (a.componentType !== 5126) throw new Error('Expected floating point positions');
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const v = bin.readFloatLE((view.byteOffset || 0)+(a.byteOffset || 0)+i*stride+k*4);
        if (!Number.isFinite(v)) throw new Error('Non-finite vertex');
        min[k] = Math.min(min[k],v); max[k] = Math.max(max[k],v);
      }
    }
    const dimensions = max.map((v,k) => v-min[k]);
    const expected = [row.w,row.h,row.d];
    const images = [];
    for (const [i,image] of (json.images || []).entries()) {
      const view = json.bufferViews[image.bufferView];
      const bytes = bin.subarray(view.byteOffset || 0,(view.byteOffset || 0)+view.byteLength);
      const meta = await sharp(bytes).metadata();
      const hash = createHash('sha256').update(bytes).digest('hex');
      if (!textureHashes.has(i)) textureHashes.set(i,new Set());
      textureHashes.get(i).add(hash);
      images.push({width:meta.width,height:meta.height,alpha:!!meta.hasAlpha});
    }
    if (mode === 'check') {
      if (points>6000 || data.length>300000) throw new Error('Budget failed '+row.short);
      if (images.length>4 || images.some(i => i.width<128 || i.height<128 || i.width>256 || i.height>256 || i.alpha)) throw new Error('Texture rule failed');
      if (json.materials.some(m => m.alphaMode && m.alphaMode!=='OPAQUE')) throw new Error('Alpha material');
      if (dimensions.some((v,k) => Math.abs(v-expected[k])>.000005)) throw new Error('Bounds mismatch '+row.short);
      if (Math.abs(min[1])>.000001 || Math.abs(min[0]+max[0])>.000001 || Math.abs(min[2]+max[2])>.000001) throw new Error('Floor/centering mismatch');
      const wrapper = readFileSync(resolve(TOOLS,'props/assets',row.short+'.mjs'),'utf8');
      if (wrapper!=="export { default } from './_family-nat083.mjs';\n") throw new Error('Wrapper mismatch');
    }
    const item = {name:row.name,short:row.short,bytes:data.length,KB:+(data.length/1024).toFixed(2),points,
      triangles,w:+dimensions[0].toFixed(6),d:+dimensions[2].toFixed(6),h:+dimensions[1].toFixed(6),floor:min[1],textures:images};
    results.push(item);
    console.log(JSON.stringify(item));
  }
  console.log(JSON.stringify({models:results.length,KB:[Math.min(...results.map(r=>r.KB)),Math.max(...results.map(r=>r.KB))],
    bytes:[Math.min(...results.map(r=>r.bytes)),Math.max(...results.map(r=>r.bytes))],
    points:[Math.min(...results.map(r=>r.points)),Math.max(...results.map(r=>r.points))],
    textureVersions:[...textureHashes].map(([index,hashes])=>({index,unique:hashes.size})),status:'PASS'}));
} else {
  throw new Error('Unknown mode '+mode);
}
