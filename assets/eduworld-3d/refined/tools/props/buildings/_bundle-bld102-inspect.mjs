import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
export const rows = readFileSync(`${ROOT}/oc/runs/bld102/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

export function readGlb(path) {
  const bytes = readFileSync(path);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  return { bytes, json, binaryOffset: 28 + jsonLength };
}

export function accessorData(glb, index) {
  const a = glb.json.accessors[index], view = glb.json.bufferViews[a.bufferView];
  const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const types = { 5126: [4, 'readFloatLE'], 5125: [4, 'readUInt32LE'], 5123: [2, 'readUInt16LE'], 5121: [1, 'readUInt8'] };
  const [size, read] = types[a.componentType], width = widths[a.type], stride = view.byteStride || width * size;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, j) => {
    const value = glb.bytes[read](glb.binaryOffset + (view.byteOffset || 0) + (a.byteOffset || 0) + i * stride + j * size);
    return a.normalized ? value / (a.componentType === 5121 ? 255 : 65535) : value;
  }));
}

export function components(path) {
  const glb = readGlb(path), out = [];
  for (const mesh of glb.json.meshes) for (const primitive of mesh.primitives) {
    const positions = accessorData(glb, primitive.attributes.POSITION);
    const colors = primitive.attributes.COLOR_0 === undefined ? positions.map(() => [1,1,1,1]) : accessorData(glb, primitive.attributes.COLOR_0);
    const indices = accessorData(glb, primitive.indices).flat();
    const parents = positions.map((_, i) => i), byPosition = new Map();
    function root(i) { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; }
    const join = (a,b) => { parents[root(a)] = root(b); };
    positions.forEach((p, i) => {
      const key = p.map(v => v.toFixed(5)).join(',');
      if (byPosition.has(key)) join(i, byPosition.get(key)); else byPosition.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i+1]); join(indices[i], indices[i+2]); }
    const groups = new Map();
    positions.forEach((_,i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
    for (const group of groups.values()) {
      const min = [0,1,2].map(k => Math.min(...group.map(i => positions[i][k])));
      const max = [0,1,2].map(k => Math.max(...group.map(i => positions[i][k])));
      const shades = [...new Set(group.map(i => colors[i].slice(0,3).map(c => Math.round(c*255)).join(',')))];
      out.push({ material: primitive.material, points: group.length, min: rounded(min), max: rounded(max), colors: shades });
    }
  }
  return out;
}

const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const c = Math.floor(i / 4), r = i % 4;
    return a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  });
}
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1];
  const [sx, sy, sz] = node.scale || [1, 1, 1], [tx, ty, tz] = node.translation || [0, 0, 0];
  return [(1 - 2 * (y*y+z*z))*sx, 2*(x*y+z*w)*sx, 2*(x*z-y*w)*sx, 0,
    2*(x*y-z*w)*sy, (1-2*(x*x+z*z))*sy, 2*(y*z+x*w)*sy, 0,
    2*(x*z+y*w)*sz, 2*(y*z-x*w)*sz, (1-2*(x*x+y*y))*sz, 0, tx, ty, tz, 1];
}
const point = (m, p) => [0, 1, 2].map(k => m[k]*p[0]+m[4+k]*p[1]+m[8+k]*p[2]+m[12+k]);
const rounded = a => a.map(v => +v.toFixed(5));
export function inspect(path, detailed = false) {
  const { bytes, json: g } = readGlb(path), parts = [];
  function visit(index, parent) {
    const n = g.nodes[index], world = multiply(parent, matrix(n));
    if (n.mesh !== undefined) for (const p of g.meshes[n.mesh].primitives) {
      const a = g.accessors[p.attributes.POSITION];
      const corners = Array.from({ length: 8 }, (_, i) => point(world, [0,1,2].map(k => (i & (1 << k)) ? a.max[k] : a.min[k])));
      const min = [0,1,2].map(k => Math.min(...corners.map(c => c[k])));
      const max = [0,1,2].map(k => Math.max(...corners.map(c => c[k])));
      parts.push({ name: n.name || g.meshes[n.mesh].name || index, material: p.material, points: a.count, min, max });
    }
    for (const child of n.children || []) visit(child, world);
  }
  for (const n of g.scenes[g.scene || 0].nodes) visit(n, identity());
  const min = [0,1,2].map(k => Math.min(...parts.map(p => p.min[k]))), max = [0,1,2].map(k => Math.max(...parts.map(p => p.max[k])));
  const result = {
    file: path.split('/').pop(), KB: +(bytes.length / 1024).toFixed(2),
    points: g.meshes.flatMap(m => m.primitives).reduce((sum,p) => sum + g.accessors[p.attributes.POSITION].count, 0),
    textures: g.textures?.length || 0, min: rounded(min), max: rounded(max),
    size: rounded([max[0]-min[0],max[2]-min[2],max[1]-min[1]]),
    materials: g.materials.map((m,i) => ({i,name:m.name,color:m.pbrMetallicRoughness?.baseColorFactor,metallic:m.pbrMetallicRoughness?.metallicFactor,alpha:m.alphaMode})),
  };
  if (detailed) result.parts = parts.map(p => ({ ...p, min: rounded(p.min), max: rounded(p.max) }));
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const original = process.argv.includes('--original');
  let commonTextures;
  for (const row of rows) {
    const path = original ? `${ROOT}/refine/orig-bld/${row.short}.glb` : `${REFINED}/${row.path.split('/').pop()}`;
    if(process.argv.includes('--verify')) {
      const result=inspect(path), g=readGlb(path), errors=[];
      if(result.points>10000) errors.push('point budget');
      if(g.bytes.length>450000) errors.push('450 KB budget');
      if(result.textures>6) errors.push('texture budget');
      for(const [i,key] of ['w','d','h'].entries()) if(Math.abs(result.size[i]-row[key])>0.00001) errors.push(`size ${key}`);
      if(Math.abs(result.min[1])>0.00001 || Math.abs(result.min[0]+result.max[0])>0.00001 || Math.abs(result.min[2]+result.max[2])>0.00001) errors.push('floor / centering');
      for(const mesh of g.json.meshes) for(const p of mesh.primitives) {
        const positions=accessorData(g,p.attributes.POSITION), indices=accessorData(g,p.indices).flat();
        if(!positions.flat().every(Number.isFinite)) errors.push('non-finite position');
        if(indices.some(i=>!Number.isInteger(i)||i<0||i>=positions.length)) errors.push('invalid triangle index');
      }
      const hashes=[];
      for(const image of g.json.images || []) {
        const view=g.json.bufferViews[image.bufferView], bytes=g.bytes.subarray(g.binaryOffset+(view.byteOffset||0),g.binaryOffset+(view.byteOffset||0)+view.byteLength);
        hashes.push(createHash('sha256').update(bytes).digest('hex'));
        const sharp=(await import('sharp')).default, meta=await sharp(bytes).metadata();
        if(meta.width>256 || meta.height>256) {
          if(!(meta.width===512 && meta.height===256 && image===g.json.images[0])) errors.push('texture dimensions');
        }
      }
      if(commonTextures && JSON.stringify(hashes)!==JSON.stringify(commonTextures)) errors.push('bundle textures differ');
      commonTextures=hashes;
      if(errors.length) throw new Error(`${row.short}: ${errors.join(', ')}`);
      console.log(JSON.stringify({short:row.short,bytes:g.bytes.length,KB:result.KB,points:result.points,textures:result.textures,size:result.size,min:result.min,max:result.max,verified:true,sharedTextures:true}));
    } else if (process.argv.includes('--roof')) {
      const g = readGlb(path);
      for (const mesh of g.json.meshes) for (const p of mesh.primitives) {
        const positions = accessorData(g, p.attributes.POSITION), normals = accessorData(g, p.attributes.NORMAL);
        const indices = accessorData(g, p.indices).flat();
        const tri = [];
        for (let i=0; i<indices.length; i+=3) {
          const ids = indices.slice(i,i+3);
          if (ids.every(j => positions[j][1] >= 11.2999)) tri.push({p:ids.map(j=>rounded(positions[j])),n:rounded(normals[ids[0]])});
        }
        if(tri.length) console.log(JSON.stringify({file:row.short,material:p.material,tri}));
      }
    } else console.log(JSON.stringify(process.argv.includes('--components') ? {file:row.short, components:components(path)} : inspect(path, process.argv.includes('--detail'))));
  }
}
