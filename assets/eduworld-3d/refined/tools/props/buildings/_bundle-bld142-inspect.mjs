// Bundle-local GLB inspection and final budget verification; never modifies assets.
import { readFileSync, statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

export function readGlb(file) {
  const data = readFileSync(file);
  const jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  return { json, binary: data.subarray(28 + jsonLength), bytes: data.length };
}

export function accessorData(glb, index) {
  const a = glb.json.accessors[index], v = glb.json.bufferViews[a.bufferView];
  const dims = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const [bytes, get] = { 5121: [1, 'readUInt8'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] }[a.componentType];
  const stride = v.byteStride || dims * bytes, start = (v.byteOffset || 0) + (a.byteOffset || 0);
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: dims }, (_, k) => glb.binary[get](start + i * stride + k * bytes)));
}

const ident = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const multiply = (a, b) => Array.from({ length: 16 }, (_, i) => {
  const r = i % 4, c = Math.floor(i / 4);
  return [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + r] * b[c * 4 + k], 0);
});
function matrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
  return [(1 - 2*y*y - 2*z*z)*sx, (2*x*y + 2*z*w)*sx, (2*x*z - 2*y*w)*sx, 0,
    (2*x*y - 2*z*w)*sy, (1 - 2*x*x - 2*z*z)*sy, (2*y*z + 2*x*w)*sy, 0,
    (2*x*z + 2*y*w)*sz, (2*y*z - 2*x*w)*sz, (1 - 2*x*x - 2*y*y)*sz, 0, tx, ty, tz, 1];
}
export function originalParts(glb) {
  const out = [];
  function walk(index, parent) {
    const node = glb.json.nodes[index], m = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const p of glb.json.meshes[node.mesh].primitives) {
      const pos = accessorData(glb, p.attributes.POSITION).map(v => [0, 1, 2].map(k => m[k]*v[0] + m[4+k]*v[1] + m[8+k]*v[2] + m[12+k]));
      const min = [0, 1, 2].map(k => Math.min(...pos.map(v => v[k]))), max = [0, 1, 2].map(k => Math.max(...pos.map(v => v[k])));
      out.push({ node: node.name || index, material: p.material, min, max, center: min.map((v,k)=>(v+max[k])/2), size: min.map((v,k)=>max[k]-v), points: pos.length, positions: pos, primitive: p, matrix: m });
    }
    for (const c of node.children || []) walk(c, m);
  }
  for (const n of glb.json.scenes[glb.json.scene || 0].nodes) walk(n, ident());
  return out;
}

export function components(glb) {
  const out = [];
  for (const part of originalParts(glb)) {
    const p = part.primitive, indices = p.indices === undefined ? part.positions.map((_, i) => i) : accessorData(glb, p.indices).flat();
    const colors = p.attributes.COLOR_0 === undefined ? part.positions.map(() => [1, 1, 1, 1]) : accessorData(glb, p.attributes.COLOR_0);
    const parent = part.positions.map((_, i) => i), first = new Map();
    const root = i => parent[i] === i ? i : parent[i] = root(parent[i]);
    for (let i = 0; i < part.positions.length; i++) {
      const key = part.positions[i].map(v => v.toFixed(5)).join(',');
      if (first.has(key)) parent[root(i)] = root(first.get(key)); else first.set(key, i);
    }
    for (let i = 0; i < indices.length; i += 3) {
      parent[root(indices[i + 1])] = root(indices[i]);
      parent[root(indices[i + 2])] = root(indices[i]);
    }
    const groups = new Map();
    for (let i = 0; i < part.positions.length; i++) {
      const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i);
    }
    for (const ids of groups.values()) {
      const min = [0,1,2].map(k => Math.min(...ids.map(i => part.positions[i][k]))), max = [0,1,2].map(k => Math.max(...ids.map(i => part.positions[i][k])));
      out.push({ material: part.material, min, max, center: min.map((v,k)=>(v+max[k])/2), size: min.map((v,k)=>max[k]-v), points: ids.length,
        color: colors[ids[0]], ids, source: part });
    }
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const detailed = process.argv.includes('--components');
  const compact = process.argv.includes('--compact');
  const budget = process.argv.includes('--budget');
  let sharedImages;
  for (const file of process.argv.slice(2).filter(a => !a.startsWith('--'))) {
    const g = readGlb(file), parts = originalParts(g);
    if(budget) {
      const min=[0,1,2].map(k=>Math.min(...parts.map(p=>p.min[k]))),max=[0,1,2].map(k=>Math.max(...parts.map(p=>p.max[k])));
      const points=g.json.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+g.json.accessors[p.attributes.POSITION].count,0);
      const sharp=(await import('sharp')).default;
      const images=await Promise.all((g.json.images||[]).map(async i=>{
        const v=g.json.bufferViews[i.bufferView],m=await sharp(g.binary.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)).metadata();
        return [m.width,m.height];
      }));
      const hashes=(g.json.images||[]).map(i=>{const v=g.json.bufferViews[i.bufferView];return createHash('sha256').update(g.binary.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)).digest('hex');});
      const reused=!sharedImages||JSON.stringify(sharedImages)===JSON.stringify(hashes);sharedImages??=hashes;
      const {buildingRow}=await import('../../build.mjs');
      const short=g.json.nodes[0].name,row=buildingRow('model:ew3d-'+short);
      const actual=[max[0]-min[0],max[2]-min[2],max[1]-min[1]],expected=[row.w,row.d,row.h];
      const exact=actual.every((v,k)=>Math.abs(v-expected[k])<.00001)&&Math.abs(min[1])<.00001&&Math.abs(min[0]+max[0])<.00001&&Math.abs(min[2]+max[2])<.00001;
      const geometry=g.json.meshes.flatMap(m=>m.primitives).every(p=>{
        const n=g.json.accessors[p.attributes.POSITION].count;
        return Object.values(p.attributes).every(a=>g.json.accessors[a].count===n)&&accessorData(g,p.indices).every(([i])=>i>=0&&i<n)&&accessorData(g,p.attributes.POSITION).flat().every(Number.isFinite);
      });
      const ok=points<=10000&&g.bytes<=450*1024&&(g.json.textures?.length||0)<=6&&exact&&geometry&&reused;
      console.log(JSON.stringify({file,kb:g.bytes/1024,points,textures:g.json.textures?.length||0,images,min,max,
        size:actual,center:[(min[0]+max[0])/2,(min[2]+max[2])/2],exactCatalog:exact,validGeometry:geometry,sharedTextures:reused,ok}));
      if(!ok) process.exitCode=1;
      continue;
    }
    if (compact) {
      console.log(file);
      components(g).forEach((c,i) => {
        console.log(JSON.stringify({i, mat:c.material, c:c.center.map(v=>+v.toFixed(5)), s:c.size.map(v=>+v.toFixed(5)), n:c.points,
          color:c.color.map(v=>+v.toFixed(4)),
          ...(c.points === 18 ? {positions:c.ids.map(i=>c.source.positions[i].map(v=>+v.toFixed(5)))}:{}),
          ...(c.points > 200 ? {levels:[...new Set(c.ids.map(i=>+c.source.positions[i][1].toFixed(5)))].sort((a,b)=>a-b)}:{}) }));
      });
      continue;
    }
    console.log(JSON.stringify({ file, kb: statSync(file).size / 1024,
      points: (g.json.meshes || []).flatMap(m => m.primitives).reduce((n,p) => n + g.json.accessors[p.attributes.POSITION].count, 0),
      textures: g.json.textures?.length || 0,
      materials: g.json.materials.map((m, i) => ({ i, name: m.name, ...m.pbrMetallicRoughness, alphaMode: m.alphaMode })),
      parts: (detailed ? components(g) : parts).map(({ node, material, min, max, center, size, points, color }) => ({ node, material,
        center: center.map(v=>+v.toFixed(5)), size: size.map(v=>+v.toFixed(5)), points, color })) }, null, 2));
  }
}
