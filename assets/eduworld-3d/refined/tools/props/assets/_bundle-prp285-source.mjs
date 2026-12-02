import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const SHORTS = ['prop-edu-bridgetest-001', 'prop-edu-bridgetest-002', 'prop-edu-bridgetest-003'];

const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const multiply = (a, b) => Array.from({ length: 16 }, (_, i) => {
  const r = i % 4, c = Math.floor(i / 4);
  return [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + r] * b[c * 4 + k], 0);
});
const point = (m, p) => [0, 1, 2].map(k => m[k] * p[0] + m[4 + k] * p[1] + m[8 + k] * p[2] + m[12 + k]);
function localMatrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1];
  const t = node.translation || [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
    ...t, 1,
  ];
}

export function readGlb(path) {
  const data = readFileSync(path), jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString('utf8'));
  const binary = data.subarray(28 + jsonLength);
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const [bytes, method] = { 5120: [1, 'readInt8'], 5121: [1, 'readUInt8'], 5122: [2, 'readInt16LE'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] }[a.componentType];
    const out = [], stride = v.byteStride || components * bytes, offset = (v.byteOffset || 0) + (a.byteOffset || 0);
    const divisor = a.normalized ? ({ 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] || 1) : 1;
    for (let i = 0; i < a.count; i++) for (let k = 0; k < components; k++) out.push(binary[method](offset + i * stride + k * bytes) / divisor);
    return out;
  }
  const parts = [];
  function walk(index, parent) {
    const node = json.nodes[index], matrix = multiply(parent, localMatrix(node));
    if (node.mesh !== undefined) for (const primitive of json.meshes[node.mesh].primitives) {
      const raw = accessor(primitive.attributes.POSITION), positions = [];
      for (let i = 0; i < raw.length; i += 3) positions.push(...point(matrix, raw.slice(i, i + 3)));
      const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
      const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
      parts.push({ name: node.name || json.meshes[node.mesh].name || String(index), node: index, material: primitive.material,
        positions, raw, matrix, min, max, center: min.map((x, k) => (x + max[k]) / 2), size: min.map((x, k) => max[k] - x),
        normals: primitive.attributes.NORMAL === undefined ? null : accessor(primitive.attributes.NORMAL),
        colors: primitive.attributes.COLOR_0 === undefined ? null : accessor(primitive.attributes.COLOR_0),
        colorWidth: primitive.attributes.COLOR_0 === undefined ? 0 : ({ VEC3: 3, VEC4: 4 }[json.accessors[primitive.attributes.COLOR_0].type]),
        indices: primitive.indices === undefined ? Array.from({ length: raw.length / 3 }, (_, i) => i) : accessor(primitive.indices),
      });
    }
    for (const child of node.children || []) walk(child, matrix);
  }
  for (const index of json.scenes[json.scene || 0].nodes) walk(index, identity());
  return { json, parts, accessor };
}

export function components(part) {
  const count = part.positions.length / 3, parents = Array.from({ length: count }, (_, i) => i);
  const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
  const join = (a, b) => { parents[root(a)] = root(b); };
  const seen = new Map();
  for (let i = 0; i < count; i++) {
    const key = part.positions.slice(i * 3, i * 3 + 3).map(x => x.toFixed(6)).join(',');
    if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
  }
  for (let i = 0; i < part.indices.length; i += 3) { join(part.indices[i], part.indices[i + 1]); join(part.indices[i], part.indices[i + 2]); }
  const groups = new Map();
  for (let i = 0; i < count; i++) { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); }
  return [...groups.values()].map(vertices => {
    const positions = vertices.flatMap(i => part.positions.slice(i * 3, i * 3 + 3));
    const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
    const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
    const color = part.colors ? part.colors.slice(vertices[0] * part.colorWidth, vertices[0] * part.colorWidth + 3) : [1, 1, 1];
    return { vertices, positions, min, max, center: min.map((x, k) => (x + max[k]) / 2), size: min.map((x, k) => max[k] - x), color, material: part.material };
  });
}

export function audit(path) {
  const { json, parts } = readGlb(path);
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.min[k]))), max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.max[k])));
  const points = json.meshes.reduce((sum, mesh) => sum + mesh.primitives.reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0), 0);
  return { path, bytes: statSync(path).size, KB: +(statSync(path).size / 1024).toFixed(2), points, textures: json.textures?.length || 0,
    min, max, size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]] };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'inspect') for (const short of SHORTS) {
    const { json, parts } = readGlb(`${ORIGINALS}/${short}.glb`);
    console.log(JSON.stringify({ short, materials: json.materials }));
    for (const part of parts) for (const [index, component] of components(part).entries()) {
      const tidy = a => a.map(x => +x.toFixed(6));
      console.log(JSON.stringify({ material: part.material, index, points: component.vertices.length, color: tidy(component.color), center: tidy(component.center), size: tidy(component.size) }));
    }
  }
  if (['audit', 'verify'].includes(process.argv[2])) for (const path of process.argv.slice(3)) {
    const result = audit(path);
    if (process.argv[2] === 'verify') {
      const { json, parts } = readGlb(path), expected = [[1.5, 0.493, 0.9792], [1.5, 0.493, 0.6792], [1.4036, 0.4613, 1]][Number(path.match(/bridgetest-(\d+)/)?.[1]) - 1];
      if (!expected) throw Error('Unknown bridge model.');
      if (result.points > 6000 || result.bytes > 300000 || result.textures > 6) throw Error(`Hard asset budget exceeded: ${JSON.stringify(result)}`);
      if (result.size.some((v, k) => Math.abs(v - expected[k]) > 1e-6)) throw Error('Catalog bounds differ.');
      if (Math.abs(result.min[1]) > 1e-6 || Math.abs(result.min[0] + result.max[0]) > 1e-6 || Math.abs(result.min[2] + result.max[2]) > 1e-6) throw Error('Asset is not grounded and centered.');
      for (const part of parts) {
        if ([...part.positions, ...(part.normals || [])].some(v => !Number.isFinite(v))) throw Error('Nonfinite vertex.');
        if (part.indices.some(i => !Number.isInteger(i) || i < 0 || i >= part.positions.length / 3)) throw Error('Invalid triangle index.');
      }
      if (json.materials.some(m => (m.alphaMode || 'OPAQUE') !== 'OPAQUE')) throw Error('Transparent material.');
      result.verified = true;
    }
    console.log(JSON.stringify(result));
  }
}
