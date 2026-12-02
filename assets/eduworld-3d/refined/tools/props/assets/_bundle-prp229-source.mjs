// Bundle-local reader for the six occupation figures. The source GLBs use
// vertex colours, so this keeps the colour attached to each connected shell.
import { readFileSync } from 'node:fs';

export const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], positions[i + k]);
      max[k] = Math.max(max[k], positions[i + k]);
    }
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

function identity() { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
function multiply(a, b) {
  const c = Array(16).fill(0);
  for (let col = 0; col < 4; col++) for (let row = 0; row < 4; row++) for (let k = 0; k < 4; k++) c[col * 4 + row] += a[k * 4 + row] * b[col * 4 + k];
  return c;
}
function localMatrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1];
}

export function parseGlb(path) {
  const file = readFileSync(path), jsonLength = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + jsonLength).toString());
  const binary = file.subarray(28 + jsonLength);
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const bytes = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
  const readers = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView], n = width[a.type], size = bytes[a.componentType], stride = v.byteStride || n * size;
    const out = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) {
      let value = binary[readers[a.componentType]]((v.byteOffset || 0) + (a.byteOffset || 0) + i * stride + k * size);
      if (a.normalized) value /= a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 127;
      out.push(value);
    }
    return out;
  }
  const parts = [];
  function visit(index, parent) {
    const node = json.nodes[index], matrix = multiply(parent, localMatrix(node));
    if (node.mesh !== undefined) for (const primitive of json.meshes[node.mesh].primitives) {
      const raw = accessor(primitive.attributes.POSITION), normal = primitive.attributes.NORMAL === undefined ? null : accessor(primitive.attributes.NORMAL);
      const positions = [];
      for (let i = 0; i < raw.length; i += 3) for (let k = 0; k < 3; k++) positions.push(matrix[k] * raw[i] + matrix[4 + k] * raw[i + 1] + matrix[8 + k] * raw[i + 2] + matrix[12 + k]);
      const normals = [];
      if (normal) for (let i = 0; i < normal.length; i += 3) {
        const n = [0, 1, 2].map(k => matrix[k] * normal[i] + matrix[4 + k] * normal[i + 1] + matrix[8 + k] * normal[i + 2]), l = Math.hypot(...n) || 1;
        normals.push(...n.map(v => v / l));
      }
      const colorAccessor = primitive.attributes.COLOR_0;
      const colorSize = colorAccessor === undefined ? 0 : { VEC3: 3, VEC4: 4 }[json.accessors[colorAccessor].type];
      const colors = colorAccessor === undefined ? null : accessor(colorAccessor);
      const indices = primitive.indices === undefined ? Array.from({ length: raw.length / 3 }, (_, i) => i) : accessor(primitive.indices);
      parts.push({ material: primitive.material ?? 0, positions, normals, colors, colorSize, indices, box: bounds(positions) });
    }
    for (const child of node.children || []) visit(child, matrix);
  }
  for (const root of json.scenes[json.scene || 0].nodes) visit(root, identity());
  return { json, parts, box: bounds(parts.flatMap(p => p.positions)) };
}

export function componentsOf(source) {
  const components = [];
  for (const part of source.parts) {
    const count = part.positions.length / 3, parent = Array.from({ length: count }, (_, i) => i), seen = new Map();
    const root = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const join = (a, b) => { a = root(a); b = root(b); if (a !== b) parent[b] = a; };
    const colorAt = i => part.colors ? part.colors.slice(i * part.colorSize, i * part.colorSize + 3) : [1, 1, 1];
    for (let i = 0; i < count; i++) {
      const key = part.positions.slice(i * 3, i * 3 + 3).map(v => Math.round(v * 1e5)).join(',') + '|' + colorAt(i).map(v => v.toFixed(5)).join(',');
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
    }
    for (let i = 0; i < part.indices.length; i += 3) { join(part.indices[i], part.indices[i + 1]); join(part.indices[i], part.indices[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < count; i++) { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); }
    for (const ids of groups.values()) {
      const remap = new Map(ids.map((v, i) => [v, i])), positions = ids.flatMap(i => part.positions.slice(i * 3, i * 3 + 3));
      const indices = [];
      for (let i = 0; i < part.indices.length; i += 3) if (remap.has(part.indices[i])) indices.push(...part.indices.slice(i, i + 3).map(v => remap.get(v)));
      components.push({ index: components.length, color: colorAt(ids[0]), positions, normals: ids.flatMap(i => part.normals.slice(i * 3, i * 3 + 3)), indices, box: bounds(positions) });
    }
  }
  return components;
}

export function sourceFor(row) { return parseGlb(SOURCE + row.short + '.glb'); }
