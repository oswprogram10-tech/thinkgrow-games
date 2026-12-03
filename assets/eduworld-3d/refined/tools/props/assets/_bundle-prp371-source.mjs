import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

export const ORIGINAL = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/prop-edu-microscope-001.glb';

const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  const c = Array(16).fill(0);
  for (let col = 0; col < 4; col++) for (let row = 0; row < 4; row++) for (let k = 0; k < 4; k++) c[col * 4 + row] += a[k * 4 + row] * b[col * 4 + k];
  return c;
}
function matrixOf(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
    ...t, 1,
  ];
}
export function boundsOf(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]); }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}
export function readGlb(file = ORIGINAL) {
  const bytes = readFileSync(file);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw new Error('Expected a GLB');
  let json, binary;
  for (let at = 12; at < bytes.length;) {
    const length = bytes.readUInt32LE(at), type = bytes.readUInt32LE(at + 4), chunk = bytes.subarray(at + 8, at + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(chunk.toString());
    if (type === 0x004e4942) binary = chunk;
    at += 8 + length;
  }
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const count = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const widths = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
    const readers = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
    const width = widths[a.componentType], stride = v.byteStride || count * width, start = (v.byteOffset || 0) + (a.byteOffset || 0), values = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < count; k++) {
      let value = binary[readers[a.componentType]](start + i * stride + k * width);
      if (a.normalized && a.componentType !== 5126) value = a.componentType === 5121 ? value / 255 : a.componentType === 5123 ? value / 65535 : value;
      values.push(value);
    }
    return values;
  }
  const pieces = [];
  function visit(index, parent) {
    const node = json.nodes[index], world = multiply(parent, matrixOf(node));
    if (node.mesh !== undefined) json.meshes[node.mesh].primitives.forEach((primitive, primitiveIndex) => {
      const raw = accessor(primitive.attributes.POSITION), positions = [], normals = [];
      for (let i = 0; i < raw.length; i += 3) for (let k = 0; k < 3; k++) positions.push(raw[i] * world[k] + raw[i + 1] * world[4 + k] + raw[i + 2] * world[8 + k] + world[12 + k]);
      if (primitive.attributes.NORMAL !== undefined) {
        const rawNormals = accessor(primitive.attributes.NORMAL);
        for (let i = 0; i < rawNormals.length; i += 3) {
          const n = [0, 1, 2].map(k => rawNormals[i] * world[k] + rawNormals[i + 1] * world[4 + k] + rawNormals[i + 2] * world[8 + k]);
          const length = Math.hypot(...n) || 1;
          normals.push(...n.map(v => v / length));
        }
      }
      const colorAccessor = primitive.attributes.COLOR_0;
      const rawColors = colorAccessor !== undefined ? accessor(colorAccessor) : null;
      const colorWidth = colorAccessor !== undefined && json.accessors[colorAccessor].type === 'VEC4' ? 4 : 3;
      const colors = raw.map((_, i) => rawColors ? rawColors[Math.floor(i / 3) * colorWidth + i % 3] : 1);
      pieces.push({ name: node.name || json.meshes[node.mesh].name || `node-${index}`, node: index, primitive: primitiveIndex, material: primitive.material ?? 0,
        colors,
        positions, normals, uvs: primitive.attributes.TEXCOORD_0 !== undefined ? accessor(primitive.attributes.TEXCOORD_0) : Array(raw.length / 3 * 2).fill(0),
        indices: primitive.indices !== undefined ? accessor(primitive.indices) : Array.from({ length: raw.length / 3 }, (_, i) => i), box: boundsOf(positions) });
    });
    for (const child of node.children || []) visit(child, world);
  }
  for (const root of json.scenes[json.scene || 0].nodes) visit(root, identity());
  return { json, pieces, binary, bytes: bytes.length, bounds: boundsOf(pieces.flatMap(p => p.positions)) };
}

export function splitComponents(piece) {
  const parent = Array.from({ length: piece.positions.length / 3 }, (_, i) => i);
  function root(i) { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; }
  function join(a, b) { parent[root(a)] = root(b); }
  const positions = new Map();
  for (let i = 0; i < parent.length; i++) {
    const key = piece.positions.slice(i * 3, i * 3 + 3).map(v => v.toFixed(6)).join(',');
    if (positions.has(key)) join(i, positions.get(key)); else positions.set(key, i);
  }
  for (let i = 0; i < piece.indices.length; i += 3) { join(piece.indices[i], piece.indices[i + 1]); join(piece.indices[i], piece.indices[i + 2]); }
  const groups = new Map();
  for (let i = 0; i < parent.length; i++) { const id = root(i); if (!groups.has(id)) groups.set(id, []); groups.get(id).push(i); }
  return [...groups.values()].map(vertices => {
    const remap = new Map(vertices.map((v, i) => [v, i])), indices = [];
    for (let i = 0; i < piece.indices.length; i += 3) if (remap.has(piece.indices[i])) indices.push(...piece.indices.slice(i, i + 3).map(v => remap.get(v)));
    const take = (values, width) => vertices.flatMap(v => values.slice(v * width, v * width + width));
    const positions = take(piece.positions, 3);
    return { material: piece.material, positions, normals: take(piece.normals, 3), uvs: take(piece.uvs, 2), colors: take(piece.colors, 3), indices, box: boundsOf(positions) };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const glb = readGlb(process.argv[2] === '--geometry' ? undefined : process.argv[2] === '--summary' ? process.argv[3] : process.argv[2]);
  const round = (values) => values.map(v => +v.toFixed(6));
  if (process.argv[2] === '--summary') {
    const points = glb.json.meshes.reduce((n, mesh) => n + mesh.primitives.reduce((s, p) => s + glb.json.accessors[p.attributes.POSITION].count, 0), 0);
    const textures = (glb.json.textures || []).length;
    const dimensions = glb.bounds.size, expected = [0.65, 0.9, 0.55];
    const textureSizes = await Promise.all((glb.json.images || []).map(async image => {
      const view = glb.json.bufferViews[image.bufferView], data = glb.binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const metadata = await sharp(data).metadata();
      return { mime: image.mimeType, bytes: data.length, width: metadata.width, height: metadata.height, hasAlpha: metadata.hasAlpha };
    }));
    const original = readGlb(), requiredColors = new Map();
    for (const piece of original.pieces) {
      const pbr = original.json.materials[piece.material].pbrMetallicRoughness;
      const correction = pbr.metallicFactor > 0.3 ? 1 - pbr.metallicFactor : 1;
      for (let i = 0; i < piece.colors.length; i += 3) {
        const color = piece.colors.slice(i, i + 3).map((v, k) => v * (pbr.baseColorFactor?.[k] ?? 1) * correction);
        requiredColors.set(color.join(','), color);
      }
    }
    const palettePreserved = [...requiredColors.values()].every(color => glb.json.materials.some(material => color.every((v, k) => Math.abs(v - material.pbrMetallicRoughness.baseColorFactor[k]) < 1e-7)));
    const valid = points <= 6000 && glb.bytes <= 300 * 1024 && textures <= 6 && dimensions.every((v, k) => Math.abs(v - expected[k]) < 0.000002)
      && Math.abs(glb.bounds.min[1]) < 0.000002 && Math.abs(glb.bounds.center[0]) < 0.000002 && Math.abs(glb.bounds.center[2]) < 0.000002
      && textureSizes.every(image => image.width <= 512 && image.height <= 512) && palettePreserved;
    console.log(JSON.stringify({ file: process.argv[3], KB: +(glb.bytes / 1024).toFixed(2), bytes: glb.bytes, points, textures, textureSizes,
      originalColorsPreserved: palettePreserved, originalColorCount: requiredColors.size, bounds: glb.bounds, passed: valid }, null, 2));
    process.exit(valid ? 0 : 1);
  }
  if (process.argv[2] === '--geometry') {
    const pieces = glb.pieces.flatMap(p => splitComponents(p));
    for (const index of process.argv.slice(3).map(Number)) {
      const piece = pieces[index], unique = (values) => [...new Set(Array.from({ length: values.length / 3 }, (_, i) => round(values.slice(i * 3, i * 3 + 3)).join(',')))];
      const colorGroups = new Map();
      for (let i = 0; i < piece.positions.length; i += 3) {
        const key = piece.colors.slice(i, i + 3).join(',');
        if (!colorGroups.has(key)) colorGroups.set(key, []);
        colorGroups.get(key).push(...piece.positions.slice(i, i + 3));
      }
      console.log(JSON.stringify({ index, colorBounds: [...colorGroups].map(([color, positions]) => ({ color, ...boundsOf(positions) })), vertices: unique(piece.positions), normals: unique(piece.normals) }, null, 2));
    }
    process.exit(0);
  }
  console.log(JSON.stringify({ bytes: glb.bytes, KB: +(glb.bytes / 1024).toFixed(2),
    points: glb.json.meshes.reduce((n, mesh) => n + mesh.primitives.reduce((s, p) => s + glb.json.accessors[p.attributes.POSITION].count, 0), 0),
    textures: (glb.json.textures || []).length, bounds: glb.bounds,
    materials: glb.json.materials.map((m, index) => ({ index, name: m.name, ...m.pbrMetallicRoughness, alphaMode: m.alphaMode })),
    parts: glb.pieces.flatMap(p => splitComponents(p)).map((p, index) => ({ index, material: p.material, points: p.positions.length / 3,
      colors: [...new Set(Array.from({ length: p.colors.length / 3 }, (_, i) => p.colors.slice(i * 3, i * 3 + 3).map(v => +v.toFixed(5)).join(',')))],
      center: round(p.box.center), size: round(p.box.size), min: round(p.box.min), max: round(p.box.max) })) }, null, 2));
}
