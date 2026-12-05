import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const scratch='/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const root='/home/user/thinkgrow-games/assets/eduworld-3d/refined';
export function readGlb(path) {
  const data=readFileSync(path),len=data.readUInt32LE(12),json=JSON.parse(data.subarray(20,20+len).toString());
  const bin=data.subarray(28+len);
  function accessor(id) {
    const a=json.accessors[id],v=json.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
    const bytes={5121:1,5123:2,5125:4,5126:4}[a.componentType],read={5121:'readUInt8',5123:'readUInt16LE',5125:'readUInt32LE',5126:'readFloatLE'}[a.componentType];
    return Array.from({length:a.count},(_,i)=>Array.from({length:n},(_,k)=>bin[read]((v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||bytes*n)+k*bytes)));
  }
  return {json,data,accessor};
}
function bounds(points) {return {min:[0,1,2].map(k=>Math.min(...points.map(p=>p[k]))),max:[0,1,2].map(k=>Math.max(...points.map(p=>p[k])))};}
if(process.argv[1]===fileURLToPath(import.meta.url)) {
  const original=process.argv.includes('--original')||process.argv.includes('--roof');
  for(const variant of ['a','b']) {
    const short=`bld-cct-t08-12-${variant}-v1`,path=original?`${scratch}/refine/orig-bld/${short}.glb`:`${root}/ew3d-${short}.glb`;
    const {json:j,data,accessor}=readGlb(path);
    const primitives=j.meshes.flatMap(m=>m.primitives),points=primitives.reduce((n,p)=>n+j.accessors[p.attributes.POSITION].count,0);
    if(process.argv.includes('--roof')) {
      const wall=accessor(primitives[0].attributes.POSITION);
      console.log(short,'shell',Array.from({length:3},(_,i)=>bounds(wall.slice(i*36,i*36+36))));
      const roof=accessor(primitives[1].attributes.POSITION).filter(p=>p[1]>3.22);
      console.log(short,'roof profile',[...new Set(roof.map(p=>[p[0],p[1]].map(v=>+v.toFixed(5)).join(',')))].sort());
      continue;
    }
    console.log(JSON.stringify({short,KB:+(data.length/1024).toFixed(2),points,textures:j.textures?.length||0,nodes:j.nodes,materials:original?j.materials:undefined,bounds:bounds(primitives.flatMap(p=>accessor(p.attributes.POSITION)))},null,2));
    if(original) for(const [mi,m] of j.meshes.entries())for(const [pi,p] of m.primitives.entries()) {
      const ps=accessor(p.attributes.POSITION),ids=p.indices===undefined?ps.map((_,i)=>i):accessor(p.indices).flat();
      const colors=p.attributes.COLOR_0===undefined?[]:accessor(p.attributes.COLOR_0);
      const palette=[...new Set(colors.map(c=>c.map(v=>+v.toFixed(4)).join(',')))];
      console.log(JSON.stringify({primitive:pi,palette,positionAccessor:j.accessors[p.attributes.POSITION],colorAccessor:j.accessors[p.attributes.COLOR_0]}));
      const parents=ps.map((_,i)=>i),find=i=>parents[i]===i?i:(parents[i]=find(parents[i])),join=(a,b)=>{parents[find(a)]=find(b)};
      // Join exact-position vertices as well as triangle edges, retaining separate physical parts.
      const seen=new Map();for(let i=0;i<ps.length;i++){const k=ps[i].map(x=>x.toFixed(5)).join(',');if(seen.has(k))join(i,seen.get(k));else seen.set(k,i);}
      for(let i=0;i<ids.length;i+=3){join(ids[i],ids[i+1]);join(ids[i],ids[i+2]);}
      const components=new Map();for(let i=0;i<ps.length;i++){const r=find(i);if(!components.has(r))components.set(r,[]);components.get(r).push(ps[i]);}
      console.log(JSON.stringify({mesh:mi,primitive:pi,material:p.material,components:[...components.values()].map(c=>({vertices:c.length,...bounds(c)}))}));
    }
  }
}
