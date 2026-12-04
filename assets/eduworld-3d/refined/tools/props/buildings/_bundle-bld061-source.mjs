// Preserve the supplied landmark parts, weld duplicate triangle vertices, and audit exports.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { allParts } from '../../kit.mjs';

export const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const SHORTS = [5, 6, 7, 8].map((n) => `landmark-sky-0${n}-v1`);
const REFINED = fileURLToPath(new URL('../../../', import.meta.url));

export function readGlb(file) {
  const data = readFileSync(file), length = data.readUInt32LE(12);
  return { data, json: JSON.parse(data.subarray(20, 20 + length)), bin: data.subarray(28 + length) };
}

export function accessor(glb, index) {
  const a = glb.json.accessors[index], view = glb.json.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const [bytes, method] = { 5121: [1, 'readUInt8'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] }[a.componentType];
  const out = [], start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || bytes * width;
  for (let i = 0; i < a.count; i++) for (let k = 0; k < width; k++) {
    let v = glb.bin[method](start + i * stride + k * bytes);
    if (a.normalized) v /= { 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType];
    out.push(v);
  }
  return out;
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

export function original(short) {
  const glb = readGlb(`${ROOT}/refine/orig-bld/${short}.glb`), groups = [];
  // These four sources each have one identity node: assert it rather than silently dropping transforms.
  if (glb.json.nodes.some((n) => n.matrix || n.rotation || n.scale || n.translation?.some((v) => v !== 0))) throw Error('Unexpected original transform');
  for (const primitive of glb.json.meshes[0].primitives) {
    const positions = accessor(glb, primitive.attributes.POSITION), normals = accessor(glb, primitive.attributes.NORMAL);
    const colors = accessor(glb, primitive.attributes.COLOR_0), channels = colors.length / (positions.length / 3);
    const indices = accessor(glb, primitive.indices), parents = [], owners = new Map(), triangles = [];
    const root = (i) => parents[i] === i ? i : parents[i] = root(parents[i]);
    for (let i = 0; i < indices.length; i += 3) {
      const tri = indices.slice(i, i + 3), id = triangles.length;
      parents.push(id); triangles.push(tri);
      for (const v of tri) {
        const key = [...positions.slice(v * 3, v * 3 + 3), ...colors.slice(v * channels, (v + 1) * channels)].map((x) => x.toFixed(5)).join(',');
        if (owners.has(key)) parents[root(id)] = root(owners.get(key)); else owners.set(key, id);
      }
    }
    const connected = new Map();
    triangles.forEach((tri, i) => { const r = root(i); if (!connected.has(r)) connected.set(r, []); connected.get(r).push(...tri); });
    for (const ids of connected.values()) {
      const P = [], N = [], I = [], vertices = new Map();
      for (const id of ids) {
        const p = positions.slice(id * 3, id * 3 + 3), n = normals.slice(id * 3, id * 3 + 3);
        const key = [...p, ...n].map((v) => v.toFixed(6)).join(',');
        if (!vertices.has(key)) { vertices.set(key, P.length / 3); P.push(...p); N.push(...n); }
        I.push(vertices.get(key));
      }
      const b = bounds(P);
      groups.push({ positions: P, normals: N, indices: I, color: colors.slice(ids[0] * channels, ids[0] * channels + 4), sourceMaterial: glb.json.materials[primitive.material], ...b });
    }
  }
  return groups;
}

export function part(material, positions, normals, indices, uvs = null) {
  const p = { material, positions, normals, indices, uvs: uvs || Array(positions.length / 3 * 2).fill(0), box: bounds(positions) };
  allParts().push(p); return p;
}

// A closed diamond-section rail follows exactly the original star contour. Adjacent spans
// share their corner vertices, avoiding the source's sixteen overlapping capped cylinders.
export function starRail(material, contour, y, radius = 0.036) {
  const P = [], N = [], I = [], count = contour.length;
  const center = [contour.reduce((s, p) => s + p[0], 0) / count, contour.reduce((s, p) => s + p[1], 0) / count];
  for (let face = 0; face < 4; face++) {
    for (let i = 0; i <= count; i++) {
      const [x, z] = contour[i % count], before = contour[(i + count - 1) % count], after = contour[(i + 1) % count];
      let nx = after[1] - before[1], nz = before[0] - after[0], len = Math.hypot(nx, nz);
      nx /= len; nz /= len;
      if (nx * (x - center[0]) + nz * (z - center[1]) < 0) { nx = -nx; nz = -nz; }
      for (const cross of [face, (face + 1) % 4]) {
        const angle = cross * Math.PI / 2, out = Math.cos(angle), up = Math.sin(angle);
        P.push(x + nx * out * radius, y + up * radius, z + nz * out * radius);
        const mid = (face + 0.5) * Math.PI / 2;
        N.push(nx * Math.cos(mid), Math.sin(mid), nz * Math.cos(mid));
      }
    }
    const start = face * (count + 1) * 2;
    for (let i = 0; i < count; i++) {
      const a = start + i * 2;
      I.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
  }
  // Correct winding from geometry, so convex and concave sections both face outward.
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = I.slice(i, i + 3).map((v) => v * 3);
    const u = [0, 1, 2].map((k) => P[b + k] - P[a + k]), v = [0, 1, 2].map((k) => P[c + k] - P[a + k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n.reduce((s, value, k) => s + value * N[a + k], 0) < 0) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
  }
  return part(material, P, N, I);
}

// Correct only the original export's rounding (e.g. 7.31804 vs catalog 7.318).
export function exactEnvelope(row) {
  const b = bounds(allParts().filter((p) => !p.decal).flatMap((p) => p.positions));
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (b.max[k] - b.min[k]));
  if (scale.some((v) => Math.abs(v - 1) > 0.002)) throw Error('A detail changed the landmark envelope');
  const center = [(b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2];
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
    p.box = bounds(p.positions);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const rows = readFileSync(`${ROOT}/oc/runs/bld061/list.tsv`, 'utf8').trim().split('\n').map((line) => {
    const [id, short, path, name, w, d, h, entrance] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
  });
  let shared;
  for (const row of rows) {
    const glb = readGlb(`${REFINED}/ew3d-${row.short}.glb`);
    const points = glb.json.meshes.flatMap((m) => m.primitives).reduce((s, p) => s + glb.json.accessors[p.attributes.POSITION].count, 0);
    const positions = glb.json.meshes.flatMap((m) => m.primitives).flatMap((p) => accessor(glb, p.attributes.POSITION)), b = bounds(positions);
    const sizes = [b.max[0] - b.min[0], b.max[2] - b.min[2], b.max[1] - b.min[1]];
    if (points > 15000 || glb.data.length > 700 * 1024 || (glb.json.textures?.length || 0) > 6) throw Error(`${row.short}: over budget`);
    if (sizes.some((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) > 1e-5)) throw Error(`${row.short}: wrong size`);
    if (Math.abs(b.min[1]) > 1e-6 || Math.abs(b.min[0] + b.max[0]) > 1e-6 || Math.abs(b.min[2] + b.max[2]) > 1e-6) throw Error(`${row.short}: wrong center or floor`);
    const hashes = [], textureSizes = [];
    for (const image of glb.json.images || []) {
      const view = glb.json.bufferViews[image.bufferView], bytes = glb.bin.subarray(view.byteOffset, view.byteOffset + view.byteLength), meta = await sharp(bytes).metadata();
      if (meta.width > (hashes.length === 0 ? 512 : 256) || meta.height > 256) throw Error('Oversized texture');
      hashes.push(createHash('sha256').update(bytes).digest('hex')); textureSizes.push(`${meta.width}x${meta.height}`);
    }
    if (shared && JSON.stringify(shared) !== JSON.stringify(hashes)) throw Error('Bundle textures differ');
    shared = hashes;
    const manifest = JSON.parse(readFileSync(`${REFINED}/manifest/building-${row.short}.json`, 'utf8'));
    if (manifest[row.id]?.file !== `ew3d-${row.short}.glb` || manifest[row.id]?.path !== row.path) throw Error('Wrong manifest');
    console.log(`${row.name}: ${(glb.data.length / 1024).toFixed(2)} KB; ${points} points; ${textureSizes.length} textures (${textureSizes.join(', ')}).`);
    console.log(`${sizes.map((v) => v.toFixed(3)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${b.min[1].toFixed(3)}; centered.`);
  }
  console.log('PASS: all four exact centered envelopes, y=0, budgets, manifests, and byte-identical shared textures.');
}
