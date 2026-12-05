import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const rows = fs.readFileSync(`${scratch}/oc/runs/bld373/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, library, name, w, d, h, entrance] = line.split('\t');
  return { id, short, library, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
const original = process.argv.includes('--original');
const vertices = process.argv.includes('--vertices');
const colors = process.argv.includes('--colors');
const components = process.argv.includes('--components');
const filter = process.argv.find(arg => arg.startsWith('--only='))?.slice(7);
const eye = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const r = i % 4, c = Math.floor(i / 4);
    return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + r] * b[c * 4 + k], 0);
  });
}
function matrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, ...t, 1];
}
const at = (m, p) => [0, 1, 2].map(k => m[k] * p[0] + m[k + 4] * p[1] + m[k + 8] * p[2] + m[k + 12]);
const fix = values => values.map(x => +x.toFixed(6));
let sharedImages;
for (const row of rows.filter(r => !filter || r.short.includes(filter))) {
  const file = original ? `${scratch}/refine/orig-bld/${row.short}.glb` : path.resolve(import.meta.dirname, '../../..', path.basename(row.library));
  const buffer = fs.readFileSync(file), length = buffer.readUInt32LE(12);
  const gltf = JSON.parse(buffer.subarray(20, 20 + length).toString());
  const bin = buffer.subarray(28 + length), pieces = [];
  function walk(index, parent) {
    const node = gltf.nodes[index], world = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const primitive of gltf.meshes[node.mesh].primitives) {
      const acc = gltf.accessors[primitive.attributes.POSITION], view = gltf.bufferViews[acc.bufferView];
      if (acc.componentType !== 5126) throw Error('Expected float positions');
      const points = [];
      for (let i = 0; i < acc.count; i++) {
        const start = (view.byteOffset || 0) + (acc.byteOffset || 0) + i * (view.byteStride || 12);
        points.push(at(world, [0, 1, 2].map(k => bin.readFloatLE(start + 4 * k))));
      }
      const min = [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...points.map(p => p[k])));
      const material = gltf.materials?.[primitive.material];
      const item = { node: node.name || gltf.meshes[node.mesh].name, min: fix(min), max: fix(max), count: acc.count,
        material: material?.name, color: material?.pbrMetallicRoughness?.baseColorFactor,
        metal: material?.pbrMetallicRoughness?.metallicFactor, alpha: material?.alphaMode };
      if (components) {
        const ia = gltf.accessors[primitive.indices], iv = gltf.bufferViews[ia.bufferView];
        const bytes = ia.componentType === 5125 ? 4 : 2;
        const parents = points.map((_, i) => i), seen = new Map();
        const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
        const link = (a, b) => { parents[root(a)] = root(b); };
        for (let i = 0; i < points.length; i++) {
          const key = fix(points[i]).join(',');
          if (seen.has(key)) link(i, seen.get(key)); else seen.set(key, i);
        }
        const readIndex = i => bytes === 4 ? bin.readUInt32LE((iv.byteOffset || 0) + (ia.byteOffset || 0) + i * bytes) : bin.readUInt16LE((iv.byteOffset || 0) + (ia.byteOffset || 0) + i * bytes);
        for (let i = 0; i < ia.count; i += 3) { link(readIndex(i), readIndex(i + 1)); link(readIndex(i), readIndex(i + 2)); }
        const groups = new Map();
        for (let i = 0; i < points.length; i++) { const key = root(i), list = groups.get(key) || []; list.push(points[i]); groups.set(key, list); }
        item.components = [...groups.values()].map(p => ({ count: p.length,
          min: fix([0, 1, 2].map(k => Math.min(...p.map(v => v[k])))),
          max: fix([0, 1, 2].map(k => Math.max(...p.map(v => v[k])))),
          ...(vertices && p.length < 350 ? { vertices: [...new Map(p.map(v => [fix(v).join(','), fix(v)])).values()] } : {}) }));
      }
      if (vertices && /roof|Roof|cap|Cap|stair|Stair/i.test(item.node)) item.vertices = [...new Map(points.map(p => [fix(p).join(','), fix(p)])).values()];
      if (colors && primitive.attributes.COLOR_0 !== undefined) {
        const ca = gltf.accessors[primitive.attributes.COLOR_0], cv = gltf.bufferViews[ca.bufferView], groups = new Map();
        const channels = ca.type === 'VEC4' ? 4 : 3, bytes = ca.componentType === 5126 ? 4 : 1;
        for (let i = 0; i < ca.count; i++) {
          const start = (cv.byteOffset || 0) + (ca.byteOffset || 0) + i * (cv.byteStride || channels * bytes);
          const color = Array.from({ length: channels }, (_, k) => ca.componentType === 5126 ? +bin.readFloatLE(start + k * 4).toFixed(4) : bin[start + k] / 255);
          const key = color.join(','), group = groups.get(key) || { color, points: [] };
          group.points.push(points[i]); groups.set(key, group);
        }
        item.colorGroups = [...groups.values()].map(g => ({ color: g.color, count: g.points.length,
          min: fix([0, 1, 2].map(k => Math.min(...g.points.map(p => p[k])))),
          max: fix([0, 1, 2].map(k => Math.max(...g.points.map(p => p[k])))),
          ...(vertices ? { vertices: [...new Map(g.points.map(p => [fix(p).join(','), fix(p)])).values()] } : {}) }));
      }
      pieces.push(item);
    }
    for (const child of node.children || []) walk(child, world);
  }
  for (const node of gltf.scenes[gltf.scene || 0].nodes) walk(node, eye);
  const min = [0, 1, 2].map(k => Math.min(...pieces.map(p => p.min[k]))), max = [0, 1, 2].map(k => Math.max(...pieces.map(p => p.max[k])));
  const counts = gltf.meshes.flatMap(m => m.primitives).reduce((sum, p) => sum + gltf.accessors[p.attributes.POSITION].count, 0);
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const report = { short: row.short, KB: +(buffer.length / 1024).toFixed(2), points: counts, textures: gltf.textures?.length || 0,
    size: fix(size), min, max, catalog: [row.w, row.d, row.h], entrance: row.entrance };
  if (!original) {
    const hashes = [];
    for (const image of gltf.images || []) {
      const view = gltf.bufferViews[image.bufferView], data = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const metadata = await sharp(data).metadata();
      if (metadata.width > 512 || metadata.height > 256) throw Error('Texture exceeds resolution limit');
      hashes.push(createHash('sha256').update(data).digest('hex'));
    }
    if (sharedImages && JSON.stringify(hashes) !== JSON.stringify(sharedImages)) throw Error('Bundle textures are not shared');
    sharedImages ||= hashes;
    const manifestFile = path.resolve(import.meta.dirname, '../../../manifest', `building-${row.short}.json`);
    const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
    if (manifest[row.id]?.file !== path.basename(row.library)) throw Error('Manifest points to another output');
    report.sizeLine = `${size.map(v => v.toFixed(3)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(3)}`;
  }
  console.log(JSON.stringify(report));
  if (original) for (const item of pieces) console.log(JSON.stringify(item));
  if (!original && (counts > 10000 || buffer.length > 450 * 1024 || report.textures > 6 ||
    size.some((v, i) => Math.abs(v - report.catalog[i]) > .0002) || Math.abs(min[1]) > .0001 ||
    Math.abs(min[0] + max[0]) > .0002 || Math.abs(min[2] + max[2]) > .0002)) throw Error('Bundle budget or exact size check failed');
}
if (!original) {
  const image = await sharp(`${scratch}/oc/runs/bld373/cmp.png`).metadata();
  console.log(JSON.stringify({ comparison: `${scratch}/oc/runs/bld373/cmp.png`, width: image.width, height: image.height,
    sharedTextures: sharedImages?.length, manifestsVerified: true }));
}
