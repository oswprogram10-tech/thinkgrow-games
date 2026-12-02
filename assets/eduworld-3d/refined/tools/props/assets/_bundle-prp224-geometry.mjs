import { allParts, roundedBox, decal } from '../../kit.mjs';
import { bounds } from './_bundle-prp224-source.mjs';

export const dot = (a, b) => a.reduce((sum, v, k) => sum + v * b[k], 0);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = a => { const length = Math.hypot(...a) || 1; return a.map(v => v / length); };
export const add = (a, b) => a.map((v, k) => v + b[k]);
export const mul = (a, s) => a.map(v => v * s);

function register(material, positions, normals, uvs, indices, extra = {}) {
  const part = { material, positions, normals, uvs, indices, box: bounds(positions), ...extra };
  allParts().push(part);
  return part;
}

// Weld the source's triangle soup, then smooth compatible normals. Sharp crate/box corners retain creases.
// Every source vertex remains in its original position, so heads, hands, limbs and hair keep their measurements.
export function measuredMesh(c, material, { uv = 0.2, spherical = false, crease = 75, projection = '+z' } = {}) {
  const groups = new Map(), positions = [], sums = [], indices = [];
  const limit = Math.cos(crease * Math.PI / 180);
  for (const old of c.indices) {
    const p = c.positions.slice(old * 3, old * 3 + 3), normal = c.normals.slice(old * 3, old * 3 + 3);
    const key = p.map(v => v.toFixed(7)).join(',');
    const candidates = groups.get(key) || [];
    let hit = candidates.find(i => dot(unit(sums[i]), normal) > limit);
    if (hit === undefined) {
      hit = positions.length / 3;
      positions.push(...p); sums.push([0, 0, 0]); candidates.push(hit); groups.set(key, candidates);
    }
    sums[hit] = add(sums[hit], normal);
    indices.push(hit);
  }
  const normals = sums.flatMap(unit), uvs = [];
  for (let i = 0; i < positions.length; i += 3) {
    const p = positions.slice(i, i + 3);
    if (spherical) {
      const q = p.map((v, k) => (v - c.center[k]) / (c.size[k] / 2));
      uvs.push(0.5 + Math.atan2(q[2], q[0]) / (2 * Math.PI), 0.5 - Math.asin(Math.max(-1, Math.min(1, q[1]))) / Math.PI);
    } else uvs.push(p[0] / uv, p[projection === 'up' ? 2 : 1] / uv);
  }
  return register(material, positions, normals, uvs, indices, { sourceIndex: c.index });
}

export function boxFrame(c) {
  const directions = [];
  for (let i = 0; i < c.normals.length; i += 3) {
    const n = unit(c.normals.slice(i, i + 3));
    if (!directions.some(v => Math.abs(dot(n, v)) > 0.999)) directions.push(n);
  }
  let x = [...directions].sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]))[0];
  if (x[0] < 0) x = mul(x, -1);
  let y = directions.filter(n => Math.abs(dot(n, x)) < 0.01).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0];
  if (!y) throw Error('Expected measured rectangular part ' + c.index);
  if (y[1] < 0) y = mul(y, -1);
  let z = unit(cross(x, y));
  if (z[2] < 0) { x = mul(x, -1); z = unit(cross(x, y)); }
  const axes = [x, y, z], size = axes.map(axis => {
    const values = [];
    for (let i = 0; i < c.positions.length; i += 3) values.push(dot(c.positions.slice(i, i + 3), axis));
    return Math.max(...values) - Math.min(...values);
  });
  const at = (a, b, d) => c.center.map((v, k) => v + x[k] * a + y[k] * b + z[k] * d);
  return { axes, size, at };
}

export function measuredRoundedBox(c, material, radius = 0.006) {
  const frame = boxFrame(c), r = Math.min(radius, Math.min(...frame.size) * 0.38);
  const part = roundedBox(material, 0, 0, 0, ...frame.size, r, { seg: 1, res: 2, uv: 0.2 });
  for (let i = 0; i < part.positions.length; i += 3) {
    const p = part.positions.slice(i, i + 3), n = part.normals.slice(i, i + 3);
    part.positions.splice(i, 3, ...frame.at(...p));
    part.normals.splice(i, 3, ...[0, 1, 2].map(k => dot(frame.axes.map(axis => axis[k]), n)));
  }
  // Rounding an angled brush can slightly reduce its AABB; restore the original part's exact centre and bounds.
  const got = bounds(part.positions), scale = c.size.map((v, k) => v / got.size[k]);
  for (let i = 0; i < part.positions.length; i += 3) {
    for (let k = 0; k < 3; k++) part.positions[i + k] = c.center[k] + (part.positions[i + k] - got.center[k]) * scale[k];
    const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
    part.normals.splice(i, 3, ...n);
  }
  part.box = bounds(part.positions); part.sourceIndex = c.index;
  return part;
}

export function quad(material, points, normal = [0, 0, 1], uv = [0, 1, 1, 1, 1, 0, 0, 0]) {
  return register(material, points.flat(), Array(4).fill(normal).flat(), uv, [0, 1, 2, 0, 2, 3], { decal: true });
}

export function line(material, a, b, width = 0.002, normal = [0, 0, 1]) {
  const direction = unit(b.map((v, k) => v - a[k])), side = mul(unit(cross(direction, normal)), width / 2);
  return quad(material, [add(a, mul(side, -1)), add(b, mul(side, -1)), add(b, side), add(a, side)], normal);
}

export function path(material, points, width = 0.002, normal = [0, 0, 1]) {
  for (let i = 1; i < points.length; i++) line(material, points[i - 1], points[i], width, normal);
}

export function disk(material, center, rx, ry = rx, normal = [0, 0, 1], segments = 10) {
  const axisX = unit(Math.abs(normal[1]) > 0.9 ? [1, 0, 0] : cross([0, 1, 0], normal));
  const axisY = unit(cross(normal, axisX));
  const positions = [...center], normals = [...normal], uvs = [0.5, 0.5], indices = [];
  for (let i = 0; i <= segments; i++) {
    const angle = i * Math.PI * 2 / segments, x = Math.cos(angle), y = Math.sin(angle);
    positions.push(...center.map((v, k) => v + axisX[k] * x * rx + axisY[k] * y * ry));
    normals.push(...normal); uvs.push(x / 2 + 0.5, 0.5 - y / 2);
    if (i) indices.push(0, i, i + 1);
  }
  return register(material, positions, normals, uvs, indices, { decal: true });
}

// Find an original surface in either XY (+/-z) or XZ (+y), for flush seams and paint marks.
export function surface(c, a, b, facing = '+z') {
  const axes = facing === 'up' ? [0, 2, 1] : [0, 1, 2], hits = [];
  for (let t = 0; t < c.indices.length; t += 3) {
    const tri = c.indices.slice(t, t + 3).map(i => c.positions.slice(i * 3, i * 3 + 3));
    const [v0, v1, v2] = tri.map(v => [v[axes[0]], v[axes[1]]]);
    const denominator = (v1[1] - v2[1]) * (v0[0] - v2[0]) + (v2[0] - v1[0]) * (v0[1] - v2[1]);
    if (Math.abs(denominator) < 1e-10) continue;
    const u = ((v1[1] - v2[1]) * (a - v2[0]) + (v2[0] - v1[0]) * (b - v2[1])) / denominator;
    const v = ((v2[1] - v0[1]) * (a - v2[0]) + (v0[0] - v2[0]) * (b - v2[1])) / denominator;
    if (u >= -0.00001 && v >= -0.00001 && u + v <= 1.00001) hits.push(tri[0][axes[2]] * u + tri[1][axes[2]] * v + tri[2][axes[2]] * (1 - u - v));
  }
  if (!hits.length) return null;
  const side = facing === '-z' ? -1 : 1, height = (side > 0 ? Math.max(...hits) : Math.min(...hits)) + side * 0.001;
  const p = []; p[axes[0]] = a; p[axes[1]] = b; p[axes[2]] = height;
  return p;
}

export function surfacePath(c, material, xy, width = 0.002, facing = '+z') {
  const points = xy.map(([x, y]) => surface(c, x, y, facing));
  const normal = facing === 'up' ? [0, 1, 0] : facing === '-z' ? [0, 0, -1] : [0, 0, 1];
  for (let i = 1; i < points.length; i++) if (points[i - 1] && points[i]) path(material, [points[i - 1], points[i]], width, normal);
}

export function atlasDecal(material, cell, center, w, h, facing = '+z') {
  const part = decal(material, ...center, w, h, facing);
  const columns = 4, rows = 2, x = cell % columns, y = Math.floor(cell / columns);
  part.uvs = part.uvs.map((v, i) => i % 2 ? (y + 0.04 + v * 0.92) / rows : (x + 0.025 + v * 0.95) / columns);
  return part;
}

export function exactCatalog(row, source) {
  const all = allParts(), solid = bounds(all.filter(p => !p.decal).flatMap(p => p.positions));
  // Flush marks at an extremity must not make a nominally larger, unprintable decal-only bounding box.
  for (const part of all.filter(p => p.decal)) for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    part.positions[i + k] = Math.max(solid.min[k], Math.min(solid.max[k], part.positions[i + k]));
  }
  const raw = bounds(all.flatMap(p => p.positions));
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / raw.size[k]);
  // A detail must never force a material change to the original body's proportions.
  if (scale.some(v => Math.abs(1 - v) > 0.025)) throw Error('Detail exceeds original silhouette: ' + JSON.stringify(scale));
  for (const part of all) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - raw.center[k]) * scale[k] + (k === 1 ? row.h / 2 : 0);
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      part.normals.splice(i, 3, ...n);
    }
    part.box = bounds(part.positions);
    if (part.sourceIndex !== undefined) {
      const c = source.components[part.sourceIndex];
      const referenceCenter = c.center.map((v, k) => (v - source.center[k]) * target[k] / source.size[k] + (k === 1 ? row.h / 2 : 0));
      const referenceSize = c.size.map((v, k) => v * target[k] / source.size[k]);
      if (part.box.size.some((v, k) => Math.abs(v / referenceSize[k] - 1) > 0.03) || part.box.center.some((v, k) => Math.abs(v - referenceCenter[k]) > 0.03 * source.size[k])) throw Error('Changed source body-part bounds: ' + part.sourceIndex);
    }
  }
  return bounds(all.flatMap(p => p.positions));
}
