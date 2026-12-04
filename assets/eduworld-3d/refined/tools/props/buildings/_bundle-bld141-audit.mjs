// Local geometry/budget inspection for this bundle only; never writes assets.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const rows = readFileSync(`${root}/oc/runs/bld141/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
const rounded = a => a.map(n => +n.toFixed(5));
function transform(p, node) {
  if (node.matrix) {
    const m = node.matrix;
    return [0, 1, 2].map(k => m[k] * p[0] + m[4+k] * p[1] + m[8+k] * p[2] + m[12+k]);
  }
  let [x, y, z] = p.map((v,k) => v * (node.scale?.[k] ?? 1));
  const [qx,qy,qz,qw] = node.rotation || [0,0,0,1];
  const tx=2*(qy*z-qz*y), ty=2*(qz*x-qx*z), tz=2*(qx*y-qy*x);
  return [x+qw*tx+qy*tz-qz*ty, y+qw*ty+qz*tx-qx*tz, z+qw*tz+qx*ty-qy*tx].map((v,k)=>v+(node.translation?.[k]||0));
}
function loadGlb(path) {
  const b = readFileSync(path), len = b.readUInt32LE(12), g = JSON.parse(b.subarray(20,20+len).toString());
  return { b, g, bin: b.subarray(28+len) };
}
const mode = process.argv[2] || 'final';
let textureReference;
for (const row of rows) {
  if (process.argv[3] && !row.short.includes(process.argv[3])) continue;
  if (mode === 'source') {
    const {reset,allParts,sizeCheck} = await import('../../kit.mjs');
    reset();
    const {default:make} = await import(`./${row.short}.mjs`);
    const {materials,textures} = await make(row);
    const parts = allParts();
    const min=[0,1,2].map(k=>Math.min(...parts.map(p=>Math.min(...p.positions.filter((_,i)=>i%3===k)))));
    const max=[0,1,2].map(k=>Math.max(...parts.map(p=>Math.max(...p.positions.filter((_,i)=>i%3===k)))));
    console.log(JSON.stringify({short:row.short,points:parts.reduce((s,p)=>s+p.positions.length/3,0),textures:textures.length,parts:parts.length,min:rounded(min),max:rounded(max),size:sizeCheck(row).line}));
    continue;
  }
  const path = mode === 'orig' ? `${root}/refine/orig-bld/${row.short}.glb` : `${refined}/${basename(row.path)}`;
  const {b,g,bin} = loadGlb(path), entries=[], all=[];
  function walk(i, ancestors=[]) {
    const n=g.nodes[i], chain=[n,...ancestors];
    if (n.mesh!==undefined) {
      for (const prim of g.meshes[n.mesh].primitives) {
        const a=g.accessors[prim.attributes.POSITION], v=g.bufferViews[a.bufferView];
        const ps=[];
        for(let j=0;j<a.count;j++) {
          const off=(v.byteOffset||0)+(a.byteOffset||0)+j*(v.byteStride||12);
          let p=[0,1,2].map(k=>bin.readFloatLE(off+k*4));
          for(const node of chain) p=transform(p,node);
          ps.push(p);all.push(p);
        }
        const min=[0,1,2].map(k=>Math.min(...ps.map(p=>p[k]))),max=[0,1,2].map(k=>Math.max(...ps.map(p=>p[k])));
        const m=g.materials?.[prim.material];
        entries.push({name:n.name||g.meshes[n.mesh].name,points:a.count,min:rounded(min),max:rounded(max),mat:m?.name,color:m?.pbrMetallicRoughness?.baseColorFactor,metal:m?.pbrMetallicRoughness?.metallicFactor,alpha:m?.alphaMode});
        if(mode==='orig' && process.argv[4]==='details') {
          const parent=ps.map((_,i)=>i),same=new Map();
          const find=i=>parent[i]===i?i:(parent[i]=find(parent[i]));
          const join=(i,j)=>{parent[find(i)]=find(j);};
          ps.forEach((p,i)=>{const key=rounded(p).join(',');if(same.has(key))join(i,same.get(key));else same.set(key,i);});
          const ia=g.accessors[prim.indices],iv=g.bufferViews[ia.bufferView];
          const step={5121:1,5123:2,5125:4}[ia.componentType];
          const getIndex=i=>bin[step===1?'readUInt8':step===2?'readUInt16LE':'readUInt32LE']((iv.byteOffset||0)+(ia.byteOffset||0)+i*step);
          for(let i=0;i<ia.count;i+=3){join(getIndex(i),getIndex(i+1));join(getIndex(i),getIndex(i+2));}
          const groups=new Map();ps.forEach((p,i)=>{const k=find(i);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i);});
          const ca=g.accessors[prim.attributes.COLOR_0],cv=ca&&g.bufferViews[ca.bufferView];
          const colorAt=i=>ca?[0,1,2].map(k=>{const size=ca.componentType===5126?4:1;const off=(cv.byteOffset||0)+(ca.byteOffset||0)+i*(cv.byteStride||(ca.type==='VEC4'?4:3)*size)+k*size;return size===4?bin.readFloatLE(off):bin.readUInt8(off)/255;}):[];
          for(const ids of groups.values()) {
            const lo=[0,1,2].map(k=>Math.min(...ids.map(i=>ps[i][k]))),hi=[0,1,2].map(k=>Math.max(...ids.map(i=>ps[i][k])));
            console.log(JSON.stringify({mat:prim.material,n:ids.length,min:rounded(lo),max:rounded(hi),color:rounded(colorAt(ids[0])),ys:[...new Set(ids.map(i=>+ps[i][1].toFixed(3)))].sort((a,b)=>a-b),...(ids.length<=20?{vertices:[...new Set(ids.map(i=>rounded(ps[i]).join(',')))]}:{})}));
          }
        }
      }
    }
    for(const child of n.children||[]) walk(child,chain);
  }
  for(const i of g.scenes[g.scene||0].nodes) walk(i);
  const min=[0,1,2].map(k=>Math.min(...all.map(p=>p[k]))),max=[0,1,2].map(k=>Math.max(...all.map(p=>p[k])));
  const summary={short:row.short,kb:+(b.length/1024).toFixed(2),points:g.meshes.flatMap(m=>m.primitives).reduce((s,p)=>s+g.accessors[p.attributes.POSITION].count,0),textures:g.textures?.length||0,min:rounded(min),max:rounded(max),size:rounded([max[0]-min[0],max[2]-min[2],max[1]-min[1]]),textureHashes:(g.images||[]).map(image=>{const v=g.bufferViews[image.bufferView];return createHash('sha256').update(bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)).digest('hex').slice(0,12);})};
  if(mode==='final') {
    summary.textureSizes=[];
    for(const image of g.images||[]) {
      const v=g.bufferViews[image.bufferView],data=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);
      const {width,height}=await sharp(data).metadata();
      summary.textureSizes.push([width,height]);
    }
    if(summary.textureSizes.some(([w,h],i)=>w>(i===0?512:256)||h>(i===0?512:256))) throw Error('Texture resolution exceeds budget');
    if(all.some(p=>p.some(v=>!Number.isFinite(v)))) throw Error('Non-finite vertex');
    const hashes=summary.textureHashes.join(',');
    if(textureReference&&hashes!==textureReference) throw Error('Textures are not reused across this bundle');
    textureReference=hashes;
  }
  console.log(JSON.stringify(summary));
  if(mode==='orig' && process.argv[4]!=='details') for(const e of entries) console.log(JSON.stringify(e));
  if(mode==='final' && (summary.points>10000||summary.kb>450||summary.textures>6||min[1]<-0.00001||Math.abs(min[0]+max[0])>0.0001||Math.abs(min[2]+max[2])>0.0001||summary.size.some((n,k)=>Math.abs(n-[row.w,row.d,row.h][k])>0.0001))) throw Error(`Budget, size or centering failed: ${row.short}`);
}
