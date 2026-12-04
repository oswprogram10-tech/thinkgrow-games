import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
export function readGlb(file) {
  const data = readFileSync(file);
  const size = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + size).toString());
  const bin = data.subarray(28 + size);
  const read = (index) => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const component = { 5120: ['readInt8', 1], 5121: ['readUInt8', 1], 5122: ['readInt16LE', 2], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] }[a.componentType];
    const result = [];
    for (let i = 0; i < a.count; i++) for (let j = 0; j < width; j++) {
      let n = bin[component[0]]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || component[1] * width) + j * component[1]);
      if (a.normalized && a.componentType !== 5126) n /= { 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType];
      result.push(n);
    }
    return result;
  };
  return { json, bin, read, bytes: data.length };
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    const k = i % 3;
    min[k] = Math.min(min[k], positions[i]); max[k] = Math.max(max[k], positions[i]);
  }
  return { min, max };
}

// The original disconnected solids are retained, with only duplicate triangle
// vertices welded. This preserves every cut-away, roof profile and thin post.
export function sourceParts(short) {
  const { json, read } = readGlb(SOURCE + short + '.glb');
  const parts = [];
  for (const node of json.nodes) {
    if (node.mesh === undefined) continue;
    if (node.matrix || node.rotation || node.scale || node.translation?.some(v => v !== 0)) throw Error('Unexpected source transform');
    for (const primitive of json.meshes[node.mesh].primitives) {
      const p = read(primitive.attributes.POSITION), n = read(primitive.attributes.NORMAL), c = read(primitive.attributes.COLOR_0);
      const channels = json.accessors[primitive.attributes.COLOR_0].type === 'VEC4' ? 4 : 3;
      const indices = primitive.indices === undefined ? Array.from({ length: p.length / 3 }, (_, i) => i) : read(primitive.indices);
      const triangles = [];
      const owners = new Map();
      const parent = [];
      const root = (i) => parent[i] === i ? i : parent[i] = root(parent[i]);
      for (let t = 0; t < indices.length; t += 3) {
        const id = triangles.length, tri = indices.slice(t, t + 3); parent.push(id); triangles.push(tri);
        for (const v of tri) {
          const key = p.slice(v * 3, v * 3 + 3).map(v => Math.round(v * 100000)).join(',') + ':' + c.slice(v * channels, v * channels + channels).map(v => v.toFixed(4)).join(',');
          if (owners.has(key)) parent[root(id)] = root(owners.get(key)); else owners.set(key, id);
        }
      }
      const connected = new Map();
      triangles.forEach((tri, id) => { const r = root(id); if (!connected.has(r)) connected.set(r, []); connected.get(r).push(...tri); });
      for (const oldIndices of connected.values()) {
        const positions = [], normals = [], uvs = [], outIndices = [], seen = new Map();
        for (const i of oldIndices) {
          const xyz = p.slice(i * 3, i * 3 + 3), normal = n.slice(i * 3, i * 3 + 3);
          const key = [...xyz, ...normal].map(v => v.toFixed(6)).join(',');
          if (!seen.has(key)) {
            seen.set(key, positions.length / 3); positions.push(...xyz); normals.push(...normal);
            uvs.push(xyz[0] / 2, xyz[2] / 2);
          }
          outIndices.push(seen.get(key));
        }
        const originalColor = c.slice(oldIndices[0] * channels, oldIndices[0] * channels + channels);
        const material = json.materials[primitive.material];
        parts.push({ positions, normals, uvs, indices: outIndices, box: bounds(positions), originalColor, sourceMaterial: primitive.material, sourcePbr: material.pbrMetallicRoughness, sourceAlpha: material.alphaMode });
      }
    }
  }
  return parts;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const short of ['fac-mf-073-v1', 'fac-mf-074-v1', 'fac-mf-075-v1', 'fac-mf-076-v1']) {
    if (process.argv.includes('--parts')) {
      console.log('\n' + short);
      sourceParts(short).forEach((p, i) => console.log(i, 'mat', p.sourceMaterial, 'color', p.originalColor.map(v => v.toFixed(3)).join(','), 'points', p.positions.length / 3, 'box', JSON.stringify(p.box)));
      continue;
    }
    const { json, read, bytes } = readGlb(SOURCE + short + '.glb');
    console.log('\n' + short, 'KB', (bytes / 1024).toFixed(1), 'points', json.meshes.reduce((n, m) => n + m.primitives.reduce((s, p) => s + json.accessors[p.attributes.POSITION].count, 0), 0));
    console.log('materials', JSON.stringify(json.materials));
    for (let i = 0; i < json.nodes.length; i++) {
      const n = json.nodes[i];
      if (n.mesh === undefined) { console.log('node', i, JSON.stringify(n)); continue; }
      console.log('node', i, JSON.stringify(n));
      for (const p of json.meshes[n.mesh].primitives) {
        const positions = read(p.attributes.POSITION), colors = read(p.attributes.COLOR_0), groups = new Map();
        const channels = json.accessors[p.attributes.COLOR_0].type === 'VEC4' ? 4 : 3;
        for (let v = 0; v < positions.length / 3; v++) {
          const color = colors.slice(v * channels, v * channels + channels).map(n => +n.toFixed(4)).join(',');
          if (!groups.has(color)) groups.set(color, []);
          groups.get(color).push(...positions.slice(v * 3, v * 3 + 3));
        }
        console.log('primitive', 'material', p.material, 'attributes', JSON.stringify(p.attributes), 'points', positions.length / 3, 'bounds', JSON.stringify(bounds(positions)));
        for (const [color, verts] of groups) console.log('color', color, 'points', verts.length / 3, 'bounds', JSON.stringify(bounds(verts)));
      }
    }
  }
}
