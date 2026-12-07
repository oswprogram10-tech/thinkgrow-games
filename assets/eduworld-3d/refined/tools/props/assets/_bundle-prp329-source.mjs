import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const r = i % 4, c = Math.floor(i / 4);
    return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + r] * b[c * 4 + k], 0);
  });
}
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation ?? [0, 0, 0, 1];
  const [sx, sy, sz] = node.scale ?? [1, 1, 1], t = node.translation ?? [0, 0, 0];
  return [
    (1 - 2 * y * y - 2 * z * z) * sx, (2 * x * y + 2 * z * w) * sx, (2 * x * z - 2 * y * w) * sx, 0,
    (2 * x * y - 2 * z * w) * sy, (1 - 2 * x * x - 2 * z * z) * sy, (2 * y * z + 2 * x * w) * sy, 0,
    (2 * x * z + 2 * y * w) * sz, (2 * y * z - 2 * x * w) * sz, (1 - 2 * x * x - 2 * y * y) * sz, 0,
    ...t, 1,
  ];
}
export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}
export function readGlb(path) {
  const data = readFileSync(path);
  if (data.readUInt32LE(0) !== 0x46546c67) throw new Error(`Not GLB: ${path}`);
  let json, bin;
  for (let offset = 12; offset < data.length;) {
    const length = data.readUInt32LE(offset), type = data.readUInt32LE(offset + 4);
    const chunk = data.subarray(offset + 8, offset + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(chunk.toString('utf8'));
    if (type === 0x004e4942) bin = chunk;
    offset += 8 + length;
  }
  const types = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const components = { 5120: ['readInt8', 1], 5121: ['readUInt8', 1], 5122: ['readInt16LE', 2], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] };
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const [method, size] = components[a.componentType], n = types[a.type];
    const start = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), stride = v.byteStride ?? n * size;
    const values = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) {
      let value = bin[method](start + i * stride + k * size);
      if (a.normalized && a.componentType !== 5126) {
        const denominator = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535, 5125: 4294967295 }[a.componentType];
        value = Math.max(-1, value / denominator);
      }
      values.push(value);
    }
    return values;
  }
  const instances = [];
  function visit(index, parent) {
    const node = json.nodes[index], world = multiply(parent, matrix(node));
    if (node.mesh !== undefined) {
      const mesh = json.meshes[node.mesh];
      mesh.primitives.forEach((primitive, primitiveIndex) => {
        const local = accessor(primitive.attributes.POSITION), positions = [];
        for (let i = 0; i < local.length; i += 3) for (let r = 0; r < 3; r++) {
          positions.push(world[r] * local[i] + world[4 + r] * local[i + 1] + world[8 + r] * local[i + 2] + world[12 + r]);
        }
        let normals = primitive.attributes.NORMAL === undefined ? null : accessor(primitive.attributes.NORMAL);
        if (normals) {
          const transformed = [];
          for (let i = 0; i < normals.length; i += 3) {
            const value = [0, 1, 2].map((r) => world[r] * normals[i] + world[4 + r] * normals[i + 1] + world[8 + r] * normals[i + 2]);
            const length = Math.hypot(...value) || 1;
            transformed.push(...value.map((v) => v / length));
          }
          normals = transformed;
        }
        instances.push({
          name: node.name ?? mesh.name ?? `mesh-${node.mesh}`, primitiveIndex,
          material: primitive.material, positions, normals,
          colors: primitive.attributes.COLOR_0 === undefined ? null : accessor(primitive.attributes.COLOR_0),
          colorSize: primitive.attributes.COLOR_0 === undefined ? 0 : types[json.accessors[primitive.attributes.COLOR_0].type],
          uvs: primitive.attributes.TEXCOORD_0 === undefined ? Array(positions.length / 3 * 2).fill(0) : accessor(primitive.attributes.TEXCOORD_0),
          indices: primitive.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : accessor(primitive.indices),
          box: bounds(positions),
        });
      });
    }
    for (const child of node.children ?? []) visit(child, world);
  }
  for (const root of json.scenes[json.scene ?? 0].nodes) visit(root, identity());
  return { json, bin, instances, bytes: data.length, accessor };
}
export const readOriginal = (short) => readGlb(`${ORIGINALS}/${short}.glb`);

export function components(part) {
  const triangleCount = part.indices.length / 3;
  const parents = Array.from({ length: triangleCount }, (_, i) => i);
  function root(i) { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; }
  const vertices = new Map();
  for (let t = 0; t < triangleCount; t++) for (let k = 0; k < 3; k++) {
    const index = part.indices[t * 3 + k];
    const key = part.positions.slice(index * 3, index * 3 + 3).map((v) => v.toFixed(6)).join(',') + ':' +
      (part.colors?.slice(index * part.colorSize, index * part.colorSize + part.colorSize).map((v) => v.toFixed(5)).join(',') ?? '');
    if (vertices.has(key)) parents[root(t)] = root(vertices.get(key));
    else vertices.set(key, t);
  }
  const groups = new Map();
  for (let t = 0; t < triangleCount; t++) {
    const key = root(t);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(...part.indices.slice(t * 3, t * 3 + 3));
  }
  return [...groups.values()].map((indices) => {
    const positions = indices.flatMap((i) => part.positions.slice(i * 3, i * 3 + 3));
    return {
      ...part, positions,
      normals: indices.flatMap((i) => part.normals.slice(i * 3, i * 3 + 3)),
      uvs: indices.flatMap((i) => part.uvs.slice(i * 2, i * 2 + 2)),
      colors: part.colors ? indices.flatMap((i) => part.colors.slice(i * part.colorSize, i * part.colorSize + part.colorSize)) : null,
      indices: Array.from({ length: indices.length }, (_, i) => i), box: bounds(positions),
    };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const short of ['prop-edu-prismoptics-001', 'prop-edu-prismoptics-003', 'prop-edu-prismoptics-002']) {
    const source = readOriginal(short);
    console.log(JSON.stringify({
      short, materials: source.json.materials,
      parts: source.instances.flatMap((part) => components(part).map((piece, component) => ({
        material: part.material, component, points: piece.positions.length / 3,
        color: piece.colors?.slice(0, part.colorSize).map((v) => +v.toFixed(6)),
        min: piece.box.min.map((v) => +v.toFixed(6)), max: piece.box.max.map((v) => +v.toFixed(6)),
      }))),
    }, null, 2));
  }
}
