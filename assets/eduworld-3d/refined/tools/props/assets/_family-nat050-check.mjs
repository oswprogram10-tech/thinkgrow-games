// Family-scoped build, comparison, and binary-budget checks. No shared files are edited.
import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const HERE=fileURLToPath(new URL('.',import.meta.url));
const TOOLS=fileURLToPath(new URL('../../',import.meta.url));
const REFINED=join(TOOLS,'..');
const SCRATCH='/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN=join(SCRATCH,'oc/runs/nat050');
const rows=readFileSync(join(RUN,'list.tsv'),'utf8').trim().split('\n').map(line=>{
  const [id,short,path,name,w,d,h]=line.split('\t'); return {id,short,path,name,w:+w,d:+d,h:+h};
});
const command=process.argv[2]||'check';
function run(file,args,options={}) {
  const result=spawnSync(process.execPath,[file,...args],{stdio:'inherit',...options});
  if(result.status!==0) throw new Error(`${basename(file)} failed: ${result.status}`);
}
function glb(file) {
  const b=readFileSync(file), length=b.readUInt32LE(12), json=JSON.parse(b.subarray(20,20+length).toString());
  return {b,json,bin:20+length+8};
}
if(command==='build') {
  const selected=process.argv[3]?process.argv[3].split(',').map(Number):rows.map((_,i)=>i);
  for(const i of selected) run(join(TOOLS,'build.mjs'),['--asset',rows[i].id],{cwd:TOOLS});
} else if(command==='render') {
  const selection=process.argv[3]||'first';
  const indices=selection==='second'?[2,10,12,16,18,22]:selection==='other-spread'?[3,5,11,13,19,21]:selection==='final'?[1,7,9,15,17,23]:[0,4,6,8,14,20];
  const args=[join(RUN,'cmp.png')];
  for(const i of indices) {
    const r=rows[i], distance=Math.max(r.h*2.7,r.w*2.0,r.d*2.0).toFixed(3), look=(r.h*.48).toFixed(3);
    args.push(`${r.name} 원본@${distance}@${look}=${join(SCRATCH,'refine/orig-bld',r.short+'.glb')}`);
    args.push(`${r.name} 개선@${distance}@${look}=${join(REFINED,basename(r.path))}`);
  }
  const views=process.argv[4]==='back'?'[["뒤",3.84]]':'[["앞",0.55]]';
  run(join(SCRATCH,'refine/ev.cjs'),args,{cwd:join(SCRATCH,'refine'),env:{...process.env,VIEWS:views}});
  console.log(join(RUN,'cmp.png'));
} else if(command==='check') {
  const results=[], textureHashes=new Set(); let maxError=0;
  for(const r of rows) {
    const file=join(REFINED,basename(r.path)), {b,json:g,bin}=glb(file), pos=g.meshes.flatMap(m=>m.primitives.map(p=>g.accessors[p.attributes.POSITION]));
    const points=pos.reduce((n,a)=>n+a.count,0), lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(const a of pos) {
      const v=g.bufferViews[a.bufferView], offset=bin+(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||12;
      for(let i=0;i<a.count;i++) for(let k=0;k<3;k++) {
        const value=b.readFloatLE(offset+i*stride+k*4);
        if(!Number.isFinite(value)) throw new Error(`Nonfinite geometry in ${r.short}`);
        lo[k]=Math.min(lo[k],value); hi[k]=Math.max(hi[k],value);
      }
    }
    const wanted=[r.w,r.h,r.d],error=Math.max(...wanted.map((v,k)=>Math.abs(hi[k]-lo[k]-v)),Math.abs(lo[1]),Math.abs(hi[0]+lo[0]),Math.abs(hi[2]+lo[2]));
    maxError=Math.max(maxError,error);
    if(points>4000||b.length>200*1024||error>1e-6) throw new Error(`Budget or bounds failure: ${r.short} points=${points} bytes=${b.length} error=${error}`);
    if((g.images||[]).length>4) throw new Error('Texture count exceeds four');
    for(const image of g.images||[]) {
      const v=g.bufferViews[image.bufferView],data=b.subarray(bin+(v.byteOffset||0),bin+(v.byteOffset||0)+v.byteLength), meta=await sharp(data).metadata();
      if(meta.width<128||meta.width>256||meta.height<128||meta.height>256||meta.hasAlpha) throw new Error(`Invalid texture in ${r.short}`);
      textureHashes.add(createHash('sha256').update(data).digest('hex'));
    }
    for(const m of g.materials) if((m.alphaMode&&m.alphaMode!=='OPAQUE')||m.pbrMetallicRoughness.roughnessFactor!==1||m.pbrMetallicRoughness.baseColorFactor[3]!==1) throw new Error(`Material is not opaque matte: ${r.short}`);
    if(readFileSync(join(HERE,r.short+'.mjs'),'utf8')!=="export { default } from './_family-nat050.mjs';\n") throw new Error(`Unexpected entry script ${r.short}`);
    const manifest=JSON.parse(readFileSync(join(REFINED,'manifest','asset-'+r.short+'.json'),'utf8'));
    if(manifest[r.id]?.file!==basename(r.path)) throw new Error(`Manifest mismatch ${r.short}`);
    results.push({name:r.name,short:r.short,KB:+(statSync(file).size/1024).toFixed(1),points,size:`${r.w} x ${r.d} x ${r.h}`});
  }
  console.table(results.map(({name,KB,points,size})=>({name,KB,points,size})));
  console.log(JSON.stringify({models:results.length,KB:[Math.min(...results.map(r=>r.KB)),Math.max(...results.map(r=>r.KB))],points:[Math.min(...results.map(r=>r.points)),Math.max(...results.map(r=>r.points))],maximumBoundsError:maxError,uniqueFamilyTextures:textureHashes.size},null,2));
} else throw new Error(`Unknown command ${command}`);
