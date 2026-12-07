import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const COMPONENTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const TYPES = { 5120: [1, 'readInt8'], 5121: [1, 'readUInt8'], 5122: [2, 'readInt16LE'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] };

export function loadGlb(file) {
  const bytes = readFileSync(file);
  const length = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + length).toString());
  const binary = bytes.subarray(28 + length);
  const accessor = (index) => {
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
    const [size, method] = TYPES[a.componentType], n = COMPONENTS[a.type];
    const stride = view.byteStride || size * n, offset = (view.byteOffset || 0) + (a.byteOffset || 0);
    const result = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) {
      let v = binary[method](offset + stride * i + size * k);
      if (a.normalized && a.componentType !== 5126) v /= a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 127;
      result.push(v);
    }
    return result;
  };
  return { gltf, binary, accessor, bytes: bytes.length };
}

export function nodeMatrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [(1-2*y*y-2*z*z)*s[0],(2*x*y+2*z*w)*s[0],(2*x*z-2*y*w)*s[0],0,
    (2*x*y-2*z*w)*s[1],(1-2*x*x-2*z*z)*s[1],(2*y*z+2*x*w)*s[1],0,
    (2*x*z+2*y*w)*s[2],(2*y*z-2*x*w)*s[2],(1-2*x*x-2*y*y)*s[2],0,...t,1];
}

function multiply(a, b) {
  const m = Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) m[c*4+r] += a[k*4+r] * b[c*4+k];
  return m;
}

export function sourceParts(source) {
  const { gltf, accessor } = source, result = [];
  const visit = (index, parent) => {
    const node = gltf.nodes[index], m = multiply(parent, nodeMatrix(node));
    if (node.mesh !== undefined) for (const p of gltf.meshes[node.mesh].primitives) {
      const local = accessor(p.attributes.POSITION), positions = [], normals = [];
      const originalNormals = p.attributes.NORMAL === undefined ? local.map(() => 0) : accessor(p.attributes.NORMAL);
      for (let i = 0; i < local.length; i += 3) {
        const [x,y,z] = local.slice(i,i+3), [nx,ny,nz] = originalNormals.slice(i,i+3);
        positions.push(m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]);
        const transformed = [m[0]*nx+m[4]*ny+m[8]*nz,m[1]*nx+m[5]*ny+m[9]*nz,m[2]*nx+m[6]*ny+m[10]*nz];
        const len = Math.hypot(...transformed) || 1;
        normals.push(...transformed.map(v => v/len));
      }
      const min = [0,1,2].map(k => Math.min(...positions.filter((_,i) => i%3 === k)));
      const max = [0,1,2].map(k => Math.max(...positions.filter((_,i) => i%3 === k)));
      result.push({ name: node.name || gltf.meshes[node.mesh].name || `part-${index}`, material: p.material || 0, positions, normals,
        sourceColors: p.attributes.COLOR_0 === undefined ? positions.map(() => 1) : accessor(p.attributes.COLOR_0),
        uvs: p.attributes.TEXCOORD_0 === undefined ? Array(positions.length/3*2).fill(0) : accessor(p.attributes.TEXCOORD_0),
        indices: p.indices === undefined ? Array.from({length:positions.length/3},(_,i)=>i) : accessor(p.indices), box: {min,max} });
    }
    for (const child of node.children || []) visit(child,m);
  };
  for (const index of gltf.scenes[gltf.scene || 0].nodes) visit(index,[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  return result;
}

export function sourceComponents(source) {
  const components = [];
  for (const part of sourceParts(source)) {
    const stride = part.sourceColors.length / (part.positions.length/3), parent = new Map(), vertices = new Map();
    const root = k => { if (parent.get(k)!==k) parent.set(k,root(parent.get(k))); return parent.get(k); };
    const keyOf = i => `${part.positions.slice(i*3,i*3+3).map(v=>v.toFixed(5)).join(',')}:${part.sourceColors.slice(i*stride,i*stride+3).map(v=>v.toFixed(4)).join(',')}`;
    for (let i=0;i<part.positions.length/3;i++) {const k=keyOf(i);parent.set(k,k);vertices.set(i,k);}
    for (let i=0;i<part.indices.length;i+=3) {
      const keys=part.indices.slice(i,i+3).map(v=>root(vertices.get(v)));
      parent.set(keys[1],keys[0]);parent.set(keys[2],keys[0]);
    }
    const groups = new Map();
    for (let i=0;i<part.indices.length;i+=3) {
      const tri=part.indices.slice(i,i+3),k=root(vertices.get(tri[0]));
      if(!groups.has(k)) groups.set(k,{material:part.material,color:part.sourceColors.slice(tri[0]*stride,tri[0]*stride+3),positions:[],normals:[],uvs:[],indices:[],map:new Map()});
      const g=groups.get(k);
      for(const v of tri) {
        if(!g.map.has(v)) {g.map.set(v,g.positions.length/3);g.positions.push(...part.positions.slice(v*3,v*3+3));g.normals.push(...part.normals.slice(v*3,v*3+3));g.uvs.push(...part.uvs.slice(v*2,v*2+2));}
        g.indices.push(g.map.get(v));
      }
    }
    for (const g of groups.values()) {
      delete g.map;
      g.box={min:[0,1,2].map(k=>Math.min(...g.positions.filter((_,i)=>i%3===k))),max:[0,1,2].map(k=>Math.max(...g.positions.filter((_,i)=>i%3===k)))};
      components.push(g);
    }
  }
  return components;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const catalog = {'fac-mf-541-v1':[6.18,5.34,4.84],'fac-mf-542-v1':[7.4,5.74,2.95],'fac-mf-543-v1':[10.18,6.5948,4.216],'fac-mf-544-v1':[8.58,4.84,4.84]};
  let sharedImageHashes;
  for (const short of Object.keys(catalog)) {
    if(process.argv.includes('--check')) {
      const refined=loadGlb(new URL(`../../../ew3d-${short}.glb`,import.meta.url));
      const {gltf}=refined,parts=sourceParts(refined),min=[0,1,2].map(k=>Math.min(...parts.map(p=>p.box.min[k]))),max=[0,1,2].map(k=>Math.max(...parts.map(p=>p.box.max[k])));
      const points=gltf.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+gltf.accessors[p.attributes.POSITION].count,0);
      const size=[max[0]-min[0],max[2]-min[2],max[1]-min[1]],exactSize=size.every((v,k)=>Math.abs(v-catalog[short][k])<1e-5);
      const centered=Math.abs(min[0]+max[0])<1e-5&&Math.abs(min[2]+max[2])<1e-5&&Math.abs(min[1])<1e-5;
      const {default:sharp}=await import('sharp');
      const imageData=(gltf.images||[]).map(image=>{const view=gltf.bufferViews[image.bufferView];return refined.binary.subarray(view.byteOffset||0,(view.byteOffset||0)+view.byteLength);});
      const imageSizes=await Promise.all(imageData.map(async bytes=>{const m=await sharp(bytes).metadata();return [m.width,m.height];}));
      const hashes=imageData.map(bytes=>createHash('sha256').update(bytes).digest('hex'));
      sharedImageHashes ??= hashes;
      const sharedTextures=hashes.every((hash,i)=>hash===sharedImageHashes[i]);
      console.log(JSON.stringify({short,KB:+(refined.bytes/1024).toFixed(2),points,textures:gltf.textures?.length||0,size,min,max,exactSize,centered,imageSizes,sharedTextures}));
      if(points>10000||refined.bytes>450*1024||(gltf.textures?.length||0)>6||!exactSize||!centered||!sharedTextures||imageSizes.some(s=>s.some(v=>v>256))) process.exitCode=1;
      continue;
    }
    const source = loadGlb(`${ORIGINALS}/${short}.glb`);
    if(process.argv.includes('--structure')) {
      const walls=sourceComponents(source).filter(c=>Math.abs(c.color[0]-.8632)<.003);
      console.log(JSON.stringify({short,walls:walls.flatMap(c=>Array.from({length:3},(_,j)=>{const P=c.positions.slice(j*108,j*108+108);return {min:[0,1,2].map(k=>Math.min(...P.filter((_,i)=>i%3===k))),max:[0,1,2].map(k=>Math.max(...P.filter((_,i)=>i%3===k)))};}))}));
      continue;
    }
    console.log(JSON.stringify({short,bytes:source.bytes,components:sourceComponents(source).map((c,i)=>({i,mat:c.material,color:c.color.map(v=>+v.toFixed(4)),points:c.positions.length/3,min:c.box.min.map(v=>+v.toFixed(4)),max:c.box.max.map(v=>+v.toFixed(4))}))}));
  }
}
