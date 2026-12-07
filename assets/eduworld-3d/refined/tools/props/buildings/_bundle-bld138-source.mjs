// Keep every measured source component: in particular A's segmented pitched
// roof and raised jade panel, and B's barrel vault and offset entrance wing.
import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

export function sourceComponents(row) {
  const bytes = readFileSync(ORIGINALS + row.short + '.glb');
  const length = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + length));
  const binary = 28 + length;
  function accessor(id) {
    const a = gltf.accessors[id], view = gltf.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const at = binary + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * size) + k * size;
      const value = a.componentType === 5126 ? bytes.readFloatLE(at) : a.componentType === 5125 ? bytes.readUInt32LE(at) :
        a.componentType === 5123 ? bytes.readUInt16LE(at) : bytes[at];
      return a.normalized ? value / (size === 1 ? 255 : 65535) : value;
    }));
  }
  const result = [];
  for (const primitive of gltf.meshes[0].primitives) {
    const p = accessor(primitive.attributes.POSITION), n = accessor(primitive.attributes.NORMAL);
    const c = accessor(primitive.attributes.COLOR_0);
    const ix = primitive.indices === undefined ? p.map((_, i) => i) : accessor(primitive.indices).flat();
    const parent = Array.from({ length: ix.length / 3 }, (_, i) => i), seen = new Map();
    const root = (i) => parent[i] === i ? i : (parent[i] = root(parent[i]));
    for (let t = 0; t < parent.length; t++) for (const v of ix.slice(t * 3, t * 3 + 3)) {
      const key = p[v].map((v) => v.toFixed(5)).join(',') + ':' + c[v].map((v) => v.toFixed(4)).join(',');
      if (seen.has(key)) parent[root(t)] = root(seen.get(key));
      else seen.set(key, t);
    }
    const groups = new Map();
    for (let t = 0; t < parent.length; t++) {
      const key = root(t);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...ix.slice(t * 3, t * 3 + 3));
    }
    for (const group of groups.values()) {
      const min = [0, 1, 2].map((k) => Math.min(...group.map((i) => p[i][k])));
      const max = [0, 1, 2].map((k) => Math.max(...group.map((i) => p[i][k])));
      const part = { positions: [], normals: [], uvs: [], indices: [], box: { min, max } };
      const vertices = new Map();
      for (const i of group) {
        const key = p[i].join(',') + ':' + n[i].join(',');
        if (!vertices.has(key)) {
          vertices.set(key, vertices.size);
          part.positions.push(...p[i]); part.normals.push(...n[i]);
          part.uvs.push(p[i][0], p[i][2]);
        }
        part.indices.push(vertices.get(key));
      }
      result.push({ part, min, max, color: c[group[0]], sourceMaterial: primitive.material,
        center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) });
    }
  }
  return result;
}

export function addSource(component, material) {
  component.part.material = material;
  allParts().push(component.part);
  return component.part;
}

// The roof utilities rest on the real source triangles, including B's vault.
export function heightAt(parts, x, z) {
  let height = -Infinity;
  for (const part of parts) for (let t = 0; t < part.indices.length; t += 3) {
    const [a, b, c] = part.indices.slice(t, t + 3).map((i) => part.positions.slice(3 * i, 3 * i + 3));
    const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(det) < 1e-9) continue;
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det;
    const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001)
      height = Math.max(height, u * a[1] + v * b[1] + (1 - u - v) * c[1]);
  }
  if (!Number.isFinite(height)) throw Error(`bld138 utility has no roof beneath ${x}, ${z}`);
  return height;
}

export function checkEnvelope(row) {
  const parts = allParts().filter((p) => !p.decal);
  const min = [0, 1, 2].map((k) => Math.min(...parts.map((p) => p.box.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...parts.map((p) => p.box.max[k])));
  const targetMin = [-row.w / 2, 0, -row.d / 2], targetMax = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - targetMin[k]) > 0.00001 || Math.abs(max[k] - targetMax[k]) > 0.00001)
    throw Error(`bld138 envelope axis ${k}: ${min[k]} .. ${max[k]}; expected ${targetMin[k]} .. ${targetMax[k]}`);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`bld138 point budget: ${points}`);
}
