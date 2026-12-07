import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

// Original figures have one mesh, with the individual body/equipment pieces
// separated into connected shells. Colours are linear vertex colours, not the
// white fallback factors in the three original GLB materials.
export async function readOriginal(short) {
  const data = await readFile(ORIGINALS + short + '.glb');
  const jsonLength = data.readUInt32LE(12);
  const gltf = JSON.parse(data.toString('utf8', 20, 20 + jsonLength));
  const binaryOffset = 28 + jsonLength;
  function accessor(index) {
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const result = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < width; k++) {
      const at = binaryOffset + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || bytes * width) + k * bytes;
      let value = a.componentType === 5126 ? data.readFloatLE(at) : a.componentType === 5125 ? data.readUInt32LE(at) : a.componentType === 5123 ? data.readUInt16LE(at) : data.readUInt8(at);
      if (a.normalized) value /= a.componentType === 5121 ? 255 : 65535;
      result.push(value);
    }
    return result;
  }
  const components = [], colors = [];
  for (const primitive of gltf.meshes[0].primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = accessor(primitive.attributes.NORMAL);
    const colorData = accessor(primitive.attributes.COLOR_0);
    const colorWidth = gltf.accessors[primitive.attributes.COLOR_0].type === 'VEC4' ? 4 : 3;
    const indices = primitive.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : accessor(primitive.indices);
    const vertices = new Map(), parent = indices.map((_, i) => i);
    const find = (i) => parent[i] === i ? i : (parent[i] = find(parent[i]));
    const join = (a, b) => { parent[find(a)] = find(b); };
    for (let t = 0; t < indices.length; t += 3) {
      join(t, t + 1); join(t, t + 2);
      for (let c = 0; c < 3; c++) {
        const index = indices[t + c];
        const key = [...positions.slice(index * 3, index * 3 + 3), ...colorData.slice(index * colorWidth, index * colorWidth + 3)].map(v => v.toFixed(5)).join(',');
        if (vertices.has(key)) join(t + c, vertices.get(key));
        else vertices.set(key, t + c);
      }
    }
    const groups = new Map();
    for (let t = 0; t < indices.length; t += 3) {
      const root = find(t);
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root).push(...indices.slice(t, t + 3));
    }
    for (const ids of groups.values()) {
      const color = colorData.slice(ids[0] * colorWidth, ids[0] * colorWidth + 3);
      let colorIndex = colors.findIndex(c => c.every((v, k) => Math.abs(v - color[k]) < 1e-5));
      if (colorIndex < 0) { colorIndex = colors.length; colors.push(color); }
      // Original meshes are triangle-expanded; weld coincident vertices within
      // each same-colour shell to keep output point counts comfortably bounded.
      const P = [], normalSum = [], triangles = [], vertexByPosition = new Map();
      for (const oldIndex of ids) {
        const xyz = positions.slice(oldIndex * 3, oldIndex * 3 + 3), key = xyz.map(v => v.toFixed(6)).join(',');
        let index = vertexByPosition.get(key);
        if (index === undefined) {
          index = P.length / 3; vertexByPosition.set(key, index); P.push(...xyz); normalSum.push([0, 0, 0]);
        }
        for (let k = 0; k < 3; k++) normalSum[index][k] += normals[oldIndex * 3 + k];
        triangles.push(index);
      }
      const N = normalSum.flatMap(n => { const length = Math.hypot(...n) || 1; return n.map(v => v / length); });
      const min = [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k)));
      const max = [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k)));
      components.push({ index: components.length, sourceMaterial: primitive.material, colorIndex, color, positions: P, normals: N, indices: triangles, min, max,
        center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) });
    }
  }
  return { components, colors, nodes: gltf.nodes };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const short of process.argv.slice(2)) {
    const source = await readOriginal(short);
    console.log(short, 'colours', JSON.stringify(source.colors.map(c => c.map(v => +v.toFixed(5)))));
    for (const p of source.components) console.log(JSON.stringify({ i: p.index, mat: p.sourceMaterial, color: p.colorIndex, points: p.positions.length / 3, triangles: p.indices.length / 3,
      center: p.center.map(v => +v.toFixed(5)), size: p.size.map(v => +v.toFixed(5)) }));
  }
}
