import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp228/';
const identity = () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
function multiply(a, b) {
  const c = Array(16).fill(0);
  for (let col = 0; col < 4; col++) for (let row = 0; row < 4; row++) for (let k = 0; k < 4; k++) c[col*4+row] += a[k*4+row]*b[col*4+k];
  return c;
}
function localMatrix(n) {
  if (n.matrix) return n.matrix;
  const [x,y,z,w] = n.rotation || [0,0,0,1], [sx,sy,sz] = n.scale || [1,1,1], [tx,ty,tz] = n.translation || [0,0,0];
  return [(1-2*(y*y+z*z))*sx,2*(x*y+z*w)*sx,2*(x*z-y*w)*sx,0,
    2*(x*y-z*w)*sy,(1-2*(x*x+z*z))*sy,2*(y*z+x*w)*sy,0,
    2*(x*z+y*w)*sz,2*(y*z-x*w)*sz,(1-2*(x*x+y*y))*sz,0, tx,ty,tz,1];
}
export function bounds(positions) {
  const min = [Infinity,Infinity,Infinity], max = [-Infinity,-Infinity,-Infinity];
  for (let i=0;i<positions.length;i+=3) for (let k=0;k<3;k++) { min[k]=Math.min(min[k],positions[i+k]); max[k]=Math.max(max[k],positions[i+k]); }
  return { min, max, center:min.map((v,k)=>(v+max[k])/2), size:min.map((v,k)=>max[k]-v) };
}
export function parseGlb(path) {
  const file = readFileSync(path);
  const jl = file.readUInt32LE(12), json = JSON.parse(file.subarray(20,20+jl).toString());
  const binary = file.subarray(28+jl);
  function accessor(ai) {
    const a = json.accessors[ai], bv = json.bufferViews[a.bufferView], components = {SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type];
    const bytes = {5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}[a.componentType], stride = bv.byteStride || bytes*components;
    const get = {5120:'readInt8',5121:'readUInt8',5122:'readInt16LE',5123:'readUInt16LE',5125:'readUInt32LE',5126:'readFloatLE'}[a.componentType];
    const out=[];
    for (let i=0;i<a.count;i++) for (let k=0;k<components;k++) {
      let v=binary[get]((bv.byteOffset||0)+(a.byteOffset||0)+i*stride+k*bytes);
      if (a.normalized) v /= {5120:127,5121:255,5122:32767,5123:65535}[a.componentType]||1;
      out.push(v);
    }
    return out;
  }
  const parts=[];
  function visit(index, parent) {
    const n=json.nodes[index], matrix=multiply(parent,localMatrix(n));
    if (n.mesh !== undefined) for (const [pi, p] of json.meshes[n.mesh].primitives.entries()) {
      const pos = accessor(p.attributes.POSITION), normal = p.attributes.NORMAL !== undefined ? accessor(p.attributes.NORMAL) : null;
      const world=[];
      for (let i=0;i<pos.length;i+=3) for (let k=0;k<3;k++) world.push(matrix[k]*pos[i]+matrix[4+k]*pos[i+1]+matrix[8+k]*pos[i+2]+matrix[12+k]);
      const normals=[];
      if (normal) for (let i=0;i<normal.length;i+=3) {
        const v=[0,1,2].map(k=>matrix[k]*normal[i]+matrix[4+k]*normal[i+1]+matrix[8+k]*normal[i+2]), len=Math.hypot(...v)||1;
        normals.push(...v.map(x=>x/len));
      }
      parts.push({ name:n.name || json.meshes[n.mesh].name || `node-${index}-${pi}`, node:index, material:p.material??0,
        positions:world, normals, uvs:p.attributes.TEXCOORD_0!==undefined?accessor(p.attributes.TEXCOORD_0):Array(world.length/3*2).fill(0),
        colors:p.attributes.COLOR_0!==undefined?accessor(p.attributes.COLOR_0):null,
        colorSize:p.attributes.COLOR_0!==undefined?{VEC3:3,VEC4:4}[json.accessors[p.attributes.COLOR_0].type]:0,
        indices:p.indices!==undefined?accessor(p.indices):Array.from({length:pos.length/3},(_,i)=>i), box:bounds(world), matrix,
        localBounds:bounds(pos) });
    }
    for (const child of n.children||[]) visit(child,matrix);
  }
  for (const root of json.scenes[json.scene||0].nodes) visit(root,identity());
  return { json, parts, box:bounds(parts.flatMap(p=>p.positions)), bytes:file.length };
}
export function rows() {
  return readFileSync(RUN+'list.tsv','utf8').trim().split('\n').map(line=>{
    const [id,short,path,name,w,d,h]=line.split('\t'); return {id,short,path,name,w:+w,d:+d,h:+h};
  });
}
export function sourceFor(row) { return parseGlb(SOURCE+row.short+'.glb'); }

// Originals merge named body parts into three meshes. Recover their individual
// connected surfaces by position and original vertex colour before refining.
export function componentsOf(src) {
  const components=[];
  for (const part of src.parts) {
    const count=part.positions.length/3, parents=Array.from({length:count},(_,i)=>i), welded=new Map();
    const root=i=>{ while(parents[i]!==i) {parents[i]=parents[parents[i]];i=parents[i];} return i; };
    const join=(a,b)=>{a=root(a);b=root(b);if(a!==b) parents[b]=a;};
    const colorAt=i=>part.colors?part.colors.slice(i*part.colorSize,i*part.colorSize+3):[1,1,1];
    for(let i=0;i<count;i++) {
      const key=part.positions.slice(i*3,i*3+3).map(v=>Math.round(v*1e5)).join(',')+'|'+colorAt(i).map(v=>v.toFixed(5)).join(',');
      if(welded.has(key)) join(i,welded.get(key)); else welded.set(key,i);
    }
    for(let i=0;i<part.indices.length;i+=3) {join(part.indices[i],part.indices[i+1]);join(part.indices[i],part.indices[i+2]);}
    const groups=new Map();
    for(let i=0;i<count;i++) {const r=root(i);if(!groups.has(r)) groups.set(r,[]);groups.get(r).push(i);}
    for(const ids of groups.values()) {
      const remap=new Map(ids.map((v,i)=>[v,i])), positions=ids.flatMap(i=>part.positions.slice(i*3,i*3+3));
      const color=colorAt(ids[0]);
      const indices=[];
      for(let i=0;i<part.indices.length;i+=3) if(remap.has(part.indices[i])) indices.push(...part.indices.slice(i,i+3).map(v=>remap.get(v)));
      components.push({material:part.material,color,positions,normals:ids.flatMap(i=>part.normals.slice(i*3,i*3+3)),
        uvs:ids.flatMap(i=>part.uvs.slice(i*2,i*2+2)),indices,box:bounds(positions)});
    }
  }
  return components;
}

if (process.argv[1]===fileURLToPath(import.meta.url)) {
  for (const row of rows()) {
    const src=sourceFor(row), round = a=>a.map(x=>+x.toFixed(5));
    console.log('\n'+row.short, JSON.stringify({min:round(src.box.min),max:round(src.box.max)}));
    console.log('MATERIALS',JSON.stringify(src.json.materials.map((m,i)=>({i,name:m.name,color:m.pbrMetallicRoughness?.baseColorFactor}))));
    console.log('COMPONENTS',JSON.stringify(componentsOf(src).map((p,i)=>({i,mat:p.material,color:round(p.color),points:p.positions.length/3,center:round(p.box.center),size:round(p.box.size)}))));
  }
}
