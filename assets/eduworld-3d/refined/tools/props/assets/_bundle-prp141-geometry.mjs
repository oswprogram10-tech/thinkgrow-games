import { allParts, box } from '../../kit.mjs';

const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a.reduce((n, x, i) => n + x * b[i], 0);
const area = (p) => p.reduce((n, a, i) => { const b = p[(i + 1) % p.length]; return n + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

export function mesh(material, positions, normals, uvs, indices, decal = false) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  const p = { material, positions, normals, uvs, indices, box: { min, max }, ...(decal ? { decal: true } : {}) };
  allParts().push(p); return p;
}

// Tiny neutral-textured fittings do not need the kit's per-face UV subdivisions.
// Three tangent points at each corner make a smooth, bevelled 24-point box.
export function roundedBox(material, cx, cy, cz, w, h, d, radius) {
  const half = [w / 2, h / 2, d / 2], r = Math.max(0.00001, Math.min(radius, ...half.map((x) => x * 0.95))), center = [cx, cy, cz];
  const P = [], N = [], U = [], I = [], vertices = new Map();
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) for (let axis = 0; axis < 3; axis++) {
    const signs = [sx, sy, sz], p = half.map((x, k) => signs[k] * (k === axis ? x : x - r));
    vertices.set(`${sx},${sy},${sz},${axis}`, P.length / 3);
    P.push(...p.map((x, k) => x + center[k])); N.push(...signs.map((s, k) => k === axis ? s : 0)); U.push((p[0] + p[2]) / 0.4, p[1] / 0.4);
  }
  const id = (signs, axis) => vertices.get([...signs, axis].join(','));
  const face = (ids) => {
    for (let i = 1; i < ids.length - 1; i++) {
      const [a, b, c] = [ids[0], ids[i], ids[i + 1]], ab = [0, 1, 2].map((k) => P[b * 3 + k] - P[a * 3 + k]), ac = [0, 1, 2].map((k) => P[c * 3 + k] - P[a * 3 + k]), n = [0, 1, 2].map((k) => N[a * 3 + k] + N[b * 3 + k] + N[c * 3 + k]);
      I.push(...(dot(cross(ab, ac), n) > 0 ? [a, b, c] : [a, c, b]));
    }
  };
  for (let axis = 0; axis < 3; axis++) for (const s of [-1, 1]) {
    const a = (axis + 1) % 3, b = (axis + 2) % 3;
    face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sa, sb]) => { const signs = [0, 0, 0]; signs[axis] = s; signs[a] = sa; signs[b] = sb; return id(signs, axis); }));
  }
  for (let along = 0; along < 3; along++) {
    const a = (along + 1) % 3, b = (along + 2) % 3;
    for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
      const lo = [0, 0, 0]; lo[along] = -1; lo[a] = sa; lo[b] = sb; const hi = [...lo]; hi[along] = 1;
      face([id(lo, a), id(hi, a), id(hi, b), id(lo, b)]);
    }
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) face([0, 1, 2].map((axis) => id([sx, sy, sz], axis)));
  return mesh(material, P, N, U, I);
}

// A small hand-profiled wheel/washer, with fewer rings than a generic cylinder.
// profile entries are [offset along the outward axle, radius, normalX, normalR].
export function turnedX(material, side, center, profile, segments = 16) {
  const P = [], N = [], U = [], I = [];
  for (const [offset, radius, nx, nr] of profile) for (let i = 0; i <= segments; i++) {
    const a = i / segments * Math.PI * 2;
    P.push(side * (center[0] + offset), center[1] + Math.cos(a) * radius, center[2] + Math.sin(a) * radius);
    N.push(side * nx, nr * Math.cos(a), nr * Math.sin(a)); U.push(i / segments, offset * 4);
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + 1, d = a + segments + 1, c = d + 1;
    for (const tri of [[a, b, c], [a, c, d]]) {
      const [u, v, w] = tri, ab = [0, 1, 2].map((k) => P[v * 3 + k] - P[u * 3 + k]), ac = [0, 1, 2].map((k) => P[w * 3 + k] - P[u * 3 + k]), n = [0, 1, 2].map((k) => N[u * 3 + k] + N[v * 3 + k] + N[w * 3 + k]);
      I.push(...(dot(cross(ab, ac), n) >= 0 ? tri : [u, w, v]));
    }
  }
  return mesh(material, P, N, U, I);
}

// Round a polygon in its own plane, including the small concave wheel openings.
export function roundedProfile(points, r = 0.02, steps = 2) {
  const result = [];
  for (let i = 0; i < points.length; i++) {
    const b = points[i], a = points[(i + points.length - 1) % points.length], c = points[(i + 1) % points.length];
    const ab = unit([a[0] - b[0], a[1] - b[1]]), cb = unit([c[0] - b[0], c[1] - b[1]]);
    const angle = Math.acos(Math.max(-1, Math.min(1, dot(ab, cb))));
    if (Math.abs(Math.PI - angle) < 0.02) { result.push(b); continue; }
    const distance = Math.min(r / Math.tan(angle / 2), Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.28, Math.hypot(c[0] - b[0], c[1] - b[1]) * 0.28);
    const p = b.map((x, k) => x + ab[k] * distance), q = b.map((x, k) => x + cb[k] * distance);
    for (let s = 0; s <= steps; s++) {
      const t = s / steps; result.push(b.map((x, k) => (1 - t) ** 2 * p[k] + 2 * t * (1 - t) * x + t * t * q[k]));
    }
  }
  return result;
}

function triangulate(points) {
  const ids = points.map((_, i) => i), triangles = [], sign = Math.sign(area(points));
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
  const inside = (p, a, b, c) => [turn(a, b, p), turn(b, c, p), turn(c, a, p)].every((x) => x * sign >= -1e-9);
  while (ids.length > 3) {
    let found = false;
    for (let i = 0; i < ids.length; i++) {
      const a = ids[(i + ids.length - 1) % ids.length], b = ids[i], c = ids[(i + 1) % ids.length];
      if (turn(points[a], points[b], points[c]) * sign <= 1e-10) continue;
      if (ids.some((j) => j !== a && j !== b && j !== c && inside(points[j], points[a], points[b], points[c]))) continue;
      triangles.push(a, b, c); ids.splice(i, 1); found = true; break;
    }
    if (!found) throw Error('prp141: could not triangulate body profile');
  }
  return triangles.concat(ids);
}

// A low-poly rounded extrusion. Its side profile follows the original car; the
// narrow bevel rings soften the sheet metal without turning it into a box.
export function coachwork(material, halfWidth, profile, r = 0.018) {
  const p = roundedProfile(profile, r, 2), winding = Math.sign(area(p)), normals = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length];
    const u = unit([b[0] - a[0], b[1] - a[1]]), v = unit([c[0] - b[0], c[1] - b[1]]);
    const n0 = [u[1] * winding, -u[0] * winding], n1 = [v[1] * winding, -v[0] * winding];
    const n = unit([n0[0] + n1[0], n0[1] + n1[1]]), miter = 1 / Math.max(0.5, dot(n, n1));
    normals.push({ n, miter });
  }
  const rings = [[-halfWidth, r, -1, 0], [-halfWidth + r * (1 - Math.SQRT1_2), r * (1 - Math.SQRT1_2), -Math.SQRT1_2, Math.SQRT1_2], [-halfWidth + r, 0, 0, 1], [halfWidth - r, 0, 0, 1], [halfWidth - r * (1 - Math.SQRT1_2), r * (1 - Math.SQRT1_2), Math.SQRT1_2, Math.SQRT1_2], [halfWidth, r, 1, 0]];
  const P = [], N = [], U = [], I = [], count = p.length;
  for (const [x, inset, nx, nr] of rings) for (let i = 0; i < count; i++) {
    const { n, miter } = normals[i], z = p[i][0] - n[0] * inset * miter, y = p[i][1] - n[1] * inset * miter;
    P.push(x, y, z); N.push(nx, n[1] * nr, n[0] * nr);
    U.push(x / 0.7, (Math.abs(n[1]) >= Math.abs(n[0]) ? z : y) / 0.7);
  }
  const add = (a, b, c) => {
    const ab = [0, 1, 2].map((k) => P[b * 3 + k] - P[a * 3 + k]), ac = [0, 1, 2].map((k) => P[c * 3 + k] - P[a * 3 + k]);
    const n = [0, 1, 2].map((k) => N[a * 3 + k] + N[b * 3 + k] + N[c * 3 + k]);
    I.push(...(dot(cross(ab, ac), n) >= 0 ? [a, b, c] : [a, c, b]));
  };
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < count; i++) {
    const a = j * count + i, b = j * count + (i + 1) % count, c = b + count, d = a + count;
    add(a, b, c); add(a, c, d);
  }
  for (const side of [0, rings.length - 1]) {
    const start = P.length / 3, ring = side * count;
    for (let i = 0; i < count; i++) { P.push(...P.slice((ring + i) * 3, (ring + i) * 3 + 3)); N.push(side ? 1 : -1, 0, 0); U.push(p[i][0] / 0.7, p[i][1] / 0.7); }
    const t = triangulate(p);
    for (let i = 0; i < t.length; i += 3) add(start + t[i], start + t[i + 1], start + t[i + 2]);
  }
  return mesh(material, P, N, U, I);
}

export function surface(material, points, normal, uvs, decal = true) {
  const n = unit(normal), P = points.flat(), N = points.flatMap(() => n), I = [];
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[0], b = points[i], c = points[i + 1];
    const ab = b.map((x, k) => x - a[k]), ac = c.map((x, k) => x - a[k]);
    I.push(...(dot(cross(ab, ac), n) > 0 ? [0, i, i + 1] : [0, i + 1, i]));
  }
  return mesh(material, P, N, uvs || points.flatMap((_, i) => [i % 2, i > 1 ? 0 : 1]), I, decal);
}

// Put any small print in the shared atlas on a face, including sloping glass.
export function atlas(part, rect, width = 512, height = 512) {
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (rect[0] + part.uvs[i] * rect[2]) / width;
    part.uvs[i + 1] = (rect[1] + part.uvs[i + 1] * rect[3]) / height;
  }
  return part;
}

export function stripe(material, points, normal, width = 0.006) {
  const n = unit(normal);
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1], t = unit(b.map((x, k) => x - a[k])), u = unit(cross(t, n)).map((x) => x * width / 2);
    surface(material, [a.map((x, k) => x - u[k]), b.map((x, k) => x - u[k]), b.map((x, k) => x + u[k]), a.map((x, k) => x + u[k])], n);
  }
}

export function bar(material, a, b, thickness = 0.009) {
  const dir = unit(b.map((x, k) => x - a[k])), u = unit(cross(dir, Math.abs(dir[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cross(u, dir);
  const len = Math.hypot(...b.map((x, k) => x - a[k])), p = box(material, 0, 0, 0, thickness, len, thickness);
  for (let i = 0; i < p.positions.length; i += 3) {
    const xyz = p.positions.slice(i, i + 3), n = p.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) { p.positions[i + k] = (a[k] + b[k]) / 2 + u[k] * xyz[0] + dir[k] * xyz[1] + v[k] * xyz[2]; p.normals[i + k] = u[k] * n[0] + dir[k] * n[1] + v[k] * n[2]; }
  }
  p.box = { min: [0, 1, 2].map((k) => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map((k) => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  return p;
}

export function normalizeBounds(row) {
  const ps = allParts(), physical = ps.filter((p) => !p.decal), min = [0, 1, 2].map((k) => Math.min(...physical.map((p) => p.box.min[k]))), max = [0, 1, 2].map((k) => Math.max(...physical.map((p) => p.box.max[k])));
  const scale = [row.w / (max[0] - min[0]), row.h / (max[1] - min[1]), row.d / (max[2] - min[2])], origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of ps) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
      const n = unit(p.normals.slice(i, i + 3).map((x, k) => x / scale[k])); p.normals.splice(i, 3, ...n);
    }
    p.box = { min: p.box.min.map((x, k) => (x - origin[k]) * scale[k]), max: p.box.max.map((x, k) => (x - origin[k]) * scale[k]) };
  }
  const count = ps.reduce((n, p) => n + p.positions.length / 3, 0);
  if (count > 6000) throw Error(`prp141: ${count} points exceeds 6000`);
}
