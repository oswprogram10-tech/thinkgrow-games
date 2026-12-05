import fs from 'node:fs';
import path from 'node:path';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const rows = fs.readFileSync(`${root}/oc/runs/bld211/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, file, name, w, d, h, entrance] = line.split('\t');
  return { id, short, file, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

export function readGlb(file) {
  const bytes = fs.readFileSync(file);
  const length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length).toString());
  return { json, bytes, bin: bytes.subarray(28 + length) };
}

export function values(glb, index) {
  const a = glb.json.accessors[index], view = glb.json.bufferViews[a.bufferView];
  const dims = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const readers = { 5120: ['readInt8', 1], 5121: ['readUInt8', 1], 5122: ['readInt16LE', 2],
    5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] };
  const [read, size] = readers[a.componentType], stride = view.byteStride || dims * size;
  const base = (view.byteOffset || 0) + (a.byteOffset || 0);
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: dims }, (_, k) =>
    glb.bin[read](base + stride * i + k * size)));
}

function nodePoint(node, point) {
  if (node.matrix) {
    const m = node.matrix, [x, y, z] = point;
    return [0, 1, 2].map((k) => m[k] * x + m[k + 4] * y + m[k + 8] * z + m[k + 12]);
  }
  const s = node.scale || [1, 1, 1], p = point.map((v, k) => v * s[k]);
  const [qx, qy, qz, qw] = node.rotation || [0, 0, 0, 1], [x, y, z] = p;
  const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
  const rotated = [x + qw * tx + qy * tz - qz * ty, y + qw * ty + qz * tx - qx * tz,
    z + qw * tz + qx * ty - qy * tx];
  return rotated.map((v, k) => v + (node.translation?.[k] || 0));
}

function bounds(points) {
  return { min: [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k]))),
    max: [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k]))) };
}
const fmt = (a) => a.map((v) => +v.toFixed(5));

for (const row of rows) {
  const audit = process.argv.includes('--audit');
  const file = audit ? path.join('/home/user/thinkgrow-games/assets/eduworld-3d/refined', path.basename(row.file))
    : `${root}/refine/orig-bld/${row.short}.glb`;
  const glb = readGlb(file), { json } = glb, all = [];
  let points = 0;
  console.log(`\n${row.short} ${row.name}`);
  console.log(`catalog ${row.w} x ${row.d} x ${row.h}; entrance ${JSON.stringify(row.entrance)}`);
  if (!audit) json.materials?.forEach((m, i) => console.log('material', i, m.name, JSON.stringify(m.pbrMetallicRoughness), m.alphaMode || 'OPAQUE'));
  const visit = (ni, ancestors = []) => {
    const node = json.nodes[ni];
    if (node.mesh !== undefined) for (const primitive of json.meshes[node.mesh].primitives) {
      let verts = values(glb, primitive.attributes.POSITION);
      for (const n of [node, ...ancestors]) verts = verts.map((v) => nodePoint(n, v));
      points += verts.length;
      all.push(...verts);
      if (!audit) {
        const b = bounds(verts);
        console.log('part', node.name || json.meshes[node.mesh].name || ni, 'mat', primitive.material,
          'points', verts.length, 'min', fmt(b.min), 'max', fmt(b.max));
        if (process.argv.includes('--detail')) {
          const indices = primitive.indices === undefined ? verts.map((_, i) => i)
            : values(glb, primitive.indices).flat();
          const parent = verts.map((_, i) => i), same = new Map();
          const rootOf = (i) => parent[i] === i ? i : (parent[i] = rootOf(parent[i]));
          const union = (a, b) => { parent[rootOf(a)] = rootOf(b); };
          verts.forEach((v, i) => {
            const key = v.map((n) => n.toFixed(5)).join(',');
            if (same.has(key)) union(i, same.get(key)); else same.set(key, i);
          });
          for (let i = 0; i < indices.length; i += 3) {
            union(indices[i], indices[i + 1]); union(indices[i], indices[i + 2]);
          }
          const groups = new Map(), colors = primitive.attributes.COLOR_0 === undefined ? []
            : values(glb, primitive.attributes.COLOR_0);
          verts.forEach((v, i) => {
            const key = rootOf(i);
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(i);
          });
          for (const list of groups.values()) {
            const bb = bounds(list.map((i) => verts[i]));
            console.log('  component', list.length, fmt(bb.min), fmt(bb.max),
              'color', colors.length ? [...new Set(list.map((i) => colors[i].map((v) => +v.toFixed(4)).join(',')))].slice(0, 8) : 'none');
          }
          if (row.short.includes('05-b') && primitive.material === 1) {
            console.log('  roof profile', [...new Set(verts.filter((v) => v[1] > 4.12)
              .map((v) => [v[0], v[1]].map((n) => +n.toFixed(5)).join(',')))].sort());
          }
        }
      }
    }
    for (const child of node.children || []) visit(child, [node, ...ancestors]);
  };
  for (const ni of json.scenes[json.scene || 0].nodes) visit(ni);
  const b = bounds(all), dim = b.max.map((v, k) => v - b.min[k]);
  console.log('AUDIT', JSON.stringify({ KB: +(glb.bytes.length / 1024).toFixed(2), points,
    textures: json.textures?.length || 0, min: fmt(b.min), max: fmt(b.max),
    size: fmt([dim[0], dim[2], dim[1]]) }));
  if (audit && (points > 10000 || glb.bytes.length > 450 * 1024 || (json.textures?.length || 0) > 6
    || [row.w, row.h, row.d].some((v, k) => Math.abs(v - dim[k]) > 0.00002)
    || Math.abs(b.min[1]) > 0.00001 || Math.abs(b.min[0] + b.max[0]) > 0.00002
    || Math.abs(b.min[2] + b.max[2]) > 0.00002)) process.exitCode = 1;
}
