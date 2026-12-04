// Read-only geometry inspection and strict final checks for bundle bld057.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

export const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
export const rows = readFileSync(`${ROOT}/oc/runs/bld057/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

export function readGlb(path) {
  const data = readFileSync(path), length = data.readUInt32LE(12);
  return { data, json: JSON.parse(data.subarray(20, 20 + length).toString()), bin: data.subarray(28 + length) };
}
export function accessor(glb, index) {
  const a = glb.json.accessors[index], view = glb.json.bufferViews[a.bufferView];
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const [bytes, method] = { 5120: [1, 'readInt8'], 5121: [1, 'readUInt8'], 5122: [2, 'readInt16LE'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] }[a.componentType];
  const start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || bytes * n, out = [];
  for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) {
    let value = glb.bin[method](start + i * stride + k * bytes);
    if (a.normalized) value /= { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535, 5125: 4294967295 }[a.componentType];
    out.push(value);
  }
  return out;
}
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const r = i % 4, c = Math.floor(i / 4);
    return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + r] * b[c * 4 + k], 0);
  });
}
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
    ...t, 1,
  ];
}
const point = (p, m) => [0, 1, 2].map((k) => p[0] * m[k] + p[1] * m[4 + k] + p[2] * m[8 + k] + m[12 + k]);
export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}
export function geometry(glb) {
  const out = [];
  function visit(index, parent) {
    const node = glb.json.nodes[index], world = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const p of glb.json.meshes[node.mesh].primitives) {
      const raw = accessor(glb, p.attributes.POSITION), positions = [];
      for (let i = 0; i < raw.length; i += 3) positions.push(...point(raw.slice(i, i + 3), world));
      out.push({ name: node.name || glb.json.meshes[node.mesh].name, material: p.material, positions,
        colors: p.attributes.COLOR_0 === undefined ? [] : accessor(glb, p.attributes.COLOR_0),
        indices: p.indices === undefined ? Array.from({ length: raw.length / 3 }, (_, i) => i) : accessor(glb, p.indices), ...bounds(positions) });
    }
    for (const child of node.children || []) visit(child, world);
  }
  for (const root of glb.json.scenes[glb.json.scene || 0].nodes) visit(root, IDENTITY);
  return out;
}
export function components(part) {
  const parent = [], owners = new Map(), triangles = [], channels = part.colors.length / (part.positions.length / 3);
  const root = (i) => parent[i] === i ? i : parent[i] = root(parent[i]);
  for (let i = 0; i < part.indices.length; i += 3) {
    const triangle = part.indices.slice(i, i + 3), id = triangles.length;
    parent.push(id); triangles.push(triangle);
    for (const v of triangle) {
      const key = [...part.positions.slice(v * 3, v * 3 + 3), ...part.colors.slice(v * channels, (v + 1) * channels)].map((x) => x.toFixed(5)).join(',');
      if (owners.has(key)) parent[root(id)] = root(owners.get(key)); else owners.set(key, id);
    }
  }
  const groups = new Map();
  triangles.forEach((tri, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(...tri); });
  return [...groups.values()].map((indices) => {
    const positions = indices.flatMap((i) => part.positions.slice(i * 3, i * 3 + 3));
    return { material: part.material, color: part.colors.slice(indices[0] * channels, (indices[0] + 1) * channels), ...bounds(positions) };
  });
}
const round = (a) => a.map((v) => +v.toFixed(5));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const final = process.argv.includes('--final');
  let shared;
  for (const row of rows) {
    const glb = readGlb(final ? `${REFINED}/ew3d-${row.short}.glb` : `${ROOT}/refine/orig-bld/${row.short}.glb`);
    const parts = geometry(glb), envelope = bounds(parts.flatMap((p) => p.positions));
    const dimensions = [0, 2, 1].map((k) => envelope.max[k] - envelope.min[k]);
    const points = glb.json.meshes.reduce((sum, mesh) => sum + mesh.primitives.reduce((s, p) => s + glb.json.accessors[p.attributes.POSITION].count, 0), 0);
    console.log(JSON.stringify({ short: row.short, KB: +(glb.data.length / 1024).toFixed(2), points, textures: glb.json.textures?.length || 0, min: round(envelope.min), max: round(envelope.max), size: round(dimensions) }));
    if (!final) {
      console.log('materials', JSON.stringify(glb.json.materials));
      parts.flatMap(components).forEach((p, i) => console.log(JSON.stringify({ i, m: p.material, color: round(p.color), center: round(p.min.map((v, k) => (v + p.max[k]) / 2)), size: round(p.min.map((v, k) => p.max[k] - v)) })));
      continue;
    }
    if (points > 10000 || glb.data.length > 450 * 1024 || (glb.json.textures?.length || 0) > 6) throw Error(`${row.short}: budget exceeded`);
    if (dimensions.some((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) > 1e-5)) throw Error(`${row.short}: catalog size mismatch`);
    if (Math.abs(envelope.min[1]) > 1e-6 || Math.abs(envelope.min[0] + envelope.max[0]) > 1e-6 || Math.abs(envelope.min[2] + envelope.max[2]) > 1e-6) throw Error(`${row.short}: not grounded and centered`);
    const hashes = [], sizes = [];
    for (const image of glb.json.images || []) {
      const view = glb.json.bufferViews[image.bufferView], bytes = glb.bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength), meta = await sharp(bytes).metadata();
      if (meta.width > (hashes.length === 0 ? 512 : 256) || meta.height > 256) throw Error(`${row.short}: texture too large`);
      sizes.push(`${meta.width}x${meta.height}`); hashes.push(createHash('sha256').update(bytes).digest('hex'));
    }
    if (shared && JSON.stringify(shared) !== JSON.stringify(hashes)) throw Error(`${row.short}: textures are not shared`);
    shared = hashes;
    const manifest = JSON.parse(readFileSync(`${REFINED}/manifest/building-${row.short}.json`, 'utf8'));
    if (manifest[row.id]?.file !== `ew3d-${row.short}.glb` || manifest[row.id]?.path !== row.path) throw Error(`${row.short}: incorrect manifest`);
    console.log(`${dimensions.map((v) => v.toFixed(3)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${envelope.min[1].toFixed(3)}; centered; textures ${sizes.join(', ')}`);
  }
  if (final) console.log('PASS: exact sizes, centered x/z, floor y=0, budgets, texture reuse, and manifests.');
}
