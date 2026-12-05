import { readFileSync, statSync } from 'node:fs';
import { basename } from 'node:path';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld349';
const original = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const multiply = (a, b) => Array.from({ length: 16 }, (_, k) => {
  const row = k % 4, col = Math.floor(k / 4);
  return [0, 1, 2, 3].reduce((v, i) => v + a[i * 4 + row] * b[col * 4 + i], 0);
});
function matrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1], [sx, sy, sz] = n.scale ?? [1, 1, 1];
  const [tx, ty, tz] = n.translation ?? [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1];
}
const point = (m, p) => [0, 1, 2].map(k => m[k] * p[0] + m[4 + k] * p[1] + m[8 + k] * p[2] + m[12 + k]);
const f = n => +n.toFixed(5);
if (process.argv.includes('--pixels')) {
  const { default: sharp } = await import('sharp');
  const { data, info } = await sharp(`${run}/cmp.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const sample = (x, y) => [0, 1, 2].map(c => {
    let sum = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) sum += data[((y + dy) * info.width + x + dx) * info.channels + c];
    return +(sum / 25).toFixed(1);
  });
  console.log('Wall pixel comparison', JSON.stringify([
    { face: 'A front', original: sample(220, 291), refined: sample(220, 671) },
    { face: 'A back', original: sample(650, 230), refined: sample(650, 610) },
    { face: 'B front', original: sample(210, 885), refined: sample(210, 1265) },
    { face: 'B back', original: sample(650, 930), refined: sample(650, 1310) },
  ]));
}
const readAccessor = (gltf, data, binStart, index) => {
  const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const method = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
    const value = data[method](binStart + (view.byteOffset ?? 0) + (a.byteOffset ?? 0) + i * (view.byteStride ?? width * size) + k * size);
    return a.normalized ? value / (a.componentType === 5121 ? 255 : 65535) : value;
  }));
};

for (const row of rows) {
  const detailed = process.argv.includes('--original');
  const file = detailed ? `${original}/${row.short}.glb` : `${refined}/${basename(row.path)}`;
  const data = readFileSync(file), gltf = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString());
  const binStart = 20 + data.readUInt32LE(12) + 8;
  const pieces = [];
  const visit = (i, parent) => {
    const node = gltf.nodes[i], m = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const p of gltf.meshes[node.mesh].primitives) {
      const a = gltf.accessors[p.attributes.POSITION], v = gltf.bufferViews[a.bufferView];
      const points = [];
      for (let j = 0; j < a.count; j++) {
        const offset = binStart + (v.byteOffset ?? 0) + (a.byteOffset ?? 0) + j * (v.byteStride ?? 12);
        points.push(point(m, [0, 1, 2].map(k => data.readFloatLE(offset + k * 4))));
      }
      const min = [0, 1, 2].map(k => Math.min(...points.map(p => p[k])));
      const max = [0, 1, 2].map(k => Math.max(...points.map(p => p[k])));
      pieces.push({ name: node.name ?? gltf.meshes[node.mesh].name, material: p.material, points: a.count, min, max });
      if (detailed && process.argv.includes('--components')) {
        const colors = p.attributes.COLOR_0 === undefined ? points.map(() => [1, 1, 1, 1]) : readAccessor(gltf, data, binStart, p.attributes.COLOR_0);
        const indices = p.indices === undefined ? points.map((_, i) => i) : readAccessor(gltf, data, binStart, p.indices).flat();
        const parent = points.map((_, i) => i), seen = new Map();
        const root = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
        const join = (a, b) => { parent[root(a)] = root(b); };
        points.forEach((p, i) => {
          const key = `${p.map(f).join(',')}/${colors[i].map(f).join(',')}`;
          if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
        });
        for (let j = 0; j < indices.length; j += 3) {
          join(indices[j], indices[j + 1]); join(indices[j], indices[j + 2]);
        }
        const groups = new Map();
        points.forEach((p, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
        for (const group of groups.values()) console.log('PART', JSON.stringify({ m: p.material, color: colors[group[0]].map(f), count: group.length,
          ...(group.length < 24 ? { vertices: [...new Set(group.map(i => points[i].map(f).join(',')))] } : {}),
          min: [0, 1, 2].map(k => f(Math.min(...group.map(i => points[i][k])))),
          max: [0, 1, 2].map(k => f(Math.max(...group.map(i => points[i][k])))) }));
      }
    }
    for (const child of node.children ?? []) visit(child, m);
  };
  for (const root of gltf.scenes[gltf.scene ?? 0].nodes) visit(root, identity());
  const min = [0, 1, 2].map(k => Math.min(...pieces.map(p => p.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...pieces.map(p => p.max[k])));
  const points = gltf.meshes.reduce((n, mesh) => n + mesh.primitives.reduce((s, p) => s + gltf.accessors[p.attributes.POSITION].count, 0), 0);
  console.log(JSON.stringify({ short: row.short, kb: f(statSync(file).size / 1024), points, textures: gltf.textures?.length ?? 0, min: min.map(f), max: max.map(f), size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]].map(f), entrance: row.entrance }));
  if (detailed) {
    console.log('MATERIALS', JSON.stringify(gltf.materials.map((m, i) => ({ i, name: m.name, ...m.pbrMetallicRoughness, alpha: m.alphaMode }))));
    for (const p of pieces) console.log(JSON.stringify({ name: p.name, m: p.material, min: p.min.map(f), max: p.max.map(f) }));
  } else {
    if (points > 10000 || statSync(file).size > 450 * 1024 || (gltf.textures?.length ?? 0) > 6) throw new Error('Model exceeds budget');
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    if (size.some((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) > .00002) || Math.abs(min[1]) > .00002 || Math.abs(min[0] + max[0]) > .00002 || Math.abs(min[2] + max[2]) > .00002) throw new Error('Dimensions or centering differ from catalog');
    const { reset, allParts } = await import('../../kit.mjs');
    const { default: make } = await import('./_bundle-bld349.mjs');
    reset();
    const made = await make(row);
    const doorMaterial = made.materials.findIndex(m => m.name === 'door');
    const leaf = allParts().find(p => p.material === doorMaterial && Math.abs(p.box.max[0] - p.box.min[0] - .72) < 1e-6 && Math.abs(p.box.max[1] - p.box.min[1] - 1.4) < 1e-6);
    if (!leaf || Math.abs(leaf.box.max[2] - row.entrance.z) > 1e-6 || Math.abs((leaf.box.max[0] + leaf.box.min[0]) / 2 - row.entrance.x) > 1e-6 || row.entrance.nx !== 0 || row.entrance.nz !== 1) throw new Error('Entrance location/facing mismatch');
    const { default: sharp } = await import('sharp');
    const textureSizes = [];
    for (const [i, texture] of made.textures.entries()) {
      const meta = await sharp(texture.data).metadata();
      textureSizes.push([meta.width, meta.height]);
      if (meta.width > (i === 0 ? 512 : 256) || meta.height > 256) throw new Error('Texture exceeds resolution limit');
    }
    console.log('Verified', JSON.stringify({ doorFront: [row.entrance.x, row.entrance.z], facing: [0, 0, 1], bakeStrength: made.bake.strength, textureSizes }));
  }
}
