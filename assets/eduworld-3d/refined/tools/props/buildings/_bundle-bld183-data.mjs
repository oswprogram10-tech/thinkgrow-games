import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const SHORTS = ['bld-cct-c02-08-a-v1', 'bld-cct-c02-08-b-v1', 'bld-cct-c02-09-a-v1', 'bld-cct-c02-09-b-v1'];

export function readGlb(file) {
  const bytes = readFileSync(file);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const bin = bytes.subarray(28 + jsonLength);
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const count = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const [size, read] = ({ 5121: [1, 'readUInt8'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] })[a.componentType];
    const out = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < count; k++) {
      const value = bin[read]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || count * size) + k * size);
      out.push(a.normalized ? value / ({5121:255,5123:65535,5125:4294967295}[a.componentType] || 1) : value);
    }
    return out;
  }
  const id = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const mul = (a, b) => Array.from({ length: 16 }, (_, i) => {
    const r = i % 4, c = Math.floor(i / 4);
    return [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + r] * b[c * 4 + k], 0);
  });
  function matrix(n) {
    if (n.matrix) return n.matrix;
    const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
    return [(1-2*y*y-2*z*z)*s[0], (2*x*y+2*z*w)*s[0], (2*x*z-2*y*w)*s[0], 0,
      (2*x*y-2*z*w)*s[1], (1-2*x*x-2*z*z)*s[1], (2*y*z+2*x*w)*s[1], 0,
      (2*x*z+2*y*w)*s[2], (2*y*z-2*x*w)*s[2], (1-2*x*x-2*y*y)*s[2], 0, ...t, 1];
  }
  const primitives = [];
  function visit(index, parent) {
    const node = json.nodes[index], m = mul(parent, matrix(node));
    if (node.mesh !== undefined) for (const p of json.meshes[node.mesh].primitives) {
      const pos = accessor(p.attributes.POSITION), nor = p.attributes.NORMAL === undefined ? null : accessor(p.attributes.NORMAL);
      const positions = [], normals = [];
      for (let i = 0; i < pos.length; i += 3) {
        const v = pos.slice(i, i + 3);
        for (let k = 0; k < 3; k++) positions.push(m[k] * v[0] + m[4+k] * v[1] + m[8+k] * v[2] + m[12+k]);
        const n = nor ? nor.slice(i, i + 3) : [0, 1, 0];
        const nn = [0, 1, 2].map(k => m[k]*n[0] + m[4+k]*n[1] + m[8+k]*n[2]);
        const len = Math.hypot(...nn) || 1;
        normals.push(...nn.map(v => v / len));
      }
      primitives.push({ name: node.name || json.meshes[node.mesh].name || '', material: p.material ?? 0, positions, normals,
        uvs: p.attributes.TEXCOORD_0 === undefined ? Array(positions.length / 3 * 2).fill(0) : accessor(p.attributes.TEXCOORD_0),
        indices: p.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : accessor(p.indices),
        sourceColors: p.attributes.COLOR_0 === undefined ? null : accessor(p.attributes.COLOR_0),
        colorWidth: p.attributes.COLOR_0 === undefined ? 0 : json.accessors[p.attributes.COLOR_0].type === 'VEC4' ? 4 : 3,
        box: bounds(positions) });
    }
    for (const c of node.children || []) visit(c, m);
  }
  for (const i of json.scenes[json.scene || 0].nodes) visit(i, id);
  return { bytes: bytes.length, json, primitives, bin };
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i+k]); max[k] = Math.max(max[k], positions[i+k]);
  }
  return { min, max };
}

export function colorParts(primitive) {
  const groups = [];
  for (let i = 0; i < primitive.positions.length / 3; i++) {
    const color = primitive.sourceColors?.slice(i*primitive.colorWidth, i*primitive.colorWidth+3) || [1,1,1];
    const key = color.map(v => v.toFixed(4)).join(',');
    let g = groups.at(-1);
    if (!g || g.key !== key) { g = { key, color, start: i, count: 0 }; groups.push(g); }
    g.count++;
  }
  return groups.map(g => ({ ...g, ...bounds(primitive.positions.slice(g.start*3, (g.start+g.count)*3)) }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const refined = process.argv.includes('--refined');
  const expected = [[5.68,4.82,3.33,0,2.18],[6.5766,5.0067,5.7183,-.1375,2.07835],
    [4.88,5.03,3.33,0,2.285],[5.6806,5.202,5.7183,-.1375,2.176]];
  const textureHashes = new Set();
  for (const short of SHORTS) {
    const file = refined ? new URL(`../../../ew3d-${short}.glb`, import.meta.url) : `${ORIGINALS}/${short}.glb`;
    const g = readGlb(file);
    if (process.argv.includes('--geometry')) {
      console.log(JSON.stringify({short, boxes:g.primitives.map((p,pi)=>({material:pi, pieces:colorParts(p).flatMap(group=>{
        const pieces=[];
        for(let i=group.start;i<group.start+group.count;i+=36){
          const n=Math.min(36,group.start+group.count-i);
          pieces.push({start:i,count:n,color:group.color,...bounds(p.positions.slice(i*3,(i+n)*3))});
        }
        return pieces;
      })})),roofVertices:[...new Set(g.primitives[1].positions.slice(240*3,402*3).reduce((a,v,i,arr)=>{if(i%3===0)a.push(arr.slice(i,i+3).map(x=>+x.toFixed(5)).join(','));return a;},[]))]}));
      continue;
    }
    const usedPositions = new Set(g.json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
    const summary = { short, KB: +(g.bytes/1024).toFixed(2), points: [...usedPositions].reduce((s, i) => s + g.json.accessors[i].count, 0), textures: g.json.textures?.length || 0,
      bounds: bounds(g.primitives.flatMap(p => p.positions)) };
    if(refined) {
      const [w,d,h,ex,ez]=expected[SHORTS.indexOf(short)], b=summary.bounds;
      const actual=[b.max[0]-b.min[0],b.max[2]-b.min[2],b.max[1]-b.min[1]];
      if(actual.some((v,i)=>Math.abs(v-[w,d,h][i])>1e-5)||Math.abs(b.min[1])>1e-6||Math.abs(b.min[0]+b.max[0])>1e-5||Math.abs(b.min[2]+b.max[2])>1e-5)throw new Error(`${short}: exact bounds failed`);
      if(summary.points>10000||g.bytes>450*1024||summary.textures>6)throw new Error(`${short}: budget failed`);
      if(g.primitives.some(p=>p.positions.some(v=>!Number.isFinite(v))))throw new Error(`${short}: non-finite position`);
      const door=g.primitives.find(p=>g.json.materials[p.material].name==='Dark saturated door enamel');
      for(const x of [ex-.36,ex+.36])for(const y of [.18,1.58]) {
        if(!door.positions.some((v,i)=>i%3===0&&Math.abs(v-x)<1e-5&&Math.abs(door.positions[i+1]-y)<1e-5&&Math.abs(door.positions[i+2]-ez)<1e-5&&door.normals[i+2]>.999))throw new Error(`${short}: entrance pane or normal failed`);
      }
      const sharp=(await import('sharp')).default;
      summary.textureSizes=[];
      for(const image of g.json.images||[]) {
        const view=g.json.bufferViews[image.bufferView], bytes=g.bin.subarray(view.byteOffset||0,(view.byteOffset||0)+view.byteLength);
        const meta=await sharp(bytes).metadata();
        if(meta.width>256||meta.height>256)throw new Error(`${short}: oversized texture`);
        summary.textureSizes.push(`${meta.width}x${meta.height}`);
        textureHashes.add(createHash('sha256').update(bytes).digest('hex'));
      }
      summary.sizeLine=`${actual[0].toFixed(3)} x ${actual[1].toFixed(3)} x ${actual[2].toFixed(3)} (catalog ${w} x ${d} x ${h}), floor at ${b.min[1].toFixed(3)}`;
      summary.entrance={x:ex,z:ez,nx:0,nz:1,verified:true};
      summary.passed=true;
    }
    if (!refined) {
      summary.materials = g.json.materials;
      summary.parts = g.primitives.map(p => ({ material: p.material, groups: colorParts(p).map(g => ({start:g.start, count:g.count, color:g.color.map(v=>+v.toFixed(4)), min:g.min.map(v=>+v.toFixed(4)), max:g.max.map(v=>+v.toFixed(4))})) }));
    }
    console.log(JSON.stringify(summary));
  }
  if(refined)console.log(JSON.stringify({bundle:'bld183',uniqueTextures:textureHashes.size,verified:'bounds, centres, floor, entrance location and normal, points, bytes, textures'}));
}
