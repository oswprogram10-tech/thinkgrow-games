import {readFileSync,statSync} from 'node:fs';
import sharp from 'sharp';

const file=process.argv[2] || new URL('../../../ew3d-bld-ind-juicepress-001-v1.glb',import.meta.url);
const bytes=readFileSync(file);
if(bytes.readUInt32LE(0)!==0x46546c67) throw Error('Not a GLB');
const jsonLength=bytes.readUInt32LE(12);
const gltf=JSON.parse(bytes.subarray(20,20+jsonLength));
const binary=bytes.subarray(28+jsonLength);
let points=0,triangles=0;
const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
for(const mesh of gltf.meshes) for(const primitive of mesh.primitives) {
  const a=gltf.accessors[primitive.attributes.POSITION];
  points+=a.count;
  triangles+=(gltf.accessors[primitive.indices]?.count||0)/3;
  for(let k=0;k<3;k++) {min[k]=Math.min(min[k],a.min[k]);max[k]=Math.max(max[k],a.max[k]);}
}
const images=[];
for(const image of gltf.images||[]) {
  const v=gltf.bufferViews[image.bufferView];
  const info=await sharp(binary.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)).metadata();
  images.push({width:info.width,height:info.height,bytes:v.byteLength});
}
const report={file:String(file),bytes:statSync(file).size,KB:statSync(file).size/1024,
  points,triangles,textures:(gltf.textures||[]).length,images,bounds:{min,max},
  size:{w:max[0]-min[0],d:max[2]-min[2],h:max[1]-min[1]},
  opaque:gltf.materials.every(m=>!m.alphaMode||m.alphaMode==='OPAQUE')};
console.log(JSON.stringify(report,null,2));
if(points>10000||bytes.length>450*1024||(gltf.textures||[]).length>6||
  images.some(i=>i.width>512||i.height>512)||min[1]<-.005||Math.abs(max[1]-5.88)>.005)
  throw Error('Building budget or bounds failed');
