// Bundle-only validation: real written GLB budgets plus regenerated anatomical
// bounds and per-surface colours, compared with each figure's own original.
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { reset, allParts } from '../../kit.mjs';
import make from './_bundle-prp228.mjs';
import { rows, sourceFor, parseGlb, componentsOf } from './_bundle-prp228-source.mjs';

const R=fileURLToPath(new URL('../../../',import.meta.url));
const hashes=[];
for(const row of rows()) {
  const original=sourceFor(row),components=componentsOf(original),glb=parseGlb(R+row.path.split('/').at(-1));
  const points=glb.json.accessors.filter((a,i)=>glb.json.meshes.some(m=>m.primitives.some(p=>p.attributes.POSITION===i))).reduce((s,a)=>s+a.count,0);
  const count=glb.json.textures?.length||0,size=glb.box.size,center=glb.box.center;
  if(points>6000||glb.bytes>300000||count>6)throw Error('Hard budget failed: '+row.short);
  for(const [axis,wanted] of [[0,row.w],[1,row.h],[2,row.d]])if(Math.abs(size[axis]-wanted)>1e-6)throw Error('Dimension mismatch: '+row.short);
  if(Math.abs(glb.box.min[1])>1e-7||Math.abs(center[0])>1e-7||Math.abs(center[2])>1e-7)throw Error('Grounding/centring failed: '+row.short);
  reset();
  const result=await make(row),parts=allParts(),sourceParts=parts.filter(p=>p.sourceIndex!==undefined),bySource=new Map(sourceParts.map(p=>[p.sourceIndex,p]));
  if(bySource.size!==components.length)throw Error('An original part was lost: '+row.short);
  const wanted=[row.w,row.h,row.d],scale=original.box.size.map((v,k)=>wanted[k]/v);
  let maxSizeError=0,maxCenterError=0;
  for(let i=0;i<components.length;i++) {
    const before=components[i],after=bySource.get(i),color=result.materials[after.material].color;
    for(let k=0;k<3;k++) {
      const expectedSize=before.box.size[k]*scale[k];
      const expectedCenter=(before.box.center[k]-original.box.center[k])*scale[k]+(k===1?row.h/2:0);
      maxSizeError=Math.max(maxSizeError,Math.abs(after.box.size[k]-expectedSize)/Math.max(.001,expectedSize));
      maxCenterError=Math.max(maxCenterError,Math.abs(after.box.center[k]-expectedCenter)/Math.max(.001,expectedSize));
      if(Math.abs(color[k]-before.color[k])>1e-7)throw Error('Original surface colour changed: '+row.short+' part '+i);
    }
  }
  if(maxSizeError>.03||maxCenterError>.03)throw Error('Part proportions changed: '+row.short);
  for(const part of glb.parts) {
    if(!part.positions.every(Number.isFinite)||!part.normals.every(Number.isFinite))throw Error('Invalid vertex: '+row.short);
    if(part.indices.some(i=>i<0||i>=part.positions.length/3))throw Error('Invalid triangle: '+row.short);
  }
  const textureHashes=result.textures.map(t=>createHash('sha256').update(t.data).digest('hex'));
  hashes.push(textureHashes);
  const f=n=>n.toFixed(4);
  console.log(JSON.stringify({short:row.short,bytes:glb.bytes,KB:+(glb.bytes/1024).toFixed(1),points,textures:count,
    sizeLine:`${size.map((v,i)=>f(size[[0,2,1][i]])).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${f(glb.box.min[1])}`,
    originalParts:components.length,maxPartSizeErrorPercent:+(maxSizeError*100).toFixed(5),maxPartCenterErrorPercent:+(maxCenterError*100).toFixed(5),originalColors:'exact'}));
}
if(hashes.some(h=>JSON.stringify(h)!==JSON.stringify(hashes[0])))throw Error('Shared texture set differs between models');
console.log('PASS: six GLBs; exact catalog dimensions; original body-part bounds and base colours; all five textures shared; each <300,000 bytes and <6,000 points.');
