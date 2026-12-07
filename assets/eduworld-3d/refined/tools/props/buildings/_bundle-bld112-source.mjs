// Read the four source museums without changing any source files. Connected
// components retain the original roofs, porticos, columns, and curved vestibule.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld112';
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const REFINED = fileURLToPath(new URL('../../../', import.meta.url));

export function rows() {
  return readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
    const [id, short, path, name, w, d, h, entrance] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
  });
}

export function readGlb(file) {
  const bytes = readFileSync(file), length = bytes.readUInt32LE(12);
  return { bytes, json: JSON.parse(bytes.subarray(20, 20 + length)), bin: bytes.subarray(28 + length) };
}

export function accessor(glb, index) {
  const a = glb.json.accessors[index], view = glb.json.bufferViews[a.bufferView];
  const channels = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const [size, method] = { 5121: [1, 'readUInt8'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] }[a.componentType];
  const divisor = a.normalized ? { 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType] || 1 : 1;
  return Array.from({ length: a.count * channels }, (_, i) => glb.bin[method](
    (view.byteOffset || 0) + (a.byteOffset || 0) + Math.floor(i / channels) * (view.byteStride || size * channels) + i % channels * size,
  ) / divisor);
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    min[i % 3] = Math.min(min[i % 3], positions[i]); max[i % 3] = Math.max(max[i % 3], positions[i]);
  }
  return { min, max };
}
export const center = p => p.box.min.map((v, k) => (v + p.box.max[k]) / 2);
export const dimensions = p => p.box.max.map((v, k) => v - p.box.min[k]);

export function pieces(glb) {
  for (const n of glb.json.nodes) {
    if (n.rotation || n.scale || n.matrix || n.translation?.some(v => v !== 0)) throw Error('Unexpected source node transform');
  }
  const out = [];
  for (const mesh of glb.json.meshes) for (const primitive of mesh.primitives) {
    const positions = accessor(glb, primitive.attributes.POSITION), normals = accessor(glb, primitive.attributes.NORMAL);
    const colors = primitive.attributes.COLOR_0 === undefined ? Array(positions.length / 3 * 4).fill(1) : accessor(glb, primitive.attributes.COLOR_0);
    const channels = colors.length / (positions.length / 3);
    const indices = primitive.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : accessor(glb, primitive.indices);
    const parents = Array.from({ length: indices.length / 3 }, (_, i) => i), owners = new Map();
    const root = i => { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; };
    for (let t = 0; t < parents.length; t++) for (const i of indices.slice(t * 3, t * 3 + 3)) {
      const key = [...positions.slice(i * 3, i * 3 + 3), ...colors.slice(i * channels, (i + 1) * channels)].map(v => v.toFixed(6)).join(',');
      if (owners.has(key)) parents[root(t)] = root(owners.get(key)); else owners.set(key, t);
    }
    const groups = new Map();
    for (let t = 0; t < parents.length; t++) {
      const r = root(t); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(...indices.slice(t * 3, t * 3 + 3));
    }
    for (const group of groups.values()) {
      const p = { material: primitive.material, sourceMaterial: primitive.material, sourceColor: colors.slice(group[0] * channels, (group[0] + 1) * channels), positions: [], normals: [], uvs: [], indices: [] };
      const vertices = new Map();
      for (const i of group) {
        const pos = positions.slice(i * 3, i * 3 + 3), normal = normals.slice(i * 3, i * 3 + 3), key = [...pos, ...normal].map(v => v.toFixed(6)).join(',');
        if (!vertices.has(key)) { vertices.set(key, p.positions.length / 3); p.positions.push(...pos); p.normals.push(...normal); p.uvs.push(0, 0); }
        p.indices.push(vertices.get(key));
      }
      p.box = bounds(p.positions); out.push(p);
    }
  }
  return out;
}

const rounded = a => a.map(v => +v.toFixed(5));
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const final = process.argv.includes('--final');
  let shared;
  for (const row of rows()) {
    const glb = readGlb(final ? `${REFINED}/ew3d-${row.short}.glb` : `${ORIGINALS}/${row.short}.glb`);
    const raw = glb.json.meshes.flatMap(m => m.primitives.map(p => accessor(glb, p.attributes.POSITION)));
    const envelope = bounds(raw.flat()), size = [envelope.max[0] - envelope.min[0], envelope.max[2] - envelope.min[2], envelope.max[1] - envelope.min[1]];
    const points = glb.json.meshes.reduce((sum, m) => sum + m.primitives.reduce((s, p) => s + glb.json.accessors[p.attributes.POSITION].count, 0), 0);
    console.log(JSON.stringify({ short: row.short, KB: +(glb.bytes.length / 1024).toFixed(2), points, textures: glb.json.textures?.length || 0, min: rounded(envelope.min), max: rounded(envelope.max), size: rounded(size), entrance: row.entrance }));
    if (!final) {
      console.log('materials', JSON.stringify(glb.json.materials));
      pieces(glb).forEach((p, index) => console.log(JSON.stringify({ index, mat: p.material, color: rounded(p.sourceColor), points: p.positions.length / 3, center: rounded(center(p)), size: rounded(dimensions(p)) })));
      continue;
    }
    if (points > 10000 || glb.bytes.length > 450 * 1024 || (glb.json.textures?.length || 0) > 6) throw Error(`${row.short}: budget exceeded`);
    if (size.some((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) > 1e-5)) throw Error(`${row.short}: catalog size mismatch`);
    if (Math.abs(envelope.min[1]) > 1e-6 || Math.abs(envelope.min[0] + envelope.max[0]) > 1e-6 || Math.abs(envelope.min[2] + envelope.max[2]) > 1e-6) throw Error(`${row.short}: floor/center mismatch`);
    const hashes = [], textureSizes = [];
    for (const image of glb.json.images || []) {
      const v = glb.json.bufferViews[image.bufferView], bytes = glb.bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength), meta = await sharp(bytes).metadata();
      if (meta.width > 512 || meta.height > 256) throw Error(`${row.short}: texture size exceeded`);
      hashes.push(createHash('sha256').update(bytes).digest('hex')); textureSizes.push(`${meta.width}x${meta.height}`);
    }
    if (shared && JSON.stringify(shared) !== JSON.stringify(hashes)) throw Error(`${row.short}: bundle textures differ`);
    shared = hashes;
    console.log(`${size.map(v => v.toFixed(3)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${envelope.min[1].toFixed(3)}; centered; textures ${textureSizes.join(', ')}`);
  }
  if (final) console.log('PASS: catalog dimensions, floor, centering, point/KB budgets, and shared texture images.');
}
