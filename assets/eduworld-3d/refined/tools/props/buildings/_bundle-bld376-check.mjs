// Bundle-local geometry inspection and final budget audit; never changes model files.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const OUT = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const rows = [
  ['bld-cct-t04-07-b-v1', 10.2348, 7.1911, 5.95],
  ['bld-cct-t04-08-a-v1', 9.86, 7.5, 4],
  ['bld-cct-t04-08-b-v1', 10.5932, 7.4515, 5.95],
];

function parse(file) {
  const bytes = readFileSync(file);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  return { bytes, json, bin: bytes.subarray(28 + jsonLength) };
}

function values(g, index) {
  const a = g.json.accessors[index], v = g.json.bufferViews[a.bufferView];
  const sizes = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, n = sizes[a.type];
  const widths = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
  const methods = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
  const width = widths[a.componentType], stride = v.byteStride || width * n;
  const start = (v.byteOffset || 0) + (a.byteOffset || 0);
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, j) => g.bin[methods[a.componentType]](start + i * stride + j * width)));
}

const ident = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const col = Math.floor(i / 4), row = i % 4;
    return [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + row] * b[col * 4 + k], 0);
  });
}
function matrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
  return [(1 - 2 * y * y - 2 * z * z) * sx, (2 * x * y + 2 * z * w) * sx, (2 * x * z - 2 * y * w) * sx, 0,
    (2 * x * y - 2 * z * w) * sy, (1 - 2 * x * x - 2 * z * z) * sy, (2 * y * z + 2 * x * w) * sy, 0,
    (2 * x * z + 2 * y * w) * sz, (2 * y * z - 2 * x * w) * sz, (1 - 2 * x * x - 2 * y * y) * sz, 0, tx, ty, tz, 1];
}
const point = (p, m) => [0, 1, 2].map((i) => p[0] * m[i] + p[1] * m[4 + i] + p[2] * m[8 + i] + m[12 + i]);
const bounds = (ps) => ({ min: [0, 1, 2].map((k) => Math.min(...ps.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...ps.map((p) => p[k]))) });
const tidy = (x) => JSON.parse(JSON.stringify(x, (_, v) => typeof v === 'number' ? +v.toFixed(5) : v));

function instances(g) {
  const result = [];
  function visit(i, parent) {
    const n = g.json.nodes[i], m = multiply(parent, matrix(n));
    if (n.mesh !== undefined) for (const p of g.json.meshes[n.mesh].primitives) {
      const ps = values(g, p.attributes.POSITION).map((v) => point(v, m));
      result.push({ name: n.name || g.json.meshes[n.mesh].name || `${i}`, p, ps, ...bounds(ps) });
    }
    for (const c of n.children || []) visit(c, m);
  }
  for (const i of g.json.scenes[g.json.scene || 0].nodes) visit(i, ident);
  return result;
}

const original = process.argv.includes('--original');
let sharedImages;
for (const [short, w, d, h] of rows) {
  const file = original ? `${ROOT}/refine/orig-bld/${short}.glb` : `${OUT}/ew3d-${short}.glb`;
  const g = parse(file), objects = instances(g);
  const points = g.json.meshes.reduce((sum, mesh) => sum + mesh.primitives.reduce((s, p) => s + g.json.accessors[p.attributes.POSITION].count, 0), 0);
  const b = bounds(objects.flatMap((o) => [o.min, o.max]));
  const size = [b.max[0] - b.min[0], b.max[2] - b.min[2], b.max[1] - b.min[1]];
  const centered = Math.abs(b.min[0] + b.max[0]) < 0.0001 && Math.abs(b.min[2] + b.max[2]) < 0.0001;
  const exact = size.every((v, i) => Math.abs(v - [w, d, h][i]) < 0.0001) && Math.abs(b.min[1]) < 0.0001 && centered;
  const images = [];
  for (const image of g.json.images || []) {
    const v = g.json.bufferViews[image.bufferView], imageBytes = g.bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    const meta = await sharp(imageBytes).metadata();
    images.push({ width: meta.width, height: meta.height, hash: createHash('sha256').update(imageBytes).digest('hex') });
  }
  if (!original) {
    const signatures = images.map(i => i.hash).join(',');
    if (sharedImages && sharedImages !== signatures) throw Error('Bundle texture reuse failed');
    sharedImages = signatures;
    if (images.some((i, n) => i.width > (n === 0 ? 512 : 256) || i.height > 256)) throw Error('Texture dimensions exceed budget');
    const manifest = JSON.parse(readFileSync(`${OUT}/manifest/building-${short}.json`, 'utf8'));
    if (manifest[`model:ew3d-${short}`]?.file !== basename(file)) throw Error('Incorrect build manifest');
  }
  console.log(JSON.stringify(tidy({ file: basename(file), bytes: g.bytes.length, KB: g.bytes.length / 1024, points, textures: g.json.textures?.length || 0, imageSizes: images.map(i => [i.width, i.height]), size, catalog: [w, d, h], bounds: b, exact }), null, 2));
  if (original) {
    console.log('MATERIALS', JSON.stringify(g.json.materials.map((m, i) => ({ i, name: m.name, ...m.pbrMetallicRoughness, alpha: m.alphaMode })), null, 2));
    console.log('PARTS', JSON.stringify(tidy(objects.map((o) => ({ name: o.name, mat: o.p.material, points: o.ps.length, min: o.min, max: o.max }))), null, 2));
    for (const o of objects) {
      const colors = values(g, o.p.attributes.COLOR_0), runs = [];
      for (let i = 0; i < o.ps.length; i++) {
        const key = colors[i].map((v) => +v.toFixed(4)).join(',');
        if (!runs.length || runs.at(-1).key !== key) runs.push({ key, ps: [] });
        runs.at(-1).ps.push(o.ps[i]);
      }
      for (const r of runs) {
        const b = bounds(r.ps), unique = [...new Map(r.ps.map((p) => [p.join(','), p])).values()];
        console.log('COLOR PART', JSON.stringify(tidy({ mat: o.p.material, color: r.key, n: r.ps.length, ...b, ...(b.min[1] >= 2.7 && unique.length < 45 ? { vertices: unique } : {}) })));
      }
    }
  } else if (!exact || points > 10000 || g.bytes.length > 450 * 1024 || (g.json.textures?.length || 0) > 6) {
    throw new Error(`Final geometry or budget check failed: ${short}`);
  }
}
if (!original) console.log('PASS: exact centered bounds, floor y=0, all point/file/texture budgets, shared texture bytes and all three manifests.');
