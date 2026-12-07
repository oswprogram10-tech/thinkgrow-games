// Read-only verification of the six final GLBs, including actual float vertices.
// Run from tools: node props/assets/_bundle-prp106-check.mjs
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import sharp from 'sharp';
import { assetRow } from '../../build.mjs';

const shorts=[
  'seasonal-reward-trophy-003','seasonal-reward-trophy-001','seasonal-reward-trophy-002',
  'seasonal-reward-hangingdecor-003','seasonal-reward-hangingdecor-002','seasonal-reward-hangingdecor-001',
];
let textureHashes;
for(const short of shorts) {
  const row=assetRow('model:ew3d-'+short),file=new URL('../../../'+basename(row.path),import.meta.url);
  const data=readFileSync(file),jsonLength=data.readUInt32LE(12),json=JSON.parse(data.toString('utf8',20,20+jsonLength)),bin=28+jsonLength;
  let points=0;
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const mesh of json.meshes)for(const primitive of mesh.primitives) {
    const a=json.accessors[primitive.attributes.POSITION],v=json.bufferViews[a.bufferView];
    if(a.componentType!==5126||a.type!=='VEC3')throw Error(short+': unsupported positions');
    points+=a.count;
    for(let i=0;i<a.count;i++)for(let k=0;k<3;k++) {
      const x=data.readFloatLE(bin+(v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||12)+k*4);
      if(!Number.isFinite(x))throw Error(short+': non-finite position');
      min[k]=Math.min(min[k],x);max[k]=Math.max(max[k],x);
    }
  }
  const size=[max[0]-min[0],max[2]-min[2],max[1]-min[1]],target=[row.w,row.d,row.h];
  if(points>6000||data.length>300000||(json.textures||[]).length>6)throw Error(short+': hard budget exceeded');
  if(size.some((v,k)=>Math.abs(v-target[k])>1e-6)||Math.abs(min[1])>1e-6||Math.abs(min[0]+max[0])>1e-6||Math.abs(min[2]+max[2])>1e-6)
    throw Error(short+': incorrect actual bounds or origin');
  if(json.materials.some(m=>m.alphaMode&&m.alphaMode!=='OPAQUE'))throw Error(short+': transparent material');
  const hashes=[];
  for(const image of json.images) {
    const v=json.bufferViews[image.bufferView],bytes=data.subarray(bin+(v.byteOffset||0),bin+(v.byteOffset||0)+v.byteLength);
    const metadata=await sharp(bytes).metadata();
    if(metadata.width>512||metadata.height>512||metadata.hasAlpha)throw Error(short+': texture size or alpha violation');
    hashes.push(createHash('sha256').update(bytes).digest('hex'));
  }
  if(textureHashes&&hashes.some((hash,i)=>hash!==textureHashes[i]))throw Error(short+': shared texture mismatch');
  textureHashes=hashes;
  const f=v=>v.toFixed(3);
  console.log(`${short}: ${(data.length/1024).toFixed(1)} KB (${data.length} bytes), ${points} points, ${json.textures.length} textures | ${size.map(f).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${f(min[1])} | PASS`);
}
console.log('All six: exact bounds, centred, y = 0; six identical shared opaque textures, at most 512 px; all hard limits pass.');
