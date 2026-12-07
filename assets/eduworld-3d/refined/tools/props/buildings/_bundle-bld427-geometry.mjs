import { allParts, box, decal, transform } from '../../kit.mjs';

export function local(x, y, z, angle, fn) {
  const first = allParts().length;
  fn();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

export function atlas(material, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
  return p;
}

// Small, untextured fittings share eight corners, giving softly lit edges at a
// fraction of a bevel's cost. The source widths of frames/posts are unchanged.
export function bar(material, x, y, z, w, h, d) {
  const p = box(material, x, y, z, w, h, d), positions = [], normals = [], uvs = [], remap = [], unique = new Map();
  for (let i = 0; i < p.positions.length / 3; i++) {
    const at = p.positions.slice(i * 3, i * 3 + 3), key = at.join(',');
    if (!unique.has(key)) {
      unique.set(key, positions.length / 3); positions.push(...at); normals.push(0, 0, 0); uvs.push(...p.uvs.slice(i * 2, i * 2 + 2));
    }
    const to = unique.get(key); remap.push(to);
    for (let k = 0; k < 3; k++) normals[to * 3 + k] += p.normals[i * 3 + k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const length = Math.hypot(...normals.slice(i, i + 3));
    for (let k = 0; k < 3; k++) normals[i + k] /= length;
  }
  Object.assign(p, { positions, normals, uvs, indices: p.indices.map(i => remap[i]) });
  return p;
}

export function relief(material, x, y, z, w, h, d) {
  const p = box(material, x, y, z, w, h, d), start = 12;
  p.positions.splice(start * 3, 12); p.normals.splice(start * 3, 12); p.uvs.splice(start * 2, 8);
  const indices = [];
  for (let i = 0; i < p.indices.length; i += 3) {
    const tri = p.indices.slice(i, i + 3);
    if (!tri.some(v => v >= start && v < start + 4)) indices.push(...tri.map(v => v >= start + 4 ? v - 4 : v));
  }
  p.indices = indices;
  return p;
}

export function face(material, vertices, normal, soften = false) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]), b = vertices[2].map((v, k) => v - vertices[0][k]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (normal && n.reduce((sum, v, k) => sum + v * normal[k], 0) < 0) { vertices = [...vertices].reverse(); n = n.map(v => -v); }
  const length = Math.hypot(...n); n = n.map(v => v / length);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const min = [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))), max = [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k])));
  const center = [0, 1, 2].map(k => vertices.reduce((sum, v) => sum + v[k], 0) / vertices.length);
  const normals = vertices.flatMap(v => {
    if (!soften) return n;
    // A very small inward edge normal softens the render and keeps the AO ray
    // origin off the exact shared floor/roof edge. Otherwise the box ray test
    // counts an instantaneous, zero-length contact as a fully blocked ray.
    const tangent = center.map((c, k) => c - v[k]), dot = tangent.reduce((sum, v, k) => sum + v * n[k], 0);
    const edge = tangent.map((v, k) => v - dot * n[k]), length = Math.hypot(...edge) || 1;
    const out = n.map((v, k) => v + .015 * edge[k] / length), magnitude = Math.hypot(...out);
    return out.map(v => v / magnitude);
  });
  allParts().push({ material, positions: vertices.flat(), normals,
    uvs: vertices.flatMap(v => [v[0] + v[2], v[1]]), indices, box: { min, max } });
}

// Exposed surfaces of an actual union, not overlapping boxes. This retains all
// solid side/back walls and the staggered plan without coplanar plaster stripes.
export function union(material, blocks, bottom, top) {
  const xs = [...new Set(blocks.flatMap(b => [b.x - b.w / 2, b.x + b.w / 2]))].sort((a, b) => a - b);
  const zs = [...new Set(blocks.flatMap(b => [b.z - b.d / 2, b.z + b.d / 2]))].sort((a, b) => a - b);
  const heights = xs.slice(1).map((_, i) => zs.slice(1).map((_, j) => {
    const x = (xs[i] + xs[i + 1]) / 2, z = (zs[j] + zs[j + 1]) / 2;
    return Math.max(bottom, ...blocks.filter(b => x > b.x - b.w / 2 && x < b.x + b.w / 2 && z > b.z - b.d / 2 && z < b.z + b.d / 2).map(b => b.top ?? top));
  }));
  const height = (i, j) => heights[i]?.[j] ?? bottom;
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const y = height(i, j); if (y <= bottom + 1e-8) continue;
    const x0 = xs[i], x1 = xs[i + 1], z0 = zs[j], z1 = zs[j + 1];
    face(material, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, 1, 0]);
    face(material, [[x0, bottom, z0], [x1, bottom, z0], [x1, bottom, z1], [x0, bottom, z1]], [0, -1, 0]);
    for (const [di, dj, normal, edge] of [
      [-1, 0, [-1, 0, 0], [[x0, z0], [x0, z1]]], [1, 0, [1, 0, 0], [[x1, z0], [x1, z1]]],
      [0, -1, [0, 0, -1], [[x0, z0], [x1, z0]]], [0, 1, [0, 0, 1], [[x0, z1], [x1, z1]]],
    ]) {
      const low = height(i + di, j + dj); if (y <= low + 1e-8) continue;
      face(material, [[edge[0][0], low, edge[0][1]], [edge[1][0], low, edge[1][1]],
        [edge[1][0], y, edge[1][1]], [edge[0][0], y, edge[0][1]]], normal, true);
    }
  }
}

// The measured source roof is a solid wedge: 10 cm eaves, a smooth 65 cm
// rise, dark slate gable ends and a narrow separate hexagonal ridge cap.
export function gable(material, x0, x1, z, d, eave, ends = [true, true]) {
  const back = z - d / 2, front = z + d / 2, ridge = eave + .65, under = eave - .10;
  face(material, [[x0, eave, back], [x1, eave, back], [x1, ridge, z], [x0, ridge, z]], [0, 1, -1]);
  face(material, [[x0, ridge, z], [x1, ridge, z], [x1, eave, front], [x0, eave, front]], [0, 1, 1]);
  face(material, [[x0, under, back], [x1, under, back], [x1, under, front], [x0, under, front]], [0, -1, 0]);
  for (const s of [-1, 1]) {
    const zz = z + s * d / 2;
    face(material, [[x0, under, zz], [x1, under, zz], [x1, eave, zz], [x0, eave, zz]], [0, 0, s]);
    if (ends[(s + 1) / 2]) {
      const x = s < 0 ? x0 : x1;
      face(material, [[x, under, back], [x, eave, back], [x, ridge, z], [x, eave, front], [x, under, front]], [s, 0, 0]);
    }
  }
}

export function hip(material, x, z, w, d, y, rise) {
  const a = [x - w / 2, y, z - d / 2], b = [x + w / 2, y, z - d / 2];
  const c = [x + w / 2, y, z + d / 2], e = [x - w / 2, y, z + d / 2];
  const l = [x - w / 4, y + rise, z], r = [x + w / 4, y + rise, z];
  face(material, [a, b, r, l], [0, 1, -1]); face(material, [e, l, r, c], [0, 1, 1]);
  face(material, [a, l, e], [-1, 1, 0]); face(material, [b, c, r], [1, 1, 0]);
}

export function leaf(material, x, y, z, rx, ry, rz) {
  const vertices = [], normals = [], uvs = [], indices = [], seg = 6, rings = 3;
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2, b = j / rings * Math.PI;
    const n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
    vertices.push(x + rx * n[0], y + ry * n[1], z + rz * n[2]); normals.push(...n); uvs.push(i / seg, j / rings);
    if (i < seg && j < rings) { const k = j * (seg + 1) + i; indices.push(k, k + seg + 1, k + seg + 2, k, k + seg + 2, k + 1); }
  }
  allParts().push({ material, positions: vertices, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

export function exactBounds(row) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of allParts()) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]);
  }
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - lo[k]) > 1e-6 || Math.abs(max[k] - hi[k]) > 1e-6) {
    throw Error(`${row.short}: exact bound ${k}: ${min[k]} .. ${max[k]}, expected ${lo[k]} .. ${hi[k]}`);
  }
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`${row.short}: ${points} points, above the 10000-point budget`);
}
