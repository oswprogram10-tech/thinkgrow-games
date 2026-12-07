// Retain the actual catalog mesh, including the segmented B roof and every canopy/frame thickness.
import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

export function sourceParts(row) {
  const file = readFileSync(ROOT + row.short + '.glb'), length = file.readUInt32LE(12);
  const gltf = JSON.parse(file.subarray(20, 20 + length)), bin = file.subarray(28 + length);
  const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const types = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] };
  const accessor = (index) => {
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView], width = widths[a.type];
    const [bytes, method, divisor] = types[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
      bin[method]((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || bytes * width) + k * bytes) / (a.normalized ? divisor : 1)));
  };
  const result = [];
  for (const primitive of gltf.meshes[0].primitives) {
    const P = accessor(primitive.attributes.POSITION), N = accessor(primitive.attributes.NORMAL), C = accessor(primitive.attributes.COLOR_0);
    const I = primitive.indices === undefined ? P.map((_, i) => i) : accessor(primitive.indices).flat();
    const parent = P.map((_, i) => i), seen = new Map();
    const root = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    for (let i = 0; i < P.length; i++) {
      const key = [...P[i], ...C[i]].map((x) => x.toFixed(5)).join(',');
      if (seen.has(key)) parent[root(i)] = root(seen.get(key)); else seen.set(key, i);
    }
    for (let i = 0; i < I.length; i += 3) { parent[root(I[i + 1])] = root(I[i]); parent[root(I[i + 2])] = root(I[i]); }
    const groups = new Map();
    for (let i = 0; i < I.length; i += 3) {
      const key = root(I[i]); if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...I.slice(i, i + 3));
    }
    for (const triangles of groups.values()) {
      const positions = [], normals = [], uvs = [], indices = [], vertices = new Map();
      for (const v of triangles) {
        const key = [...P[v], ...N[v]].map((x) => x.toFixed(6)).join(',');
        if (!vertices.has(key)) {
          vertices.set(key, positions.length / 3); positions.push(...P[v]); normals.push(...N[v]);
          const axis = N[v].map(Math.abs).indexOf(Math.max(...N[v].map(Math.abs)));
          uvs.push(P[v][axis === 0 ? 2 : 0], P[v][axis === 1 ? 2 : 1]);
        }
        indices.push(vertices.get(key));
      }
      const metallic = gltf.materials[primitive.material].pbrMetallicRoughness?.metallicFactor || 0;
      result.push({ positions, normals, uvs, indices, color: C[triangles[0]].slice(0, 3).map((v) => v * (metallic > 0.3 ? 1 - metallic : 1)), box: bounds(positions) });
    }
  }
  const whole = bounds(result.flatMap((p) => p.positions)), size = [row.w, row.h, row.d];
  // Correct only export rounding, so the envelope is exactly centered and catalog sized.
  for (const p of result) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++)
      p.positions[i + k] = (p.positions[i + k] - whole.min[k]) * size[k] / (whole.max[k] - whole.min[k]) - (k === 1 ? 0 : size[k] / 2);
    p.box = bounds(p.positions);
  }
  return result;
}

export function append(part, material) { part.material = material; allParts().push(part); }
