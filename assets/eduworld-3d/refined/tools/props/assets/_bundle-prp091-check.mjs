// Scoped build / render / numerical audit for this bundle only.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
const T=fileURLToPath(new URL('../..',import.meta.url));
const R=path.dirname(T);
const S='/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run=path.join(S,'oc/runs/prp091'),refine=path.join(S,'refine');
const rows=fs.readFileSync(path.join(run,'list.tsv'),'utf8').trim().split('\n').map(l=>{
  const [id,short,file,name,w,d,h]=l.split('\t');return {id,short,file,name,w:+w,d:+d,h:+h};
});
const mode=process.argv[2]||'audit';
if(mode==='build'){
  for(const r of rows){const p=spawnSync(process.execPath,['build.mjs','--asset',r.id],{cwd:T,stdio:'inherit'});if(p.status!==0)process.exit(p.status||1);}
}else if(mode==='render'){
  const args=[path.join(refine,'ev.cjs'),path.join(run,'cmp.png')];
  for(const r of rows){
    args.push(`${r.name} 원본@2.4@0.52=orig-bld/${r.short}.glb`,`${r.name} 개선@2.4@0.52=${path.join(R,path.basename(r.file))}`);
  }
  const p=spawnSync(process.execPath,args,{cwd:refine,stdio:'inherit'});process.exit(p.status||0);
}else if(mode==='audit'){
  let sharedHashes;
  const linear=v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4;
  const unpack=b=>{const len=b.readUInt32LE(12);return {j:JSON.parse(b.subarray(20,20+len)),bin:b.subarray(28+len)};};
  const float=(g,ai,i,k)=>{const a=g.j.accessors[ai],v=g.j.bufferViews[a.bufferView],n=a.type==='VEC4'?4:3;return g.bin.readFloatLE((v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||n*4)+4*k);};
  for(const r of rows){
    const file=path.join(R,path.basename(r.file)),b=fs.readFileSync(file),g=unpack(b),{j}=g;
    let points=0,min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    let finite=true;
    for(const m of j.meshes)for(const p of m.primitives){
      const a=j.accessors[p.attributes.POSITION];points+=a.count;
      for(let i=0;i<a.count;i++)for(let k=0;k<3;k++){
        const v=float(g,p.attributes.POSITION,i,k);finite&&=Number.isFinite(v)&&Number.isFinite(float(g,p.attributes.NORMAL,i,k));
        min[k]=Math.min(min[k],v);max[k]=Math.max(max[k],v);
      }
    }
    const size=[max[0]-min[0],max[2]-min[2],max[1]-min[1]],expected=[r.w,r.d,r.h];
    const images=j.images.map(im=>{const v=j.bufferViews[im.bufferView];return g.bin.subarray(v.byteOffset,v.byteOffset+v.byteLength);});
    const hashes=images.map(im=>createHash('sha256').update(im).digest('hex'));
    sharedHashes??=hashes;
    const sharedTextures=hashes.every((h,i)=>h===sharedHashes[i]);
    const original=unpack(fs.readFileSync(path.join(refine,'orig-bld',r.short+'.glb'))),ci=original.j.meshes[0].primitives[0].attributes.COLOR_0;
    const checks=r.short.includes('desk')?[[0,0],[1,84],[2,original.j.accessors[ci].count-1]]:[[0,108],[3,0]];
    let maxColourError=0;
    for(const [mi,vi]of checks){
      const p=j.materials[mi].pbrMetallicRoughness,stats=await sharp(images[j.textures[p.baseColorTexture.index].source]).stats();
      for(let k=0;k<3;k++){
        const actual=linear(stats.channels[k].mean)*p.baseColorFactor[k],expected=float(original,ci,vi,k);
        maxColourError=Math.max(maxColourError,Math.abs(actual/expected-1));
      }
    }
    const ok=finite&&sharedTextures&&maxColourError<1e-7&&points<=6000&&b.length<=300000&&(j.textures?.length||0)<=6&&size.every((n,i)=>Math.abs(n-expected[i])<1e-6)&&Math.abs(min[1])<1e-6&&Math.abs(min[0]+max[0])<1e-6&&Math.abs(min[2]+max[2])<1e-6;
    console.log(JSON.stringify({short:r.short,bytes:b.length,KB:+(b.length/1024).toFixed(1),points,textures:j.textures?.length||0,size:size.map(v=>+v.toFixed(6)),floor:min[1],center:[(min[0]+max[0])/2,(min[2]+max[2])/2],finite,sharedTextures,maxColourError:+maxColourError.toFixed(9),ok}));
    if(!ok)process.exitCode=1;
  }
}else throw new Error('Unknown mode '+mode);
