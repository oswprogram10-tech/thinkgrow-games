import { readFileSync, statSync } from 'node:fs';
import sharp from 'sharp';

for (const file of process.argv.slice(2)) {
  const b = readFileSync(file);
  const jsonLength = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + jsonLength).toString());
  const primitiveAccessors = (j.meshes ?? []).flatMap(m => m.primitives.map(p => p.attributes.POSITION));
  const ids = [...new Set(primitiveAccessors)];
  const min = [0, 1, 2].map(k => Math.min(...ids.map(i => j.accessors[i].min?.[k] ?? Infinity)));
  const max = [0, 1, 2].map(k => Math.max(...ids.map(i => j.accessors[i].max?.[k] ?? -Infinity)));
  const binStart = 20 + jsonLength + 8;
  if (file.includes('orig-bld')) {
    const arrays = i => {
      const a = j.accessors[i], v = j.bufferViews[a.bufferView];
      const n = { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type];
      const size = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 }[a.componentType];
      const read = { 5126: 'readFloatLE', 5125: 'readUInt32LE', 5123: 'readUInt16LE', 5121: 'readUInt8' }[a.componentType];
      const start = binStart + (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
      return Array.from({ length: a.count }, (_, k) => Array.from({ length: n }, (_, c) => b[read](start + k * (v.byteStride ?? size * n) + c * size)));
    };
    const components = [];
    for (const primitive of j.meshes.flatMap(m => m.primitives)) {
      const ps = arrays(primitive.attributes.POSITION), cs = arrays(primitive.attributes.COLOR_0);
      const ids = arrays(primitive.indices).flat(), parent = ps.map((_, i) => i), seen = new Map();
      const root = i => parent[i] === i ? i : parent[i] = root(parent[i]);
      const join = (a, c) => { parent[root(c)] = root(a); };
      ps.forEach((p, i) => { const key = p.map(v => v.toFixed(4)).join(','); if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i); });
      for (let i = 0; i < ids.length; i += 3) { join(ids[i], ids[i + 1]); join(ids[i], ids[i + 2]); }
      const groups = new Map();
      ps.forEach((p, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
      for (const points of groups.values()) {
        const min = [0, 1, 2].map(k => +Math.min(...points.map(i => ps[i][k])).toFixed(3));
        const max = [0, 1, 2].map(k => +Math.max(...points.map(i => ps[i][k])).toFixed(3));
        components.push({ material: primitive.material, min, max, color: cs[points[0]].map(v => +v.toFixed(3)) });
      }
    }
    console.log('Original shape components:', JSON.stringify(components));
  }
  const imageSizes = await Promise.all((j.images ?? []).map(async im => {
    const v = j.bufferViews[im.bufferView];
    const m = await sharp(b.subarray(binStart + (v.byteOffset ?? 0), binStart + (v.byteOffset ?? 0) + v.byteLength)).metadata();
    return [m.width, m.height];
  }));
  console.log(JSON.stringify({ file, bytes: statSync(file).size, KB: +(b.length / 1024).toFixed(2), points: ids.reduce((s, i) => s + j.accessors[i].count, 0), textures: j.textures?.length ?? 0, imageSizes, min, max, dimensions: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] }, materials: j.materials?.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor })), ...(file.includes('orig-bld') ? { nodes: j.nodes, meshes: j.meshes?.map(m => ({ name: m.name, bounds: m.primitives.map(p => ({ min: j.accessors[p.attributes.POSITION].min, max: j.accessors[p.attributes.POSITION].max })) })) } : {}) }, null, 2));
}
