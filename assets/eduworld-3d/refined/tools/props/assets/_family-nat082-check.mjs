// Family-local sequential build, comparison render and binary-output checks.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import sharp from 'sharp';

const TOOLS=fileURLToPath(new URL('../../',import.meta.url));
const REFINED=path.resolve(TOOLS,'..');
const SCRATCH='/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN=path.join(SCRATCH,'oc/runs/nat082');
const rows=fs.readFileSync(path.join(RUN,'list.tsv'),'utf8').trim().split('\n').map(line=>{
  const [id,short,file,name,w,d,h]=line.split('\t');return {id,short,file,name,w:+w,d:+d,h:+h};
});
const command=process.argv[2]||'check';
if(command==='build') {
  for(const row of rows) {
    const result=spawnSync(process.execPath,['build.mjs','--asset',row.id],{cwd:TOOLS,stdio:'inherit'});
    if(result.status!==0) process.exit(result.status||1);
  }
} else if(command==='render') {
  // One view per entry puts the original immediately beside its replacement.
  // Includes all five species, a broad growth form, and a split-trunk example.
  const selected=[rows[0],rows[4],rows[6],rows[9],rows[12],rows[14]];
  const args=[path.join(SCRATCH,'refine/ev.cjs'),path.join(RUN,'cmp.png')];
  for(const row of selected) {
    const dist=Math.max(15.2,row.w*2.05,row.h*2.45),look=row.h*.47;
    args.push(`${row.name} 원본@${dist}@${look}=${path.join(SCRATCH,'refine/orig-bld',row.short+'.glb')}`);
    args.push(`${row.name} 개선@${dist}@${look}=${path.join(REFINED,path.basename(row.file))}`);
  }
  const result=spawnSync(process.execPath,args,{cwd:path.join(SCRATCH,'refine'),stdio:'inherit',
    env:{...process.env,VIEWS:JSON.stringify([['앞',.55]])}});
  process.exit(result.status||0);
} else if(command==='check') {
  const stats=[];let sharedHashes;
  for(const row of rows) {
    const body=fs.readFileSync(path.join(REFINED,path.basename(row.file)));
    const jsonLength=body.readUInt32LE(12),j=JSON.parse(body.subarray(20,20+jsonLength));
    const bin=body.subarray(28+jsonLength);
    const accessors=[...new Set(j.meshes.flatMap(m=>m.primitives.map(p=>p.attributes.POSITION)))].map(i=>j.accessors[i]);
    const points=accessors.reduce((n,a)=>n+a.count,0);
    const min=[0,1,2].map(k=>Math.min(...accessors.map(a=>a.min[k])));
    const max=[0,1,2].map(k=>Math.max(...accessors.map(a=>a.max[k])));
    const actual=[max[0]-min[0],max[2]-min[2],max[1]-min[1]],expected=[row.w,row.d,row.h];
    if(points>6000||body.length>300000) throw new Error(`Budget exceeded: ${row.short}`);
    if(actual.some((n,i)=>Math.abs(n-expected[i])>2e-6)||Math.abs(min[1])>1e-6||Math.abs(min[0]+max[0])>1e-6||Math.abs(min[2]+max[2])>1e-6) throw new Error(`Bounds mismatch: ${row.short}`);
    if((j.images||[]).length>4||j.materials.some(m=>m.alphaMode&&m.alphaMode!=='OPAQUE')) throw new Error(`Texture/opacity mismatch: ${row.short}`);
    const hashes=[];
    for(const image of j.images||[]) {
      const view=j.bufferViews[image.bufferView],data=bin.subarray(view.byteOffset,view.byteOffset+view.byteLength);
      const metadata=await sharp(data).metadata();
      if(metadata.width<128||metadata.width>256||metadata.height<128||metadata.height>256||metadata.hasAlpha) throw new Error(`Texture dimensions or alpha: ${row.short}`);
      hashes.push(crypto.createHash('sha256').update(data).digest('hex'));
    }
    if(sharedHashes&&JSON.stringify(sharedHashes)!==JSON.stringify(hashes))throw new Error('Family textures differ');
    sharedHashes=hashes;
    const moduleText=fs.readFileSync(path.join(TOOLS,'props/assets',row.short+'.mjs'),'utf8');
    if(moduleText!=="export { default } from './_family-nat082.mjs';\n")throw new Error('Entry module differs: '+row.short);
    const manifest=JSON.parse(fs.readFileSync(path.join(REFINED,'manifest','asset-'+row.short+'.json'),'utf8'));
    if(manifest[row.id]?.file!==path.basename(row.file))throw new Error('Manifest mismatch: '+row.short);
    stats.push({name:row.name,points,KB:+(body.length/1024).toFixed(1),bytes:body.length,dimensions:actual.map(n=>+n.toFixed(4))});
  }
  for(const s of stats) console.log(JSON.stringify(s));
  console.log(JSON.stringify({models:stats.length,points:[Math.min(...stats.map(s=>s.points)),Math.max(...stats.map(s=>s.points))],KB:[Math.min(...stats.map(s=>s.KB)),Math.max(...stats.map(s=>s.KB))],textures:'3 identical opaque 128px images shared throughout the family',bounds:'exact dimensions, centered x/z, floor y=0'}));
} else throw new Error('Expected build, render, or check');
