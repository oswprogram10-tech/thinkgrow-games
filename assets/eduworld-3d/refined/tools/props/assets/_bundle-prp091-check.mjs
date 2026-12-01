// Scoped build / render / numerical audit for this bundle only.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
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
  for(const r of rows){
    const file=path.join(R,path.basename(r.file)),b=fs.readFileSync(file),j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
    let points=0,min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    for(const m of j.meshes)for(const p of m.primitives){const a=j.accessors[p.attributes.POSITION];points+=a.count;for(let k=0;k<3;k++){min[k]=Math.min(min[k],a.min[k]);max[k]=Math.max(max[k],a.max[k]);}}
    const size=[max[0]-min[0],max[2]-min[2],max[1]-min[1]],expected=[r.w,r.d,r.h];
    const ok=points<=6000&&b.length<=300000&&(j.textures?.length||0)<=6&&size.every((n,i)=>Math.abs(n-expected[i])<1e-6)&&Math.abs(min[1])<1e-6&&Math.abs(min[0]+max[0])<1e-6&&Math.abs(min[2]+max[2])<1e-6;
    console.log(JSON.stringify({short:r.short,bytes:b.length,KB:+(b.length/1024).toFixed(1),points,textures:j.textures?.length||0,size:size.map(v=>+v.toFixed(6)),floor:min[1],center:[(min[0]+max[0])/2,(min[2]+max[2])/2],ok}));
    if(!ok)process.exitCode=1;
  }
}else throw new Error('Unknown mode '+mode);
