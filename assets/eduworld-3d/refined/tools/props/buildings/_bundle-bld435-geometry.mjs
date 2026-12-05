import { allParts, box, decal, transform } from '../../kit.mjs';

const EPS = 1e-8;
const sub = (a, b) => a.map((v, k) => v - b[k]);
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
const area = p => p.reduce((a, v, i) => a + cross(v, p[(i + 1) % p.length]), 0) / 2;

export function local(x, y, z, angle, fn) {
  const first = allParts().length;
  fn();
  for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, y, z] });
}

export function face(material, vertices, normal, indices) {
  const a = sub(vertices[1], vertices[0]), b = sub(vertices[2], vertices[0]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (!indices && n.reduce((sum, v, k) => sum + v * normal[k], 0) < 0) vertices = [...vertices].reverse();
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(v => [v[0] + v[2], v[1]]),
    indices: indices || Array.from({ length: vertices.length - 2 }, (_, i) => [0, i + 1, i + 2]).flat(),
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(part);
  return part;
}

export function atlas(material, rect, x, y, z, w, h, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, '+z'), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

// The hidden back of a wall fitting contributes neither geometry nor a second
// surface behind its opaque glazing. The original 75 mm frame depth remains.
export function relief(material, x, y, z, w, h, d) {
  const p = box(material, x, y, z, w, h, d), keep = new Map();
  const positions = [], normals = [], uvs = [];
  for (let i = 0; i < p.positions.length / 3; i++) if (p.normals[i * 3 + 2] > -.5) {
    keep.set(i, positions.length / 3);
    positions.push(...p.positions.slice(i * 3, i * 3 + 3));
    normals.push(...p.normals.slice(i * 3, i * 3 + 3));
    uvs.push(...p.uvs.slice(i * 2, i * 2 + 2));
  }
  p.indices = p.indices.filter(i => keep.has(i)).map(i => keep.get(i));
  Object.assign(p, { positions, normals, uvs });
  return p;
}

// Eight shared corners give tiny solid mullions their full original thickness
// and a softly rounded highlight without paying for six independent faces.
export function smallBox(material, x, y, z, w, h, d) {
  const vertices = [], normals = [], indices = [];
  for (const sz of [-1, 1]) for (const sy of [-1, 1]) for (const sx of [-1, 1]) {
    vertices.push([x + sx * w / 2, y + sy * h / 2, z + sz * d / 2]);
    normals.push([sx / Math.sqrt(3), sy / Math.sqrt(3), sz / Math.sqrt(3)]);
  }
  for (const q of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]]) {
    indices.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  const p = face(material, vertices, [0, 1, 0], indices);
  p.normals = normals.flat();
  return p;
}

export function leaf(material, x, y, z, rx, ry, rz) {
  const vertices = [[x, y + ry, z], [x, y - ry, z]], normals = [[0, 1, 0], [0, -1, 0]], indices = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    vertices.push([x + Math.cos(a) * rx, y, z + Math.sin(a) * rz]);
    normals.push([Math.cos(a), 0, Math.sin(a)]);
    indices.push(0, 2 + (i + 1) % 6, 2 + i, 1, 2 + i, 2 + (i + 1) % 6);
  }
  const p = face(material, vertices, [0, 1, 0], indices);
  p.normals = normals.flat();
}

export function point(b, x, z) {
  const a = b.angle * Math.PI / 180;
  return [b.x + x * Math.cos(a) + z * Math.sin(a), b.z - x * Math.sin(a) + z * Math.cos(a)];
}

export function rect(b, extra = 0) {
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => point(b, x * (b.w + extra) / 2, z * (b.d + extra) / 2));
}

export function inside(p, polygon) {
  return polygon.every((a, i) => cross(sub(polygon[(i + 1) % polygon.length], a), sub(p, a)) >= -EPS);
}

// Subtract a convex plan from another convex cell. The remaining cells do not
// overlap, so the flat roofs and crossing parapets never have coplanar doubles.
function subtract(subject, clip) {
  let remaining = subject;
  const outside = [];
  for (let i = 0; i < clip.length && remaining.length >= 3; i++) {
    const a = clip[i], edge = sub(clip[(i + 1) % clip.length], a), inner = [], outer = [];
    for (let j = 0; j < remaining.length; j++) {
      const p = remaining[j], q = remaining[(j + 1) % remaining.length];
      const d = cross(edge, sub(p, a)), e = cross(edge, sub(q, a));
      if (d >= -EPS) inner.push(p);
      if (d <= EPS) outer.push(p);
      if (d * e < -EPS * EPS) {
        const t = d / (d - e), cut = p.map((v, k) => v + (q[k] - v) * t);
        inner.push(cut); outer.push(cut);
      }
    }
    if (outer.length >= 3 && Math.abs(area(outer)) > EPS) outside.push(outer);
    remaining = inner;
  }
  return outside;
}

export function boundary(polygons) {
  const edges = [];
  for (const [owner, p] of polygons.entries()) for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], r = sub(b, a), length = Math.hypot(...r), cuts = [0, 1];
    for (const other of polygons) for (let j = 0; j < other.length; j++) {
      const c = other[j], s = sub(other[(j + 1) % other.length], c), den = cross(r, s);
      if (Math.abs(den) < EPS) continue;
      const t = cross(sub(c, a), s) / den, u = cross(sub(c, a), r) / den;
      if (t > EPS && t < 1 - EPS && u > -EPS && u < 1 + EPS) cuts.push(t);
    }
    cuts.sort((a, b) => a - b);
    for (let j = 0; j < cuts.length - 1; j++) {
      const t0 = cuts[j], t1 = cuts[j + 1];
      if (t1 - t0 < EPS) continue;
      const start = a.map((v, k) => v + r[k] * t0), end = a.map((v, k) => v + r[k] * t1);
      const mid = a.map((v, k) => v + r[k] * (t0 + t1) / 2);
      const outside = [mid[0] + r[1] / length * .00001, mid[1] - r[0] / length * .00001];
      if (polygons.some((poly, k) => k !== owner && inside(outside, poly))) continue;
      if (edges.some(e => Math.hypot(...sub(e.a, start)) < .00001 && Math.hypot(...sub(e.b, end)) < .00001)) continue;
      edges.push({ a: start, b: end, length: length * (t1 - t0), nx: r[1] / length, nz: -r[0] / length });
    }
  }
  return edges;
}

export function unionSolid(material, polygons, bottom, top) {
  for (const [i, polygon] of polygons.entries()) {
    let cells = [polygon];
    for (let j = 0; j < i; j++) cells = cells.flatMap(cell => subtract(cell, polygons[j]));
    for (const cell of cells) {
      face(material, cell.map(([x, z]) => [x, top, z]), [0, 1, 0]);
      face(material, cell.map(([x, z]) => [x, bottom, z]), [0, -1, 0]);
    }
  }
  for (const e of boundary(polygons)) face(material,
    [[e.a[0], bottom, e.a[1]], [e.b[0], bottom, e.b[1]], [e.b[0], top, e.b[1]], [e.a[0], top, e.a[1]]], [e.nx, 0, e.nz]);
}

export function exactBounds(row) {
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i++) {
      const axis = i % 3;
      if (Math.abs(p.positions[i] - lo[axis]) < .00008) p.positions[i] = lo[axis];
      if (Math.abs(p.positions[i] - hi[axis]) < .00008) p.positions[i] = hi[axis];
    }
    p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  }
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...allParts().map(p => p.box.min[k])), max = Math.max(...allParts().map(p => p.box.max[k]));
    if (Math.abs(min - lo[k]) > 1e-7 || Math.abs(max - hi[k]) > 1e-7) throw Error(`Wing apartment bounds ${k}: ${min} .. ${max}; expected ${lo[k]} .. ${hi[k]}`);
  }
  const count = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (count > 15000) throw Error(`${row.short}: ${count} points exceeds 15000`);
}
