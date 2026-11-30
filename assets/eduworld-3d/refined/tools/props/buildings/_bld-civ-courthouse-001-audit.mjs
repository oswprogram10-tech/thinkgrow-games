// Binary GLB verification, kept local to this building's permitted helper prefix.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
const path = new URL('../../../ew3d-bld-civ-courthouse-001-v1.glb',import.meta.url);
const b = readFileSync(path), jsonBytes = b.readUInt32LE(12), g = JSON.parse(b.subarray(20,20+jsonBytes));
const bin = 28+jsonBytes, primitives = g.meshes.flatMap(m=>m.primitives);
const positions = primitives.map(p=>g.accessors[p.attributes.POSITION]);
const pointCount = positions.reduce((sum,a)=>sum+a.count,0);
const min = [0,1,2].map(k=>Math.min(...positions.map(a=>a.min[k]))), max = [0,1,2].map(k=>Math.max(...positions.map(a=>a.max[k])));
const textures = [];
for (const image of g.images ?? []) {
  const v = g.bufferViews[image.bufferView], meta = await sharp(b.subarray(bin+v.byteOffset,bin+v.byteOffset+v.byteLength)).metadata();
  textures.push({width:meta.width,height:meta.height,format:meta.format});
}
let badNumbers = 0;
for (const a of positions) {
  const v = g.bufferViews[a.bufferView], offset = bin+(v.byteOffset??0)+(a.byteOffset??0);
  for (let i = 0; i < a.count*3; i++) if (!Number.isFinite(b.readFloatLE(offset+i*4))) badNumbers++;
}
const report = {bytes:b.length,KB:+(b.length/1024).toFixed(2),pointCount,textureCount:g.textures.length,textures,min,max,size:{w:max[0]-min[0],d:max[2]-min[2],h:max[1]-min[1]},badNumbers};
console.log(JSON.stringify(report,null,2));
if (pointCount>10000 || b.length>450*1024 || g.textures.length>6 || badNumbers || Math.abs(min[1])>.00001 || Math.abs((max[0]-min[0])-4.96)>.0001 || Math.abs((max[2]-min[2])-4.56)>.0001 || Math.abs((max[1]-min[1])-5.92)>.0001) process.exitCode=1;
