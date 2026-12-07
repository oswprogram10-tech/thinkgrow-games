import { readFileSync } from 'node:fs';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp235';
export const ORIGINAL = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function readGlb(path) {
  const file = readFileSync(path);
  const jsonLength = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + jsonLength).toString());
  const bin = file.subarray(28 + jsonLength);
  const read = (index) => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const get = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const out = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) {
      let x = bin[get]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || n * bytes) + k * bytes);
      if (a.normalized) x /= a.componentType === 5121 ? 255 : 65535;
      out.push(x);
    }
    return out;
  };
  return { json, read, bytes: file.length };
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, c: min.map((x, k) => (x + max[k]) / 2), s: min.map((x, k) => max[k] - x) };
}

// The source uses separate triangle vertices. Weld by position for anatomical components,
// retaining the RGB multiplied by each primitive's own material factor.
export function original(short) {
  const source = readGlb(`${ORIGINAL}/${short}.glb`), components = [];
  for (const mesh of source.json.meshes) for (const primitive of mesh.primitives) {
    const P = source.read(primitive.attributes.POSITION), C = source.read(primitive.attributes.COLOR_0);
    const I = source.read(primitive.indices), factor = source.json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
    const cn = source.json.accessors[primitive.attributes.COLOR_0].type === 'VEC4' ? 4 : 3;
    const welded = new Map(), points = [], colours = [], colourCounts = [], indices = [];
    for (let i = 0; i < P.length / 3; i++) {
      const p = P.slice(i * 3, i * 3 + 3), key = p.map(x => Math.round(x * 1e5)).join(',');
      let id = welded.get(key);
      if (id === undefined) { id = points.length; welded.set(key, id); points.push(p); colours.push([0, 0, 0]); colourCounts.push(0); }
      for (let k = 0; k < 3; k++) colours[id][k] += C[i * cn + k] * factor[k];
      colourCounts[id]++; indices.push(id);
    }
    const adjacency = points.map(() => new Set()), triangles = [];
    for (let i = 0; i < I.length; i += 3) {
      const tri = I.slice(i, i + 3).map(x => indices[x]); triangles.push(tri);
      // Preserve each face's own colour, including the cow's brown patch edges.
      tri.color = [0, 1, 2].map(k => I.slice(i, i + 3).reduce((sum, id) => sum + C[id * cn + k] * factor[k], 0) / 3);
      for (const a of tri) for (const b of tri) adjacency[a].add(b);
    }
    const groups = new Int32Array(points.length).fill(-1), pointGroups = [];
    for (let i = 0; i < points.length; i++) if (groups[i] < 0) {
      const g = pointGroups.length, todo = [i], ids = []; groups[i] = g;
      while (todo.length) { const a = todo.pop(); ids.push(a); for (const b of adjacency[a]) if (groups[b] < 0) { groups[b] = g; todo.push(b); } }
      pointGroups.push(ids);
    }
    const triGroups = pointGroups.map(() => []);
    for (const tri of triangles) triGroups[groups[tri[0]]].push(tri);
    pointGroups.forEach((ids, g) => {
      const remap = new Map(ids.map((id, i) => [id, i]));
      const positions = ids.flatMap(id => points[id]);
      const colors = ids.flatMap(id => colours[id].map(x => x / colourCounts[id]));
      components.push({ index: components.length, material: primitive.material, positions, colors,
        indices: triGroups[g].flatMap(t => t.map(i => remap.get(i))), faceColors: triGroups[g].map(t => t.color), ...bounds(positions) });
    });
  }
  return { ...source, components, nodes: Object.fromEntries(source.json.nodes.filter(n => n.name).map(n => [n.name, n])) };
}

if (process.argv[1]?.endsWith('_bundle-prp235-source.mjs')) {
  const list = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n');
  for (const line of list) {
    const [, short] = line.split('\t'), source = original(short);
    console.log(short, 'welded points', source.components.reduce((n, c) => n + c.positions.length / 3, 0));
    for (const c of source.components) {
      const rgb = [0, 1, 2].map(k => Math.round(c.colors.filter((_, i) => i % 3 === k).reduce((a, b) => a + b, 0) / (c.colors.length / 3) * 255));
      console.log(JSON.stringify({ part: c.index, material: c.material, points: c.positions.length / 3, center: c.c.map(x => +x.toFixed(4)), size: c.s.map(x => +x.toFixed(4)), rgb }));
    }
  }
}
