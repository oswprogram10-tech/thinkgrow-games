import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, basename } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const RUN = `${SCRATCH}/oc/runs/prp015`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function glb(path) {
  const buf = readFileSync(path);
  const n = buf.readUInt32LE(12);
  return { buf, json: JSON.parse(buf.subarray(20, 20 + n).toString('utf8')) };
}
const ID = [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const r = i % 4, c = Math.floor(i / 4);
    return [0,1,2,3].reduce((s,k) => s + a[k*4+r] * b[c*4+k], 0);
  });
}
function local(n) {
  if (n.matrix) return n.matrix;
  const [x,y,z,w] = n.rotation || [0,0,0,1], s = n.scale || [1,1,1], t = n.translation || [0,0,0];
  return [(1-2*(y*y+z*z))*s[0],2*(x*y+z*w)*s[0],2*(x*z-y*w)*s[0],0,
    2*(x*y-z*w)*s[1],(1-2*(x*x+z*z))*s[1],2*(y*z+x*w)*s[1],0,
    2*(x*z+y*w)*s[2],2*(y*z-x*w)*s[2],(1-2*(x*x+y*y))*s[2],0,...t,1];
}
function bounds(j) {
  const found = [];
  function visit(i, parent) {
    const n = j.nodes[i], m = multiply(parent, local(n));
    if (n.mesh !== undefined) {
      const mesh = j.meshes[n.mesh];
      for (const p of mesh.primitives) {
        const a = j.accessors[p.attributes.POSITION];
        const corners = [];
        for (const x of [a.min[0],a.max[0]]) for (const y of [a.min[1],a.max[1]]) for (const z of [a.min[2],a.max[2]])
          corners.push([0,1,2].map(k => m[k]*x+m[k+4]*y+m[k+8]*z+m[k+12]));
        const min = [0,1,2].map(k => Math.min(...corners.map(v=>v[k])));
        const max = [0,1,2].map(k => Math.max(...corners.map(v=>v[k])));
        found.push({ name: n.name || mesh.name, material: j.materials?.[p.material]?.name,
          color: j.materials?.[p.material]?.pbrMetallicRoughness?.baseColorFactor,
          min, max, points: a.count });
      }
    }
    for (const child of n.children || []) visit(child, m);
  }
  for (const i of j.scenes[j.scene || 0].nodes) visit(i, ID);
  return found;
}
const mode = process.argv[2] || 'audit';
if (mode === 'components') {
  for (const r of rows) {
    const { buf, json: j } = glb(`${SCRATCH}/refine/orig-bld/${r.short}.glb`);
    const bin = 28 + buf.readUInt32LE(12);
    const parts = [];
    for (const mesh of j.meshes) for (const p of mesh.primitives) {
      const a = j.accessors[p.attributes.POSITION], view = j.bufferViews[a.bufferView], off = bin+(view.byteOffset||0)+(a.byteOffset||0), step=view.byteStride||12;
      const ps = Array.from({length:a.count},(_,i)=>[0,1,2].map(k=>buf.readFloatLE(off+i*step+k*4)));
      const parent = ps.map((_,i)=>i), root=i=>parent[i]===i?i:(parent[i]=root(parent[i])), join=(a,b)=>{parent[root(b)]=root(a);};
      const keys = new Map();
      ps.forEach((v,i)=>{const key=v.map(n=>n.toFixed(5)).join(',');if(keys.has(key))join(i,keys.get(key));else keys.set(key,i);});
      let ids;
      if(p.indices!==undefined){const ia=j.accessors[p.indices],iv=j.bufferViews[ia.bufferView],io=bin+(iv.byteOffset||0)+(ia.byteOffset||0),bytes=ia.componentType===5125?4:2;ids=Array.from({length:ia.count},(_,i)=>bytes===4?buf.readUInt32LE(io+i*4):buf.readUInt16LE(io+i*2));}
      else ids=ps.map((_,i)=>i);
      for(let i=0;i<ids.length;i+=3){join(ids[i],ids[i+1]);join(ids[i],ids[i+2]);}
      const groups=new Map();ps.forEach((v,i)=>{const k=root(i);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(v);});
      for(const vs of groups.values()){const min=[0,1,2].map(k=>Math.min(...vs.map(v=>v[k]))),max=[0,1,2].map(k=>Math.max(...vs.map(v=>v[k])));parts.push({min,max,points:vs.length});}
    }
    console.log(r.short,JSON.stringify(parts,(_,v)=>typeof v==='number'?+v.toFixed(4):v));
  }
} else if (mode === 'originals') {
  for (const r of rows) {
    const { json } = glb(`${SCRATCH}/refine/orig-bld/${r.short}.glb`);
    console.log(r.name, JSON.stringify(bounds(json), (_,v) => typeof v === 'number' ? +v.toFixed(5) : v));
  }
} else if (mode === 'render') {
  const args = [`${SCRATCH}/refine/ev.cjs`, `${RUN}/cmp.png`];
  for (const r of rows) args.push(`${r.name} 원본@9.5@1.26=orig-bld/${r.short}.glb`, `${r.name} 개선@9.5@1.26=${resolve(ROOT,basename(r.path))}`);
  const result = spawnSync(process.execPath, args, { cwd: `${SCRATCH}/refine`, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify([[process.argv[3] === 'back' ? '뒤' : '앞', process.argv[3] === 'back' ? Math.PI+0.7 : 0.55]]) } });
  if (result.status !== 0) process.exit(result.status || 1);
  console.log(`${RUN}/cmp.png`);
} else {
  let bad = false;
  let sharedImages;
  for (const r of rows) {
    const { buf, json: j } = glb(resolve(ROOT, basename(r.path)));
    const bs = bounds(j), points = j.meshes.reduce((s,m) => s+m.primitives.reduce((n,p)=>n+j.accessors[p.attributes.POSITION].count,0),0);
    const min = [0,1,2].map(k=>Math.min(...bs.map(b=>b.min[k]))), max = [0,1,2].map(k=>Math.max(...bs.map(b=>b.max[k])));
    const got = [max[0]-min[0],max[2]-min[2],max[1]-min[1]], expected=[r.w,r.d,r.h];
    const sizeOK = got.every((v,i)=>Math.abs(v-expected[i])<0.00001) && Math.abs(min[1])<0.00001 && Math.abs(max[0]+min[0])<0.00001 && Math.abs(max[2]+min[2])<0.00001;
    const textureCount = j.textures?.length || 0, bin=28+buf.readUInt32LE(12);
    const imageData=(j.images||[]).map(image=>{const v=j.bufferViews[image.bufferView];return buf.subarray(bin+(v.byteOffset||0),bin+(v.byteOffset||0)+v.byteLength);});
    const hashes=imageData.map(data=>createHash('sha256').update(data).digest('hex'));
    const imageSizes=await Promise.all(imageData.map(async data=>{const m=await sharp(data).metadata();return [m.width,m.height];}));
    if(!sharedImages)sharedImages=hashes;
    const texturesReused=JSON.stringify(hashes)===JSON.stringify(sharedImages);
    const pass = points<=10000 && buf.length<=450000 && textureCount<=6 && sizeOK && texturesReused && imageSizes.every(([w,h])=>w<=512&&h<=512);
    bad ||= !pass;
    console.log(JSON.stringify({ short:r.short, name:r.name, KB:+(buf.length/1024).toFixed(2),bytes:buf.length,points,textures:textureCount,texturesReused,imageSizes,size:got.map(v=>+v.toFixed(5)),floor:min[1],pass }));
  }
  if(bad) process.exit(1);
}
