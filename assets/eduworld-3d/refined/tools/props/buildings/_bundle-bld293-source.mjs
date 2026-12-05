import { readFileSync } from 'node:fs';

const originals = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

// Preserve the exact closed envelope, entrance projection, roof profile and antenna.
// Connected source pieces remain separate for the ambient-occlusion bake.
export function sourceParts(short) {
  const bytes = readFileSync(originals + short + '.glb');
  const size = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + size).toString('utf8'));
  const binary = bytes.subarray(28 + size);
  function accessor(id) {
    const a = gltf.accessors[id], view = gltf.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const [step, read] = { 5121: [1, 'readUInt8'], 5123: [2, 'readUInt16LE'],
      5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => {
      const value = binary[read]((view.byteOffset || 0) + (a.byteOffset || 0) +
        i * (view.byteStride || n * step) + k * step);
      return a.normalized && a.componentType !== 5126 ? value / (step === 1 ? 255 : 65535) : value;
    }));
  }
  const result = [];
  for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
    const P = accessor(primitive.attributes.POSITION), N = accessor(primitive.attributes.NORMAL);
    const C = primitive.attributes.COLOR_0 === undefined ? P.map(() => [1, 1, 1, 1]) : accessor(primitive.attributes.COLOR_0);
    const I = primitive.indices === undefined ? P.map((_, i) => i) : accessor(primitive.indices).flat();
    const source = gltf.materials[primitive.material], pbr = source.pbrMetallicRoughness;
    const base = pbr.baseColorFactor || [1, 1, 1, 1];
    const roots = P.map((_, i) => i), seen = new Map();
    const root = i => roots[i] === i ? i : roots[i] = root(roots[i]);
    const union = (a, b) => { roots[root(b)] = root(a); };
    P.forEach((p, i) => {
      const key = [...p, ...C[i]].map(v => v.toFixed(5)).join(',');
      if (seen.has(key)) union(i, seen.get(key)); else seen.set(key, i);
    });
    for (let i = 0; i < I.length; i += 3) { union(I[i], I[i + 1]); union(I[i], I[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < I.length; i += 3) {
      const key = root(I[i]);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...I.slice(i, i + 3));
    }
    for (const group of groups.values()) {
      const unique = [...new Set(group)], remap = new Map(unique.map((id, i) => [id, i]));
      const positions = unique.map(i => P[i]);
      result.push({ color: C[unique[0]].map((v, i) => v * base[i]),
        metallic: pbr.metallicFactor || 0, alpha: source.alphaMode === 'BLEND' ? 'blend' : undefined,
        positions: positions.flat(), normals: unique.flatMap(i => N[i]),
        uvs: positions.flatMap(p => [p[0], p[1] + p[2]]), indices: group.map(i => remap.get(i)),
        box: { min: [0, 1, 2].map(k => Math.min(...positions.map(p => p[k]))),
          max: [0, 1, 2].map(k => Math.max(...positions.map(p => p[k]))) } });
    }
  }
  return result;
}
