import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function readGlb(file) {
  const buffer = readFileSync(file);
  if (buffer.readUInt32LE(0) !== 0x46546c67) throw new Error(`Invalid GLB: ${file}`);
  let json, binary;
  for (let offset = 12; offset < buffer.length;) {
    const length = buffer.readUInt32LE(offset), type = buffer.readUInt32LE(offset + 4);
    const chunk = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(chunk.toString());
    if (type === 0x004e4942) binary = chunk;
    offset += 8 + length;
  }
  return { json, binary, bytes: buffer.length };
}

export function accessorData(source, index) {
  const a = source.json.accessors[index], v = source.json.bufferViews[a.bufferView];
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const types = { 5120: [1, 'readInt8'], 5121: [1, 'readUInt8'], 5122: [2, 'readInt16LE'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] };
  const [bytes, method] = types[a.componentType], stride = v.byteStride || components * bytes;
  const start = (v.byteOffset || 0) + (a.byteOffset || 0), values = [];
  for (let i = 0; i < a.count; i++) for (let k = 0; k < components; k++) values.push(source.binary[method](start + i * stride + k * bytes));
  return values;
}

const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const row = i % 4, column = Math.floor(i / 4);
    return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + row] * b[column * 4 + k], 0);
  });
}
function nodeMatrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, ...t, 1];
}

export function originalParts(short) {
  const source = readGlb(`${ORIGINALS}/${short}.glb`), { json } = source, parts = [];
  function visit(index, parent) {
    const node = json.nodes[index], matrix = multiply(parent, nodeMatrix(node));
    if (node.mesh !== undefined) for (const [primitiveIndex, primitive] of json.meshes[node.mesh].primitives.entries()) {
      const local = accessorData(source, primitive.attributes.POSITION), positions = [];
      for (let i = 0; i < local.length; i += 3) for (let k = 0; k < 3; k++) positions.push(matrix[k] * local[i] + matrix[4 + k] * local[i + 1] + matrix[8 + k] * local[i + 2] + matrix[12 + k]);
      const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
      const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
      const colourAccessor = primitive.attributes.COLOR_0 === undefined ? null : json.accessors[primitive.attributes.COLOR_0];
      const colours = colourAccessor ? accessorData(source, primitive.attributes.COLOR_0).map(v => colourAccessor.normalized && colourAccessor.componentType === 5121 ? v / 255 : colourAccessor.normalized && colourAccessor.componentType === 5123 ? v / 65535 : v) : null;
      parts.push({ name: node.name || json.meshes[node.mesh].name || `${index}:${primitiveIndex}`, material: primitive.material, min, max, colours,
        center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v), positions,
        indices: primitive.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : accessorData(source, primitive.indices) });
    }
    for (const child of node.children || []) visit(child, matrix);
  }
  for (const index of json.scenes[json.scene || 0].nodes) visit(index, identity());
  return { ...source, parts };
}

export function components(source) {
  const result = [];
  for (const part of source.parts) {
    const nodes = new Map(), parents = new Map();
    const colourSize = part.colours ? part.colours.length / (part.positions.length / 3) : 0;
    const root = key => { let r = key; while (parents.get(r) !== r) r = parents.get(r); return r; };
    const pointKey = i => `${part.positions.slice(i * 3, i * 3 + 3).map(v => v.toFixed(6)).join(',')}|${colourSize ? part.colours.slice(i * colourSize, i * colourSize + 3).map(v => v.toFixed(4)).join(',') : ''}`;
    for (let t = 0; t < part.indices.length; t += 3) {
      const keys = part.indices.slice(t, t + 3).map(i => {
        const key = pointKey(i);
        if (!parents.has(key)) { parents.set(key, key); nodes.set(key, i); }
        return key;
      });
      for (let k = 1; k < keys.length; k++) parents.set(root(keys[k]), root(keys[0]));
    }
    const groups = new Map();
    for (const [key, i] of nodes) {
      const r = root(key); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i);
    }
    for (const [groupRoot, vertices] of groups) {
      const min = [0, 1, 2].map(k => Math.min(...vertices.map(i => part.positions[i * 3 + k])));
      const max = [0, 1, 2].map(k => Math.max(...vertices.map(i => part.positions[i * 3 + k])));
      const base = source.json.materials[part.material].pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1];
      const vertexMap = new Map(vertices.map((i, n) => [pointKey(i), n])), indices = [];
      for (let t = 0; t < part.indices.length; t += 3) {
        if (root(pointKey(part.indices[t])) !== groupRoot) continue;
        indices.push(...part.indices.slice(t, t + 3).map(i => vertexMap.get(pointKey(i))));
      }
      result.push({ material: part.material, colour: base.slice(0, 3).map((v, k) => v * (colourSize ? part.colours[vertices[0] * colourSize + k] : 1)), min, max,
        center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v), vertices: vertices.length,
        positions: vertices.flatMap(i => part.positions.slice(i * 3, i * 3 + 3)), indices });
    }
  }
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const round = array => array.map(v => +v.toFixed(5));
  for (const variant of ['001', '002', '003']) {
    const short = `prop-edu-beakselection-${variant}`;
    if (process.argv.includes('--audit')) {
      const file = `/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-${short}-v1.glb`;
      const source = readGlb(file), { json } = source;
      const primitives = json.meshes.flatMap(m => m.primitives);
      const points = primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
      const min = [0, 1, 2].map(k => Math.min(...primitives.map(p => json.accessors[p.attributes.POSITION].min[k])));
      const max = [0, 1, 2].map(k => Math.max(...primitives.map(p => json.accessors[p.attributes.POSITION].max[k])));
      const textures = (json.textures || []).length;
      console.log(JSON.stringify({ short, bytes: source.bytes, KB: +(source.bytes / 1024).toFixed(2), points, textures, min, max,
        size: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] },
        budgetsPass: source.bytes <= 300000 && points <= 6000 && textures <= 6 }));
      if (source.bytes > 300000 || points > 6000 || textures > 6) process.exitCode = 1;
      continue;
    }
    const source = originalParts(short);
    console.log(JSON.stringify({ short, materials: source.json.materials.map((m, i) => ({ i, name: m.name, ...m.pbrMetallicRoughness })),
      parts: components(source).map(p => ({ material: p.material, colour: round(p.colour), center: round(p.center), size: round(p.size), points: p.vertices })) }));
  }
}
