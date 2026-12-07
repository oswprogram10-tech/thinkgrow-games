// Read-only bundle audit; --comparison-grid rearranges only the requested cmp.png.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const scratch='/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run=path.join(scratch,'oc/runs/prp175');
const refined=new URL('../../../',import.meta.url);
const rows=(await fs.readFile(path.join(run,'list.tsv'),'utf8')).trim().split('\n').map(l=>{
  const [id,short,file,name,w,d,h]=l.split('\t');return {id,short,file,name,w:+w,d:+d,h:+h};
});
if(process.argv.includes('--comparison-grid')) {
  // ev.html's 360px image plus its measured 18px Korean label; order each row as
  // original +z, refined +z, original -z, refined -z.
  const file=path.join(run,'cmp.png'),image=await fs.readFile(file),tileH=378,composite=[];
  const metadata=await sharp(image).metadata();
  if(metadata.width!==960||metadata.height!==4560)throw Error('Expected the full twelve-model, two-view ev.cjs comparison');
  for(let m=0;m<6;m++)for(let col=0;col<4;col++) {
    const index=m*4+[0,2,1,3][col];
    composite.push({input:await sharp(image).extract({left:index%2*480,top:Math.floor(index/2)*tileH,width:480,height:tileH}).toBuffer(),left:col*480,top:m*tileH});
  }
  await fs.writeFile(file,await sharp({create:{width:1920,height:tileH*6,channels:3,background:'#e6e5d9'}}).composite(composite).png().toBuffer());
  console.log('Final comparison: '+file+' (original/refined +z, original/refined -z)');
}

const linear=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;};
let textureReference;
for(const row of rows) {
  const b=await fs.readFile(new URL(path.basename(row.file),refined)),jsonLength=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+jsonLength)),bin=28+jsonLength;
  const primitives=j.meshes.flatMap(m=>m.primitives),positions=primitives.map(p=>j.accessors[p.attributes.POSITION]);
  const points=positions.reduce((a,p)=>a+p.count,0),min=[0,1,2].map(k=>Math.min(...positions.map(p=>p.min[k]))),max=[0,1,2].map(k=>Math.max(...positions.map(p=>p.max[k])));
  const got=[max[0]-min[0],max[2]-min[2],max[1]-min[1]],expected=[row.w,row.d,row.h];
  if(points>6000||b.length>300000||(j.textures?.length||0)>6)throw Error('Hard budget failed: '+row.short);
  if(got.some((v,k)=>Math.abs(v-expected[k])>1e-6)||Math.abs(min[1])>1e-6||Math.abs(min[0]+max[0])>1e-6||Math.abs(min[2]+max[2])>1e-6)throw Error('Exact size/floor/centering failed: '+row.short);
  const hashes=[],means=[];
  for(const image of j.images) {
    const v=j.bufferViews[image.bufferView],data=b.subarray(bin+(v.byteOffset||0),bin+(v.byteOffset||0)+v.byteLength);
    hashes.push(crypto.createHash('sha256').update(data).digest('hex'));
    const {data:rgb,info}=await sharp(data).removeAlpha().raw().toBuffer({resolveWithObject:true});
    if(info.width>512||info.height>512)throw Error('Texture dimensions failed: '+row.short);
    const mean=[0,0,0];for(let i=0;i<rgb.length;i+=info.channels)for(let k=0;k<3;k++)mean[k]+=linear(rgb[i+k]);
    means.push(mean.map(v=>v/(info.width*info.height)));
  }
  if(textureReference&&JSON.stringify(hashes)!==JSON.stringify(textureReference))throw Error('Textures are not shared consistently');
  textureReference=hashes;
  const original=await fs.readFile(path.join(scratch,'refine/orig-bld',row.short+'.glb')),ol=original.readUInt32LE(12),oj=JSON.parse(original.subarray(20,20+ol)),ob=28+ol;
  const ca=oj.accessors[oj.meshes[0].primitives[1].attributes.COLOR_0],cv=oj.bufferViews[ca.bufferView],groups=new Map();
  for(let i=0;i<ca.count;i++) {
    const c=[0,1,2].map(k=>original.readFloatLE(ob+(cv.byteOffset||0)+(ca.byteOffset||0)+i*(cv.byteStride||(ca.type==='VEC4'?16:12))+k*4)),key=c.join(',');
    groups.set(key,(groups.get(key)||0)+1);
  }
  const originalFrame=[...groups].find(([,n])=>n===480)?.[0].split(',').map(Number);
  if(!originalFrame)throw Error('Original frame colour not identified: '+row.short);
  const mat=j.materials.find(m=>m.name==='Source frame and basket paint'),factor=mat.pbrMetallicRoughness.baseColorFactor,mean=means[mat.pbrMetallicRoughness.baseColorTexture.index];
  const ratio=originalFrame.map((v,k)=>factor[k]*mean[k]/v),spread=Math.max(...ratio)-Math.min(...ratio);
  if(spread>.008)throw Error('Source frame hue changed: '+row.short);
  console.log(JSON.stringify({short:row.short,bytes:b.length,KB:+(b.length/1024).toFixed(1),points,textures:j.textures.length,size:got.map(v=>+v.toFixed(7)),floor:+min[1].toFixed(7),center:[+(min[0]+max[0]).toFixed(7),+(min[2]+max[2]).toFixed(7)],originalFrameRGB:originalFrame.map(v=>Math.round(v*255)),sourceHueChannelSpread:+spread.toFixed(6),allSixTexturesIdenticalAcrossBundle:true}));
}
