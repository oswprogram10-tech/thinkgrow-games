import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export function readGlb(path) {
  const data = readFileSync(path);
  const jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  const bin = data.subarray(28 + jsonLength);
  const access = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const bytes = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const offset = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || width * bytes;
    const result = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < width; k++) result.push(bin[read](offset + i * stride + k * bytes));
    return result;
  };
  return { json, access, bytes: data.length, imageHashes: () => (json.images||[]).map(image => {
    const v=json.bufferViews[image.bufferView];
    return createHash('sha256').update(bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)).digest('hex');
  }) };
}

export function meshSummary(source) {
  return source.json.nodes.filter(n => n.mesh !== undefined).map(node => ({
    node: node.name, translation: node.translation, rotation: node.rotation, scale: node.scale, matrix: node.matrix,
    primitives: source.json.meshes[node.mesh].primitives.map(p => ({ material: p.material, attributes: p.attributes,
      count: source.json.accessors[p.attributes.POSITION].count,
      min: source.json.accessors[p.attributes.POSITION].min, max: source.json.accessors[p.attributes.POSITION].max,
    })),
  }));
}

export function components(source) {
  const found = [];
  for (const mesh of source.json.meshes) for (const primitive of mesh.primitives) {
    const P = source.access(primitive.attributes.POSITION), N = source.access(primitive.attributes.NORMAL);
    const C = source.access(primitive.attributes.COLOR_0), accessor = source.json.accessors[primitive.attributes.COLOR_0];
    const colorWidth = { VEC3: 3, VEC4: 4 }[accessor.type];
    const divisor = accessor.normalized ? ({ 5121: 255, 5123: 65535 }[accessor.componentType] || 1) : 1;
    const indices = primitive.indices === undefined ? Array.from({ length: P.length / 3 }, (_, i) => i) : source.access(primitive.indices);
    const parent = Array.from({ length: P.length / 3 }, (_, i) => i), seen = new Map();
    const root = n => parent[n] === n ? n : parent[n] = root(parent[n]);
    for (let i = 0; i < P.length / 3; i++) {
      const key = P.slice(3 * i, 3 * i + 3).map(v => v.toFixed(5)).join(',');
      if (seen.has(key)) parent[root(i)] = root(seen.get(key));
      else seen.set(key, i);
    }
    for (let i = 0; i < indices.length; i += 3) {
      parent[root(indices[i + 1])] = root(indices[i]);
      parent[root(indices[i + 2])] = root(indices[i]);
    }
    const groups = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const r = root(indices[i]);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(...indices.slice(i, i + 3));
    }
    for (const list of groups.values()) {
      const vertices = [...new Set(list)], min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity], colors = new Map();
      for (const i of vertices) {
        for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[3 * i + k]); max[k] = Math.max(max[k], P[3 * i + k]); }
        const c = C.slice(colorWidth * i, colorWidth * i + 3).map(v => v / divisor);
        const key = c.map(v => v.toFixed(5)).join(',');
        colors.set(key, (colors.get(key) || 0) + 1);
      }
      found.push({ material: primitive.material, min, max, size: min.map((v, k) => max[k] - v),
        center: min.map((v, k) => (max[k] + v) / 2), colors: [...colors].sort((a, b) => b[1] - a[1]),
        positions: vertices.flatMap(i => P.slice(3 * i, 3 * i + 3)), normals: vertices.flatMap(i => N.slice(3 * i, 3 * i + 3)),
        indices: list.map(i => vertices.indexOf(i)), vertexColors: vertices.flatMap(i => C.slice(colorWidth * i, colorWidth * i + 3).map(v => v / divisor)),
      });
    }
  }
  return found;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const verify = process.argv.includes('--verify');
  let firstTextures;
  for (const short of ['prop-street-planter-003', 'prop-street-planter-001']) {
    const source = readGlb(verify ? fileURLToPath(new URL(`../../../ew3d-${short}-v1.glb`, import.meta.url)) : `${ORIGINALS}/${short}.glb`);
    if (verify) {
      const accessors=source.json.meshes.flatMap(m=>m.primitives.map(p=>source.json.accessors[p.attributes.POSITION]));
      const points=accessors.reduce((n,a)=>n+a.count,0),textures=source.json.textures?.length||0;
      const positions=source.json.meshes.flatMap(m=>m.primitives.flatMap(p=>source.access(p.attributes.POSITION)));
      const min=[0,1,2].map(k=>Math.min(...positions.filter((_,i)=>i%3===k))),max=[0,1,2].map(k=>Math.max(...positions.filter((_,i)=>i%3===k)));
      const size=[max[0]-min[0],max[2]-min[2],max[1]-min[1]],catalog=short.endsWith('003')?[1.3333,1,.9167]:[1.5,.6241,.8654];
      const exact=size.every((v,k)=>Math.abs(v-catalog[k])<1e-6)&&Math.abs(min[1])<1e-6&&Math.abs(min[0]+max[0])<1e-6&&Math.abs(min[2]+max[2])<1e-6;
      const originalColors = new Map();
      for(const part of components(readGlb(`${ORIGINALS}/${short}.glb`))) for(let v=0;v<part.vertexColors.length;v+=3) {
        const c=part.vertexColors.slice(v,v+3);originalColors.set(c.map(v=>v.toFixed(6)).join(','),c);
      }
      const finalColors=source.json.materials.filter(m=>m.name.startsWith('Original')).map(m=>m.pbrMetallicRoughness.baseColorFactor.slice(0,3));
      const mainPalettePreserved=[...originalColors.values()].every(c=>finalColors.some(f=>c.every((v,k)=>Math.abs(v-f[k])<1e-7)));
      const textureHashes=source.imageHashes();
      const sharedTextures=firstTextures===undefined||JSON.stringify(textureHashes)===JSON.stringify(firstTextures);
      firstTextures??=textureHashes;
      console.log(JSON.stringify({short,bytes:source.bytes,KB:+(source.bytes/1024).toFixed(2),points,textures,size,min,max,exact,
        mainPalettePreserved,sharedTextures,budget:points<=6000&&source.bytes<=300000&&textures<=6}));
      if (!exact||!mainPalettePreserved||!sharedTextures||points>6000||source.bytes>300000||textures>6) process.exitCode=1;
      continue;
    }
    console.log(short);
    for (const [i, p] of components(source).entries()) {
      if (process.argv.includes('--leaf')) {
        if (i !== (short.endsWith('003') ? 4 : 27)) continue;
        console.log(JSON.stringify({i, positions:p.positions,normals:p.normals}));
      } else if (process.argv.includes('--rings')) {
        if (!short.endsWith('003') || ![0, 1, 2].includes(i)) continue;
        const rings = new Map();
        for (let v = 0; v < p.positions.length / 3; v++) {
          const key = `${p.vertexColors.slice(v * 3, v * 3 + 3).map(n => n.toFixed(5))}@${p.positions[v * 3 + 1].toFixed(5)}`;
          if (!rings.has(key)) rings.set(key, new Set());
          rings.get(key).add([p.positions[v * 3].toFixed(6), p.positions[v * 3 + 2].toFixed(6)].join(','));
        }
        console.log(JSON.stringify({ i, rings: [...rings].map(([key, points]) => [key, [...points]]) }));
      } else console.log(JSON.stringify({ i, m: p.material, n: p.positions.length / 3,
        c: p.center.map(v => +v.toFixed(5)), s: p.size.map(v => +v.toFixed(5)), rgb: p.colors }));
    }
  }
}
