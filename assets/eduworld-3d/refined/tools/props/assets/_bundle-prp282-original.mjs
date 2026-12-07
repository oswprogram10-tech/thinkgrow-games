// Read this kiosk's own original: its colours are linear COLOR_0, not the white material factors.
import { readFileSync } from 'node:fs';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
export const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const n = Math.hypot(...a); return a.map(v => v / n); };
export function bounds(points) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], points[i + k]); max[k] = Math.max(max[k], points[i + k]);
  }
  return { min, max };
}

export function readOriginal(short) {
  const buffer = readFileSync(ROOT + short + '.glb'), length = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + length)), binary = buffer.subarray(28 + length);
  const accessor = index => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const [bytes, read] = { 5126: [4, 'readFloatLE'], 5123: [2, 'readUInt16LE'], 5121: [1, 'readUInt8'] }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const n = binary[read]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * bytes) + k * bytes);
      return a.normalized && a.componentType !== 5126 ? n / (2 ** (bytes * 8) - 1) : n;
    }));
  };
  const parts = [];
  for (const primitive of json.meshes[0].primitives) {
    const positions = accessor(primitive.attributes.POSITION), normals = accessor(primitive.attributes.NORMAL);
    const colors = accessor(primitive.attributes.COLOR_0), indices = accessor(primitive.indices).flat();
    const parent = positions.map((_, i) => i), weld = new Map();
    const root = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const join = (a, b) => { parent[root(a)] = root(b); };
    positions.forEach((p, i) => {
      const key = p.map(v => v.toFixed(5)).join(',');
      if (weld.has(key)) join(i, weld.get(key)); else weld.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    positions.forEach((_, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
    let ordinal = 0;
    for (const ids of groups.values()) {
      const remap = new Map(ids.map((id, i) => [id, i]));
      const P = ids.map(i => positions[i]), N = ids.map(i => normals[i]);
      const box = bounds(P.flat()), center = box.min.map((v, k) => (v + box.max[k]) / 2);
      const pbr = json.materials[primitive.material].pbrMetallicRoughness;
      const color = colors[ids[0]].map((v, i) => v * (pbr.baseColorFactor?.[i] ?? 1));
      // This kit exports matte, non-metallic materials: retain the original dark metal appearance.
      const correction = pbr.metallicFactor > 0.3 ? 1 - pbr.metallicFactor : 1;
      const part = {
        key: `${primitive.material}:${ordinal++}`, sourceMaterial: primitive.material,
        color: color.map((v, i) => i < 3 ? v * correction : v), originalColor: color,
        positions: P.flat(), normals: N.flat(), indices: indices.filter(i => remap.has(i)).map(i => remap.get(i)),
        center, box, size: box.max.map((v, i) => v - box.min[i]),
      };
      if (ids.length === 36) {
        const positiveAxis = axis => {
          const n = N.reduce((a, b) => Math.abs(b[axis]) > Math.abs(a[axis]) ? b : a);
          return unit(n.map(v => v * Math.sign(n[axis])));
        };
        const x = positiveAxis(0), y = positiveAxis(1), z = unit(cross(x, y));
        part.axes = [x, y, z];
        part.localSize = part.axes.map(axis => {
          const values = P.map(p => dot(p, axis)); return Math.max(...values) - Math.min(...values);
        });
      }
      parts.push(part);
    }
  }
  return parts;
}

export function orient(part, axes, center) {
  for (let i = 0; i < part.positions.length; i += 3) {
    const p = part.positions.slice(i, i + 3), n = part.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      part.positions[i + k] = center[k] + axes.reduce((sum, axis, j) => sum + axis[k] * p[j], 0);
      part.normals[i + k] = axes.reduce((sum, axis, j) => sum + axis[k] * n[j], 0);
    }
  }
  part.box = bounds(part.positions); return part;
}

// Smooth the original curved surfaces, preserving the crease where a tube meets its end cap.
export function smoothNormals(part) {
  const groups = new Map(), source = part.normals.slice();
  for (let i = 0; i < part.positions.length; i += 3) {
    const key = part.positions.slice(i, i + 3).map(v => v.toFixed(5)).join(',');
    if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i);
  }
  for (const ids of groups.values()) for (const i of ids) {
    const normal = source.slice(i, i + 3), neighbours = new Map();
    for (const j of ids) {
      const n = source.slice(j, j + 3);
      if (dot(normal, n) > 0.6) neighbours.set(n.map(v => v.toFixed(4)).join(','), n);
    }
    const average = unit([...neighbours.values()].reduce((a, n) => a.map((v, k) => v + n[k]), [0, 0, 0]));
    for (let k = 0; k < 3; k++) part.normals[i + k] = average[k];
  }
  return part;
}
