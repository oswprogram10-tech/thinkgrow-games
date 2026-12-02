import { readFileSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const COMPONENT = {
  5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535],
  5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1],
};
const key = (v) => v.map((x) => Math.round(x * 1e6)).join(',');
export const dot = (a, b) => a.reduce((sum, x, k) => sum + x * b[k], 0);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => a.map((x) => x / Math.hypot(...a));
export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

// The source models store their actual colours in COLOR_0, multiplied by their
// material base colour. Read each variant independently, including metalness.
export function originalParts(short) {
  const file = readFileSync(`${ORIGINALS}${short}.glb`), length = file.readUInt32LE(12);
  const gltf = JSON.parse(file.subarray(20, 20 + length)), bin = file.subarray(28 + length);
  if (gltf.nodes.some((n) => n.matrix || n.rotation || n.scale || n.translation?.some((v) => v !== 0))) {
    throw new Error('Hydraulic-arm source unexpectedly has a transformed node');
  }
  const accessor = (index) => {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView];
    const width = WIDTH[a.type], [bytes, read, divisor] = COMPONENT[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const value = bin[read]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * bytes) + k * bytes);
      return a.normalized ? value / divisor : value;
    }));
  };
  const parts = [];
  for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
    const P = accessor(primitive.attributes.POSITION), N = accessor(primitive.attributes.NORMAL);
    const C = accessor(primitive.attributes.COLOR_0), I = accessor(primitive.indices).flat();
    const pbr = gltf.materials[primitive.material].pbrMetallicRoughness;
    const parent = P.map((_, i) => i), seen = new Map();
    const root = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const join = (a, b) => { parent[root(a)] = root(b); };
    for (let i = 0; i < P.length; i++) {
      const k = `${key(P[i])}/${key(C[i])}`;
      if (seen.has(k)) join(i, seen.get(k));
      else seen.set(k, i);
    }
    for (let i = 0; i < I.length; i += 3) { join(I[i], I[i + 1]); join(I[i], I[i + 2]); }
    const groups = new Map();
    for (const i of I) {
      const r = root(i);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(i);
    }
    for (const group of groups.values()) {
      const first = group[0], color = C[first].map((c, k) => c * (pbr.baseColorFactor?.[k] ?? 1));
      const part = { sourceMaterial: primitive.material, color, metallic: pbr.metallicFactor ?? 1,
        positions: [], normals: [], indices: [], uvs: [] };
      const vertices = new Map();
      for (const i of group) {
        const k = `${key(P[i])}/${key(N[i])}`;
        if (!vertices.has(k)) {
          vertices.set(k, vertices.size);
          part.positions.push(...P[i]); part.normals.push(...N[i]); part.uvs.push(0, 0);
        }
        part.indices.push(vertices.get(k));
      }
      part.box = bounds(part.positions);
      part.center = part.box.min.map((v, k) => (v + part.box.max[k]) / 2);
      part.size = part.box.min.map((v, k) => part.box.max[k] - v);
      part.faceNormals = [...new Map(group.map((i) => [key(N[i]), N[i]])).values()];
      part.id = `${primitive.material}:${parts.filter((p) => p.sourceMaterial === primitive.material).length}`;
      // Box faces provide the exact local basis, including the original rotation.
      if (part.faceNormals.length === 6) {
        const axes = [];
        for (const n of part.faceNormals) if (!axes.some((a) => Math.abs(dot(a, n)) > 0.99999)) axes.push(unit(n));
        if (axes.length === 3 && axes.every((a, i) => axes.every((b, j) => i === j || Math.abs(dot(a, b)) < 1e-5))) {
          if (dot(cross(axes[0], axes[1]), axes[2]) < 0) axes[2] = axes[2].map((x) => -x);
          const extents = axes.map((a) => {
            const projections = Array.from({ length: part.positions.length / 3 }, (_, i) => dot(a, part.positions.slice(i * 3, i * 3 + 3)));
            return [Math.min(...projections), Math.max(...projections)];
          });
          part.obb = { axes, size: extents.map(([a, b]) => b - a),
            center: [0, 1, 2].map((k) => axes.reduce((sum, a, i) => sum + a[k] * (extents[i][0] + extents[i][1]) / 2, 0)) };
        }
      }
      parts.push(part);
    }
  }
  return parts;
}
