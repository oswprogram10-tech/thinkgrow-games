import { allParts, decal } from '../../kit.mjs';

export const TAU = Math.PI * 2;
export const add = (a, b) => a.map((v, k) => v + b[k]);
export const mul = (a, s) => a.map(v => v * s);
export const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function updateBounds(part) {
  part.box = { min: [0, 1, 2].map(k => Math.min(...part.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...part.positions.filter((_, i) => i % 3 === k))) };
  return part;
}
export function disk(material, center, normal, radius, { seg = 6, aspect = 1 } = {}) {
  const n = unit(normal), a = unit(cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), b = cross(n, a);
  const P = [...center], N = [...n], U = [0.5, 0.5], I = [];
  for (let j = 0; j < seg; j++) {
    const theta = j * TAU / seg;
    P.push(...add(center, add(mul(a, radius * Math.cos(theta)), mul(b, radius * aspect * Math.sin(theta)))));
    N.push(...n); U.push(0.5 + 0.5 * Math.cos(theta), 0.5 + 0.5 * Math.sin(theta));
    I.push(0, j + 1, (j + 1) % seg + 1);
  }
  const part = updateBounds({ material, positions: P, normals: N, uvs: U, indices: I, decal: true });
  allParts().push(part);
  return part;
}

// Small indexed surfaces keep the organic props comfortably below 6,000 points.
export function surface(material, nu, nv, point, { flip = false, uv = (u, v) => [u, 1 - v], decal: isDecal = false } = {}) {
  const P = [], N = [], U = [], I = [], sign = flip ? -1 : 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, e = 0.00005, p = point(u, v);
    const du = point(u + e, v).map((x, k) => x - point(u - e, v)[k]);
    const lo = Math.max(0, v - e), hi = Math.min(1, v + e);
    const dv = point(u, hi).map((x, k) => x - point(u, lo)[k]);
    let n = cross(dv, du);
    if (Math.hypot(...n) < 1e-14) n = [0, v < 0.5 ? -1 : 1, 0];
    P.push(...p); N.push(...mul(unit(n), sign)); U.push(...uv(u, v));
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    I.push(...(flip ? [a, b, d, a, d, c] : [a, d, b, a, c, d]));
  }
  const part = updateBounds({ material, positions: P, normals: N, uvs: U, indices: I, ...(isDecal ? { decal: true } : {}) });
  allParts().push(part);
  return part;
}

export function catmull(points, t) {
  const q = Math.max(0, Math.min(1, t)) * (points.length - 1), i = Math.min(points.length - 2, Math.floor(q)), f = q - i;
  const a = points[Math.max(0, i - 1)], b = points[i], c = points[i + 1], d = points[Math.min(points.length - 1, i + 2)];
  return b.map((v, k) => 0.5 * (2 * v + (-a[k] + c[k]) * f + (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * f * f + (-a[k] + 3 * v - 3 * c[k] + d[k]) * f * f * f));
}
export function lathe(material, profile, { x = 0, z = 0, seg = 32, rows = (profile.length - 1) * 2, sx = 1, sz = 1, radial = () => 1, shift = () => [0, 0], uv } = {}) {
  const point = (u, v) => {
    const [y, r0] = catmull(profile, v), a = u * TAU, r = Math.max(0, r0) * radial(a, v), [dx, dz] = shift(v);
    return [x + dx + r * Math.cos(a) * sx, y, z + dz + r * Math.sin(a) * sz];
  };
  return { part: surface(material, seg, rows, point, { ...(uv ? { uv } : {}) }), point };
}
export function ring(material, x, y, z, radius, thickness, { seg = 28, sides = 4, sz = 1, wobble = 0 } = {}) {
  return surface(material, seg, sides, (u, v) => {
    const a = u * TAU, b = v * TAU, r = radius + thickness * Math.cos(b);
    return [x + r * Math.cos(a), y + thickness * Math.sin(b) + wobble * Math.sin(a * 3), z + r * Math.sin(a) * sz];
  });
}
export function tube(material, points, radius, { sides = 6, steps = (points.length - 1) * 2, flutes = 0 } = {}) {
  const center = t => catmull(points, t);
  return surface(material, sides, steps, (u, v) => {
    const p = center(v), tangent = unit(center(Math.min(1, v + 0.001)).map((x, k) => x - center(Math.max(0, v - 0.001))[k]));
    const a = unit(cross(tangent, Math.abs(tangent[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), b = cross(tangent, a), theta = u * TAU;
    const r = (typeof radius === 'function' ? radius(v) : radius) * (1 + flutes * Math.cos(theta * 5));
    return add(p, mul(add(mul(a, Math.cos(theta)), mul(b, Math.sin(theta))), r));
  });
}

// Solid, two-sided blades; no alpha cards. A narrow central fold catches light.
export function leaf(material, start, end, width, { arch = 0.005, rows = 8, side, serration = 0, bend = [0, 0, 0], faceOffset = [0, 0, 0.00035] } = {}) {
  const length = end.map((v, k) => v - start[k]), across = side || unit([-length[2], 0, length[0]]);
  const point = (u, v) => {
    const t = Math.max(0, Math.min(1, v)), s = u * 2 - 1;
    const w = width * 0.5 * Math.pow(Math.sin(Math.PI * t), 0.8) * (1 + serration * Math.sin(t * Math.PI * 12));
    return add(add(add(start, mul(length, t)), mul(across, s * w)), [bend[0] * Math.sin(Math.PI * t), (arch * (1 - Math.abs(s)) + bend[1]) * Math.sin(Math.PI * t), bend[2] * Math.sin(Math.PI * t)]);
  };
  const front = surface(material, 2, rows, point);
  surface(material, 2, rows, (u, v) => add(point(u, v), mul(faceOffset, -1)), { flip: true });
  return { front, point: (v, s = 0) => add(point((s + 1) / 2, v), faceOffset) };
}

export function atlasUV(tile, u, v) {
  return [(tile % 2 + 0.012 + u * 0.976) / 2, (Math.floor(tile / 2) + 0.018 + v * 0.964) / 2];
}
export function label(material, tile, x, y, z, w, h, facing = '+z') {
  const part = decal(material, x, y, z, w, h, facing);
  part.uvs = part.uvs.flatMap((_, i, arr) => i % 2 ? [] : atlasUV(tile, arr[i], arr[i + 1]));
  return part;
}
export function curvedLabel(material, tile, x, y, z, radius, w, h) {
  const rCorner = h * 0.20;
  return surface(material, 8, 6, (u, v) => {
    const yy = (v - 0.5) * h, b = Math.max(0, Math.abs(yy) - (h / 2 - rCorner));
    const half = w / 2 - rCorner + Math.sqrt(Math.max(0, rCorner * rCorner - b * b));
    const a = Math.PI / 2 + (0.5 - u) * 2 * half / radius;
    return [x + radius * Math.cos(a), y + yy, z + radius * Math.sin(a)];
  }, { flip: true, uv: (u, v) => atlasUV(tile, u, 1 - v), decal: true });
}

// Catalog dimensions are precise to 0.1 mm. Fit real geometry, including the
// small labels, then recompute normals for the small anisotropic adjustment.
export function fitToCatalog({ w, d, h }) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]); }
  const scale = [w, h, d].map((v, k) => v / (max[k] - min[k])), origin = [(max[0] + min[0]) / 2, min[1], (max[2] + min[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      p.normals.splice(i, 3, ...n);
    }
    updateBounds(p);
  }
}
