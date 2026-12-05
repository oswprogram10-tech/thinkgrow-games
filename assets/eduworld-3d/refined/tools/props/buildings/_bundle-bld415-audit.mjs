import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { readModel } from './_bundle-bld415-source.mjs';

const root=fileURLToPath(new URL('../../../',import.meta.url));
const expected=[[9.65,9.65,23.635],[5.8,5.8,23.95],[7.8211,7.6,36],[9.4,9.4,22.85]];
const names=['에펠탑','N서울타워','도쿄 스카이트리','도쿄타워'];
const entrances=[[0,0],[0,1.415],[-.11055,3.64876],[0,0]];
let bad=false;
for(let i=1;i<=4;i++) {
  const file=`${root}/ew3d-landmark-twr-0${i}-v1.glb`,model=readModel(file),j=model.json;
  const points=j.meshes.flatMap(m=>m.primitives).reduce((s,p)=>s+j.accessors[p.attributes.POSITION].count,0);
  const {min,max}=model.box,size=[max[0]-min[0],max[2]-min[2],max[1]-min[1]];
  const center=[(max[0]+min[0])/2,(max[2]+min[2])/2];
  const geometryValid=model.parts.every(p=>p.positions.every(Number.isFinite)&&p.normals.every(Number.isFinite)&&p.indices.every(v=>v>=0&&v<p.positions.length/3));
  const doorMaterial=j.materials.findIndex(m=>m.name==='bld415 saturated entrance glass'),[ex,ez]=entrances[i-1];
  let entranceValid=false;
  for(const p of model.parts.filter(p=>p.material===doorMaterial))for(let t=0;t<p.indices.length;t+=3){
    const vs=p.indices.slice(t,t+3),ps=vs.map(v=>p.positions.slice(v*3,v*3+3));
    if(ps.every(v=>Math.abs(v[2]-ez)<1e-5)&&ps.some(v=>v[0]<ex)&&ps.some(v=>v[0]>ex)&&ps.some(v=>v[1]>1.8)&&vs.every(v=>p.normals[v*3+2]>.99))entranceValid=true;
  }
  const texSizes=await Promise.all((j.images||[]).map(async image=>{
    const data=readFileSync(file),length=data.readUInt32LE(12),view=j.bufferViews[image.bufferView];
    const start=28+length+(view.byteOffset||0),bytes=data.subarray(start,start+view.byteLength);
    const {width,height}=await sharp(bytes).metadata();return [width,height];
  }));
  const textureValid=texSizes.every(([w,h],i)=>w<=(i===0?512:256)&&h<=256);
  const good=points<=15000&&model.bytes<=700*1024&&(j.textures||[]).length<=6&&Math.abs(min[1])<1e-6&&center.every(v=>Math.abs(v)<1e-5)&&size.every((v,k)=>Math.abs(v-expected[i-1][k])<1e-5)&&geometryValid&&textureValid&&entranceValid;
  console.log(JSON.stringify({model:names[i-1],file:file.split('/').at(-1),KB:+(model.bytes/1024).toFixed(2),points,textures:(j.textures||[]).length,textureSizes:texSizes,size:size.map(v=>+v.toFixed(6)),floor:min[1],center,entranceValid,valid:good}));
  bad||=!good;
}
if(bad)process.exitCode=1;
