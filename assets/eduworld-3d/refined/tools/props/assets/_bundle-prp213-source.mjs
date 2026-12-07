import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp213';
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
export const rows = () => readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  const r = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) r[c * 4 + i] += a[k * 4 + i] * b[c * 4 + k];
  return r;
}
function matrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1-2*y*y-2*z*z)*s[0], (2*x*y+2*z*w)*s[0], (2*x*z-2*y*w)*s[0], 0,
    (2*x*y-2*z*w)*s[1], (1-2*x*x-2*z*z)*s[1], (2*y*z+2*x*w)*s[1], 0,
    (2*x*z+2*y*w)*s[2], (2*y*z-2*x*w)*s[2], (1-2*x*x-2*y*y)*s[2], 0, ...t, 1];
}
export const point = (p, m) => [0, 1, 2].map(k => m[k]*p[0] + m[4+k]*p[1] + m[8+k]*p[2] + m[12+k]);
export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], positions[i+k]); max[k] = Math.max(max[k], positions[i+k]); }
  return { min, max, center: min.map((v, k) => (v + max[k])/2), size: min.map((v, k) => max[k]-v) };
}
export function loadGlb(file) {
  const bytes = readFileSync(file), length = bytes.readUInt32LE(12), gltf = JSON.parse(bytes.subarray(20, 20+length).toString());
  const bin = bytes.subarray(28+length);
  function accessor(index) {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView], dims = {SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type];
    const types = {5120:['readInt8',1],5121:['readUInt8',1],5122:['readInt16LE',2],5123:['readUInt16LE',2],5125:['readUInt32LE',4],5126:['readFloatLE',4]};
    const [read, width] = types[a.componentType], start = (v.byteOffset||0)+(a.byteOffset||0), stride = v.byteStride || dims*width;
    return Array.from({length:a.count*dims}, (_, i) => {
      const value = bin[read](start + Math.floor(i/dims)*stride + (i%dims)*width);
      return a.normalized ? value / ({5121:255,5123:65535}[a.componentType] || 1) : value;
    });
  }
  const parts = [];
  function visit(index, parent) {
    const n = gltf.nodes[index], m = multiply(parent, matrix(n));
    if (n.mesh !== undefined) for (const [pi, p] of gltf.meshes[n.mesh].primitives.entries()) {
      const local = accessor(p.attributes.POSITION), positions = [];
      for (let i = 0; i < local.length; i += 3) positions.push(...point(local.slice(i,i+3), m));
      parts.push({ name: n.name || gltf.meshes[n.mesh].name || `node-${index}`, node: index, primitive: pi, material: p.material || 0,
        positions, local, matrix: m, bounds: bounds(positions), localBounds: bounds(local),
        normals: p.attributes.NORMAL === undefined ? null : accessor(p.attributes.NORMAL),
        uvs: p.attributes.TEXCOORD_0 === undefined ? null : accessor(p.attributes.TEXCOORD_0),
        colors: p.attributes.COLOR_0 === undefined ? null : accessor(p.attributes.COLOR_0),
        colorSize: p.attributes.COLOR_0 === undefined ? 0 : {VEC3:3,VEC4:4}[gltf.accessors[p.attributes.COLOR_0].type],
        indices: p.indices === undefined ? Array.from({length:positions.length/3},(_,i)=>i) : accessor(p.indices) });
    }
    for (const child of n.children || []) visit(child, m);
  }
  for (const n of gltf.scenes[gltf.scene || 0].nodes) visit(n, identity());
  return { gltf, parts, bounds: bounds(parts.flatMap(p=>p.positions)), bytes: bytes.length };
}

export function components(model) {
  const result = [];
  for (const source of model.parts) {
    const count = source.positions.length/3, parents = Array.from({length:count},(_,i)=>i);
    const root = i => { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i=parents[i]; } return i; };
    const join = (a,b) => { parents[root(a)] = root(b); };
    const at = new Map();
    for (let i=0; i<count; i++) {
      const key = source.positions.slice(i*3,i*3+3).map(v=>v.toFixed(5)).join(',');
      if (at.has(key)) join(i,at.get(key)); else at.set(key,i);
    }
    for (let i=0; i<source.indices.length; i+=3) { join(source.indices[i],source.indices[i+1]); join(source.indices[i],source.indices[i+2]); }
    const groups = new Map();
    for (let i=0; i<source.indices.length; i+=3) {
      const r = root(source.indices[i]);
      if (!groups.has(r)) groups.set(r,[]);
      groups.get(r).push(...source.indices.slice(i,i+3));
    }
    for (const indices of groups.values()) {
      const positions = indices.flatMap(i=>source.positions.slice(i*3,i*3+3));
      const colors = new Map();
      for (const i of indices) {
        const c = source.colors ? source.colors.slice(i*source.colorSize,i*source.colorSize+3) : [1,1,1];
        const key = c.map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
        colors.set(key,(colors.get(key)||0)+1);
      }
      result.push({source, indices, positions, bounds:bounds(positions), colors:[...colors].sort((a,b)=>b[1]-a[1])});
    }
  }
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const refined = process.argv.includes('--refined');
  for (const row of rows().filter(r=>!process.argv.includes('--short') || r.short === process.argv[process.argv.indexOf('--short')+1])) {
    const file = refined ? `${REFINED}/${row.path.split('/').pop()}` : `${ORIGINALS}/${row.short}.glb`;
    const model = loadGlb(file), g = model.gltf;
    if (process.argv.includes('--table')) {
      console.log(row.short, 'colours from COLOR_0, multiplied by material baseColorFactor');
      console.table(components(model).map((p,i)=>({i,triangles:p.indices.length/3,center:p.bounds.center.map(v=>v.toFixed(4)).join(','),size:p.bounds.size.map(v=>v.toFixed(4)).join(','),colors:p.colors.slice(0,3).map(c=>c[0]).join(',')})));
      continue;
    }
    console.log(JSON.stringify({ short: row.short, bytes: statSync(file).size, points: g.meshes.reduce((sum,m)=>sum+m.primitives.reduce((s,p)=>s+g.accessors[p.attributes.POSITION].count,0),0), textures: g.textures?.length || 0,
      bounds: model.bounds,
      materials: g.materials.map((m,i)=>({i,name:m.name,color:m.pbrMetallicRoughness?.baseColorFactor,texture:m.pbrMetallicRoughness?.baseColorTexture})),
      ...(!refined ? { components: components(model).map((p,i)=>({i,material:p.source.material,triangles:p.indices.length/3,
        center:p.bounds.center.map(v=>+v.toFixed(4)),size:p.bounds.size.map(v=>+v.toFixed(4)),colors:p.colors.slice(0,5)})) } : {}) }));
  }
}
