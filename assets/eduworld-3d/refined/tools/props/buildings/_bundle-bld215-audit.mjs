import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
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
  const validate=process.argv.includes('--validate');
  const rows=readFileSync(`${scratch}/oc/runs/bld215/list.tsv`,'utf8').trim().split('\n').map(line=>{
    const [id,short,path,name,w,d,h,entrance]=line.split('\t');return {id,short,path,name,w:+w,d:+d,h:+h,entrance:JSON.parse(entrance)};
  });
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
    if(validate) {
      const row=rows.find(r=>r.short===short),bb=bounds(primitives.flatMap(p=>accessor(p.attributes.POSITION)));
      assert(points<=10000);assert(data.length<=450*1024);assert((j.textures?.length||0)<=6);
      for(const [axis,dimension] of [[0,'w'],[1,'h'],[2,'d']])assert(Math.abs(bb.max[axis]-bb.min[axis]-row[dimension])<1e-5,`${short}: exact ${dimension}`);
      assert(Math.abs(bb.min[1])<1e-6);assert(Math.abs(bb.min[0]+bb.max[0])<1e-5);assert(Math.abs(bb.min[2]+bb.max[2])<1e-5);
      const {reset,allParts}=await import('../../kit.mjs'),{default:make}=await import('./_bundle-bld215.mjs');
      reset();const result=await make(row),parts=allParts();
      assert.equal(result.bake.strength,.15);assert.equal(parts.reduce((n,p)=>n+p.positions.length/3,0),points,'Every generated part is written');
      for(const p of parts) {
        assert(Number.isInteger(p.material)&&p.material>=0&&p.material<result.materials.length,'Every part has a material');
        assert(p.positions.every(Number.isFinite)&&p.normals.every(Number.isFinite),'Finite geometry');
        for(let k=0;k<p.normals.length;k+=3)assert(Math.abs(Math.hypot(...p.normals.slice(k,k+3))-1)<1e-5,'Unit normals');
      }
      const entrance=parts.filter(p=>p.role==='entrance');assert.equal(entrance.length,1);
      assert(Math.abs((entrance[0].box.min[0]+entrance[0].box.max[0])/2-row.entrance.x)<1e-8);
      assert(Math.abs(entrance[0].box.max[2]-row.entrance.z)<1e-8);
      const sharp=(await import('sharp')).default;
      for(const t of result.textures){const meta=await sharp(t.data).metadata();assert(meta.width<=256&&meta.height<=256);}
      console.log(`${short}: PASS exact centered bounds, ground, entrance, materials, geometry, 2 textures <=256px, and budgets`);
    }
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
