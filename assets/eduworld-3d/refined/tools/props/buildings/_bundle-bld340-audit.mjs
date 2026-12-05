import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld340';
const original = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

function glb(path) {
  const bytes = readFileSync(path), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length).toString());
  const bin = bytes.subarray(28 + length);
  function accessor(i) {
    const a = json.accessors[i], v = json.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const b = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 }[a.componentType];
    const get = { 5126: 'readFloatLE', 5125: 'readUInt32LE', 5123: 'readUInt16LE', 5121: 'readUInt8' }[a.componentType];
    return Array.from({ length: a.count }, (_, k) => Array.from({ length: n }, (_, j) =>
      bin[get]((v.byteOffset || 0) + (a.byteOffset || 0) + k * (v.byteStride || n * b) + j * b)));
  }
  return { json, bin, accessor, bytes: bytes.length };
}

const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, k) => {
    const r = k % 4, c = Math.floor(k / 4);
    return [0, 1, 2, 3].reduce((sum, j) => sum + a[r + j * 4] * b[j + c * 4], 0);
  });
}
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1];
  const [sx, sy, sz] = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, ...t, 1];
}
function bounds(positions) {
  return { min: [0, 1, 2].map(k => Math.min(...positions.map(p => p[k]))),
    max: [0, 1, 2].map(k => Math.max(...positions.map(p => p[k]))) };
}
const rounded = p => p.map(v => +v.toFixed(5));
function instances(model) {
  const result = [], { json, accessor } = model;
  function walk(i, parent) {
    const node = json.nodes[i], m = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const primitive of json.meshes[node.mesh].primitives) {
      const positions = accessor(primitive.attributes.POSITION).map(p => [0, 1, 2].map(k =>
        m[k] * p[0] + m[k + 4] * p[1] + m[k + 8] * p[2] + m[k + 12]));
      const colors = primitive.attributes.COLOR_0 === undefined ? positions.map(() => [1, 1, 1])
        : accessor(primitive.attributes.COLOR_0);
      result.push({ name: node.name || json.meshes[node.mesh].name, material: primitive.material,
        positions, colors, ...bounds(positions) });
    }
    for (const child of node.children || []) walk(child, m);
  }
  for (const n of json.scenes[json.scene || 0].nodes) walk(n, identity());
  return result;
}

for (const row of rows) {
  const isOriginal = process.argv.includes('--original');
  const path = isOriginal ? `${original}/${row.short}.glb` : `${refined}/${row.path.split('/').pop()}`;
  const model = glb(path), { json } = model, parts = instances(model);
  const all = parts.flatMap(p => p.positions), b = bounds(all);
  const points = json.meshes.reduce((n, mesh) => n + mesh.primitives.reduce((s, p) => s + json.accessors[p.attributes.POSITION].count, 0), 0);
  console.log(JSON.stringify({ model: row.short, KB: +(statSync(path).size / 1024).toFixed(2), points,
    size: rounded([b.max[0] - b.min[0], b.max[2] - b.min[2], b.max[1] - b.min[1]]),
    min: rounded(b.min), max: rounded(b.max), textures: json.textures?.length || 0,
    images: json.images?.length || 0, entrance: row.entrance }));
  if (isOriginal) {
    console.log('materials', JSON.stringify(json.materials.map((m, i) => ({ i, name: m.name,
      ...m.pbrMetallicRoughness, alpha: m.alphaMode }))));
    for (const p of parts) console.log(JSON.stringify({ name: p.name, mat: p.material,
      points: p.positions.length, min: rounded(p.min), max: rounded(p.max) }));
    for (const p of parts) {
      const groups = new Map();
      p.positions.forEach((v, i) => {
        const key = JSON.stringify(rounded(p.colors[i]));
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(v);
      });
      for (const [color, positions] of groups) {
        const b = bounds(positions);
        console.log('color group', JSON.stringify({ mat: p.material, color: JSON.parse(color),
          points: positions.length, min: rounded(b.min), max: rounded(b.max) }));
        if (b.min[1] > 3 || b.max[1] > 4.6) {
          const xy = [...new Set(positions.map(v => JSON.stringify(rounded(v.slice(0, 2)))))];
          console.log('upper profile', xy.join(' '));
        }
      }
      if (process.argv.includes('--parts')) for (let i = 0; i < p.positions.length; i += 24) {
        const b = bounds(p.positions.slice(i, i + 24));
        console.log('24 vertices', JSON.stringify({ mat: p.material, i, color: rounded(p.colors[i]),
          min: rounded(b.min), max: rounded(b.max) }));
      }
    }
    for (const p of parts.filter(p => p.name?.toLowerCase().includes('roof'))) {
      const profile = [...new Set(p.positions.map(v => JSON.stringify(rounded([v[0], v[1], v[2]]))))];
      if (profile.length < 140) console.log('roof vertices', p.name, profile.join(' '));
    }
  } else {
    if (points > 10000 || model.bytes > 450 * 1024 || (json.textures?.length || 0) > 6) throw Error(`Budget exceeded: ${row.short}`);
    const target = [row.w, row.h, row.d];
    for (let k = 0; k < 3; k++) {
      if (Math.abs(b.max[k] - b.min[k] - target[k]) > 2e-6 || Math.abs(b.min[k] - (k === 1 ? 0 : -target[k] / 2)) > 2e-6) {
        throw Error(`Incorrect exact bounds: ${row.short}, axis ${k}`);
      }
    }
  }
}
