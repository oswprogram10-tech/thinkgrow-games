import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ORIGINAL = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/prop-edu-seismograph-sol-high-review.glb';

export function readGlb(path) {
  const file = readFileSync(path);
  let json, bin;
  for (let at = 12; at < file.length;) {
    const length = file.readUInt32LE(at), type = file.readUInt32LE(at + 4);
    if (type === 0x4e4f534a) json = JSON.parse(file.subarray(at + 8, at + 8 + length).toString());
    if (type === 0x004e4942) bin = file.subarray(at + 8, at + 8 + length);
    at += 8 + length;
  }
  const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const types = { 5120: ['readInt8', 1], 5121: ['readUInt8', 1], 5122: ['readInt16LE', 2], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] };
  const accessor = (index) => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const [method, bytes] = types[a.componentType], width = widths[a.type];
    const result = [], stride = v.byteStride || width * bytes;
    for (let i = 0; i < a.count; i++) for (let k = 0; k < width; k++) {
      let value = bin[method]((v.byteOffset || 0) + (a.byteOffset || 0) + i * stride + k * bytes);
      if (a.normalized && a.componentType !== 5126) value /= a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 127;
      result.push(value);
    }
    return result;
  };
  const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const multiply = (a, b) => Array.from({ length: 16 }, (_, i) => {
    const r = i % 4, c = Math.floor(i / 4);
    return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + r] * b[c * 4 + k], 0);
  });
  const matrix = (node) => {
    if (node.matrix) return node.matrix;
    const [x, y, z, w] = node.rotation || [0, 0, 0, 1];
    const [sx, sy, sz] = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
    return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
      2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
      2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
      ...t, 1];
  };
  const point = (m, p, direction = false) => [0, 1, 2].map(k => m[k] * p[0] + m[4 + k] * p[1] + m[8 + k] * p[2] + (direction ? 0 : m[12 + k]));
  const parts = [];
  const visit = (index, parent) => {
    const node = json.nodes[index], world = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const [pi, primitive] of json.meshes[node.mesh].primitives.entries()) {
      const positions = accessor(primitive.attributes.POSITION), normals = primitive.attributes.NORMAL !== undefined ? accessor(primitive.attributes.NORMAL) : positions.map(() => 0);
      for (let i = 0; i < positions.length; i += 3) {
        positions.splice(i, 3, ...point(world, positions.slice(i, i + 3)));
        const n = point(world, normals.slice(i, i + 3), true), length = Math.hypot(...n) || 1;
        normals.splice(i, 3, ...n.map(v => v / length));
      }
      const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
      const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
      const colorAccessor = primitive.attributes.COLOR_0;
      const sourceColors = colorAccessor === undefined ? null : accessor(colorAccessor);
      const colorWidth = colorAccessor === undefined ? 0 : widths[json.accessors[colorAccessor].type];
      const colors = positions.map((_, i) => sourceColors ? sourceColors[Math.floor(i / 3) * colorWidth + i % 3] : 1);
      parts.push({ name: node.name || json.meshes[node.mesh].name || `node-${index}`, node: index, primitive: pi,
        material: primitive.material ?? 0, positions, normals,
        colors,
        uvs: primitive.attributes.TEXCOORD_0 === undefined ? Array(positions.length / 3 * 2).fill(0) : accessor(primitive.attributes.TEXCOORD_0),
        indices: primitive.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : accessor(primitive.indices),
        box: { min, max }, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) });
    }
    for (const child of node.children || []) visit(child, world);
  };
  for (const node of json.scenes[json.scene || 0].nodes) visit(node, identity);
  return { json, bin, parts, bytes: file.length };
}

export function components(part) {
  const n = part.positions.length / 3, parent = Array.from({ length: n }, (_, i) => i), lookup = new Map();
  const root = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const join = (a, b) => { parent[root(b)] = root(a); };
  for (let i = 0; i < n; i++) {
    const key = part.positions.slice(i * 3, i * 3 + 3).map(v => Math.round(v * 1e6)).join(',');
    if (lookup.has(key)) join(i, lookup.get(key)); else lookup.set(key, i);
  }
  for (let i = 0; i < part.indices.length; i += 3) { join(part.indices[i], part.indices[i + 1]); join(part.indices[i], part.indices[i + 2]); }
  const groups = new Map();
  for (let i = 0; i < part.indices.length; i += 3) {
    const key = root(part.indices[i]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(...part.indices.slice(i, i + 3));
  }
  return [...groups.values()].map(indices => {
    const distinct = [...new Set(indices)], map = new Map(distinct.map((v, i) => [v, i]));
    const positions = distinct.flatMap(i => part.positions.slice(i * 3, i * 3 + 3));
    const normals = distinct.flatMap(i => part.normals.slice(i * 3, i * 3 + 3));
    const colors = distinct.flatMap(i => part.colors.slice(i * 3, i * 3 + 3));
    const uvs = distinct.flatMap(i => part.uvs.slice(i * 2, i * 2 + 2));
    const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
    const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
    return { ...part, positions, normals, colors, uvs, indices: indices.map(i => map.get(i)), box: { min, max },
      center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
  });
}

export function compactPart(part, smooth = false) {
  const lookup = new Map(), positions = [], normals = [], uvs = [], colors = [], remap = [];
  for (let i = 0; i < part.positions.length / 3; i++) {
    const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3), uv = part.uvs.slice(i * 2, i * 2 + 2);
    const c = part.colors.slice(i * 3, i * 3 + 3), key = (smooth ? [...p, ...c] : [...p, ...n, ...uv, ...c]).map(v => Math.round(v * 1e6)).join(',');
    if (!lookup.has(key)) {
      lookup.set(key, positions.length / 3); positions.push(...p); normals.push(...n); uvs.push(...uv); colors.push(...c);
    } else if (smooth) { const j = lookup.get(key) * 3; for (let k = 0; k < 3; k++) normals[j + k] += n[k]; }
    remap.push(lookup.get(key));
  }
  if (smooth) for (let i = 0; i < normals.length; i += 3) { const length = Math.hypot(...normals.slice(i, i + 3)) || 1; for (let k = 0; k < 3; k++) normals[i + k] /= length; }
  return { ...part, positions, normals, uvs, colors, indices: part.indices.map(i => remap[i]) };
}

export function report(path) {
  const { json, parts, bytes } = readGlb(path);
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const round = a => a.map(v => +v.toFixed(6));
  return { path, bytes, KB: +(bytes / 1024).toFixed(2), points: json.meshes.reduce((sum, mesh) => sum + mesh.primitives.reduce((s, p) => s + json.accessors[p.attributes.POSITION].count, 0), 0),
    textures: json.textures?.length || 0, min: round(min), max: round(max), size: round(min.map((v, k) => max[k] - v)),
    materials: json.materials,
    parts: parts.map((p, i) => ({ i, name: p.name, material: p.material, points: p.positions.length / 3, center: round(p.center), size: round(p.size),
      colors: [...new Set(Array.from({ length: p.colors.length / 3 }, (_, j) => p.colors.slice(j * 3, j * 3 + 3).map(v => +v.toFixed(4)).join(',')))],
      components: components(p).map((c, j) => ({ j, points: c.positions.length / 3, center: round(c.center), size: round(c.size), color: round(c.colors.slice(0, 3)) })) })) };
}

export function verify(path) {
  const original = readGlb(ORIGINAL), final = readGlb(path), summary = report(path);
  delete summary.parts; delete summary.materials;
  const target = [1.4007, 1.78, 0.8701];
  const min = [0, 1, 2].map(k => Math.min(...original.parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...original.parts.map(p => p.box.max[k])));
  const scale = target.map((v, k) => v / (max[k] - min[k]));
  const vertices = final.parts.flatMap(p => Array.from({ length: p.positions.length / 3 }, (_, i) => p.positions.slice(i * 3, i * 3 + 3)));
  const details = components(original.parts[2]);
  let checked = 0, missing = 0, worstError = 0;
  for (const [ci, part] of details.entries()) {
    if (!((ci >= 2 && ci <= 18) || ci === 20)) continue;
    for (let i = 0; i < part.positions.length; i += 3) {
      const expected = part.positions.slice(i, i + 3).map((v, k) => (v - (k === 1 ? min[k] : (min[k] + max[k]) / 2)) * scale[k]);
      let distance = Infinity;
      for (const vertex of vertices) {
        const d = Math.hypot(...vertex.map((v, k) => v - expected[k]));
        if (d < distance) distance = d;
        if (distance < 1e-8) break;
      }
      checked++; worstError = Math.max(worstError, distance); if (distance > 0.000003) missing++;
    }
  }
  const exactSize = summary.size.every((v, k) => Math.abs(v - target[k]) < 0.000001);
  const centered = Math.abs(summary.min[0] + summary.max[0]) < 0.000001 && Math.abs(summary.min[2] + summary.max[2]) < 0.000001;
  const grounded = Math.abs(summary.min[1]) < 0.000001;
  const budget = summary.points <= 6000 && summary.bytes <= 300000 && summary.textures <= 6;
  const ok = exactSize && centered && grounded && budget && missing === 0;
  return { ...summary, exactSize, centered, grounded, budget, lesson: { checkedSourceVertices: checked, missing, maximumPositionError: worstError }, ok };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === '--verify') {
    const result = verify(process.argv[3]);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ok) process.exitCode = 1;
  } else if (process.argv[2] === '--compact') {
    console.log(JSON.stringify(readGlb(ORIGINAL).parts.map(p => components(p).map((c, i) => ({ i, points: c.positions.length / 3, compact: compactPart(c).positions.length / 3, smooth: compactPart(c, true).positions.length / 3 }))), null, 2));
  } else {
    const result = report(process.argv[2] || ORIGINAL);
    if (process.argv[3] === '--brief') { delete result.materials; delete result.parts; }
    console.log(JSON.stringify(result, null, 2));
  }
}
