import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const OUTPUT = fileURLToPath(new URL('../../../', import.meta.url));
export const SHORTS = ['bld-cct-l15-02-a-v1', 'bld-cct-l15-02-b-v1', 'bld-cct-l15-03-a-v1', 'bld-cct-l15-03-b-v1'];
const CATALOG = [[9.88, 5.0377, 3.78, -3.752, 2.27887], [10.5056, 5.2101, 5.2683, -3.96224, 2.00387],
  [9.8, 4.98, 3.78, -3.72, 2.25], [10.416, 5.1466, 5.2683, -3.9264, 1.9819]];
const COMPARISON = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld132/cmp.png';

const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  const m = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) m[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return m;
}
function localMatrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, ...t, 1];
}
export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}
export function loadGlb(path) {
  const buffer = readFileSync(path);
  if (buffer.readUInt32LE(0) !== 0x46546c67) throw new Error('Invalid GLB: ' + path);
  let json, binary;
  for (let p = 12; p < buffer.length;) {
    const length = buffer.readUInt32LE(p), type = buffer.readUInt32LE(p + 4), chunk = buffer.subarray(p + 8, p + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(chunk.toString());
    if (type === 0x004e4942) binary = chunk;
    p += 8 + length;
  }
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const types = { 5120: [1, 'readInt8'], 5121: [1, 'readUInt8'], 5122: [2, 'readInt16LE'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] };
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView], n = components[a.type], [bytes, method] = types[a.componentType];
    const out = [], start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || n * bytes;
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) {
      const value = binary[method](start + i * stride + k * bytes);
      out.push(a.normalized ? value / (a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 1) : value);
    }
    return out;
  }
  const parts = [];
  function visit(index, parent) {
    const node = json.nodes[index], matrix = multiply(parent, localMatrix(node));
    if (node.mesh !== undefined) for (const primitive of json.meshes[node.mesh].primitives) {
      const positions = accessor(primitive.attributes.POSITION), normals = primitive.attributes.NORMAL !== undefined ? accessor(primitive.attributes.NORMAL) : positions.map(() => 0);
      for (let i = 0; i < positions.length; i += 3) {
        const p = positions.slice(i, i + 3), n = normals.slice(i, i + 3);
        for (let k = 0; k < 3; k++) {
          positions[i + k] = matrix[k] * p[0] + matrix[4 + k] * p[1] + matrix[8 + k] * p[2] + matrix[12 + k];
          normals[i + k] = matrix[k] * n[0] + matrix[4 + k] * n[1] + matrix[8 + k] * n[2];
        }
        const len = Math.hypot(...normals.slice(i, i + 3)) || 1;
        for (let k = 0; k < 3; k++) normals[i + k] /= len;
      }
      parts.push({ name: node.name || json.meshes[node.mesh].name || String(index), material: primitive.material || 0, positions, normals,
        ...(primitive.attributes.COLOR_0 !== undefined ? { sourceColors: accessor(primitive.attributes.COLOR_0), colorSize: components[json.accessors[primitive.attributes.COLOR_0].type] } : {}),
        uvs: primitive.attributes.TEXCOORD_0 !== undefined ? accessor(primitive.attributes.TEXCOORD_0) : Array(positions.length / 3 * 2).fill(0),
        indices: primitive.indices !== undefined ? accessor(primitive.indices) : Array.from({ length: positions.length / 3 }, (_, i) => i), box: bounds(positions) });
    }
    for (const child of node.children || []) visit(child, matrix);
  }
  for (const root of json.scenes[json.scene || 0].nodes) visit(root, identity());
  return { json, binary, parts, bytes: buffer.length };
}
export const loadOriginal = (short) => loadGlb(`${ORIGINALS}/${short}.glb`);

export function components(part) {
  const parents = Array.from({ length: part.positions.length / 3 }, (_, i) => i), same = new Map();
  const root = (i) => parents[i] === i ? i : (parents[i] = root(parents[i]));
  const join = (a, b) => { parents[root(b)] = root(a); };
  for (let i = 0; i < parents.length; i++) {
    const key = part.positions.slice(i * 3, i * 3 + 3).map((v) => v.toFixed(5)).join(',');
    if (same.has(key)) join(i, same.get(key)); else same.set(key, i);
  }
  for (let i = 0; i < part.indices.length; i += 3) { join(part.indices[i], part.indices[i + 1]); join(part.indices[i], part.indices[i + 2]); }
  const groups = new Map();
  for (let i = 0; i < parents.length; i++) { const k = root(i); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i); }
  return [...groups.values()].map((vertices) => {
    const remap = new Map(vertices.map((v, i) => [v, i])), positions = vertices.flatMap((i) => part.positions.slice(i * 3, i * 3 + 3));
    const colors = vertices.map((i) => part.sourceColors?.slice(i * part.colorSize, i * part.colorSize + 3) || [1, 1, 1]);
    return { material: part.material, positions, normals: vertices.flatMap((i) => part.normals.slice(i * 3, i * 3 + 3)),
      uvs: vertices.flatMap((i) => part.uvs.slice(i * 2, i * 2 + 2)), indices: part.indices.filter((i) => remap.has(i)).map((i) => remap.get(i)), box: bounds(positions),
      sourceColor: [0, 1, 2].map((k) => colors.reduce((n, c) => Math.max(n, c[k]), 0)) };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv.includes('--arrange-comparison')) {
  // ev.cjs emits original front/back above refined front/back. Reorder those
  // already-rendered cells so original/refined are adjacent for both views.
  const input = readFileSync(COMPARISON), meta = await sharp(input).metadata();
  if (meta.width !== 960 || meta.height !== 3040) throw new Error('Expected the full four-building, two-view comparison');
  const composite = [];
  for (let i = 0; i < 4; i++) for (const [sourceColumn, sourceRow, column, row] of [[0, 0, 0, 0], [0, 1, 1, 0], [1, 0, 0, 1], [1, 1, 1, 1]]) {
    composite.push({ input: await sharp(input).extract({ left: sourceColumn * 480, top: i * 760 + sourceRow * 380, width: 480, height: 380 }).toBuffer(), left: column * 480, top: i * 760 + row * 380 });
  }
  await sharp({ create: { width: 960, height: 3040, channels: 3, background: '#e6e5d9' } }).composite(composite).png().toFile(COMPARISON);
  console.log(JSON.stringify({ comparison: COMPARISON, layout: 'original left, refined right; front and rear of all four final models', width: 960, height: 3040 }));
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const audit = process.argv.includes('--audit');
  const detail = process.argv.includes('--detail');
  let commonTextureHashes;
  for (const short of process.argv.filter((s) => SHORTS.includes(s)).length ? process.argv.filter((s) => SHORTS.includes(s)) : SHORTS) {
    const data = audit ? loadGlb(`${OUTPUT}/ew3d-${short}.glb`) : loadOriginal(short);
    const positions = data.parts.flatMap((p) => p.positions), b = bounds(positions);
    let verification;
    if (audit) {
      const [w, d, h, ex, ez] = CATALOG[SHORTS.indexOf(short)], expected = [w, h, d];
      const pointKey = (p) => p.map((v) => v.toFixed(4)).join(','), present = new Set();
      for (let i = 0; i < positions.length; i += 3) present.add(pointKey(positions.slice(i, i + 3)));
      // Float32 storage can land on either side of a decimal rounding boundary.
      const hasPoint = (p) => {
        if (present.has(pointKey(p))) return true;
        for (let i = 0; i < positions.length; i += 3) if (p.every((v, k) => Math.abs(v - positions[i + k]) < 0.00001)) return true;
        return false;
      };
      const original = loadOriginal(short).parts.flatMap(components), ob = bounds(original.flatMap((p) => p.positions));
      const structural = original.filter((p) => p.material === 1 && ((p.box.max[0] - p.box.min[0] > 7 && p.box.min[1] > 2.9) || (p.box.max[0] - p.box.min[0] < 0.11 && p.box.max[1] - p.box.min[1] > 3)));
      let missingStructuralVertices = 0;
      for (const p of structural) for (let i = 0; i < p.positions.length; i += 3) {
        const v = p.positions.slice(i, i + 3).map((v, k) => (v - (k === 1 ? ob.min[k] : (ob.max[k] + ob.min[k]) / 2)) * expected[k] / (ob.max[k] - ob.min[k]));
        if (!hasPoint(v)) missingStructuralVertices++;
      }
      const textureSizes = [], hashes = [];
      for (const image of data.json.images || []) {
        const view = data.json.bufferViews[image.bufferView], imageData = data.binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength), metadata = await sharp(imageData).metadata();
        textureSizes.push([metadata.width, metadata.height]); hashes.push(createHash('sha256').update(imageData).digest('hex'));
      }
      commonTextureHashes ||= hashes;
      const points = data.json.meshes.reduce((n, m) => n + m.primitives.reduce((v, p) => v + data.json.accessors[p.attributes.POSITION].count, 0), 0);
      const sourceGlass = original.find((p) => p.material === 2).sourceColor;
      const glass = data.json.materials.find((m) => m.name === 'original flat mint glazing');
      verification = {
        exactCatalogBounds: expected.every((v, k) => Math.abs(b.max[k] - b.min[k] - v) < 0.00001),
        centeredAndGrounded: Math.abs(b.min[0] + b.max[0]) < 0.00001 && Math.abs(b.min[2] + b.max[2]) < 0.00001 && Math.abs(b.min[1]) < 0.00001,
        catalogEntranceLeaf: [-0.195, 0.195].every((dx) => [0.18, 1.58].every((y) => hasPoint([ex + dx, y, ez]))),
        originalRoofAndPostGeometry: missingStructuralVertices === 0,
        originalFlatGlassColor: sourceGlass.every((v, i) => Math.abs(v - glass.pbrMetallicRoughness.baseColorFactor[i]) < 0.000001) && glass.alphaMode === undefined,
        textureSizes, sharedTextureBytes: hashes.every((v, i) => v === commonTextureHashes[i]),
        budgets: points <= 10000 && data.bytes <= 450 * 1024 && textureSizes.length <= 6 && textureSizes.every(([w, h]) => w <= 256 && h <= 256),
      };
      if (Object.entries(verification).some(([k, v]) => k !== 'textureSizes' && v !== true)) throw new Error(`${short}: ${JSON.stringify(verification)}`);
    }
    console.log(JSON.stringify({ short, KB: +(data.bytes / 1024).toFixed(2), points: data.json.meshes.reduce((n, m) => n + m.primitives.reduce((v, p) => v + data.json.accessors[p.attributes.POSITION].count, 0), 0),
      size: [b.max[0] - b.min[0], b.max[2] - b.min[2], b.max[1] - b.min[1]].map((v) => +v.toFixed(6)), min: b.min, max: b.max, textures: data.json.textures?.length || 0,
      ...(verification ? { verification } : {}),
      ...(audit || detail ? {} : { materials: data.json.materials, parts: data.parts.map((p, i) => ({ i, name: p.name, mat: p.material, points: p.positions.length / 3, min: p.box.min.map((v) => +v.toFixed(4)), max: p.box.max.map((v) => +v.toFixed(4)) })) }) }));
    if (detail) data.parts.flatMap(components).forEach((p, i) => console.log(JSON.stringify({ i, mat: p.material, color: p.sourceColor.map((v) => +v.toFixed(4)), points: p.positions.length / 3, min: p.box.min.map((v) => +v.toFixed(4)), max: p.box.max.map((v) => +v.toFixed(4)) })));
  }
}
