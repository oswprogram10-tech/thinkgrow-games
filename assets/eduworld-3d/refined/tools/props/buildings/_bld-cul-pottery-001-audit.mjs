import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = new URL('../../../ew3d-bld-cul-pottery-001-v1.glb', import.meta.url);
const bytes = readFileSync(file);
const jsonLength = bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20,20+jsonLength).toString());
const bin = bytes.subarray(28+jsonLength);
const primitives = gltf.meshes.flatMap(m=>m.primitives);
const points = primitives.reduce((n,p)=>n+gltf.accessors[p.attributes.POSITION].count,0);
const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
for(const p of primitives) {
  const a=gltf.accessors[p.attributes.POSITION];
  for(let i=0;i<3;i++){min[i]=Math.min(min[i],a.min[i]);max[i]=Math.max(max[i],a.max[i]);}
}
const images=[];
for(const image of gltf.images??[]) {
  const view=gltf.bufferViews[image.bufferView];
  const metadata=await sharp(bin.subarray(view.byteOffset,view.byteOffset+view.byteLength)).metadata();
  images.push({width:metadata.width,height:metadata.height});
}
const result={bytes:bytes.length,KB:Number((bytes.length/1024).toFixed(2)),points,textures:gltf.textures?.length??0,images,min,max,size:{w:max[0]-min[0],d:max[2]-min[2],h:max[1]-min[1]}};
console.log(JSON.stringify(result,null,2));
if(points>10000||bytes.length>450*1024||(gltf.textures?.length??0)>6)process.exitCode=1;
