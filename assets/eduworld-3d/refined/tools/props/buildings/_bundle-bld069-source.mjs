// Read-only source geometry inspection and strict final bundle audit.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

export const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
export function rows() {
  return readFileSync(`${ROOT}/oc/runs/bld069/list.tsv`, 'utf8').trim().split('\n').map((line) => {
    const [id, short, path, name, w, d, h, entrance] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
  });
}
export function readGlb(file) {
  const data = readFileSync(file), length = data.readUInt32LE(12);
  return { data, json: JSON.parse(data.subarray(20, 20 + length).toString()), bin: data.subarray(28 + length) };
}
export function accessor(glb, index) {
  const a = glb.json.accessors[index], view = glb.json.bufferViews[a.bufferView];
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const [bytes, method] = { 5120: [1, 'readInt8'], 5121: [1, 'readUInt8'], 5122: [2, 'readInt16LE'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] }[a.componentType];
  const out = [], start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || bytes * n;
  for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) {
    let value = glb.bin[method](start + i * stride + k * bytes);
    if (a.normalized) value /= { 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType];
    out.push(value);
  }
  return out;
}
const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const mul = (a, b) => Array.from({ length: 16 }, (_, i) => {
  const r = i % 4, c = Math.floor(i / 4);
  return [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + r] * b[c * 4 + k], 0);
});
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
    const node = glb.json.nodes[index], world = mul(parent, matrix(node));
    if (node.mesh !== undefined) for (const p of glb.json.meshes[node.mesh].primitives) {
      const raw = accessor(glb, p.attributes.POSITION), positions = [];
      for (let i = 0; i < raw.length; i += 3) for (let k = 0; k < 3; k++) positions.push(raw[i] * world[k] + raw[i + 1] * world[4 + k] + raw[i + 2] * world[8 + k] + world[12 + k]);
      const normals = p.attributes.NORMAL === undefined ? [] : accessor(glb, p.attributes.NORMAL);
      // These originals have identity scene transforms. Keep normals in world space.
      for (let i = 0; i < normals.length; i += 3) {
        const n = normals.slice(i, i + 3), q = [0, 1, 2].map((k) => n[0] * world[k] + n[1] * world[4 + k] + n[2] * world[8 + k]);
        const length = Math.hypot(...q) || 1;
        normals.splice(i, 3, ...q.map((v) => v / length));
      }
      out.push({ material: p.material, positions, normals,
        uvs: p.attributes.TEXCOORD_0 === undefined ? Array(positions.length / 3 * 2).fill(0) : accessor(glb, p.attributes.TEXCOORD_0),
        colors: p.attributes.COLOR_0 === undefined ? [] : accessor(glb, p.attributes.COLOR_0),
        indices: p.indices === undefined ? Array.from({ length: raw.length / 3 }, (_, i) => i) : accessor(glb, p.indices), box: bounds(positions) });
    }
    for (const child of node.children || []) visit(child, world);
  }
  for (const root of glb.json.scenes[glb.json.scene || 0].nodes) visit(root, ID);
  return out;
}
export function components(part) {
  const parents = [], owners = new Map(), tris = [], channels = part.colors.length / (part.positions.length / 3);
  const root = (i) => parents[i] === i ? i : parents[i] = root(parents[i]);
  for (let i = 0; i < part.indices.length; i += 3) {
    const tri = part.indices.slice(i, i + 3), id = tris.length;
    parents.push(id); tris.push(tri);
    for (const v of tri) {
      const key = [...part.positions.slice(v * 3, v * 3 + 3), ...part.colors.slice(v * channels, (v + 1) * channels)].map((x) => x.toFixed(5)).join(',');
      if (owners.has(key)) parents[root(id)] = root(owners.get(key)); else owners.set(key, id);
    }
  }
  const groups = new Map();
  tris.forEach((tri, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(...tri); });
  return [...groups.values()].map((raw) => {
    const old = [...new Set(raw)], remap = new Map(old.map((v, i) => [v, i]));
    const positions = old.flatMap((i) => part.positions.slice(i * 3, i * 3 + 3));
    return { positions, normals: old.flatMap((i) => part.normals.slice(i * 3, i * 3 + 3)),
      uvs: old.flatMap((i) => part.uvs.slice(i * 2, i * 2 + 2)),
      color: part.colors.slice(old[0] * channels, (old[0] + 1) * channels),
      indices: raw.map((i) => remap.get(i)), material: part.material, box: bounds(positions) };
  });
}
export function source(short) {
  return geometry(readGlb(`${ROOT}/refine/orig-bld/${short}.glb`)).flatMap(components);
}
const round = (a) => a.map((v) => +v.toFixed(5));
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const final = process.argv.includes('--final');
  let shared;
  for (const row of rows()) {
    const file = final ? `${REFINED}/ew3d-${row.short}.glb` : `${ROOT}/refine/orig-bld/${row.short}.glb`;
    const glb = readGlb(file), parts = geometry(glb), envelope = bounds(parts.flatMap((p) => p.positions));
    const points = glb.json.meshes.reduce((sum, m) => sum + m.primitives.reduce((s, p) => s + glb.json.accessors[p.attributes.POSITION].count, 0), 0);
    console.log(JSON.stringify({ short: row.short, KB: +(glb.data.length / 1024).toFixed(2), points, textures: glb.json.textures?.length || 0, min: round(envelope.min), max: round(envelope.max) }));
    if (!final) {
      console.log('materials', JSON.stringify(glb.json.materials));
      parts.flatMap(components).forEach((p, index) => console.log(JSON.stringify({ index, mat: p.material, color: round(p.color), points: p.positions.length / 3, center: round(p.box.min.map((v, k) => (v + p.box.max[k]) / 2)), size: round(p.box.min.map((v, k) => p.box.max[k] - v)) })));
      continue;
    }
    const size = [envelope.max[0] - envelope.min[0], envelope.max[2] - envelope.min[2], envelope.max[1] - envelope.min[1]];
    if (points > 10000 || glb.data.length > 450 * 1024 || (glb.json.textures?.length || 0) > 6) throw Error(`${row.short}: over budget`);
    if (size.some((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) > 1e-5)) throw Error(`${row.short}: size mismatch`);
    if (Math.abs(envelope.min[1]) > 1e-6 || Math.abs(envelope.min[0] + envelope.max[0]) > 1e-6 || Math.abs(envelope.min[2] + envelope.max[2]) > 1e-6) throw Error(`${row.short}: floor/center mismatch`);
    const vertexKey = (p) => p.map((v) => v.toFixed(4)).join(',');
    const vertices = new Set(parts.flatMap((p) => Array.from({ length: p.positions.length / 3 }, (_, i) => vertexKey(p.positions.slice(i * 3, i * 3 + 3)))));
    let roofVertices = 0;
    for (const p of source(row.short)) if (p.material === 1 && (Math.abs(p.color[0] - .12214) < .001 || Math.abs(p.color[0] - .11786) < .001)) {
      for (let i = 0; i < p.positions.length; i += 3) {
        if (!vertices.has(vertexKey(p.positions.slice(i, i + 3)))) throw Error(`${row.short}: source roof vertex changed`);
        roofVertices++;
      }
    }
    // The central door panel ends precisely on the supplied entrance plane.
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const dz of [-.044, 0]) {
      const corner = [row.entrance.x + sx * .40, .94 + sy * .79, row.entrance.z + dz];
      if (!vertices.has(vertexKey(corner))) throw Error(`${row.short}: catalog entrance panel mismatch`);
    }
    const glass = glb.json.materials.find((m) => m.name === 'Original clean opaque green glass');
    if (!glass || glass.alphaMode || glass.pbrMetallicRoughness.baseColorTexture || glass.pbrMetallicRoughness.baseColorFactor.some((v, i) => Math.abs(v - [.34670, .62396, .55834, 1][i]) > 1e-6)) throw Error(`${row.short}: original flat glazing changed`);
    const hashes = [], textureSizes = [];
    for (const image of glb.json.images || []) {
      const view = glb.json.bufferViews[image.bufferView], bytes = glb.bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength), meta = await sharp(bytes).metadata();
      if (meta.width > 256 || meta.height > 256) throw Error(`${row.short}: oversized texture`);
      hashes.push(createHash('sha256').update(bytes).digest('hex')); textureSizes.push(`${meta.width}x${meta.height}`);
    }
    if (shared && JSON.stringify(shared) !== JSON.stringify(hashes)) throw Error(`${row.short}: textures are not shared`);
    shared = hashes;
    const manifest = JSON.parse(readFileSync(`${REFINED}/manifest/building-${row.short}.json`, 'utf8'));
    if (manifest[row.id]?.file !== `ew3d-${row.short}.glb` || manifest[row.id]?.path !== row.path) throw Error(`${row.short}: manifest mismatch`);
    console.log(`${size.map((v) => v.toFixed(3)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${envelope.min[1].toFixed(3)}; centered; ${roofVertices} source roof vertices retained; entrance matched; textures ${textureSizes.join(', ')}`);
  }
  if (final) console.log('PASS: exact catalog sizes, centered, y=0, original roof geometry and glass, entrance panels, budgets, shared textures and manifests.');
}
