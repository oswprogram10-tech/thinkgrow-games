import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const SOURCE_DIR = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const SHORT = 'a160-turkey-001-v1';
export const ORIGINAL = `${SOURCE_DIR}/${SHORT}.glb`;

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  const out = Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return out;
}
function nodeMatrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], [sx, sy, sz] = node.scale || [1, 1, 1];
  const [tx, ty, tz] = node.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1];
}

export function readGlb(file = ORIGINAL) {
  const bytes = readFileSync(file);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw Error(`Not a GLB: ${file}`);
  let doc, bin;
  for (let at = 12; at < bytes.length;) {
    const length = bytes.readUInt32LE(at), type = bytes.readUInt32LE(at + 4), body = bytes.subarray(at + 8, at + 8 + length);
    if (type === 0x4e4f534a) doc = JSON.parse(body.toString('utf8'));
    if (type === 0x004e4942) bin = body;
    at += 8 + length;
  }
  const accessor = (index) => {
    const a = doc.accessors[index], view = doc.bufferViews[a.bufferView];
    const count = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const [width, method] = { 5120: [1, 'readInt8'], 5121: [1, 'readUInt8'], 5122: [2, 'readInt16LE'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] }[a.componentType];
    const stride = view.byteStride || width * count, start = (view.byteOffset || 0) + (a.byteOffset || 0), out = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < count; k++) out.push(bin[method](start + i * stride + k * width));
    return out;
  };
  const primitives = [];
  function visit(index, parent) {
    const node = doc.nodes[index], matrix = multiply(parent, nodeMatrix(node));
    if (node.mesh !== undefined) for (const [primitiveIndex, p] of doc.meshes[node.mesh].primitives.entries()) {
      const positions = accessor(p.attributes.POSITION), normals = p.attributes.NORMAL !== undefined ? accessor(p.attributes.NORMAL) : null;
      const colorAccessor = p.attributes.COLOR_0 !== undefined ? doc.accessors[p.attributes.COLOR_0] : null;
      let colors = colorAccessor ? accessor(p.attributes.COLOR_0) : null;
      if (colors && colorAccessor.normalized) colors = colors.map((v) => v / (colorAccessor.componentType === 5121 ? 255 : 65535));
      if (colors && colorAccessor.type === 'VEC4') colors = colors.filter((_, i) => i % 4 !== 3);
      for (let i = 0; i < positions.length; i += 3) {
        const [x, y, z] = positions.slice(i, i + 3);
        for (let k = 0; k < 3; k++) positions[i + k] = matrix[k] * x + matrix[k + 4] * y + matrix[k + 8] * z + matrix[k + 12];
        if (normals) {
          const [nx, ny, nz] = normals.slice(i, i + 3), n = [0, 1, 2].map((k) => matrix[k] * nx + matrix[k + 4] * ny + matrix[k + 8] * nz), l = Math.hypot(...n);
          for (let k = 0; k < 3; k++) normals[i + k] = n[k] / l;
        }
      }
      primitives.push({ material: p.material, name: node.name || doc.meshes[node.mesh].name, primitiveIndex, positions, normals, colors,
        indices: p.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : accessor(p.indices), box: bounds(positions) });
    }
    for (const child of node.children || []) visit(child, matrix);
  }
  for (const root of doc.scenes[doc.scene || 0].nodes) visit(root, identity());
  return { doc, bytes: bytes.length, primitives, accessor, box: bounds(primitives.flatMap((p) => p.positions)) };
}

export function components(primitive) {
  const { positions, indices, normals, colors, material } = primitive, count = positions.length / 3, parents = Array.from({ length: count }, (_, i) => i);
  const root = (i) => { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; };
  const join = (a, b) => { parents[root(a)] = root(b); };
  const keys = new Map();
  for (let i = 0; i < count; i++) {
    const key = positions.slice(i * 3, i * 3 + 3).map((v) => Math.round(v * 1e6)).join(',');
    if (keys.has(key)) join(i, keys.get(key)); else keys.set(key, i);
  }
  for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
  const groups = new Map();
  for (let i = 0; i < count; i++) { const key = root(i); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i); }
  return [...groups.values()].map((vertices) => {
    const map = new Map(vertices.map((v, i) => [v, i]));
    const P = vertices.flatMap((v) => positions.slice(v * 3, v * 3 + 3));
    return { material, positions: P, normals: normals && vertices.flatMap((v) => normals.slice(v * 3, v * 3 + 3)), colors: colors && vertices.flatMap((v) => colors.slice(v * 3, v * 3 + 3)),
      indices: indices.filter((v) => map.has(v)).map((v) => map.get(v)), box: bounds(P) };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const source = readGlb(process.argv[2] || ORIGINAL), round = (v) => JSON.parse(JSON.stringify(v, (_, x) => typeof x === 'number' ? +x.toFixed(6) : x));
  console.log(JSON.stringify({ file: process.argv[2] || ORIGINAL, bytes: source.bytes, box: round(source.box), textures: source.doc.textures?.length || 0,
    materials: source.doc.materials, nodes: source.doc.nodes,
    parts: source.primitives.map((p) => ({ name: p.name, material: p.material, points: p.positions.length / 3, box: round(p.box),
      components: components(p).map((c, i) => ({ i, points: c.positions.length / 3, box: round(c.box),
        colors: c.colors && round({ mean: [0, 1, 2].map((k) => c.colors.filter((_, j) => j % 3 === k).reduce((a, b) => a + b, 0) / (c.colors.length / 3)),
          min: [0, 1, 2].map((k) => Math.min(...c.colors.filter((_, j) => j % 3 === k))), max: [0, 1, 2].map((k) => Math.max(...c.colors.filter((_, j) => j % 3 === k))) }) })) })) }, null, 2));
}
