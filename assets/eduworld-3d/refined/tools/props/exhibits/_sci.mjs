// Helpers for the science exhibits made by one author (pendulum, pollination, shake table, Newton's cradle):
// ellipsoids, parametric double-sided surfaces (petals, leaves, wings), swept tubes (stems, strings, springs).
// Parts are pushed into the kit's list like the kit's own shapes. `flat(part)` leaves a part out of the shade
// occluders (use it for thin or diagonal parts whose bounding box is far bigger than the part).
import { allParts } from '../../kit.mjs';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of P) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]); }
  for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) { min[k] -= 0.001; max[k] += 0.001; }
  return { min, max };
}
/** Pushes a mesh: P points, N normals, U uvs ([u, v]), T triangles (index triples; wound to agree with the normals). */
export function mesh(material, P, N, U, T) {
  const I = [];
  for (const [a, b, c] of T) {
    const g = cross(sub(P[b], P[a]), sub(P[c], P[a])), n = [N[a][0] + N[b][0] + N[c][0], N[a][1] + N[b][1] + N[c][1], N[a][2] + N[b][2] + N[c][2]];
    if (dot(g, n) >= 0) I.push(a, b, c); else I.push(a, c, b);
  }
  const part = { material, positions: P.flat(), normals: N.flat(), uvs: U.flat(), indices: I, box: bounds(P) };
  allParts().push(part); return part;
}
export const flat = (part) => { part.decal = true; return part; };
/** Re-maps a decal's uv to a sub-rectangle of its texture (a label atlas): u0..u1 across, v0..v1 down (0 at top). */
export function atlas(part, u0, v0, u1, v1) { part.uvs = [u0, v1, u1, v1, u1, v0, u0, v0]; return part; }

/** An ellipsoid (radii rx, ry, rz), uv u around (from +x toward +z), v from the top (0) down (1). */
export function sphere(material, cx, cy, cz, rx, ry = rx, rz = rx, { seg = 16, rings = 10 } = {}) {
  const P = [], N = [], U = [], T = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const th = (j / rings) * Math.PI, ph = (i / seg) * Math.PI * 2, s = Math.sin(th), n = [s * Math.cos(ph), Math.cos(th), s * Math.sin(ph)];
    P.push([cx + rx * n[0], cy + ry * n[1], cz + rz * n[2]]); N.push(norm([n[0] / rx, n[1] / ry, n[2] / rz])); U.push([i / seg, j / rings]);
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const k = j * (seg + 1) + i; T.push([k, k + 1, k + seg + 2], [k, k + seg + 2, k + seg + 1]); }
  return mesh(material, P, N, U, T);
}

/** A parametric sheet fn(u, v) -> [x, y, z] for u, v in 0..1 (uv = u, v), seen from both sides, `thick` thick if > 0. */
export function surf(material, fn, nu = 6, nv = 6, { thick = 0 } = {}) {
  const grid = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) grid.push(fn(i / nu, j / nv));
  const at = (i, j) => grid[Math.min(nv, Math.max(0, j)) * (nu + 1) + Math.min(nu, Math.max(0, i))];
  const P = [], N = [], U = [], T = [];
  // (where the sheet pinches to a point the cross product vanishes: borrow the normal from the nearest ring in)
  const nrm = (i, j) => {
    for (const [di, dj] of [[0, 0], [1, 0], [-1, 0], [2, 0], [-2, 0], [0, 1], [0, -1]]) {
      const ii = Math.min(nu, Math.max(0, i + di)), jj = Math.min(nv, Math.max(0, j + dj)), c = cross(sub(at(ii + 1, jj), at(ii - 1, jj)), sub(at(ii, jj + 1), at(ii, jj - 1)));
      if (Math.hypot(...c) > 1e-10) return norm(c);
    }
    return [0, 1, 0];
  };
  for (const side of thick > 0 ? [1, -1] : [1, -1]) {
    const base = P.length;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const n = nrm(i, j), p = at(i, j), o = thick > 0 ? side * thick / 2 : 0;
      P.push([p[0] + n[0] * o, p[1] + n[1] * o, p[2] + n[2] * o]); N.push([n[0] * side, n[1] * side, n[2] * side]); U.push([i / nu, j / nv]);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = base + j * (nu + 1) + i; T.push([k, k + 1, k + nu + 2], [k, k + nu + 2, k + nu + 1]); }
  }
  return mesh(material, P, N, U, T);
}

/** A tube along a polyline of points, radius r (or [r at the start, r at the end]); round section of `seg` sides. */
export function tube(material, pts, r, { seg = 6, caps = true, uv = 0.1 } = {}) {
  const r0 = Array.isArray(r) ? r[0] : r, r1 = Array.isArray(r) ? r[1] : r, n = pts.length;
  const tan = pts.map((p, i) => norm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])));
  let nn = Math.abs(tan[0][1]) < 0.9 ? norm(cross(tan[0], [0, 1, 0])) : norm(cross(tan[0], [1, 0, 0]));
  const P = [], N = [], U = [], T = []; let run = 0;
  for (let i = 0; i < n; i++) {
    if (i) run += Math.hypot(...sub(pts[i], pts[i - 1]));
    const t = tan[i]; nn = norm(sub(nn, t.map((v) => v * dot(nn, t)))); const bb = cross(t, nn), rr = r0 + (r1 - r0) * (i / Math.max(1, n - 1));
    for (let s = 0; s <= seg; s++) {
      const a = (s / seg) * Math.PI * 2, d = [nn[0] * Math.cos(a) + bb[0] * Math.sin(a), nn[1] * Math.cos(a) + bb[1] * Math.sin(a), nn[2] * Math.cos(a) + bb[2] * Math.sin(a)];
      P.push([pts[i][0] + d[0] * rr, pts[i][1] + d[1] * rr, pts[i][2] + d[2] * rr]); N.push(d); U.push([s / seg, run / uv]);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let s = 0; s < seg; s++) { const k = i * (seg + 1) + s; T.push([k, k + 1, k + seg + 2], [k, k + seg + 2, k + seg + 1]); }
  if (caps) for (const [i, sg] of [[0, -1], [n - 1, 1]]) {
    const c = P.length, t = tan[i]; P.push([...pts[i]]); N.push(t.map((v) => v * sg)); U.push([0.5, 0.5]);
    for (let s = 0; s <= seg; s++) { P.push([...P[i * (seg + 1) + s]]); N.push(t.map((v) => v * sg)); U.push([0.5, 0.5]); }
    for (let s = 0; s < seg; s++) T.push([c, c + 1 + s, c + 2 + s]);
  }
  return mesh(material, P, N, U, T);
}

/** A straight thin rod from a to b. */
export const rod = (material, a, b, r, opt = {}) => tube(material, [a, b], r, { seg: 5, ...opt });

/** A coil spring along an axis ('x', 'y' or 'z') from `a` to `b` (points), coil radius R, wire radius w, `coils` turns. */
export function spring(material, a, b, R, w, coils, { seg = 5, per = 10 } = {}) {
  const d = sub(b, a), L = Math.hypot(...d), t = norm(d);
  let u = Math.abs(t[1]) < 0.9 ? norm(cross(t, [0, 1, 0])) : norm(cross(t, [1, 0, 0])); const v = cross(t, u), pts = [], n = coils * per;
  for (let i = 0; i <= n; i++) {
    const s = i / n, ang = s * coils * Math.PI * 2, rr = R * Math.min(1, s * 12, (1 - s) * 12 + 0.0001);
    pts.push([0, 1, 2].map((k) => a[k] + t[k] * L * s + (u[k] * Math.cos(ang) + v[k] * Math.sin(ang)) * rr));
  }
  return flat(tube(material, pts, w, { seg, caps: false }));
}
