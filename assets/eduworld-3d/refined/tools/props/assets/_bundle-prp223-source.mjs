// Source decoding is deliberately bundle-local. Every figure uses its OWN source
// vertex palette and connected mesh bounds, not measurements from a sibling.
import { readFileSync } from 'node:fs';

export const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

export function loadOriginal(short) {
  const buffer = readFileSync(`${SOURCE}/${short}.glb`);
  let json, bin;
  for (let at = 12; at < buffer.length;) {
    const length = buffer.readUInt32LE(at), type = buffer.readUInt32LE(at + 4);
    at += 8;
    if (type === 0x4e4f534a) json = JSON.parse(buffer.subarray(at, at + length).toString());
    if (type === 0x004e4942) bin = buffer.subarray(at, at + length);
    at += length;
  }
  const read = (id) => {
    const a = json.accessors[id], v = json.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const stride = v.byteStride || n * bytes, start = (v.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => {
      const p = start + i * stride + k * bytes;
      const value = a.componentType === 5126 ? bin.readFloatLE(p) : a.componentType === 5121 ? bin.readUInt8(p) : a.componentType === 5123 ? bin.readUInt16LE(p) : bin.readUInt32LE(p);
      return a.normalized ? value / (a.componentType === 5121 ? 255 : 65535) : value;
    }));
  };
  const components = [], allPositions = [];
  for (const primitive of json.meshes[0].primitives) {
    const positions = read(primitive.attributes.POSITION), normals = read(primitive.attributes.NORMAL);
    const colors = read(primitive.attributes.COLOR_0), indices = read(primitive.indices).flat();
    const parent = positions.map((_, i) => i), root = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const join = (a, b) => { parent[root(b)] = root(a); };
    const vertices = new Map();
    for (let i = 0; i < positions.length; i++) {
      const key = positions[i].map(v => v.toFixed(6)).join(',') + ':' + colors[i].slice(0, 3).map(v => v.toFixed(5)).join(',');
      if (vertices.has(key)) join(i, vertices.get(key)); else vertices.set(key, i);
    }
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const key = root(indices[i]);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...indices.slice(i, i + 3));
    }
    for (const ids of groups.values()) {
      const P = [], N = [], I = [], map = new Map();
      for (const id of ids) {
        const key = positions[id].map(v => v.toFixed(7)).join(',') + '/' + normals[id].map(v => v.toFixed(5)).join(',');
        if (!map.has(key)) { map.set(key, P.length / 3); P.push(...positions[id]); N.push(...normals[id]); }
        I.push(map.get(key));
      }
      const color = colors[ids[0]].slice(0, 3), box = bounds(P);
      components.push({ id: components.length, sourceMaterial: primitive.material, color, positions: P, normals: N, indices: I, box });
      allPositions.push(...P);
    }
  }
  const nodes = Object.fromEntries(json.nodes.filter(n => n.name && n.translation).map(n => [n.name, n.translation]));
  return { components, nodes, box: bounds(allPositions) };
}
