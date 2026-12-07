// Read-only audit for this bundle, including actual POSITION bounds and texture reuse.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root=fileURLToPath(new URL('../../../',import.meta.url));
const specs=[
  ['452',3.6,3,1.85],['218',3.753,3,1.65],['184',3.6,3,1.65],
  ['200',2.648,2.3,1.65],['458',5,4,1.7],['241',3.6,3,1.865],
];
let failures=0,firstImages;
for(const [short,w,d,h]of specs) {
  const file=`ew3d-fac-mf-${short}-v1.glb`,b=readFileSync(root+file);
  const jsonLength=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+jsonLength)),binStart=28+jsonLength;
  const ps=j.meshes.flatMap(m=>m.primitives),positions=ps.map(p=>j.accessors[p.attributes.POSITION]);
  const points=positions.reduce((s,a)=>s+a.count,0);
  const min=[0,1,2].map(k=>Math.min(...positions.map(a=>a.min[k])));
  const max=[0,1,2].map(k=>Math.max(...positions.map(a=>a.max[k])));
  const got=[max[0]-min[0],max[2]-min[2],max[1]-min[1]],want=[w,d,h];
  const hashes=j.images.map(im=>{const v=j.bufferViews[im.bufferView];return createHash('sha256').update(b.subarray(binStart+(v.byteOffset||0),binStart+(v.byteOffset||0)+v.byteLength)).digest('hex');});
  firstImages??=hashes;
  const reused=hashes.every((v,i)=>v===firstImages[i]);
  const valid=points<=10000&&b.length<=450*1024&&j.textures.length<=6&&got.every((v,k)=>Math.abs(v-want[k])<.00001)&&Math.abs(min[1])<.00001&&Math.abs(max[0]+min[0])<.00001&&Math.abs(max[2]+min[2])<.00001&&reused;
  if(!valid)failures++;
  console.log(JSON.stringify({file,KB:+(b.length/1024).toFixed(1),bytes:b.length,points,textures:j.textures.length,size:got.map(v=>+v.toFixed(6)),floor:+min[1].toFixed(6),center:[+(max[0]+min[0]).toFixed(6),+(max[2]+min[2]).toFixed(6)],sharedTextures:reused,valid}));
}
if(failures)process.exitCode=1;
