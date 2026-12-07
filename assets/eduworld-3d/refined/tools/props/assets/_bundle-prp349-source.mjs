import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

export const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const TYPES = { 5120: ['readInt8', 1], 5121: ['readUInt8', 1], 5122: ['readInt16LE', 2], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] };

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const r = i % 4, c = Math.floor(i / 4);
    return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + r] * b[c * 4 + k], 0);
  });
}

function nodeMatrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], [sx, sy, sz] = node.scale || [1, 1, 1];
  const [tx, ty, tz] = node.translation || [0, 0, 0];
  return [
    (1 - 2 * y * y - 2 * z * z) * sx, (2 * x * y + 2 * z * w) * sx, (2 * x * z - 2 * y * w) * sx, 0,
    (2 * x * y - 2 * z * w) * sy, (1 - 2 * x * x - 2 * z * z) * sy, (2 * y * z + 2 * x * w) * sy, 0,
    (2 * x * z + 2 * y * w) * sz, (2 * y * z - 2 * x * w) * sz, (1 - 2 * x * x - 2 * y * y) * sz, 0,
    tx, ty, tz, 1,
  ];
}

export function readModel(file) {
  const data = readFileSync(file);
  if (data.readUInt32LE(0) !== 0x46546c67) throw new Error(`Not a GLB: ${file}`);
  let gltf, bin;
  for (let offset = 12; offset < data.length;) {
    const length = data.readUInt32LE(offset), type = data.readUInt32LE(offset + 4);
    const chunk = data.subarray(offset + 8, offset + 8 + length);
    if (type === 0x4e4f534a) gltf = JSON.parse(chunk.toString('utf8'));
    if (type === 0x004e4942) bin = chunk;
    offset += length + 8;
  }
  const accessor = (index) => {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView], [method, bytes] = TYPES[a.componentType];
    const width = WIDTH[a.type], stride = v.byteStride || bytes * width, start = (v.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count * width }, (_, i) => {
      const value = bin[method](start + Math.floor(i / width) * stride + (i % width) * bytes);
      if (!a.normalized || a.componentType === 5126) return value;
      return a.componentType === 5121 ? value / 255 : a.componentType === 5123 ? value / 65535 : Math.max(-1, value / (a.componentType === 5120 ? 127 : 32767));
    });
  };
  const parts = [];
  const visit = (index, parent) => {
    const node = gltf.nodes[index], matrix = multiply(parent, nodeMatrix(node));
    if (node.mesh !== undefined) for (const [primitiveIndex, primitive] of gltf.meshes[node.mesh].primitives.entries()) {
      if (primitive.mode !== undefined && primitive.mode !== 4) throw new Error('Expected triangle geometry');
      const raw = accessor(primitive.attributes.POSITION), positions = [];
      for (let i = 0; i < raw.length; i += 3) for (let k = 0; k < 3; k++) {
        positions.push(matrix[k] * raw[i] + matrix[4 + k] * raw[i + 1] + matrix[8 + k] * raw[i + 2] + matrix[12 + k]);
      }
      const indices = primitive.indices === undefined ? Array.from({ length: raw.length / 3 }, (_, i) => i) : accessor(primitive.indices);
      const colorIndex = primitive.attributes.COLOR_0;
      const colorWidth = colorIndex === undefined ? 0 : WIDTH[gltf.accessors[colorIndex].type];
      const colors = colorIndex === undefined ? [] : accessor(colorIndex);
      parts.push({ node: node.name || String(index), primitiveIndex, material: primitive.material || 0, positions, indices, colors, colorWidth, box: bounds(positions) });
    }
    for (const child of node.children || []) visit(child, matrix);
  };
  for (const root of gltf.scenes[gltf.scene || 0].nodes) visit(root, IDENTITY);
  return { gltf, parts, bytes: data.length, accessor };
}

export function components(part) {
  const count = part.positions.length / 3, parents = Array.from({ length: count }, (_, i) => i), welded = new Map();
  const root = (i) => { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; };
  const join = (a, b) => { parents[root(a)] = root(b); };
  for (let i = 0; i < count; i++) {
    const key = part.positions.slice(i * 3, i * 3 + 3).map((v) => Math.round(v * 1e6)).join(',');
    if (welded.has(key)) join(i, welded.get(key)); else welded.set(key, i);
  }
  for (let i = 0; i < part.indices.length; i += 3) { join(part.indices[i], part.indices[i + 1]); join(part.indices[i], part.indices[i + 2]); }
  const groups = new Map();
  for (let i = 0; i < count; i++) { const key = root(i); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i); }
  return [...groups.values()].map((vertices) => {
    const map = new Map(vertices.map((v, i) => [v, i]));
    const positions = vertices.flatMap((i) => part.positions.slice(i * 3, i * 3 + 3));
    const indices = [];
    for (let i = 0; i < part.indices.length; i += 3) if (map.has(part.indices[i])) indices.push(...part.indices.slice(i, i + 3).map((v) => map.get(v)));
    const colors = vertices.flatMap((i) => part.colors.slice(i * part.colorWidth, (i + 1) * part.colorWidth));
    return { material: part.material, node: part.node, positions, indices, colors, colorWidth: part.colorWidth, box: bounds(positions) };
  }).sort((a, b) => a.box.min[1] - b.box.min[1]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let sharedTexture;
  for (const short of ['prop-edu-dnahelix-001', 'prop-edu-dnahelix-002']) {
    const model = readModel(`${SOURCE}/${short}.glb`);
    const round = (values) => values.map((v) => +v.toFixed(6));
    if (process.argv.includes('--audit')) {
      const file = fileURLToPath(new URL(`../../../ew3d-${short}-v1.glb`, import.meta.url));
      const refined = readModel(file), h = short.endsWith('001') ? 1.4479 : 1.4484;
      const originalHeight = Math.max(...model.parts.map((part) => part.box.max[1])), scale = h / originalHeight;
      const totalBounds = bounds(refined.parts.flatMap((part) => part.positions));
      const size = totalBounds.max.map((v, k) => v - totalBounds.min[k]);
      const points = refined.gltf.meshes.reduce((sum, mesh) => sum + mesh.primitives.reduce((n, p) => n + refined.gltf.accessors[p.attributes.POSITION].count, 0), 0);
      const textures = refined.gltf.textures?.length || 0;
      const colorKey = (color) => color.map((v) => v.toFixed(6)).join(',');
      const sourceColor = (part, vertex) => {
        const pbr = model.gltf.materials[part.material].pbrMetallicRoughness;
        const factor = pbr.baseColorFactor || [1, 1, 1, 1], metal = pbr.metallicFactor || 0;
        return [0, 1, 2, 3].map((k) => (part.colors[vertex * part.colorWidth + k] ?? 1) * factor[k] * (k < 3 && metal > 0.3 ? 1 - metal : 1));
      };
      const triangleKey = (part, at, color, heightScale) => {
        const vertices = part.indices.slice(at, at + 3).map((vertex) => [0, 1, 2].map((k) =>
          Math.round(Math.fround(part.positions[vertex * 3 + k] * (k === 1 ? heightScale : 1)) * 1e5)).join(','));
        return `${colorKey(color)}:${vertices.sort().join('|')}`;
      };
      const actual = new Set();
      for (const part of refined.parts) {
        const mat = refined.gltf.materials[part.material];
        if (!/^(EduMetal|EduLearningDetails) /.test(mat.name)) continue;
        for (let i = 0; i < part.indices.length; i += 3) actual.add(triangleKey(part, i, mat.pbrMetallicRoughness.baseColorFactor, 1));
      }
      let checked = 0, missing = 0;
      for (const part of model.parts.filter((p) => p.material !== 0)) for (let i = 0; i < part.indices.length; i += 3) {
        const color = sourceColor(part, part.indices[i]);
        if (part.indices.slice(i, i + 3).some((vertex) => colorKey(sourceColor(part, vertex)) !== colorKey(color))) throw new Error('Mixed source colors in one triangle');
        checked++;
        if (!actual.has(triangleKey(part, i, color, scale))) missing++;
      }
      const image = refined.gltf.images[0], imageView = refined.gltf.bufferViews[image.bufferView];
      // The package already exposes its entire source data via the regular parser;
      // hash the texture bytes independently to verify both variants reuse it.
      const glbBytes = readFileSync(file);
      let binStart = 12;
      while (glbBytes.readUInt32LE(binStart + 4) !== 0x004e4942) binStart += 8 + glbBytes.readUInt32LE(binStart);
      const textureStart = binStart + 8 + (imageView.byteOffset || 0);
      const textureHash = createHash('sha256').update(glbBytes.subarray(textureStart, textureStart + imageView.byteLength)).digest('hex');
      if (sharedTexture && sharedTexture !== textureHash) throw new Error('Label texture is not shared across the bundle');
      sharedTexture = textureHash;
      const expectedBase = model.parts.find((part) => part.material === 0);
      const refinedBase = refined.gltf.materials.find((mat) => mat.name.startsWith('EduPaintWood '));
      if (colorKey(sourceColor(expectedBase, 0)) !== colorKey(refinedBase.pbrMetallicRoughness.baseColorFactor)) throw new Error('Original base color changed');
      if (missing || points > 6000 || refined.bytes > 300 * 1024 || textures > 6 ||
        size.some((v, k) => Math.abs(v - [0.7, h, 0.56][k]) > 1e-6) ||
        Math.abs(totalBounds.min[1]) > 1e-6 || Math.abs(totalBounds.min[0] + totalBounds.max[0]) > 1e-6 || Math.abs(totalBounds.min[2] + totalBounds.max[2]) > 1e-6) {
        throw new Error(JSON.stringify({ short, missing, checked, points, bytes: refined.bytes, textures, size, bounds: totalBounds }));
      }
      console.log(JSON.stringify({ short, KB: +(refined.bytes / 1024).toFixed(2), bytes: refined.bytes, points, textures,
        size: { w: +size[0].toFixed(6), d: +size[2].toFixed(6), h: +size[1].toFixed(6) }, floor: totalBounds.min[1],
        preservedOriginalLessonAndSupportTriangles: checked, missingTriangles: missing,
        ownOriginalColorsPreserved: true, sharedTexture: textureHash.slice(0, 16), status: 'PASS' }));
      continue;
    }
    const palette = (part) => {
      const colors = new Map();
      for (let i = 0; i < part.positions.length / 3; i++) {
        const color = part.colors.slice(i * part.colorWidth, (i + 1) * part.colorWidth).map((v) => +v.toFixed(6));
        const key = color.join(','); colors.set(key, (colors.get(key) || 0) + 1);
      }
      return [...colors.entries()].map(([rgba, count]) => ({ rgba, count }));
    };
    console.log(JSON.stringify({ short, bytes: model.bytes, materials: model.gltf.materials,
      parts: model.parts.map((p) => ({ node: p.node, material: p.material, points: p.positions.length / 3, palette: palette(p),
        components: components(p).map((c) => ({ points: c.positions.length / 3, min: round(c.box.min), max: round(c.box.max), size: round(c.box.max.map((v, k) => v - c.box.min[k])), palette: palette(c) })) })) }, null, 2));
  }
}
