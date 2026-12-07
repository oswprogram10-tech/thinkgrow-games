import { allParts, box, decal, transform } from '../../kit.mjs';

export function local(x, y, z, angle, fn) {
  const start = allParts().length;
  fn();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

export function atlas(material, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
  return p;
}

export function face(material, vertices, desired) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]), b = vertices[2].map((v, k) => v - vertices[0][k]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (n.reduce((sum, v, k) => sum + v * desired[k], 0) < 0) { vertices = [...vertices].reverse(); n = n.map(v => -v); }
  const length = Math.hypot(...n); n = n.map(v => v / length);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const min = [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))), max = [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k])));
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(v => [v[0] + v[2], v[1]]), indices, box: { min, max } };
  allParts().push(p); return p;
}

// Solid roof wedge with the original straight ridge, both smooth slopes, and
// slate gable ends. Its axis runs front to back; no roof texture or enlargement.
export function roof(material, x, w) {
  const left = x - w / 2, right = x + w / 2, back = -2.20, front = 1.85;
  face(material, [[left, 4.55, back], [x, 5.75, back], [x, 5.75, front], [left, 4.55, front]], [-1, 1, 0]);
  face(material, [[x, 5.75, back], [right, 4.55, back], [right, 4.55, front], [x, 5.75, front]], [1, 1, 0]);
  face(material, [[left, 4.45, back], [right, 4.45, back], [right, 4.45, front], [left, 4.45, front]], [0, -1, 0]);
  for (const [z, s] of [[back, -1], [front, 1]]) {
    face(material, [[left, 4.45, z], [right, 4.45, z], [right, 4.55, z], [x, 5.75, z], [left, 4.55, z]], [0, 0, s]);
  }
}

// A little leaf cluster: smooth normals, 28 points, with no floating cards.
export function leaf(material, x, y, z, rx, ry, rz) {
  const positions = [], normals = [], uvs = [], indices = [], seg = 6, rings = 3;
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2, b = j / rings * Math.PI;
    const n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
    positions.push(x + rx * n[0], y + ry * n[1], z + rz * n[2]); normals.push(...n); uvs.push(i / seg, j / rings);
    if (i < seg && j < rings) { const k = j * (seg + 1) + i; indices.push(k, k + seg + 2, k + seg + 1, k, k + 1, k + seg + 2); }
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

// A tiny real iron ring at the end of the source's projecting hoist. The hole
// remains open; 45 vertices suffice for this detail at street-view distance.
export function ring(material, x, y, z, r = .042, thickness = .009) {
  const positions = [], normals = [], uvs = [], indices = [], around = 8, cross = 4;
  for (let i = 0; i <= around; i++) for (let j = 0; j <= cross; j++) {
    const a = i / around * Math.PI * 2, b = j / cross * Math.PI * 2;
    const n = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)];
    positions.push(x + (r + thickness * Math.cos(b)) * Math.cos(a),
      y + (r + thickness * Math.cos(b)) * Math.sin(a), z + thickness * Math.sin(b));
    normals.push(...n); uvs.push(i / around, j / cross);
    if (i < around && j < cross) {
      const k = i * (cross + 1) + j;
      indices.push(k, k + cross + 1, k + cross + 2, k, k + cross + 2, k + 1);
    }
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - r - thickness, y - r - thickness, z - thickness],
      max: [x + r + thickness, y + r + thickness, z + thickness] } });
}

export function exactBounds(row) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of allParts()) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]);
  }
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - lo[k]) > 1e-6 || Math.abs(max[k] - hi[k]) > 1e-6)
    throw Error(`${row.short}: bound ${k}: ${min[k]}..${max[k]}, expected ${lo[k]}..${hi[k]}`);
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`${row.short}: ${points} points exceeds 10000`);
}
