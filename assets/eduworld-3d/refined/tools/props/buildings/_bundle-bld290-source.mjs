import { readFileSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

// Keep the measured source geometry, including the curved B roof and all thin frames.
export function sourceParts(short) {
  const bytes = readFileSync(ORIGINALS + short + '.glb');
  const jsonSize = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonSize).toString('utf8'));
  const binary = bytes.subarray(28 + jsonSize);
  const dimension = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  function accessor(id) {
    const a = gltf.accessors[id], view = gltf.bufferViews[a.bufferView];
    const n = dimension[a.type], step = a.componentType === 5126 || a.componentType === 5125 ? 4 : a.componentType === 5123 ? 2 : 1;
    const read = a.componentType === 5126 ? 'readFloatLE' : a.componentType === 5125 ? 'readUInt32LE' : a.componentType === 5123 ? 'readUInt16LE' : 'readUInt8';
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => {
      const value = binary[read]((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || n * step) + k * step);
      return a.normalized ? value / (step === 1 ? 255 : 65535) : value;
    }));
  }
  const result = [];
  for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
    const positions = accessor(primitive.attributes.POSITION), normals = accessor(primitive.attributes.NORMAL);
    const colors = primitive.attributes.COLOR_0 !== undefined ? accessor(primitive.attributes.COLOR_0) : positions.map(() => [1, 1, 1, 1]);
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const material = gltf.materials[primitive.material], base = material.pbrMetallicRoughness.baseColorFactor;
    const roots = positions.map((_, i) => i), seen = new Map();
    const root = i => roots[i] === i ? i : roots[i] = root(roots[i]);
    const union = (i, j) => { roots[root(j)] = root(i); };
    for (let i = 0; i < positions.length; i++) {
      const key = positions[i].map(v => v.toFixed(5)).join(',') + ':' + colors[i].map(v => v.toFixed(5)).join(',');
      if (seen.has(key)) union(i, seen.get(key)); else seen.set(key, i);
    }
    for (let i = 0; i < indices.length; i += 3) {
      union(indices[i], indices[i + 1]); union(indices[i], indices[i + 2]);
    }
    const groups = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const key = root(indices[i]);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...indices.slice(i, i + 3));
    }
    for (const group of groups.values()) {
      const unique = [...new Set(group)], remap = new Map(unique.map((id, i) => [id, i]));
      const P = unique.map(i => positions[i]), N = unique.map(i => normals[i]);
      // The sources are uniformly coloured within each connected part.
      const color = colors[unique[0]].slice(0, 3).map((v, i) => v * base[i]);
      const min = [0, 1, 2].map(k => Math.min(...P.map(p => p[k])));
      const max = [0, 1, 2].map(k => Math.max(...P.map(p => p[k])));
      result.push({ color: [...color, (colors[unique[0]][3] ?? 1) * (base[3] ?? 1)],
        alpha: material.alphaMode === 'BLEND' ? 'blend' : undefined,
        metallic: material.pbrMetallicRoughness.metallicFactor || 0,
        positions: P.flat(), normals: N.flat(), uvs: P.flatMap(p => [p[0] / 1.5, (p[1] + p[2]) / 1.5]),
        indices: group.map(i => remap.get(i)), box: { min, max } });
    }
  }
  return result;
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file:').href) {
  for (const short of process.argv.slice(2)) {
    console.log(short);
    sourceParts(short).forEach((part, i) => console.log(JSON.stringify({ i,
      color: part.color.map(v => +v.toFixed(4)), n: part.positions.length / 3,
      min: part.box.min.map(v => +v.toFixed(4)), max: part.box.max.map(v => +v.toFixed(4)) })));
  }
}
