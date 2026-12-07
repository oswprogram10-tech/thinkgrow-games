import { readFile } from 'node:fs/promises';
import { allParts, cylinder } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
export const keyOf = c => c.map(v => v.toFixed(5)).join(',');

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

export function mesh(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part); return part;
}

// The originals use one mesh, white PBR factors, and the actual colours in COLOR_0.
// Recover separate connected parts before refining anything, so each variant supplies
// its own colours, centres, widths, and animal proportions.
export async function readOriginal(short) {
  const buffer = await readFile(`${ORIGINALS}/${short}.glb`), length = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + length)), binary = buffer.subarray(length + 28);
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const at = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * bytes) + k * bytes;
      const v = a.componentType === 5126 ? binary.readFloatLE(at) : a.componentType === 5125 ? binary.readUInt32LE(at) : a.componentType === 5123 ? binary.readUInt16LE(at) : binary.readUInt8(at);
      return a.normalized ? v / (2 ** (bytes * 8) - 1) : v;
    }));
  }
  const groups = [];
  for (const primitive of json.meshes[0].primitives) {
    const P = accessor(primitive.attributes.POSITION), N = accessor(primitive.attributes.NORMAL), C = accessor(primitive.attributes.COLOR_0);
    const I = primitive.indices === undefined ? P.map((_, i) => i) : accessor(primitive.indices).flat();
    const parents = P.map((_, i) => i), seen = new Map();
    const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
    const join = (a, b) => { parents[root(a)] = root(b); };
    for (let i = 0; i < P.length; i++) {
      const key = keyOf(P[i]);
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
    }
    for (let i = 0; i < I.length; i += 3) { join(I[i], I[i + 1]); join(I[i], I[i + 2]); }
    const components = new Map();
    for (let i = 0; i < P.length; i++) { const r = root(i); if (!components.has(r)) components.set(r, []); components.get(r).push(i); }
    groups[primitive.material] = [...components.values()].map(vertices => {
      const remap = new Map(vertices.map((v, i) => [v, i]));
      return {
        positions: vertices.flatMap(i => P[i]), normals: vertices.flatMap(i => N[i]), colors: vertices.map(i => C[i]),
        indices: I.filter(i => remap.has(i)).map(i => remap.get(i)),
        box: bounds(vertices.flatMap(i => P[i])), originalMaterial: json.materials[primitive.material],
      };
    });
  }
  const complete = bounds(groups.flat().flatMap(g => g.positions));
  return { groups, box: complete };
}

// Weld identical position/normal/UV tuples: imported triangle soup need not spend
// the point budget on six copies of every corner.
export function copyPart(source, materialFor, { include = () => true, uv = p => [p[0], p[2]], smooth = false } = {}) {
  const byMaterial = new Map();
  const smoothNormals = new Map();
  if (smooth) for (let i = 0; i < source.positions.length; i += 3) {
    const key = keyOf(source.positions.slice(i, i + 3)), sum = smoothNormals.get(key) || [0, 0, 0];
    for (let k = 0; k < 3; k++) sum[k] += source.normals[i + k];
    smoothNormals.set(key, sum);
  }
  if (smooth) for (const [key, n] of smoothNormals) smoothNormals.set(key, unit(n));
  for (let i = 0; i < source.indices.length; i += 3) {
    const tri = source.indices.slice(i, i + 3), color = source.colors[tri[0]];
    if (!include(color)) continue;
    const material = materialFor(color, source.originalMaterial);
    if (!byMaterial.has(material)) byMaterial.set(material, { P: [], N: [], U: [], I: [], seen: new Map() });
    const out = byMaterial.get(material);
    for (const v of tri) {
      const p = source.positions.slice(v * 3, v * 3 + 3), n = smooth ? smoothNormals.get(keyOf(p)) : source.normals.slice(v * 3, v * 3 + 3), u = uv(p);
      const key = [...p, ...n, ...u].map(x => x.toFixed(6)).join(',');
      if (!out.seen.has(key)) { out.seen.set(key, out.P.length / 3); out.P.push(...p); out.N.push(...n); out.U.push(...u); }
      out.I.push(out.seen.get(key));
    }
  }
  return [...byMaterial].map(([material, p]) => mesh(material, p.P, p.N, p.U, p.I));
}

export function ellipsoid(material, box, { seg = 16, rings = 8, uv } = {}) {
  const { center: c, size } = box, r = size.map(v => v / 2), P = [], N = [], U = [], I = [];
  P.push(c[0], c[1] + r[1], c[2]); N.push(0, 1, 0); U.push(...(uv ? uv(P.slice(0, 3), .5, 0) : [.5, 0]));
  for (let j = 1; j < rings; j++) for (let i = 0; i <= seg; i++) {
    const a = Math.PI * j / rings, b = Math.PI * 2 * i / seg;
    const v = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)], p = v.map((x, k) => c[k] + x * r[k]);
    P.push(...p); N.push(...unit(v.map((x, k) => x / Math.max(0.0001, r[k]))));
    U.push(...(uv ? uv(p, i / seg, j / rings) : [i / seg, j / rings]));
  }
  const bottom = P.length / 3;
  P.push(c[0], c[1] - r[1], c[2]); N.push(0, -1, 0); U.push(...(uv ? uv(P.slice(-3), .5, 1) : [.5, 1]));
  for (let i = 0; i < seg; i++) { I.push(0, i + 2, i + 1); const k = 1 + (rings - 2) * (seg + 1) + i; I.push(k, k + 1, bottom); }
  for (let j = 0; j < rings - 2; j++) for (let i = 0; i < seg; i++) {
    const k = 1 + j * (seg + 1) + i; I.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1);
  }
  return mesh(material, P, N, U, I);
}

export const oval = (material, x, y, z, w, h, d, options) => ellipsoid(material, { center: [x, y, z], size: [w, h, d] }, options);

export function rod(material, a, b, radius, seg = 7) {
  const vector = b.map((v, k) => v - a[k]), len = Math.hypot(...vector), d = unit(vector);
  const u = unit(cross(Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], d)), v = cross(u, d);
  const part = cylinder(material, 0, 0, 0, radius, len, { seg, res: 2 });
  for (let i = 0; i < part.positions.length; i += 3) {
    const p = part.positions.slice(i, i + 3), n = part.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      part.positions[i + k] = (a[k] + b[k]) / 2 + u[k] * p[0] + d[k] * p[1] + v[k] * p[2];
      part.normals[i + k] = u[k] * n[0] + d[k] * n[1] + v[k] * n[2];
    }
  }
  part.box = bounds(part.positions); return part;
}

export function curve(material, points, radius = 0.0013) {
  // One continuous tube uses far fewer points than a chain of capped cylinders.
  const P = [], N = [], U = [], I = [], seg = 5;
  for (let i = 0; i < points.length; i++) {
    const prev = points[Math.max(0, i - 1)], next = points[Math.min(points.length - 1, i + 1)], d = unit(next.map((v, k) => v - prev[k]));
    const u = unit(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), v = cross(d, u);
    for (let j = 0; j <= seg; j++) {
      const a = j / seg * Math.PI * 2, n = u.map((x, k) => x * Math.cos(a) + v[k] * Math.sin(a));
      P.push(...points[i].map((x, k) => x + n[k] * radius)); N.push(...n); U.push(j / seg, i / points.length);
      if (i && j < seg) { const k = i * (seg + 1) + j; I.push(k, k - seg, k + 1, k, k - seg - 1, k - seg); }
    }
  }
  return mesh(material, P, N, U, I);
}

export function treeTier(material, box) {
  const { center: c, size: s, min, max } = box, radius = s[0] / 2, seg = 16;
  const profile = [[radius * 0.78, min[1]], [radius, min[1] + 0.004], [radius * 0.99, min[1] + 0.007], [radius * 0.075, max[1] - 0.006], [0, max[1]]];
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < profile.length; j++) for (let i = 0; i <= seg; i++) {
    const [r, y] = profile[j], a = i / seg * Math.PI * 2, prev = profile[Math.max(0, j - 1)], next = profile[Math.min(profile.length - 1, j + 1)];
    const n = unit([Math.cos(a) * (next[1] - prev[1]), prev[0] - next[0], Math.sin(a) * (next[1] - prev[1])]);
    const scallop = j < 3 ? 1 - .045 * (1 - Math.cos(a * 8)) : 1;
    P.push(c[0] + r * scallop * Math.cos(a), y, c[2] + r * scallop * Math.sin(a)); N.push(...n); U.push(i / seg, (1 - (y - min[1]) / s[1]) * 0.5);
    if (j && i < seg) { const k = j * (seg + 1) + i; I.push(k, k + 1, k - seg, k, k - seg, k - seg - 1); }
  }
  return mesh(material, P, N, U, I);
}

export function surfaceAt(source, aValue, bValue, axis = 1) {
  const [pa, pb] = axis === 1 ? [0, 2] : [0, 1];
  let top = -Infinity;
  for (let i = 0; i < source.indices.length; i += 3) {
    const [a, b, c] = source.indices.slice(i, i + 3).map(v => source.positions.slice(v * 3, v * 3 + 3));
    const den = (b[pb] - c[pb]) * (a[pa] - c[pa]) + (c[pa] - b[pa]) * (a[pb] - c[pb]);
    if (Math.abs(den) < 1e-10) continue;
    const u = ((b[pb] - c[pb]) * (aValue - c[pa]) + (c[pa] - b[pa]) * (bValue - c[pb])) / den;
    const v = ((c[pb] - a[pb]) * (aValue - c[pa]) + (a[pa] - c[pa]) * (bValue - c[pb])) / den, w = 1 - u - v;
    if (Math.min(u, v, w) >= -1e-5) top = Math.max(top, u * a[axis] + v * b[axis] + w * c[axis]);
  }
  return Number.isFinite(top) ? top : source.box.center[axis];
}

export const surfaceY = (source, x, z) => surfaceAt(source, x, z, 1);

export function fitToCatalog(original, row) {
  const scale = [row.w / original.box.size[0], row.h / original.box.size[1], row.d / original.box.size[2]];
  for (const part of allParts()) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - (k === 1 ? original.box.min[k] : original.box.center[k])) * scale[k];
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k])); part.normals.splice(i, 3, ...n);
    }
    part.box = bounds(part.positions);
  }
}
