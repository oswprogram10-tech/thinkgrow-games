import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import make from './_bundle-bld233.mjs';
import { reset, allParts } from '../../kit.mjs';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const originals = `${run}/refine/orig-bld`;
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const variants = [
  { short: 'bld-cct-c06-12-a-v1', size: [6.12, 3.53, 4.4], entrance: { x: -.06, z: 1.97, nx: 0, nz: 1 } },
  { short: 'bld-cct-c06-12-b-v1', size: [6.935, 5.7183, 4.6161], entrance: { x: -.1375, z: 1.88305, nx: 0, nz: 1 } },
];
const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const multiply = (a, b) => Array.from({ length: 16 }, (_, i) => {
  const row = i % 4, col = Math.floor(i / 4);
  return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + row] * b[col * 4 + k], 0);
});
function matrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1];
  const m = [
    1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0,
    2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0,
    2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0,
    ...(n.translation || [0, 0, 0]), 1,
  ];
  for (let col = 0; col < 3; col++) for (let row = 0; row < 3; row++) m[col * 4 + row] *= s[col];
  return m;
}
const transform = (m, p) => [0, 1, 2].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
const round = a => a.map(x => +x.toFixed(6));
function load(file) {
  const b = readFileSync(file), length = b.readUInt32LE(12);
  return { b, g: JSON.parse(b.subarray(20, 20 + length)), bin: b.subarray(28 + length) };
}
function positions(g, bin, id) {
  const a = g.accessors[id], v = g.bufferViews[a.bufferView];
  if (a.componentType !== 5126) throw Error('Expected float positions');
  const at = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || 12;
  return Array.from({ length: a.count }, (_, i) => [0, 1, 2].map(k => bin.readFloatLE(at + i * stride + k * 4)));
}
function bounds(points) {
  return { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) };
}
function accessor(g, bin, id) {
  const a = g.accessors[id], v = g.bufferViews[a.bufferView], sizes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };
  const methods = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
  const count = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], bytes = sizes[a.componentType], stride = v.byteStride || count * bytes;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: count }, (_, k) => bin[methods[a.componentType]]((v.byteOffset || 0) + (a.byteOffset || 0) + i * stride + k * bytes) / (a.normalized ? (2 ** (8 * bytes) - 1) : 1)));
}
function components(g, bin, p, points) {
  const parent = points.map((_, i) => i), byPosition = new Map();
  const root = i => parent[i] === i ? i : parent[i] = root(parent[i]);
  const join = (a, b) => parent[root(a)] = root(b);
  for (let i = 0; i < points.length; i++) {
    const key = points[i].map(x => Math.round(x * 1e5)).join(',');
    if (byPosition.has(key)) join(i, byPosition.get(key)); else byPosition.set(key, i);
  }
  const indices = p.indices === undefined ? points.map((_, i) => i) : accessor(g, bin, p.indices).flat();
  for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
  const groups = new Map(), colors = p.attributes.COLOR_0 === undefined ? null : accessor(g, bin, p.attributes.COLOR_0);
  for (let i = 0; i < points.length; i++) { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); }
  return [...groups.values()].map(ids => {
    const a = bounds(ids.map(i => points[i]));
    return { min: round(a.min), max: round(a.max), color: colors ? [0, 1, 2, 3].map(k => +((ids.reduce((s, i) => s + (colors[i][k] ?? 1), 0) / ids.length)).toFixed(4)) : null, n: ids.length };
  });
}

let sharedHashes;
for (const v of variants) {
  const original = process.argv.includes('--original');
  const file = original ? `${originals}/${v.short}.glb` : `${refined}/ew3d-${v.short}.glb`;
  const { b, g, bin } = load(file), nodes = [], worldPoints = [];
  function visit(id, parent = identity()) {
    const n = g.nodes[id], m = multiply(parent, matrix(n));
    if (n.mesh !== undefined) for (const p of g.meshes[n.mesh].primitives) {
      const points = positions(g, bin, p.attributes.POSITION).map(p => transform(m, p));
      const a = bounds(points), material = g.materials?.[p.material];
      if (process.argv.includes('--components')) for (const c of components(g, bin, p, points)) console.log(JSON.stringify({ short: v.short, mat: p.material, ...c }));
      worldPoints.push(...points);
      nodes.push({ node: id, name: n.name, material: material?.name || p.material, min: round(a.min), max: round(a.max), points: points.length });
    }
    for (const child of n.children || []) visit(child, m);
  }
  for (const id of g.scenes[g.scene || 0].nodes) visit(id);
  const a = bounds(worldPoints), size = a.max.map((x, k) => x - a.min[k]);
  const points = g.meshes.reduce((sum, m) => sum + m.primitives.reduce((s, p) => s + g.accessors[p.attributes.POSITION].count, 0), 0);
  const textures = await Promise.all((g.images || []).map(async im => {
    const bv = g.bufferViews[im.bufferView], data = bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
    const meta = await sharp(data).metadata();
    return { width: meta.width, height: meta.height, hash: createHash('sha256').update(data).digest('hex').slice(0, 16) };
  }));
  if (!process.argv.includes('--components')) console.log(JSON.stringify({ short: v.short, KB: +(b.length / 1024).toFixed(3), bytes: b.length, points, min: round(a.min), max: round(a.max), size: round(size), textures,
    ...(original ? { materials: g.materials.map((m, i) => ({ i, name: m.name, pbr: m.pbrMetallicRoughness, alpha: m.alphaMode })), nodes } : {}) }, null, 2));
  if (!original) {
    if (points > 10000 || b.length > 450 * 1024 || textures.length > 6) throw Error('Budget exceeded');
    if (size.some((n, k) => Math.abs(n - v.size[k]) > 1e-5) || Math.abs(a.min[1]) > 1e-6 || Math.abs(a.max[0] + a.min[0]) > 1e-5 || Math.abs(a.max[2] + a.min[2]) > 1e-5) throw Error('Exact bounds failed');
    if (textures.some((t, i) => i === 0 ? t.width > 512 || t.height > 256 : t.width > 256 || t.height > 256)) throw Error('Texture size exceeded');
    const hashes = textures.map(t => t.hash).join(',');
    if (sharedHashes && sharedHashes !== hashes) throw Error('Bundle textures are not shared');
    sharedHashes = hashes;
    reset();
    const row = { ...v, w: v.size[0], h: v.size[1], d: v.size[2] };
    const made = await make(row), doorMat = made.materials.findIndex(m => m.name === 'door');
    const leaf = allParts().find(p => p.material === doorMat && Math.abs(p.box.max[0] - p.box.min[0] - .72) < 1e-6 && Math.abs(p.box.max[1] - p.box.min[1] - 1.4) < 1e-6);
    if (!leaf || Math.abs((leaf.box.min[0] + leaf.box.max[0]) / 2 - v.entrance.x) > 1e-7 || Math.abs(leaf.box.max[2] - v.entrance.z) > 1e-7) throw Error('Catalog door location failed');
    const glass = g.materials.find(m => m.name === 'glass');
    if (!glass || glass.alphaMode || glass.pbrMetallicRoughness.baseColorTexture) throw Error('Original flat opaque glass was changed');
    console.log(JSON.stringify({ short: v.short, verified: { exactCatalogBounds: true, centeredXZ: true, floorY: 0, entrance: v.entrance, facing: '+z', flatOriginalGlass: true, sharedTextures: true, bakeStrength: made.bake.strength } }));
  }
}

if (!process.argv.includes('--original')) {
  const image = sharp(`${run}/oc/runs/bld233/cmp.png`);
  const patch = async (left, top) => {
    const crop = await image.clone().extract({ left, top, width: 16, height: 10 }).toBuffer();
    return (await sharp(crop).stats()).channels.slice(0, 3).map(c => +c.mean.toFixed(2));
  };
  for (const [name, x, y] of [['A back wall', 635, 245], ['A slate roof', 240, 145], ['B back wall', 635, 985]]) {
    console.log(JSON.stringify({ patch: name, originalRGB: await patch(x, y), refinedRGB: await patch(x, y + 380) }));
  }
}
