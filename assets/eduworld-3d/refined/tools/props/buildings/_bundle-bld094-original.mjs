// Preserve this bundle's roof meshes, overhangs, posts and window dimensions exactly.
// Components are separated before baking, so a merged original mesh is not one AO occluder.
import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const components = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] };

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

export function originalParts(row) {
  const buffer = readFileSync(ORIGINALS + row.short + '.glb');
  const length = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + length));
  const bin = buffer.subarray(28 + length);
  const accessor = (index) => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = widths[a.type], [bytes, read, divisor] = components[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
      bin[read]((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || bytes * width) + bytes * k) / (a.normalized ? divisor : 1)));
  };
  const result = [];
  for (const primitive of json.meshes[0].primitives) {
    const P = accessor(primitive.attributes.POSITION), N = accessor(primitive.attributes.NORMAL);
    const C = accessor(primitive.attributes.COLOR_0), I = accessor(primitive.indices).flat();
    const parent = Array.from({ length: I.length / 3 }, (_, i) => i), seen = new Map();
    const root = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    for (let t = 0; t < parent.length; t++) for (let k = 0; k < 3; k++) {
      const v = I[t * 3 + k];
      const key = C[v].slice(0, 3).map((x) => x.toFixed(3)).join(',') + ':' + P[v].map((x) => x.toFixed(5)).join(',');
      if (seen.has(key)) parent[root(t)] = root(seen.get(key));
      else seen.set(key, t);
    }
    const groups = new Map();
    for (let t = 0; t < parent.length; t++) {
      const r = root(t);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(...I.slice(t * 3, t * 3 + 3));
    }
    for (const triangles of groups.values()) {
      const positions = [], normals = [], uvs = [], indices = [], vertices = new Map();
      for (const v of triangles) {
        const key = [...P[v], ...N[v]].map((x) => x.toFixed(6)).join(',');
        if (!vertices.has(key)) {
          vertices.set(key, positions.length / 3);
          positions.push(...P[v]); normals.push(...N[v]);
          const axis = N[v].map(Math.abs).indexOf(Math.max(...N[v].map(Math.abs)));
          uvs.push(P[v][axis === 0 ? 2 : 0], P[v][axis === 1 ? 2 : 1]);
        }
        indices.push(vertices.get(key));
      }
      result.push({ positions, normals, uvs, indices, color: C[triangles[0]].slice(0, 3), originalMaterial: primitive.material, box: bounds(positions) });
    }
  }
  // Remove only floating-point export drift; retain every original relative dimension.
  const whole = bounds(result.flatMap((part) => part.positions));
  const size = [row.w, row.h, row.d];
  const scale = size.map((s, k) => s / (whole.max[k] - whole.min[k]));
  for (const part of result) {
    for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      part.positions[i + k] = (part.positions[i + k] - whole.min[k]) * scale[k] - (k === 1 ? 0 : size[k] / 2);
    }
    part.box = bounds(part.positions);
  }
  return result;
}

export function appendOriginal(part, material) {
  part.material = material;
  allParts().push(part);
  return part;
}

export function roofSurface(parts, x, z) {
  let y = -Infinity;
  for (const p of parts) for (let i = 0; i < p.indices.length; i += 3) {
    const tri = p.indices.slice(i, i + 3).map((v) => p.positions.slice(v * 3, v * 3 + 3));
    const [a, b, c] = tri;
    const denominator = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(denominator) < 1e-8) continue;
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / denominator;
    const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / denominator;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) y = Math.max(y, u * a[1] + v * b[1] + (1 - u - v) * c[1]);
  }
  return y;
}
