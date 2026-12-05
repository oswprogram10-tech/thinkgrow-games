import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const identity = () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
const mul = (a,b) => Array.from({length:16},(_,i) => {
  const r=i%4,c=Math.floor(i/4);
  return [0,1,2,3].reduce((s,k)=>s+a[k*4+r]*b[c*4+k],0);
});
function matrix(n) {
  if(n.matrix) return n.matrix;
  const [x,y,z,w]=n.rotation??[0,0,0,1],s=n.scale??[1,1,1],t=n.translation??[0,0,0];
  return [(1-2*y*y-2*z*z)*s[0],(2*x*y+2*z*w)*s[0],(2*x*z-2*y*w)*s[0],0,
    (2*x*y-2*z*w)*s[1],(1-2*x*x-2*z*z)*s[1],(2*y*z+2*x*w)*s[1],0,
    (2*x*z+2*y*w)*s[2],(2*y*z-2*x*w)*s[2],(1-2*x*x-2*y*y)*s[2],0,...t,1];
}
export function readSource(short) {
  const raw=readFileSync(`${ROOT}/${short}.glb`),jl=raw.readUInt32LE(12);
  const json=JSON.parse(raw.toString('utf8',20,20+jl)),bin=raw.subarray(28+jl);
  function accessor(i) {
    const a=json.accessors[i],v=json.bufferViews[a.bufferView];
    const dim={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
    const bytes={5121:1,5123:2,5125:4,5126:4}[a.componentType];
    const read={5121:'readUInt8',5123:'readUInt16LE',5125:'readUInt32LE',5126:'readFloatLE'}[a.componentType];
    const stride=v.byteStride??bytes*dim,offset=(v.byteOffset??0)+(a.byteOffset??0),out=[];
    for(let p=0;p<a.count;p++) for(let k=0;k<dim;k++) {
      const value=bin[read](offset+p*stride+k*bytes);
      out.push(a.normalized&&a.componentType!==5126?value/({5121:255,5123:65535}[a.componentType]):value);
    }
    return out;
  }
  const parts=[];
  function visit(ni,parent) {
    const n=json.nodes[ni],m=mul(parent,matrix(n));
    if(n.mesh!==undefined) for(const p of json.meshes[n.mesh].primitives) {
      const source=accessor(p.attributes.POSITION),positions=[];
      for(let i=0;i<source.length;i+=3) {
        const [x,y,z]=source.slice(i,i+3);
        positions.push(m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]);
      }
      const ns=p.attributes.NORMAL!==undefined?accessor(p.attributes.NORMAL):source.map((_,i)=>i%3===1?1:0),normals=[];
      const a=m[0],b=m[4],c=m[8],d=m[1],e=m[5],f=m[9],g=m[2],h=m[6],j=m[10];
      const cof=[e*j-f*h,f*g-d*j,d*h-e*g,c*h-b*j,a*j-c*g,b*g-a*h,b*f-c*e,c*d-a*f,a*e-b*d];
      for(let i=0;i<ns.length;i+=3) {
        const [x,y,z]=ns.slice(i,i+3),v=[cof[0]*x+cof[1]*y+cof[2]*z,cof[3]*x+cof[4]*y+cof[5]*z,cof[6]*x+cof[7]*y+cof[8]*z];
        const l=Math.hypot(...v)||1;normals.push(...v.map(t=>t/l));
      }
      const box={min:[0,1,2].map(k=>Math.min(...positions.filter((_,i)=>i%3===k))),max:[0,1,2].map(k=>Math.max(...positions.filter((_,i)=>i%3===k)))};
      parts.push({name:n.name??json.meshes[n.mesh].name??`node-${ni}`,material:p.material??0,positions,normals,
        colors:p.attributes.COLOR_0!==undefined?accessor(p.attributes.COLOR_0):null,
        uvs:p.attributes.TEXCOORD_0!==undefined?accessor(p.attributes.TEXCOORD_0):Array(positions.length/3*2).fill(0),
        indices:p.indices!==undefined?accessor(p.indices):Array.from({length:positions.length/3},(_,i)=>i),box});
    }
    for(const child of n.children??[]) visit(child,m);
  }
  for(const ni of json.scenes[json.scene??0].nodes)visit(ni,identity());
  return {materials:json.materials,parts:parts.flatMap(splitComponents)};
}
function splitComponents(p) {
  const stride=p.colors?p.colors.length/(p.positions.length/3):0;
  const groups=[],parents=[],byVertex=new Map();
  function root(i) { while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i];}return i; }
  for(let i=0;i<p.indices.length;i+=3) {
    const group=p.indices.slice(i,i+3),index=groups.length;
    groups.push(group);parents.push(index);
    const color=p.colors?p.colors.slice(group[0]*stride,group[0]*stride+stride):[1,1,1,1];
    for(const v of group) {
      const key=color.map(v=>v.toFixed(5)).join(',')+':'+p.positions.slice(v*3,v*3+3).map(v=>v.toFixed(5)).join(',');
      if(byVertex.has(key)) parents[root(index)]=root(byVertex.get(key));
      else byVertex.set(key,index);
    }
  }
  const components=new Map();
  groups.forEach((g,i)=>{const r=root(i);if(!components.has(r))components.set(r,[]);components.get(r).push(...g);});
  return [...components.values()].map(indices=>{
    const unique=[...new Set(indices)],map=new Map(unique.map((v,i)=>[v,i]));
    const positions=unique.flatMap(i=>p.positions.slice(i*3,i*3+3));
    const color=p.colors?p.colors.slice(unique[0]*stride,unique[0]*stride+stride):[1,1,1,1];
    if(color.length===3)color.push(1);
    return {...p,positions,normals:unique.flatMap(i=>p.normals.slice(i*3,i*3+3)),
      uvs:unique.flatMap(i=>p.uvs.slice(i*2,i*2+2)),indices:indices.map(i=>map.get(i)),color,colors:undefined,
      box:{min:[0,1,2].map(k=>Math.min(...positions.filter((_,i)=>i%3===k))),max:[0,1,2].map(k=>Math.max(...positions.filter((_,i)=>i%3===k)))}};
  });
}
if(process.argv[1]===fileURLToPath(import.meta.url)) {
  const args=process.argv.slice(2),profiles=args.includes('--profiles');
  for(const short of args.filter(v=>!v.startsWith('--'))) {
    const s=readSource(short);
    console.log(short);
    s.parts.forEach((p,i)=>{
      if(profiles) {
        if((p.color[0]<.13&&p.box.max[1]>4.6)||(p.color[0]>.94&&p.box.max[1]>6.7)) {
          const vertices=[];for(let k=0;k<p.positions.length;k+=3)vertices.push(p.positions.slice(k,k+3).map(v=>+v.toFixed(5)));
          console.log(i,JSON.stringify([...new Map(vertices.map(v=>[v.join(','),v])).values()]));
        }
      } else console.log(`${i} m${p.material} rgb ${p.color.map(v=>v.toFixed(4)).join(',')} ${p.positions.length/3}pts [${p.box.min.map(v=>v.toFixed(4))}] .. [${p.box.max.map(v=>v.toFixed(4))}]`);
    });
  }
}
