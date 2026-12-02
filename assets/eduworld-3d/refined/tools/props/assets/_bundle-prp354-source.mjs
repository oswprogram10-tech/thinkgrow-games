import { readFileSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

// Keep the source's individual pieces, vertex colours and teaching geometry.
export function originalParts(short) {
  const bytes = readFileSync(`${ORIGINALS}${short}.glb`);
  const jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const bin = bytes.subarray(28 + jsonLength);
  const dimensions = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const widths = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };
  function accessor(index) {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView];
    const n = dimensions[a.type], width = widths[a.componentType];
    const values = [];
    for (let i = 0; i < a.count; i++) {
      const row = [];
      for (let k = 0; k < n; k++) {
        const offset = (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || n * width) + k * width;
        let value = a.componentType === 5126 ? bin.readFloatLE(offset)
          : a.componentType === 5125 ? bin.readUInt32LE(offset)
            : a.componentType === 5123 ? bin.readUInt16LE(offset) : bin.readUInt8(offset);
        if (a.normalized && a.componentType !== 5126) value /= 2 ** (width * 8) - 1;
        row.push(value);
      }
      values.push(row);
    }
    return values;
  }

  const parts = [];
  for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = accessor(primitive.attributes.NORMAL);
    const colours = primitive.attributes.COLOR_0 === undefined ? positions.map(() => [1, 1, 1]) : accessor(primitive.attributes.COLOR_0);
    const triangles = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const parent = positions.map((_, i) => i);
    function root(i) { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; }
    function join(a, b) { parent[root(a)] = root(b); }
    const welded = new Map();
    positions.forEach((p, i) => {
      const key = [...p.map(v => Math.round(v * 1e6)), ...colours[i].map(v => Math.round(v * 1e5))].join(',');
      if (welded.has(key)) join(i, welded.get(key)); else welded.set(key, i);
    });
    for (let i = 0; i < triangles.length; i += 3) { join(triangles[i], triangles[i + 1]); join(triangles[i], triangles[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < triangles.length; i += 3) {
      const key = root(triangles[i]);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...triangles.slice(i, i + 3));
    }
    for (const triangleIndices of groups.values()) {
      const used = [...new Set(triangleIndices)], remap = new Map(used.map((v, i) => [v, i]));
      const p = used.flatMap(i => positions[i]);
      const min = [0, 1, 2].map(k => Math.min(...used.map(i => positions[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...used.map(i => positions[i][k])));
      const sourceMaterial = gltf.materials[primitive.material];
      const pbr = sourceMaterial.pbrMetallicRoughness;
      const factor = pbr.baseColorFactor || [1, 1, 1, 1];
      const sourceColor = colours[used[0]].slice(0, 3).map((v, k) => v * factor[k]);
      const metallic = pbr.metallicFactor || 0;
      const color = [...sourceColor.map(v => v * (metallic > 0.3 ? 1 - metallic : 1)), factor[3]];
      parts.push({
        id: parts.length, sourceMaterial: sourceMaterial.name, metallic,
        sourceColor, color, alpha: sourceMaterial.alphaMode === 'BLEND' ? 'blend' : undefined,
        positions: p, normals: used.flatMap(i => normals[i]), uvs: used.flatMap(() => [0, 0]),
        indices: triangleIndices.map(i => remap.get(i)), box: { min, max },
        center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v),
      });
    }
  }
  return parts;
}

export function describeOriginal(short) {
  return originalParts(short).map(p => ({
    id: p.id, material: p.sourceMaterial, color: p.sourceColor.map(v => +v.toFixed(4)),
    metallic: p.metallic, alpha: p.color[3], points: p.positions.length / 3,
    center: p.center.map(v => +v.toFixed(5)), size: p.size.map(v => +v.toFixed(5)),
  }));
}
