// Preserve the original separate solids and their exact silhouettes. Only this
// bundle's assets are read; connected triangles are indexed before refinement.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const SHORTS = ['fac-mf-201-v1', 'fac-mf-202-v1', 'fac-mf-203-v1', 'fac-mf-204-v1'];
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

export function readGlb(file) {
  const data = readFileSync(file), length = data.readUInt32LE(12);
  return { data, json: JSON.parse(data.subarray(20, 20 + length)), bin: data.subarray(28 + length) };
}

export function accessor(glb, index) {
  const a = glb.json.accessors[index], view = glb.json.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const [method, size] = { 5121: ['readUInt8', 1], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] }[a.componentType];
  return Array.from({ length: a.count * width }, (_, i) => {
    let value = glb.bin[method]((view.byteOffset || 0) + (a.byteOffset || 0) + Math.floor(i / width) * (view.byteStride || size * width) + i % width * size);
    if (a.normalized) value /= { 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType];
    return value;
  });
}

export function sourceParts(short) {
  const glb = readGlb(ORIGINALS + short + '.glb'), parts = [];
  for (const node of glb.json.nodes) {
    if (node.mesh === undefined) continue;
    if (node.matrix || node.rotation || node.scale || node.translation?.some(v => v !== 0)) throw Error('Unexpected original transform');
    for (const primitive of glb.json.meshes[node.mesh].primitives) {
      const positions = accessor(glb, primitive.attributes.POSITION), normals = accessor(glb, primitive.attributes.NORMAL);
      const colors = accessor(glb, primitive.attributes.COLOR_0), channels = glb.json.accessors[primitive.attributes.COLOR_0].type === 'VEC4' ? 4 : 3;
      const indices = primitive.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : accessor(glb, primitive.indices);
      const parents = [], owners = new Map(), triangles = [];
      const root = i => parents[i] === i ? i : parents[i] = root(parents[i]);
      for (let t = 0; t < indices.length; t += 3) {
        const triangle = indices.slice(t, t + 3), id = triangles.length;
        parents.push(id); triangles.push(triangle);
        for (const v of triangle) {
          const key = [...positions.slice(v * 3, v * 3 + 3).map(x => x.toFixed(5)), ...colors.slice(v * channels, (v + 1) * channels)].join(',');
          if (owners.has(key)) parents[root(id)] = root(owners.get(key));
          else owners.set(key, id);
        }
      }
      const groups = new Map();
      triangles.forEach((tri, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(...tri); });
      for (const group of groups.values()) {
        const p = [], n = [], ind = [], seen = new Map();
        for (const v of group) {
          const key = [...positions.slice(v * 3, v * 3 + 3), ...normals.slice(v * 3, v * 3 + 3)].map(x => x.toFixed(6)).join(',');
          if (!seen.has(key)) { seen.set(key, p.length / 3); p.push(...positions.slice(v * 3, v * 3 + 3)); n.push(...normals.slice(v * 3, v * 3 + 3)); }
          ind.push(seen.get(key));
        }
        const min = [0, 1, 2].map(k => Math.min(...p.filter((_, i) => i % 3 === k)));
        const max = [0, 1, 2].map(k => Math.max(...p.filter((_, i) => i % 3 === k)));
        parts.push({ positions: p, normals: n, indices: ind, color: colors.slice(group[0] * channels, (group[0] + 1) * channels), material: primitive.material, min, max,
          center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) });
      }
    }
  }
  return parts;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--final')) {
    const root = fileURLToPath(new URL('../../../', import.meta.url));
    for (const short of SHORTS) {
      const glb = readGlb(root + 'ew3d-' + short + '.glb');
      const positions = glb.json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION));
      const points = positions.reduce((sum, i) => sum + glb.json.accessors[i].count, 0);
      const min = [0, 1, 2].map(k => Math.min(...positions.map(i => glb.json.accessors[i].min[k])));
      const max = [0, 1, 2].map(k => Math.max(...positions.map(i => glb.json.accessors[i].max[k])));
      console.log(JSON.stringify({ short, KB: +(glb.data.length / 1024).toFixed(2), points, textures: glb.json.textures?.length || 0,
        min, max, size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]] }));
      if (points > 10000 || glb.data.length > 450 * 1024 || (glb.json.textures?.length || 0) > 6) throw Error(short + ': over budget');
    }
  } else {
    for (const short of SHORTS) {
      console.log(short);
      sourceParts(short).forEach((p, i) => console.log(JSON.stringify({ i, material: p.material, color: p.color.map(x => +x.toFixed(3)),
        center: p.center.map(x => +x.toFixed(4)), size: p.size.map(x => +x.toFixed(4)), points: p.positions.length / 3 })));
    }
  }
}
