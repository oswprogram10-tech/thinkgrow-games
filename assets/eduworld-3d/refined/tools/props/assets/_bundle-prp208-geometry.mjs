import { allParts, roundedBox, decal } from '../../kit.mjs';

const keyOf = (a) => a.map((v) => v.toFixed(6)).join(',');
const unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((v) => v / n); };

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

// Keep the catalog mesh positions, including the long slim limbs, small shoes, and arm poses.
// Shared normals remove the source's triangle seams without increasing its silhouette.
export function sourcePart(component, material) {
  const { positions, normals, indices, corners, center, size } = component;
  if (corners === 8) {
    const axisAligned = normals.every((v) => Math.abs(v) < 1e-5 || Math.abs(Math.abs(v) - 1) < 1e-5);
    if (axisAligned) return roundedBox(material, ...center, size[0], size[1], size[2], Math.min(0.007, Math.min(...size) * 0.22), { seg: 1, res: 2, uv: 0.22 });
  }
  const grouped = new Map();
  for (let i = 0; i < positions.length; i += 3) {
    const p = positions.slice(i, i + 3), key = keyOf(p);
    if (!grouped.has(key)) grouped.set(key, { p, n: [0, 0, 0], index: grouped.size });
    const group = grouped.get(key);
    for (let k = 0; k < 3; k++) group.n[k] += normals[i + k];
  }
  const P = [], N = [], U = [];
  for (const { p, n } of grouped.values()) {
    P.push(...p); N.push(...unit(n));
    U.push(p[0] / 0.16, p[1] / 0.16);
  }
  const part = {
    material, positions: P, normals: N, uvs: U,
    indices: indices.map((i) => grouped.get(keyOf(positions.slice(i * 3, i * 3 + 3))).index),
    box: bounds(P), sourceComponent: component.id,
  };
  allParts().push(part); return part;
}

export function soft(material, x, y, z, w, h, d, radius = 0.003) {
  return roundedBox(material, x, y, z, w, h, d, Math.min(radius, w / 3, h / 3, d / 3), { seg: 1, res: 2, uv: 0.2 });
}

export function line(material, start, end, width, normal = [0, 0, 1]) {
  const direction = unit(end.map((v, k) => v - start[k]));
  const right = unit([
    direction[1] * normal[2] - direction[2] * normal[1],
    direction[2] * normal[0] - direction[0] * normal[2],
    direction[0] * normal[1] - direction[1] * normal[0],
  ]);
  const P = [];
  for (const [at, side] of [[start, -1], [end, -1], [end, 1], [start, 1]])
    P.push(...at.map((v, k) => v + side * right[k] * width / 2));
  const part = {
    material, positions: P, normals: [...normal, ...normal, ...normal, ...normal],
    uvs: [0, 0, 1, 0, 1, 1, 0, 1], indices: [0, 2, 1, 0, 3, 2], decal: true, box: bounds(P),
  };
  allParts().push(part); return part;
}

export function label(material, tile, x, y, z, w, h, facing = '+z') {
  const part = decal(material, x, y, z, w, h, facing);
  // Opaque printed badge/screen surfaces also count toward the strict catalog bounds.
  part.decal = false;
  const tx = tile % 4, ty = Math.floor(tile / 4), inset = 0.5 / 512;
  part.uvs = part.uvs.map((v, k) => ((k % 2 === 0 ? tx : ty) + v) / 4 + (v ? -inset : inset));
  return part;
}

// A low-cost rounded stud. It also supplies the little radio knobs and eyelets.
export function stud(material, x, y, z, r = 0.003, facing = '+z') {
  const n = facing === '-z' ? [0, 0, -1] : facing === '+x' ? [1, 0, 0] : [0, 0, 1];
  const P = [x + n[0] * 0.001, y, z + n[2] * 0.001], N = [...n], U = [0.5, 0.5], I = [];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, u = Math.cos(a) * r, v = Math.sin(a) * r;
    P.push(x + (facing === '+x' ? 0 : u), y + v, z + (facing === '+x' ? -u : 0));
    N.push(...unit([n[0] + (facing === '+x' ? 0 : u / r * 0.25), v / r * 0.25, n[2] + (facing === '+x' ? -u / r * 0.25 : 0)]));
    U.push(0.5 + u / r / 2, 0.5 - v / r / 2);
    const triangle = [0, i + 1, (i + 1) % 8 + 1];
    I.push(...(facing === '-z' ? triangle.reverse() : triangle));
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) };
  allParts().push(part); return part;
}

// Project tiny stitches onto the source triangles, rather than onto an approximate bounding box.
export function surfaceZ(component, x, y, back = false) {
  const hits = [], P = component.positions, I = component.indices;
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = I.slice(i, i + 3).map((n) => P.slice(n * 3, n * 3 + 3));
    const denominator = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(denominator) < 1e-10) continue;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / denominator;
    const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / denominator;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) hits.push(u * a[2] + v * b[2] + (1 - u - v) * c[2]);
  }
  return hits.length ? (back ? Math.min(...hits) : Math.max(...hits)) : null;
}

export function surfaceY(component, x, z) {
  const hits = [], P = component.positions, I = component.indices;
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = I.slice(i, i + 3).map((n) => P.slice(n * 3, n * 3 + 3));
    const denominator = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(denominator) < 1e-10) continue;
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / denominator;
    const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / denominator;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) hits.push(u * a[1] + v * b[1] + (1 - u - v) * c[1]);
  }
  return hits.length ? Math.max(...hits) : null;
}

export function surfaceSeam(material, component, start, end, width = 0.0015, steps = 7, back = false) {
  let previous;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, x = start[0] + (end[0] - start[0]) * t, y = start[1] + (end[1] - start[1]) * t;
    const z = surfaceZ(component, x, y, back);
    const current = z === null ? null : [x, y, z + (back ? -0.0006 : 0.0006)];
    if (current && previous) line(material, previous, current, width, back ? [0, 0, -1] : [0, 0, 1]);
    previous = current;
  }
}

export function fitCatalog(row) {
  const parts = allParts(), source = bounds(parts.flatMap((p) => p.positions));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (source.max[k] - source.min[k]));
  const center = source.min.map((v, k) => k === 1 ? v : (v + source.max[k]) / 2);
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - center[k]) * scale[k];
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    part.box = bounds(part.positions);
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds the 6000 point limit`);
}
