// Bundle-local source reader: keeps the educational geometry and per-variant colours authoritative.
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

export const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const multiply = (a, b) => Array.from({ length: 16 }, (_, i) => {
  const r = i % 4, c = Math.floor(i / 4);
  return [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + r] * b[c * 4 + k], 0);
});
function nodeMatrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1 - 2*y*y - 2*z*z)*s[0], (2*x*y + 2*z*w)*s[0], (2*x*z - 2*y*w)*s[0], 0,
    (2*x*y - 2*z*w)*s[1], (1 - 2*x*x - 2*z*z)*s[1], (2*y*z + 2*x*w)*s[1], 0,
    (2*x*z + 2*y*w)*s[2], (2*y*z - 2*x*w)*s[2], (1 - 2*x*x - 2*y*y)*s[2], 0, ...t, 1];
}
export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i+k]); max[k] = Math.max(max[k], positions[i+k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k])/2), size: min.map((v, k) => max[k] - v) };
}
export function readGlb(path) {
  const data = readFileSync(path), jl = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jl).toString());
  const bin = data.subarray(28 + jl);
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const bytes = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const out = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) {
      let value = bin[read]((v.byteOffset || 0) + (a.byteOffset || 0) + i*(v.byteStride || n*bytes) + k*bytes);
      if (a.normalized) value /= a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 1;
      out.push(value);
    }
    return out;
  }
  const parts = [];
  function visit(index, parent) {
    const n = json.nodes[index], matrix = multiply(parent, nodeMatrix(n));
    if (n.mesh !== undefined) json.meshes[n.mesh].primitives.forEach((p, primitive) => {
      const positions = accessor(p.attributes.POSITION);
      for (let i = 0; i < positions.length; i += 3) {
        const [x, y, z] = positions.slice(i, i+3);
        for (let k = 0; k < 3; k++) positions[i+k] = matrix[k]*x + matrix[4+k]*y + matrix[8+k]*z + matrix[12+k];
      }
      const normals = p.attributes.NORMAL === undefined ? [] : accessor(p.attributes.NORMAL);
      for (let i = 0; i < normals.length; i += 3) {
        const [x, y, z] = normals.slice(i, i+3);
        const a = [0, 1, 2].map(k => matrix[k]*x + matrix[4+k]*y + matrix[8+k]*z);
        const l = Math.hypot(...a) || 1;
        for (let k = 0; k < 3; k++) normals[i+k] = a[k]/l;
      }
      parts.push({ name: n.name || json.meshes[n.mesh].name || `node-${index}`, node: index, primitive,
        material: p.material || 0, positions, normals,
        colors: p.attributes.COLOR_0 === undefined ? null : accessor(p.attributes.COLOR_0),
        uvs: p.attributes.TEXCOORD_0 === undefined ? new Array(positions.length/3*2).fill(0) : accessor(p.attributes.TEXCOORD_0),
        indices: p.indices === undefined ? Array.from({length:positions.length/3}, (_, i) => i) : accessor(p.indices),
        box: bounds(positions) });
    });
    for (const child of n.children || []) visit(child, matrix);
  }
  for (const node of json.scenes[json.scene || 0].nodes) visit(node, identity());
  return { json, parts, bytes: data.length, box: bounds(parts.flatMap(p => p.positions)) };
}
export function readOriginal(short) { return readGlb(SOURCE + short + '.glb'); }

export function components(part) {
  const count = part.positions.length/3, parent = Array.from({length:count}, (_,i) => i), seen = new Map();
  const root = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const join = (a,b) => { parent[root(a)] = root(b); };
  for (let i = 0; i < count; i++) {
    const key = part.positions.slice(i*3,i*3+3).map(v => Math.round(v*1e6)).join(',');
    if (seen.has(key)) join(i, seen.get(key)); else seen.set(key,i);
  }
  for (let i = 0; i < part.indices.length; i += 3) { join(part.indices[i],part.indices[i+1]); join(part.indices[i],part.indices[i+2]); }
  const groups = new Map();
  for (let i = 0; i < count; i++) { const r = root(i); if (!groups.has(r)) groups.set(r,[]); groups.get(r).push(i); }
  const stride = part.colors ? part.colors.length/count : 0;
  return [...groups.values()].map((vertices, i) => {
    const map = new Map(vertices.map((v,n) => [v,n]));
    const positions = vertices.flatMap(v => part.positions.slice(v*3,v*3+3));
    return { material:part.material, component:i, positions,
      normals:vertices.flatMap(v => part.normals.slice(v*3,v*3+3)),
      uvs:vertices.flatMap(v => part.uvs.slice(v*2,v*2+2)),
      colors: stride ? vertices.flatMap(v => part.colors.slice(v*stride,v*stride+stride)) : null,
      color:stride ? part.colors.slice(vertices[0]*stride,vertices[0]*stride+stride) : [1,1,1,1],
      indices:part.indices.filter(v => map.has(v)).map(v => map.get(v)), box:bounds(positions) };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const arg of process.argv.slice(2).filter(a => !a.startsWith('--'))) {
    const path = arg.endsWith('.glb') ? arg : SOURCE + arg + '.glb';
    const source = readGlb(path);
    const round = v => Array.isArray(v) ? v.map(round) : typeof v === 'number' ? +v.toFixed(6) : v;
    if (process.argv.includes('--stats') || process.argv.includes('--audit')) {
      const points=source.json.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+source.json.accessors[p.attributes.POSITION].count,0);
      const textures=source.json.textures?.length || 0;
      const result={path,bytes:source.bytes,KB:+(source.bytes/1024).toFixed(2),points,textures,bounds:source.box,
        textureHashes:(source.json.images || []).map(im=>{
          const v=source.json.bufferViews[im.bufferView], data=readFileSync(path), j=data.readUInt32LE(12);
          return createHash('sha256').update(data.subarray(28+j+v.byteOffset,28+j+v.byteOffset+v.byteLength)).digest('hex').slice(0,12);
        })};
      if(process.argv.includes('--audit')) {
        const variant=Number(path.match(/orrery-00([123])/)[1]), expected=[1.1765,[.7059,1.0857,.8365][variant-1],1];
        const errors=[];
        if(points>6000) errors.push('point budget'); if(source.bytes>300000) errors.push('byte budget'); if(textures>6) errors.push('texture budget');
        for(let k=0;k<3;k++) if(Math.abs(source.box.size[k]-expected[k])>2e-6) errors.push('dimension '+k);
        if(Math.abs(source.box.min[1])>1e-7 || Math.abs(source.box.center[0])>1e-7 || Math.abs(source.box.center[2])>1e-7) errors.push('floor or centering');
        if(source.parts.some(p=>p.indices.some(v=>!Number.isInteger(v)||v<0||v>=p.positions.length/3))) errors.push('indices');
        if(source.parts.some(p=>p.positions.some(v=>!Number.isFinite(v))||p.normals.some(v=>!Number.isFinite(v)))) errors.push('non-finite geometry');
        const original=readOriginal(`prop-edu-orrery-00${variant}`), scale=expected.map((v,k)=>v/original.box.size[k]);
        const buckets=new Map(), quantum=1e-5;
        for(const p of source.parts) for(let i=0;i<p.positions.length;i+=3) {
          const at=p.positions.slice(i,i+3), key=at.map(v=>Math.floor(v/quantum)).join(',');
          if(!buckets.has(key)) buckets.set(key,[]); buckets.get(key).push(at);
        }
        let verified=0,missing=0;
        const unique=new Set();
        for(const p of original.parts.filter(p=>p.material!==0)) for(let i=0;i<p.positions.length;i+=3) {
          const at=p.positions.slice(i,i+3).map((v,k)=>v*scale[k]), key=at.map(v=>Math.round(v*1e7)).join(',');
          if(unique.has(key)) continue; unique.add(key);
          const cell=at.map(v=>Math.floor(v/quantum)); let found=false;
          for(let x=-1;x<=1&&!found;x++) for(let y=-1;y<=1&&!found;y++) for(let z=-1;z<=1&&!found;z++) {
            found=(buckets.get([cell[0]+x,cell[1]+y,cell[2]+z].join(','))||[]).some(q=>q.every((v,k)=>Math.abs(v-at[k])<2e-6));
          }
          if(found) verified++; else missing++;
        }
        result.originalVerticesVerified=verified;
        if(missing) errors.push(`missing original lesson/mechanism vertices: ${missing}`);
        result.audit=errors.length?errors:'PASS'; if(errors.length) process.exitCode=1;
      }
      console.log(JSON.stringify(result)); continue;
    }
    if (process.argv.includes('--compact')) {
      console.log(arg);
      for (const p of source.parts) {
        const stride = p.colors.length/(p.positions.length/3), groups = new Map();
        for (let v=0;v<p.positions.length/3;v++) {
          const color = p.colors.slice(v*stride,v*stride+stride), key=color.map(c => +c.toFixed(5)).join(',');
          if (!groups.has(key)) groups.set(key,{color,positions:[]});
          groups.get(key).positions.push(...p.positions.slice(v*3,v*3+3));
        }
        const unique = new Set();
        for(let v=0;v<p.positions.length/3;v++) unique.add([...p.positions.slice(v*3,v*3+3),...p.normals.slice(v*3,v*3+3)].map(c=>+c.toFixed(6)).join(','));
        console.log('material',p.material,'position+normal vertices',unique.size);
        for (const g of groups.values()) console.log('colour',JSON.stringify(round(g.color)),'bounds',JSON.stringify(round(bounds(g.positions))));
        for(const c of components(p)) console.log('part',c.component,'n',c.positions.length/3,'c',JSON.stringify(round(c.color)),'box',JSON.stringify(round(c.box)));
      }
      continue;
    }
    console.log(JSON.stringify({ path, bytes: statSync(path).size, points: source.parts.reduce((n,p) => n+p.positions.length/3,0),
      textures: source.json.textures?.length || 0, bounds: source.box, materials: source.json.materials,
      parts: source.parts.map(p => ({ name:p.name, node:p.node, primitive:p.primitive, material:p.material, points:p.positions.length/3, ...p.box,
        ...(process.argv.includes('--components') ? { components:components(p).map(c => ({ component:c.component, points:c.positions.length/3, color:c.color, ...c.box })) } : {}) }))
    }, (k,v) => round(v), 2));
  }
}
