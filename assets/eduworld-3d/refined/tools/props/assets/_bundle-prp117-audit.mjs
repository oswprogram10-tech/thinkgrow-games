// Bundle-local binary inspection, budget verification, and serial comparison rendering.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

export const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const RUN = `${ROOT}/oc/runs/prp117`;
export const REFINED = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
export const rows = () => fs.readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, file, name, w, d, h] = line.split('\t');
  return { id, short, file, name, w: +w, d: +d, h: +h };
});
export function readGlb(file) {
  const buffer = fs.readFileSync(file);
  const jsonLength = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString());
  const bin = buffer.subarray(28 + jsonLength);
  return { buffer, json, bin };
}
function positions(glb, accessorId) {
  const a = glb.json.accessors[accessorId], v = glb.json.bufferViews[a.bufferView];
  if (a.componentType !== 5126) throw new Error('Expected float positions');
  const start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || 12;
  return Array.from({ length: a.count }, (_, i) => [0, 1, 2].map(k => glb.bin.readFloatLE(start + i * stride + k * 4)));
}
function colorGroups(glb) {
  const groups=new Map();
  for(const mesh of glb.json.meshes) for(const p of mesh.primitives) {
    const a=glb.json.accessors[p.attributes.COLOR_0];
    if(!a)continue;
    const view=glb.json.bufferViews[a.bufferView], components=a.type==='VEC4'?4:3;
    const bytes={5126:4,5121:1,5123:2}[a.componentType], stride=view.byteStride||components*bytes, start=(view.byteOffset||0)+(a.byteOffset||0);
    const pts=positions(glb,p.attributes.POSITION);
    for(let i=0;i<a.count;i++) {
      const rgb=[0,1,2].map(k=>{
        const offset=start+i*stride+k*bytes;
        const v=a.componentType===5126?glb.bin.readFloatLE(offset):a.componentType===5123?glb.bin.readUInt16LE(offset):glb.bin.readUInt8(offset);
        return a.normalized?v/(a.componentType===5123?65535:255):v;
      });
      const key=rgb.map(v=>v.toFixed(5)).join(',');
      if(!groups.has(key))groups.set(key,{rgb:round(rgb),sRGB255:rgb.map(v=>Math.round(255*(v<=0.0031308?12.92*v:1.055*v**(1/2.4)-0.055))),count:0,min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]});
      const g=groups.get(key);g.count++;
      for(let k=0;k<3;k++){g.min[k]=Math.min(g.min[k],pts[i][k]);g.max[k]=Math.max(g.max[k],pts[i][k]);}
    }
  }
  return [...groups.values()].map(g=>({...g,min:round(g.min),max:round(g.max)})).sort((a,b)=>b.count-a.count);
}
function components(glb) {
  const out=[];
  for(const mesh of glb.json.meshes) for(const p of mesh.primitives) {
    const pts=positions(glb,p.attributes.POSITION), parents=pts.map((_,i)=>i), seen=new Map();
    const root=i=>parents[i]===i?i:(parents[i]=root(parents[i]));
    const join=(a,b)=>{parents[root(a)]=root(b);};
    for(let i=0;i<pts.length;i++){const key=pts[i].map(v=>v.toFixed(5)).join(',');if(seen.has(key))join(i,seen.get(key));else seen.set(key,i);}
    let ids=pts.map((_,i)=>i);
    if(p.indices!==undefined){const a=glb.json.accessors[p.indices],v=glb.json.bufferViews[a.bufferView],start=(a.byteOffset||0)+(v.byteOffset||0),bytes={5121:1,5123:2,5125:4}[a.componentType];ids=Array.from({length:a.count},(_,i)=>glb.bin.readUIntLE(start+i*bytes,bytes));}
    for(let i=0;i<ids.length;i+=3){join(ids[i],ids[i+1]);join(ids[i],ids[i+2]);}
    const groups=new Map();for(let i=0;i<pts.length;i++){const key=root(i);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(pts[i]);}
    for(const values of groups.values())out.push({count:values.length,min:round([0,1,2].map(k=>Math.min(...values.map(v=>v[k])))),max:round([0,1,2].map(k=>Math.max(...values.map(v=>v[k]))))});
  }
  return out;
}
const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function matrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1-2*y*y-2*z*z)*s[0], (2*x*y+2*z*w)*s[0], (2*x*z-2*y*w)*s[0], 0,
    (2*x*y-2*z*w)*s[1], (1-2*x*x-2*z*z)*s[1], (2*y*z+2*x*w)*s[1], 0,
    (2*x*z+2*y*w)*s[2], (2*y*z-2*x*w)*s[2], (1-2*x*x-2*y*y)*s[2], 0, ...t, 1];
}
function mul(a, b) { return Array.from({length:16}, (_, i) => {
  const r=i%4, c=Math.floor(i/4); return [0,1,2,3].reduce((v,k)=>v+a[k*4+r]*b[c*4+k],0);
}); }
function instances(glb) {
  const out=[];
  function visit(i,parent) {
    const n=glb.json.nodes[i], m=mul(parent,matrix(n));
    if(n.mesh!==undefined) for(const p of glb.json.meshes[n.mesh].primitives) {
      const pts=positions(glb,p.attributes.POSITION).map(v=>[0,1,2].map(k=>m[k]*v[0]+m[4+k]*v[1]+m[8+k]*v[2]+m[12+k]));
      out.push({name:n.name,material:p.material,points:pts.length,min:[0,1,2].map(k=>Math.min(...pts.map(v=>v[k]))),max:[0,1,2].map(k=>Math.max(...pts.map(v=>v[k])))});
    }
    for(const child of n.children||[]) visit(child,m);
  }
  for(const i of glb.json.scenes[glb.json.scene||0].nodes) visit(i,identity());
  return out;
}
const round = a => a.map(v=>+v.toFixed(6));
async function audit(original) {
  let failed=false;
  let sharedTextureHashes=null;
  for(const row of rows()) {
    const file=original?`${ROOT}/refine/orig-bld/${row.short}.glb`:`${REFINED}/${path.basename(row.file)}`;
    const glb=readGlb(file), parts=instances(glb), min=[0,1,2].map(k=>Math.min(...parts.map(p=>p.min[k]))), max=[0,1,2].map(k=>Math.max(...parts.map(p=>p.max[k])));
    const points=glb.json.meshes.reduce((n,m)=>n+m.primitives.reduce((s,p)=>s+glb.json.accessors[p.attributes.POSITION].count,0),0);
    const size=[max[0]-min[0],max[2]-min[2],max[1]-min[1]], expected=[row.w,row.d,row.h];
    const valid=original||(points<=6000&&glb.buffer.length<=300000&&(glb.json.textures||[]).length<=6&&size.every((v,i)=>Math.abs(v-expected[i])<1e-6)&&Math.abs(min[1])<1e-6&&Math.abs(min[0]+max[0])<1e-6&&Math.abs(min[2]+max[2])<1e-6);
    const images=[],textureHashes=[];
    let originalColorsPreserved=true,identicalSharedTextures=true;
    if(!original) {
      for(const img of glb.json.images||[]) {
        const v=glb.json.bufferViews[img.bufferView],bytes=glb.bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength),m=await sharp(bytes).metadata();
        images.push([m.width,m.height]);textureHashes.push(createHash('sha256').update(bytes).digest('hex'));
        if(m.width>512||m.height>512||m.hasAlpha)failed=true;
      }
      if(sharedTextureHashes===null)sharedTextureHashes=textureHashes;
      identicalSharedTextures=JSON.stringify(sharedTextureHashes)===JSON.stringify(textureHashes);
      const originalGlb=readGlb(`${ROOT}/refine/orig-bld/${row.short}.glb`),used=new Set(parts.map(p=>p.material));
      originalColorsPreserved=colorGroups(originalGlb).every(g=>glb.json.materials.some((m,i)=>used.has(i)&&g.rgb.every((v,k)=>Math.abs(v-(m.pbrMetallicRoughness?.baseColorFactor?.[k]??1))<2e-6)));
      if(!identicalSharedTextures||!originalColorsPreserved)failed=true;
    }
    console.log(JSON.stringify({short:row.short,bytes:glb.buffer.length,KB:+(glb.buffer.length/1024).toFixed(2),points,textures:(glb.json.textures||[]).length,size:round(size),min:round(min),max:round(max),valid,images,...(original?{materials:glb.json.materials,colors:colorGroups(glb),components:components(glb),parts:parts.map(p=>({...p,min:round(p.min),max:round(p.max)}))}:{originalColorsPreserved,identicalSharedTextures})}));
    if(!valid)failed=true;
  }
  if(failed)process.exitCode=1;
}
function render(close=false,back=false) {
  const args=[`${ROOT}/refine/ev.cjs`,`${RUN}/cmp.png`];
  for(const row of rows()) {
    args.push(`${row.name} 원본@${close?1.10:2.4}@0.21=orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선@${close?1.10:2.4}@0.21=${REFINED}/${path.basename(row.file)}`);
  }
  const result=spawnSync(process.execPath,args,{cwd:`${ROOT}/refine`,stdio:'inherit',env:{...process.env,VIEWS:JSON.stringify(back?[['뒤',Math.PI+.7]]:[['앞',0.55]])}});
  if(result.status!==0)throw new Error(`Comparison renderer failed: ${result.status}`);
  console.log(`${RUN}/cmp.png`);
}
if(process.argv[1]===fileURLToPath(import.meta.url)) {
  if(process.argv[2]==='originals')await audit(true);
  else if(process.argv[2]==='audit')await audit(false);
  else if(process.argv[2]==='render')render();
  else if(process.argv[2]==='render-close')render(true);
  else if(process.argv[2]==='render-back')render(true,true);
  else throw new Error('Use originals, audit, or render');
}
