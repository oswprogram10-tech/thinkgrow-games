import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import make, { form } from './_bundle-bld390.mjs';
import { readSource } from './_bundle-bld390-source.mjs';
import { reset, allParts, sizeCheck } from '../../kit.mjs';

const list=process.argv[2];
if(!list)throw Error('Usage: node _bundle-bld390-audit.mjs <list.tsv>');
const rows=readFileSync(list,'utf8').trim().split('\n').map(line=>{
  const [id,short,path,name,w,d,h,entrance]=line.split('\t');
  return {id,short,path,name,w:+w,d:+d,h:+h,entrance:JSON.parse(entrance)};
});
const textureHashes=[];
function near(a,b,label,tolerance=.0001) {
  if(Math.abs(a-b)>tolerance)throw Error(`${label}: ${a} != ${b}`);
}
for(const row of rows) {
  const path=resolve(import.meta.dirname,'../../../',basename(row.path));
  const raw=readFileSync(path),jsonLength=raw.readUInt32LE(12);
  const json=JSON.parse(raw.toString('utf8',20,20+jsonLength)),bin=raw.subarray(28+jsonLength);
  const indices=new Set(json.meshes.flatMap(m=>m.primitives.map(p=>p.attributes.POSITION)));
  const accessors=[...indices].map(i=>json.accessors[i]),points=accessors.reduce((sum,a)=>sum+a.count,0);
  const min=[0,1,2].map(k=>Math.min(...accessors.map(a=>a.min[k])));
  const max=[0,1,2].map(k=>Math.max(...accessors.map(a=>a.max[k])));
  const expectedMin=[-row.w/2,0,-row.d/2],expectedMax=[row.w/2,row.h,row.d/2];
  for(let k=0;k<3;k++) { near(min[k],expectedMin[k],`${row.short} min ${k}`,1e-6);near(max[k],expectedMax[k],`${row.short} max ${k}`,1e-6); }
  if(points>15000||raw.length>700*1024)throw Error(`${row.short} exceeds geometry/file budget`);
  if((json.textures?.length??0)>6)throw Error('Too many textures');
  const textures=[];
  for(const [i,image] of (json.images??[]).entries()) {
    const view=json.bufferViews[image.bufferView],bytes=bin.subarray(view.byteOffset,view.byteOffset+view.byteLength);
    const m=await sharp(bytes).metadata();
    if(m.width>(i===0?512:256)||m.height>256)throw Error('Texture dimensions exceed budget');
    textures.push({width:m.width,height:m.height,sha256:createHash('sha256').update(bytes).digest('hex')});
  }
  textureHashes.push(textures.map(t=>t.sha256).join(':'));
  reset();
  const result=await make(row),parts=allParts(),f=form(row),source=readSource(row.short);
  const wall=source.parts.find(p=>p.material===0&&Math.abs(p.color[0]-.86316)<.001&&p.box.max[1]>3);
  if(!wall)throw Error('Source hall wall missing');
  [f.left,.18,f.back].forEach((v,k)=>near(v,wall.box.min[k],`Source wall minimum ${k}`));
  [f.right,f.eave,f.front].forEach((v,k)=>near(v,wall.box.max[k],`Source wall maximum ${k}`));
  const reception=source.parts.find(p=>p.material===0&&p.box.min[1]>.17&&p.box.max[1]>2.279&&p.box.max[1]<2.281&&p.box.max[0]-p.box.min[0]>4);
  if(!reception)throw Error('Source reception missing');
  near(f.pw,reception.box.max[0]-reception.box.min[0],'Reception width');
  near(f.pd,reception.box.max[2]-reception.box.min[2],'Reception depth');
  near(f.pf,reception.box.max[2],'Reception front');
  const canopy=source.parts.find(p=>p.material===1&&Math.abs(p.color[0]-.28315)<.001);
  near(f.pw+.25,canopy.box.max[0]-canopy.box.min[0],'Canopy width');
  near(.70,canopy.box.max[2]-canopy.box.min[2],'Canopy depth');
  const upper=source.parts.find(p=>p.box.max[1]>6.79&&p.positions.length/3===90);
  near(f.upperX-f.upperW/2,upper.box.min[0],'Upper roof left');
  near(f.upperX+f.upperW/2,upper.box.max[0],'Upper roof right');
  near(f.upperBack,upper.box.min[2],'Upper roof back');near(f.upperFront,upper.box.max[2],'Upper roof front');
  for(let i=0;i<upper.positions.length;i+=3) {
    const [x,y]=upper.positions.slice(i,i+3);
    if(y>4.81)near(y,4.8+2*(1-Math.abs(x-f.upperX)/(f.upperW/2)),'Upper gable slope');
  }
  const door=parts.find(p=>result.materials[p.material].name==='door'&&Math.abs(p.box.max[1]-1.58)<1e-6&&Math.abs(p.box.max[2]-row.entrance.z)<1e-6);
  if(!door)throw Error('Entrance leaf not at the catalog marker');
  near((door.box.min[0]+door.box.max[0])/2,row.entrance.x,'Door center x');
  if(!door.normals.some((v,i)=>i%3===2&&v===1))throw Error('Door does not face +z');
  console.log(JSON.stringify({short:row.short,KB:+(raw.length/1024).toFixed(1),points,
    textures:textures.map(t=>`${t.width}x${t.height}`),size:sizeCheck(row).line,
    centered:true,ground:0,entrance:row.entrance,bake:result.bake,sourceMassing:'matched'},null,2));
}
if(new Set(textureHashes).size!==1)throw Error('Bundle textures are not shared identically');
console.log('PASS: four exact centered bounds, entrances, source massing, budgets, and three identical shared textures.');
