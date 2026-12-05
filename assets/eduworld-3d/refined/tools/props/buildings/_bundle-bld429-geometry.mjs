import { allParts, box, decal, transform } from '../../kit.mjs';

const EPS = 1e-7;
export function local(x, y, z, angle, fn) {
  const first = allParts().length;
  fn();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

export function atlas(material, rect, x, y, z, w, h, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, '+z'), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

export function face(material, vertices, normal, indices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]), b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = n.reduce((sum, v, k) => sum + v * normal[k], 0);
  if (!indices && dot < 0) vertices = [...vertices].reverse();
  const tris = indices || Array.from({ length: vertices.length - 2 }, (_, i) => [0, i + 1, i + 2]).flat();
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(v => [v[0] + v[2], v[1]]), indices: tris,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(p);
  return p;
}

export function relief(material, x, y, z, w, h, d) {
  const p = box(material, x, y, z, w, h, d);
  p.positions.splice(36, 12); p.normals.splice(36, 12); p.uvs.splice(24, 8);
  p.indices = p.indices.filter((_, i) => i < 18 || i >= 24).map(v => v >= 16 ? v - 4 : v);
  return p;
}

export function rect(b, extra = 0) {
  const angle = b.angle * Math.PI / 180, c = Math.cos(angle), s = Math.sin(angle);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => {
    const x = u * (b.w + extra) / 2, z = v * (b.d + extra) / 2;
    return [b.x + x * c + z * s, b.z - x * s + z * c];
  });
}

export function inside(point, polygon) {
  let result = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if ((a[1] > point[1]) !== (b[1] > point[1]) &&
      point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) result = !result;
  }
  return result;
}

const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
const sub = (a, b) => a.map((v, k) => v - b[k]);
const same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-5;

// Union the measured wing outlines before extrusion. No overlapping roof tops,
// double walls, internal facade windows or coplanar patches at the Y/cross joins.
export function outline(polygons) {
  const edges = [];
  for (const [owner, polygon] of polygons.entries()) for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length], r = sub(b, a), length = Math.hypot(...r);
    const cuts = [0, 1];
    for (const other of polygons) for (let j = 0; j < other.length; j++) {
      const c = other[j], d = other[(j + 1) % other.length], s = sub(d, c), den = cross(r, s);
      if (Math.abs(den) < EPS) continue;
      const t = cross(sub(c, a), s) / den, u = cross(sub(c, a), r) / den;
      if (t > EPS && t < 1 - EPS && u > -EPS && u < 1 + EPS) cuts.push(t);
    }
    cuts.sort((a, b) => a - b);
    for (let j = 0; j < cuts.length - 1; j++) {
      const t0 = cuts[j], t1 = cuts[j + 1]; if (t1 - t0 < EPS) continue;
      const mid = a.map((v, k) => v + r[k] * (t0 + t1) / 2);
      const outside = [mid[0] + r[1] / length * 1e-5, mid[1] - r[0] / length * 1e-5];
      if (polygons.some((p, index) => index !== owner && inside(outside, p))) continue;
      const start = a.map((v, k) => v + r[k] * t0), end = a.map((v, k) => v + r[k] * t1);
      if (!edges.some(e => same(e[0], start) && same(e[1], end))) edges.push([start, end]);
    }
  }
  const loop = [edges[0][0]], remaining = [...edges]; let at = loop[0];
  while (remaining.length) {
    const i = remaining.findIndex(e => same(e[0], at));
    if (i < 0) throw Error('Tower outline has a disconnected edge');
    const e = remaining.splice(i, 1)[0]; at = e[1];
    if (same(at, loop[0])) break;
    loop.push(at);
  }
  if (remaining.length) throw Error('Tower outline unexpectedly has multiple loops');
  return loop.filter((v, i) => Math.abs(cross(sub(v, loop[(i + loop.length - 1) % loop.length]),
    sub(loop[(i + 1) % loop.length], v))) > EPS);
}

function triangulate(polygon) {
  const ids = polygon.map((_, i) => i), triangles = [];
  while (ids.length > 3) {
    let found = false;
    for (let n = 0; n < ids.length; n++) {
      const a = ids[(n + ids.length - 1) % ids.length], b = ids[n], c = ids[(n + 1) % ids.length];
      const A = polygon[a], B = polygon[b], C = polygon[c];
      if (cross(sub(B, A), sub(C, B)) <= EPS) continue;
      if (ids.some(i => i !== a && i !== b && i !== c &&
        cross(sub(B, A), sub(polygon[i], A)) >= -EPS &&
        cross(sub(C, B), sub(polygon[i], B)) >= -EPS &&
        cross(sub(A, C), sub(polygon[i], C)) >= -EPS)) continue;
      triangles.push(a, b, c); ids.splice(n, 1); found = true; break;
    }
    if (!found) throw Error('Cannot triangulate tower footprint');
  }
  return triangles.concat(ids);
}

export function solid(material, polygon, bottom, top) {
  const triangles = triangulate(polygon);
  face(material, polygon.map(([x, z]) => [x, top, z]), [0, 1, 0],
    triangles.flatMap((_, i) => i % 3 ? [] : [triangles[i], triangles[i + 2], triangles[i + 1]]));
  face(material, polygon.map(([x, z]) => [x, bottom, z]), [0, -1, 0], triangles);
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length], dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
    face(material, [[a[0], bottom, a[1]], [b[0], bottom, b[1]], [b[0], top, b[1]], [a[0], top, a[1]]], [dz / length, 0, -dx / length]);
  }
}

export function leaf(material, x, y, z, rx, ry, rz) {
  const vertices = [[x, y + ry, z], [x, y - ry, z]], normals = [[0, 1, 0], [0, -1, 0]], indices = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    vertices.push([x + Math.cos(a) * rx, y, z + Math.sin(a) * rz]); normals.push([Math.cos(a), 0, Math.sin(a)]);
    indices.push(0, 2 + (i + 1) % 6, 2 + i, 1, 2 + i, 2 + (i + 1) % 6);
  }
  const p = face(material, vertices, [0, 1, 0], indices); p.normals = normals.flat();
}

export function exactBounds(row) {
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  // Catalog dimensions round the rotated originals to four decimal places.
  // Snap only those sub-millimetre extremities, leaving the entrance untouched.
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i++) {
      const k = i % 3;
      if (Math.abs(p.positions[i] - lo[k]) < .00008) p.positions[i] = lo[k];
      if (Math.abs(p.positions[i] - hi[k]) < .00008) p.positions[i] = hi[k];
    }
    p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  }
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...allParts().map(p => p.box.min[k])), max = Math.max(...allParts().map(p => p.box.max[k]));
    if (Math.abs(min - lo[k]) > 1e-7 || Math.abs(max - hi[k]) > 1e-7) throw Error(`Exact tower bounds ${k}: ${min} .. ${max}; expected ${lo[k]} .. ${hi[k]}`);
  }
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 15000) throw Error(`${row.short}: ${points} points exceeds 15000`);
}
