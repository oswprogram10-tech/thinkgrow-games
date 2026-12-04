// Preserve the source silhouettes and separate equipment components. No source
// asset is modified; the triangles are indexed locally to keep the town budget low.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

export function sourceParts(short) {
  const bytes = readFileSync(ORIGINALS + short + '.glb');
  const length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length));
  const bin = bytes.subarray(28 + length);
  const read = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const [method, size] = { 5121: ['readUInt8', 1], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] }[a.componentType];
    return Array.from({ length: a.count * width }, (_, i) => {
      let value = bin[method]((view.byteOffset || 0) + (a.byteOffset || 0) + Math.floor(i / width) * (view.byteStride || size * width) + i % width * size);
      if (a.normalized) value /= { 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType];
      return value;
    });
  };
  const parts = [];
  for (const node of json.nodes) {
    if (node.mesh === undefined) continue;
    if (node.matrix || node.rotation || node.scale || node.translation?.some(n => n !== 0)) throw Error('Unexpected source transform');
    for (const primitive of json.meshes[node.mesh].primitives) {
      const p = read(primitive.attributes.POSITION), n = read(primitive.attributes.NORMAL);
      const color = read(primitive.attributes.COLOR_0), channels = json.accessors[primitive.attributes.COLOR_0].type === 'VEC4' ? 4 : 3;
      const indices = primitive.indices === undefined ? Array.from({ length: p.length / 3 }, (_, i) => i) : read(primitive.indices);
      const parents = [], owners = new Map(), triangles = [];
      const root = i => parents[i] === i ? i : parents[i] = root(parents[i]);
      for (let t = 0; t < indices.length; t += 3) {
        const tri = indices.slice(t, t + 3), id = triangles.length;
        parents.push(id); triangles.push(tri);
        for (const v of tri) {
          const key = [...p.slice(v * 3, v * 3 + 3).map(x => x.toFixed(5)), ...color.slice(v * channels, v * channels + channels)].join(',');
          if (owners.has(key)) parents[root(id)] = root(owners.get(key));
          else owners.set(key, id);
        }
      }
      const groups = new Map();
      triangles.forEach((tri, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(...tri); });
      for (const group of groups.values()) {
        const positions = [], normals = [], seen = new Map(), out = [];
        for (const v of group) {
          const key = [...p.slice(v * 3, v * 3 + 3), ...n.slice(v * 3, v * 3 + 3)].map(x => x.toFixed(6)).join(',');
          if (!seen.has(key)) { seen.set(key, positions.length / 3); positions.push(...p.slice(v * 3, v * 3 + 3)); normals.push(...n.slice(v * 3, v * 3 + 3)); }
          out.push(seen.get(key));
        }
        const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
        const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
        parts.push({ positions, normals, indices: out, min, max, color: color.slice(group[0] * channels, group[0] * channels + channels), material: primitive.material });
      }
    }
  }
  return parts;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const round = x => +x.toFixed(5);
  for (const num of [423, 424, 425, 426]) {
    console.log(`\nfac-mf-${num}-v1`);
    sourceParts(`fac-mf-${num}-v1`).forEach((p, i) => console.log(JSON.stringify({ i, material: p.material, color: p.color.map(round), center: p.min.map((x, k) => round((x + p.max[k]) / 2)), size: p.min.map((x, k) => round(p.max[k] - x)), points: p.positions.length / 3 })));
  }
}
