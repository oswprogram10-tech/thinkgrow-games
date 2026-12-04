// Source geometry inspection and budget checks, scoped to the four bld060 towers.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

export const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
export const rows = readFileSync(`${SCRATCH}/oc/runs/bld060/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

export function readGlb(file) {
  const data = readFileSync(file), length = data.readUInt32LE(12);
  return { data, json: JSON.parse(data.subarray(20, 20 + length)), bin: data.subarray(28 + length) };
}
export function accessor(glb, index) {
  const a = glb.json.accessors[index], view = glb.json.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const [method, size] = { 5120: ['readInt8', 1], 5121: ['readUInt8', 1], 5122: ['readInt16LE', 2], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] }[a.componentType];
  return Array.from({ length: a.count * width }, (_, i) => {
    let value = glb.bin[method]((view.byteOffset || 0) + (a.byteOffset || 0) + Math.floor(i / width) * (view.byteStride || size * width) + i % width * size);
    if (a.normalized) value /= { 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType];
    return value;
  });
}
export function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]); }
  return { min, max };
}
const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function mul(a, b) { return Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + i % 4] * b[Math.floor(i / 4) * 4 + k], 0)); }
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, ...t, 1];
}

export function geometry(glb) {
  const out = [];
  function visit(index, parent) {
    const node = glb.json.nodes[index], m = mul(parent, matrix(node));
    if (node.mesh !== undefined) for (const primitive of glb.json.meshes[node.mesh].primitives) {
      const positions = accessor(glb, primitive.attributes.POSITION), normals = primitive.attributes.NORMAL === undefined ? [] : accessor(glb, primitive.attributes.NORMAL);
      for (let i = 0; i < positions.length; i += 3) {
        const [x, y, z] = positions.slice(i, i + 3), [a, b, c] = normals.slice(i, i + 3);
        for (let k = 0; k < 3; k++) { positions[i + k] = x * m[k] + y * m[4 + k] + z * m[8 + k] + m[12 + k]; normals[i + k] = a * m[k] + b * m[4 + k] + c * m[8 + k]; }
        const length = Math.hypot(...normals.slice(i, i + 3)) || 1;
        for (let k = 0; k < 3; k++) normals[i + k] /= length;
      }
      const colors = primitive.attributes.COLOR_0 === undefined ? [] : accessor(glb, primitive.attributes.COLOR_0);
      out.push({ name: node.name || glb.json.meshes[node.mesh].name, material: primitive.material, positions, normals, colors,
        uvs: primitive.attributes.TEXCOORD_0 === undefined ? Array(positions.length / 3 * 2).fill(0) : accessor(glb, primitive.attributes.TEXCOORD_0),
        indices: primitive.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : accessor(glb, primitive.indices), ...bounds(positions) });
    }
    for (const child of node.children || []) visit(child, m);
  }
  for (const root of glb.json.scenes[glb.json.scene || 0].nodes) visit(root, ID);
  return out;
}

export function components(part) {
  const parents = [], owners = new Map(), triangles = [], channels = part.colors.length / (part.positions.length / 3);
  const root = i => parents[i] === i ? i : parents[i] = root(parents[i]);
  for (let t = 0; t < part.indices.length; t += 3) {
    const tri = part.indices.slice(t, t + 3), id = triangles.length; parents.push(id); triangles.push(tri);
    for (const v of tri) {
      const key = [...part.positions.slice(v * 3, v * 3 + 3), ...part.colors.slice(v * channels, (v + 1) * channels)].map(x => x.toFixed(5)).join(',');
      if (owners.has(key)) parents[root(id)] = root(owners.get(key)); else owners.set(key, id);
    }
  }
  const groups = new Map();
  triangles.forEach((tri, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(...tri); });
  return [...groups.values()].map(group => {
    const positions = [], normals = [], uvs = [], indices = [], seen = new Map();
    for (const v of group) {
      const key = [...part.positions.slice(v * 3, v * 3 + 3), ...part.normals.slice(v * 3, v * 3 + 3)].map(x => x.toFixed(6)).join(',');
      if (!seen.has(key)) { seen.set(key, positions.length / 3); positions.push(...part.positions.slice(v * 3, v * 3 + 3)); normals.push(...part.normals.slice(v * 3, v * 3 + 3)); uvs.push(...part.uvs.slice(v * 2, v * 2 + 2)); }
      indices.push(seen.get(key));
    }
    const b = bounds(positions);
    return { material: part.material, name: part.name, positions, normals, uvs, indices, color: part.colors.slice(group[0] * channels, (group[0] + 1) * channels), ...b,
      center: b.min.map((v, k) => (v + b.max[k]) / 2), size: b.min.map((v, k) => b.max[k] - v) };
  });
}
export function source(short) {
  const glb = readGlb(`${SCRATCH}/refine/orig-bld/${short}.glb`);
  return { glb, parts: geometry(glb).flatMap(components) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const final = process.argv.includes('--final'); let textureHashes;
  for (const row of rows) {
    const glb = readGlb(final ? `${REFINED}ew3d-${row.short}.glb` : `${SCRATCH}/refine/orig-bld/${row.short}.glb`);
    const parts = geometry(glb), all = bounds(parts.flatMap(p => p.positions));
    const points = glb.json.meshes.reduce((s, m) => s + m.primitives.reduce((t, p) => t + glb.json.accessors[p.attributes.POSITION].count, 0), 0);
    const round = a => a.map(v => +v.toFixed(5));
    console.log(JSON.stringify({ short: row.short, KB: +(glb.data.length / 1024).toFixed(2), points, textures: glb.json.textures?.length || 0, min: round(all.min), max: round(all.max), size: round([all.max[0] - all.min[0], all.max[2] - all.min[2], all.max[1] - all.min[1]]) }));
    if (final) {
      if (points > 15000 || glb.data.length > 700 * 1024 || (glb.json.textures?.length || 0) > 6) throw Error(`${row.short}: over budget`);
      const size = [all.max[0] - all.min[0], all.max[2] - all.min[2], all.max[1] - all.min[1]];
      if (size.some((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) > 1e-5) || Math.abs(all.min[1]) > 1e-6 || Math.abs(all.min[0] + all.max[0]) > 1e-6 || Math.abs(all.min[2] + all.max[2]) > 1e-6) throw Error(`${row.short}: envelope mismatch`);
      const hashes = [];
      for (const [imageIndex, image] of (glb.json.images || []).entries()) {
        const v = glb.json.bufferViews[image.bufferView], bytes = glb.bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength), meta = await sharp(bytes).metadata();
        const limit = imageIndex === 0 ? 512 : 256;
        if (meta.width > limit || meta.height > limit) throw Error('Oversized texture');
        hashes.push(createHash('sha256').update(bytes).digest('hex'));
      }
      if (textureHashes && JSON.stringify(hashes) !== JSON.stringify(textureHashes)) throw Error('Texture atlas not shared');
      textureHashes = hashes;
      const sourcePane = [336, 10, 150, 51][rows.indexOf(row)], paneMaterial = glb.json.materials.findIndex(m => m.name.startsWith(`Source ${sourcePane}:`));
      const pane = parts.find(p => p.material === paneMaterial);
      if (!pane || Math.abs(pane.max[2] - row.entrance.z) > 1e-6 || Math.abs((pane.min[0] + pane.max[0]) / 2 - row.entrance.x) > 1e-6 || row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error(`${row.short}: entrance mismatch`);
      for (const part of parts) {
        if (part.positions.some(v => !Number.isFinite(v)) || part.normals.some(v => !Number.isFinite(v)) || part.indices.some(i => i < 0 || i >= part.positions.length / 3)) throw Error(`${row.short}: invalid geometry`);
      }
      const manifest = JSON.parse(readFileSync(`${REFINED}manifest/building-${row.short}.json`, 'utf8'));
      if (manifest[row.id]?.file !== `ew3d-${row.short}.glb` || manifest[row.id]?.path !== row.path) throw Error(`${row.short}: manifest mismatch`);
      console.log(`${size.map(v => v.toFixed(3)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${all.min[1].toFixed(3)}; centered`);
    } else {
      console.log('materials', JSON.stringify(glb.json.materials));
      parts.flatMap(components).forEach((p, i) => console.log(JSON.stringify({ i, name: p.name, material: p.material, color: round(p.color), center: round(p.center), size: round(p.size), points: p.positions.length / 3 })));
    }
  }
  if (final) console.log('PASS: catalog sizes, y=0, centered footprints, exact entrance panes and normals, valid geometry, points, KB, texture dimensions, shared texture hashes, and manifests.');
}
