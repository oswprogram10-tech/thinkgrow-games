import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { SOURCE } from './_bundle-prp139-textures.mjs';

const scratch='/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const out=new URL('../../../',import.meta.url).pathname;
const rows=fs.readFileSync(`${scratch}/oc/runs/prp139/list.tsv`,'utf8').trim().split('\n').map(line=>line.split('\t'));
let failed=false;
for(const [id,short,file,name,w,d,h] of rows){
  const b=fs.readFileSync(path.join(out,path.basename(file))),len=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+len)),bin=b.subarray(28+len);
  const indices=[...new Set(j.meshes.flatMap(m=>m.primitives.map(p=>p.attributes.POSITION)))];
  const points=indices.reduce((n,i)=>n+j.accessors[i].count,0),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const i of indices){
    const a=j.accessors[i],v=j.bufferViews[a.bufferView];
    for(let n=0;n<a.count;n++)for(let k=0;k<3;k++){
      const x=bin.readFloatLE((v.byteOffset||0)+(a.byteOffset||0)+n*(v.byteStride||12)+k*4);
      if(!Number.isFinite(x))throw Error(`Non-finite position in ${short}`);
      lo[k]=Math.min(lo[k],x);hi[k]=Math.max(hi[k],x);
    }
  }
  const target=[+w,+h,+d],dims=hi.map((v,k)=>v-lo[k]);
  const textures=j.textures?.length||0;
  const imageStats=[];
  for(const im of j.images||[]){
    const v=j.bufferViews[im.bufferView],bytes=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength),s=await sharp(bytes).stats(),m=await sharp(bytes).metadata();
    imageStats.push({size:[m.width,m.height],rgb:s.channels.slice(0,3).map(c=>+c.mean.toFixed(1))});
  }
  const boundsOK=dims.every((v,k)=>Math.abs(v-target[k])<1e-6)&&Math.abs(lo[1])<1e-7&&Math.abs(lo[0]+hi[0])<1e-7&&Math.abs(lo[2]+hi[2])<1e-7;
  const ok=points<=6000&&b.length<=300000&&textures<=6&&boundsOK;
  failed ||= !ok;
  console.log(JSON.stringify({short,name,bytes:b.length,KB:+(b.length/1024).toFixed(1),points,textures,size:`${dims[0].toFixed(4)} x ${dims[2].toFixed(4)} x ${dims[1].toFixed(4)} (catalog ${w} x ${d} x ${h}), floor at ${lo[1].toFixed(4)}`,boundsOK,sourceRGB:SOURCE[short],images:imageStats,ok}));
}
if(failed)process.exitCode=1;
