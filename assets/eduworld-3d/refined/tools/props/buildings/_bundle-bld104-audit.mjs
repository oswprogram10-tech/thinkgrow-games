import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld104';
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
export function rows() {
  return readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
    const [id, short, path, name, w, d, h, entrance] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
  });
}
export function glb(path) {
  const bytes = readFileSync(path);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const bin = bytes.subarray(28 + jsonLength);
  return { json, bin, bytes: bytes.length };
}
export function accessor(data, index) {
  const a = data.json.accessors[index], v = data.json.bufferViews[a.bufferView];
  const count = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const size = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const method = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  const start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || size * count;
  const out = [];
  for (let i = 0; i < a.count; i++) for (let k = 0; k < count; k++) out.push(data.bin[method](start + i * stride + k * size));
  return out;
}
export function nodeMatrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
  return [(1-2*y*y-2*z*z)*sx,(2*x*y+2*z*w)*sx,(2*x*z-2*y*w)*sx,0,(2*x*y-2*z*w)*sy,(1-2*x*x-2*z*z)*sy,(2*y*z+2*x*w)*sy,0,(2*x*z+2*y*w)*sz,(2*y*z-2*x*w)*sz,(1-2*x*x-2*y*y)*sz,0,tx,ty,tz,1];
}
export function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const col = Math.floor(i / 4), row = i % 4;
    return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + row] * b[col * 4 + k], 0);
  });
}
export function worldParts(data) {
  const out = [], identity = [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
  function visit(i, parent) {
    const n = data.json.nodes[i], matrix = multiply(parent, nodeMatrix(n));
    if (n.mesh !== undefined) for (const p of data.json.meshes[n.mesh].primitives) {
      const positions = accessor(data, p.attributes.POSITION), normals = p.attributes.NORMAL !== undefined ? accessor(data, p.attributes.NORMAL) : positions.map(() => 0);
      for (let j = 0; j < positions.length; j += 3) {
        const pos = positions.slice(j, j + 3), normal = normals.slice(j, j + 3);
        for (let k = 0; k < 3; k++) {
          positions[j + k] = matrix[k] * pos[0] + matrix[4 + k] * pos[1] + matrix[8 + k] * pos[2] + matrix[12 + k];
          normals[j + k] = matrix[k] * normal[0] + matrix[4 + k] * normal[1] + matrix[8 + k] * normal[2];
        }
        const len = Math.hypot(...normals.slice(j, j + 3)) || 1;
        for (let k = 0; k < 3; k++) normals[j + k] /= len;
      }
      const min = [0,1,2].map(k => Math.min(...positions.filter((_, j) => j % 3 === k)));
      const max = [0,1,2].map(k => Math.max(...positions.filter((_, j) => j % 3 === k)));
      out.push({ name: n.name || data.json.meshes[n.mesh].name, material: p.material, positions, normals,
        sourceColors: p.attributes.COLOR_0 !== undefined ? accessor(data, p.attributes.COLOR_0) : null,
        uvs: p.attributes.TEXCOORD_0 !== undefined ? accessor(data, p.attributes.TEXCOORD_0) : positions.flatMap((_, j) => j % 3 === 0 ? [positions[j], positions[j + 1]] : []),
        indices: p.indices !== undefined ? accessor(data, p.indices) : Array.from({length: positions.length / 3}, (_, j) => j), box: { min, max } });
    }
    for (const c of n.children || []) visit(c, matrix);
  }
  for (const root of data.json.scenes[data.json.scene || 0].nodes) visit(root, identity);
  return out;
}
export function pieces(data) {
  const out = [];
  for (const source of worldParts(data)) {
    const colors = source.sourceColors, channels = colors ? colors.length / (source.positions.length / 3) : 0;
    const triangles = source.indices.length / 3, parent = Array.from({length:triangles},(_,i)=>i), seen = new Map();
    const root = i => { while(parent[i]!==i) {parent[i]=parent[parent[i]];i=parent[i];} return i; };
    for(let t=0;t<triangles;t++) for(let j=0;j<3;j++) {
      const i=source.indices[t*3+j], color=colors ? colors.slice(i*channels,i*channels+channels) : [1,1,1,1];
      const key=color.map(x=>x.toFixed(5)).join(',')+'|'+source.positions.slice(i*3,i*3+3).map(x=>x.toFixed(5)).join(',');
      if(seen.has(key)) parent[root(t)]=root(seen.get(key)); else seen.set(key,t);
    }
    const groups = new Map();
    for(let t=0;t<triangles;t++) {
      const id=root(t); if(!groups.has(id)) groups.set(id,[]); groups.get(id).push(...source.indices.slice(t*3,t*3+3));
    }
    for(const sourceIndices of groups.values()) {
      const p={material:source.material,sourceColor:colors?colors.slice(sourceIndices[0]*channels,sourceIndices[0]*channels+channels):[1,1,1,1],positions:[],normals:[],uvs:[],indices:[]};
      const vertices=new Map();
      for(const i of sourceIndices) {
        const pos=source.positions.slice(i*3,i*3+3),normal=source.normals.slice(i*3,i*3+3),uv=source.uvs.slice(i*2,i*2+2);
        const key=[...pos,...normal,...uv].map(x=>x.toFixed(6)).join(',');
        if(!vertices.has(key)) { vertices.set(key,p.positions.length/3);p.positions.push(...pos);p.normals.push(...normal);p.uvs.push(...uv); }
        p.indices.push(vertices.get(key));
      }
      p.box={min:[0,1,2].map(k=>Math.min(...p.positions.filter((_,i)=>i%3===k))),max:[0,1,2].map(k=>Math.max(...p.positions.filter((_,i)=>i%3===k)))};
      out.push(p);
    }
  }
  return out;
}
function triangles(parts) {
  const keys=new Map();
  for(const p of parts) for(let i=0;i<p.indices.length;i+=3) {
    const key=p.indices.slice(i,i+3).map(v=>p.positions.slice(v*3,v*3+3).map(x=>x.toFixed(5)).join(',')).sort().join('|');
    keys.set(key,(keys.get(key)||0)+1);
  }
  return keys;
}
async function audit(original) {
  let failed = false;
  let sharedTextureHashes=null;
  for (const row of rows()) {
    const data = glb(original ? `${ORIGINALS}/${row.short}.glb` : `${REFINED}/${row.path.split('/').pop()}`);
    const parts = worldParts(data);
    const min = [0,1,2].map(k => Math.min(...parts.map(p => p.box.min[k]))), max = [0,1,2].map(k => Math.max(...parts.map(p => p.box.max[k])));
    const points = data.json.meshes.flatMap(m => m.primitives).reduce((n, p) => n + data.json.accessors[p.attributes.POSITION].count, 0);
    const dims = [max[0]-min[0],max[2]-min[2],max[1]-min[1]];
    let preservation=null,textureChecks=null;
    if(!original) {
      const source=worldParts(glb(`${ORIGINALS}/${row.short}.glb`)), wanted=triangles(source),found=triangles(parts);
      const missing=[...wanted].reduce((sum,[key,n])=>sum+Math.max(0,n-(found.get(key)||0)),0);
      const sourceGlass=source.flatMap(p=>p.sourceColors?[p.sourceColors.slice(0,4)]:[]).find(c=>Math.abs(c[0]-0.3467)<0.001)
        ||pieces(glb(`${ORIGINALS}/${row.short}.glb`)).find(p=>Math.abs(p.sourceColor[0]-0.3467)<0.001)?.sourceColor;
      const glass=data.json.materials.find(m=>m.name==='Original clean jade opaque glazing');
      const glassColor=glass?.pbrMetallicRoughness?.baseColorFactor;
      preservation={missingOriginalTriangles:missing,originalGlassColor:!!sourceGlass&&!!glassColor&&glassColor.every((v,i)=>Math.abs(v-sourceGlass[i])<0.00001)};
      const images=[];
      for(const image of data.json.images||[]) {
        const view=data.json.bufferViews[image.bufferView],bytes=data.bin.subarray(view.byteOffset||0,(view.byteOffset||0)+view.byteLength);
        const meta=await sharp(bytes).metadata();
        images.push({width:meta.width,height:meta.height,hash:createHash('sha256').update(bytes).digest('hex')});
      }
      const hashes=images.map(i=>i.hash);sharedTextureHashes??=hashes;
      textureChecks={dimensions:images.map(i=>[i.width,i.height]),sharedAcrossBundle:hashes.every((v,i)=>v===sharedTextureHashes[i]),withinResolution:images.every(i=>i.width<=256&&i.height<=256||i.width<=512&&i.height<=256)};
    }
    const ok = points <= 10000 && data.bytes <= 450*1024 && (data.json.textures?.length || 0) <= 6 && dims.every((v,i) => Math.abs(v-[row.w,row.d,row.h][i]) < 0.0001) && Math.abs(min[1]) < 0.0001 && Math.abs(min[0]+max[0]) < 0.0001 && Math.abs(min[2]+max[2]) < 0.0001 && (original||preservation.missingOriginalTriangles===0&&preservation.originalGlassColor&&textureChecks.sharedAcrossBundle&&textureChecks.withinResolution);
    console.log(JSON.stringify({ short: row.short, KB: +(data.bytes/1024).toFixed(1), points, textures: data.json.textures?.length || 0, min, max, size: dims.map(x => +x.toFixed(5)),...(original?{}:{preservation,textureChecks,ok}) }));
    if (!original && !ok) failed = true;
    if (original) {
      console.log('MATERIALS', JSON.stringify(data.json.materials));
      console.log('PARTS', JSON.stringify(parts.map(p => ({ name:p.name, mat:p.material, min:p.box.min.map(x=>+x.toFixed(3)),max:p.box.max.map(x=>+x.toFixed(3)),points:p.positions.length/3 }))));
      for (const part of parts) {
        const groups = new Map(), colors = part.sourceColors;
        const channels = colors ? colors.length / (part.positions.length / 3) : 0;
        for (let i=0;i<part.positions.length/3;i++) {
          const key = colors ? colors.slice(i*channels,i*channels+channels).map(x=>+x.toFixed(5)).join(',') : 'none';
          if (!groups.has(key)) groups.set(key, { color:key, points:0,min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity] });
          const g = groups.get(key); g.points++;
          for(let k=0;k<3;k++) {g.min[k]=Math.min(g.min[k],part.positions[i*3+k]);g.max[k]=Math.max(g.max[k],part.positions[i*3+k]);}
        }
        console.log('COLOR GROUPS',part.material,JSON.stringify([...groups.values()].map(g=>({...g,min:g.min.map(x=>+x.toFixed(3)),max:g.max.map(x=>+x.toFixed(3))}))));
      }
      console.log('DETAIL PIECES',JSON.stringify(pieces(data).filter(p=>p.sourceColor[0]<0.5).map(p=>({color:p.sourceColor.slice(0,3).map(x=>+x.toFixed(3)),min:p.box.min.map(x=>+x.toFixed(3)),max:p.box.max.map(x=>+x.toFixed(3))}))));
    }
  }
  if (failed) process.exitCode = 1;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await audit(process.argv.includes('--original'));
