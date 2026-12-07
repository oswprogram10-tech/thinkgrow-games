import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root=fileURLToPath(new URL('../../../',import.meta.url));
const rows=[['529',5,3,3.0395],['169',5,3,1.8],['170',5,3,2.4],['540',5,3,1.8],['536',5,3.2,1.5],['521',5,3,1.8]];
let failed=false,shared;
for(const [id,w,d,h] of rows) {
  const short=`fac-mf-${id}-v1`,b=readFileSync(`${root}ew3d-${short}.glb`);
  const length=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+length)),binStart=length+28;
  const accessors=j.meshes.flatMap(m=>m.primitives.map(p=>j.accessors[p.attributes.POSITION]));
  const points=accessors.reduce((sum,a)=>sum+a.count,0);
  const min=[0,1,2].map(k=>Math.min(...accessors.map(a=>a.min[k]))),max=[0,1,2].map(k=>Math.max(...accessors.map(a=>a.max[k])));
  const size=[max[0]-min[0],max[2]-min[2],max[1]-min[1]],target=[w,d,h];
  const hashes=j.images.map(image=>{
    const v=j.bufferViews[image.bufferView];
    return createHash('sha256').update(b.subarray(binStart+v.byteOffset,binStart+v.byteOffset+v.byteLength)).digest('hex');
  });
  shared??=hashes;
  const textureMatch=JSON.stringify(shared)===JSON.stringify(hashes);
  const ok=points<=10000&&b.length<=450*1024&&j.textures.length<=6&&textureMatch&&
    size.every((v,k)=>Math.abs(v-target[k])<0.00001)&&Math.abs(min[1])<0.00001&&
    Math.abs(min[0]+max[0])<0.00001&&Math.abs(min[2]+max[2])<0.00001;
  failed ||= !ok;
  console.log(`${ok?'PASS':'FAIL'} ${short}: ${(b.length/1024).toFixed(1)} KB | ${points} points | ${size.map(v=>v.toFixed(4)).join(' x ')} (catalog ${target.join(' x ')}), floor ${min[1].toFixed(4)} | ${j.textures.length} shared textures`);
}
if(failed) process.exitCode=1;
