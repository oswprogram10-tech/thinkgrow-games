// Small, bevelled furniture parts. Rounded panels have generous plan-view corners
// independently of their thickness, so a plywood seat does not become a square slab.
import { allParts, roundedBox, cylinder, transform, decal } from '../../kit.mjs';

const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function bounds(part) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]);
    max[k] = Math.max(max[k], part.positions[i + k]);
  }
  part.box = { min, max };
  return part;
}

export function outline(w, h, r, seg = 2, inset = 0) {
  const pts = [];
  for (let corner = 0; corner < 4; corner++) {
    const sx = corner === 0 || corner === 3 ? 1 : -1;
    const sy = corner < 2 ? 1 : -1;
    for (let j = 0; j <= seg; j++) {
      const a = (corner + j / seg) * Math.PI / 2;
      const nx = Math.cos(a), ny = Math.sin(a);
      pts.push([sx * (w / 2 - r) + (r - inset) * nx,
        sy * (h / 2 - r) + (r - inset) * ny, nx, ny]);
    }
  }
  return pts;
}

export function panel(mat, x, y, z, w, h, t, r, { up = false, bevel = 0.005, seg = 5, uv = 0.65 } = {}) {
  const b = Math.min(bevel, t * 0.45, r * 0.6), q = 1 - Math.SQRT1_2;
  const profile = [[-t / 2, b, 0, -1], [-t / 2 + b * q, b * q, Math.SQRT1_2, -Math.SQRT1_2],
    [-t / 2 + b, 0, 1, 0], [t / 2 - b, 0, 1, 0],
    [t / 2 - b * q, b * q, Math.SQRT1_2, Math.SQRT1_2], [t / 2, b, 0, 1]];
  const P = [], N = [], U = [], I = [], count = (seg + 1) * 4;
  const place = (a, b, c) => up ? [a, c, -b] : [a, b, c];
  for (const [depth, inset, radial, normal] of profile) {
    for (const [a, b, nx, ny] of outline(w, h, r, seg, inset)) {
      const p = place(a, b, depth), n = place(nx * radial, ny * radial, normal);
      P.push(x + p[0], y + p[1], z + p[2]); N.push(...n); U.push(a / uv + 0.5, b / uv + 0.5);
    }
  }
  for (let k = 0; k < profile.length - 1; k++) for (let j = 0; j < count; j++) {
    const a = k * count + j, b = k * count + (j + 1) % count, c = b + count, d = a + count;
    I.push(a, b, c, a, c, d);
  }
  for (const side of [-1, 1]) {
    const base = side < 0 ? 0 : (profile.length - 1) * count, center = P.length / 3;
    const p = place(0, 0, side * t / 2), n = place(0, 0, side);
    P.push(x + p[0], y + p[1], z + p[2]); N.push(...n); U.push(0.5, 0.5);
    for (let j = 0; j < count; j++) {
      const a = base + j, b = base + (j + 1) % count;
      I.push(...(side < 0 ? [center, b, a] : [center, a, b]));
    }
  }
  const part = bounds({ material: mat, positions: P, normals: N, uvs: U, indices: I });
  allParts().push(part); return part;
}

export function tube(mat, points, radius, { seg = 8, trim = false } = {}) {
  const P = [], N = [], U = [], I = [];
  let distance = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i], a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
    const tangent = unit(b.map((v, k) => v - a[k]));
    const ref = Math.abs(tangent[0]) < 0.85 ? [1, 0, 0] : [0, 1, 0];
    const u = unit(cross(ref, tangent)), v = cross(tangent, u);
    if (i) distance += Math.hypot(...p.map((c, k) => c - points[i - 1][k]));
    for (let j = 0; j <= seg; j++) {
      const angle = j / seg * Math.PI * 2;
      const n = u.map((c, k) => c * Math.cos(angle) + v[k] * Math.sin(angle));
      P.push(...p.map((c, k) => c + n[k] * radius)); N.push(...n); U.push(j / seg, distance / 0.3);
    }
  }
  for (let i = 0; i < points.length - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * (seg + 1) + j, b = a + 1, c = b + seg + 1, d = a + seg + 1;
    I.push(a, b, c, a, c, d);
  }
  const part = bounds({ material: mat, positions: P, normals: N, uvs: U, indices: I });
  // A thin welt must not bake an enclosing rectangular shadow over its cushion.
  if (trim) part.decal = true;
  allParts().push(part); return part;
}

export function welt(mat, x, y, z, w, h, r, { up = true, radius = 0.0022 } = {}) {
  const p = outline(w, h, r).map(([a, b]) => up ? [x + a, y, z - b] : [x + a, y + b, z]);
  p.push(p[0]);
  return tube(mat, p, radius, { seg: 6, trim: true });
}

export function beam(mat, a, b, width = 0.028, depth = width, radius = 0.006) {
  const d = b.map((v, k) => v - a[k]), len = Math.hypot(...d);
  return transform(roundedBox(mat, 0, 0, 0, width, len, depth, radius, { seg: 1, res: 0.17, uv: 0.5 }), {
    rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI,
    move: a.map((v, k) => (v + b[k]) / 2),
  });
}

export function rod(mat, a, b, radius = 0.012, seg = 10) {
  const d = b.map((v, k) => v - a[k]);
  return transform(cylinder(mat, 0, 0, 0, radius, Math.hypot(...d), { seg, bevel: 0.0025, res: 0.2, uv: 0.35 }), {
    rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI,
    move: a.map((v, k) => (v + b[k]) / 2),
  });
}

export function screw(metal, dark, x, y, z, { axis = 'z', radius = 0.005, sign = axis === 'x' ? Math.sign(x) || 1 : 1 } = {}) {
  cylinder(metal, x, y, z, radius, 0.0025, { axis, seg: 10, res: 1 });
  const dims = axis === 'z' ? [radius * 1.2, 0.0013, 0.0008] : axis === 'x' ? [0.0008, 0.0013, radius * 1.2] : [radius * 1.2, 0.0008, 0.0013];
  const move = axis === 'z' ? [0, 0, sign * 0.0014] : axis === 'x' ? [sign * 0.0014, 0, 0] : [0, sign * 0.0014, 0];
  const slot = roundedBox(dark, x + move[0], y + move[1], z + move[2], ...dims, 0.0002, { seg: 1, res: 1 });
  slot.decal = true;
}

export function curved(part, width, curl = 0.013) {
  for (let i = 0; i < part.positions.length; i += 3) {
    const x = part.positions[i], derivative = 8 * curl * x / (width * width);
    part.positions[i + 2] += curl * (2 * x / width) ** 2;
    const n = unit([part.normals[i] - derivative * part.normals[i + 2], part.normals[i + 1], part.normals[i + 2]]);
    part.normals.splice(i, 3, ...n);
  }
  return bounds(part);
}

export function stitchLine(mat, x, y, z, length, { vertical = false, up = true, count = 15 } = {}) {
  for (let i = 0; i < count; i++) {
    const p = (i + 0.5) / count * length - length / 2;
    const part = decal(mat, x + (vertical ? 0 : p), y + (vertical && !up ? p : 0), z + (vertical && up ? p : 0),
      vertical ? 0.001 : length / count * 0.48, vertical ? length / count * 0.48 : 0.001, up ? 'up' : '+z');
    if (vertical && up) {
      // Up decals' second dimension is z, which is already the stitch direction.
      bounds(part);
    }
  }
}

// Fit the final geometry, including thin labels, to the exact catalog envelope.
// The prototypes are already at their intended scale; this only reconciles bevels,
// sloping feet and the asymmetric five-spoke base with the measured library box.
export function fit(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]);
  }
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (max[k] - min[k]));
  const center = min.map((v, k) => k === 1 ? v : (v + max[k]) / 2);
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    bounds(p);
  }
}
