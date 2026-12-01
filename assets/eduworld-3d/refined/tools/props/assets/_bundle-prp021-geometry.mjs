import { roundedBox, box, cylinder, decal, allParts } from '../../kit.mjs';
import { M } from './_bundle-prp021-materials.mjs';

export const rb = (m, x, y, z, w, h, d, r = 0.012, options = {}) =>
  roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10, uv: 0.7, ...options });
export const flat = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.7 });
export const cyl = (m, x, y, z, r, h, options = {}) =>
  cylinder(m, x, y, z, r, h, { seg: 12, res: 10, uv: 0.65, ...options });
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, k) => a.map((v) => v * k);
const norm = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// A smooth capped tube uses a single connected mesh, including hoses and diagonal braces.
export function tube(material, points, radius = 0.02, sides = 8, smooth = 0) {
  let path = points;
  if (smooth) {
    path = [];
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
      for (let s = 0; s < smooth; s++) {
        const t = s / smooth, t2 = t * t, t3 = t2 * t;
        path.push([0, 1, 2].map((k) => {
          const value = 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t +
            (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
          return Math.max(Math.min(p1[k], p2[k]), Math.min(Math.max(p1[k], p2[k]), value));
        }));
      }
    }
    path.push(points.at(-1));
  }
  const P = [], N = [], U = [], I = [], frames = [];
  let length = 0;
  for (let i = 0; i < path.length; i++) {
    const tangent = norm(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(0, i - 1)]));
    const u = norm(cross(tangent, Math.abs(tangent[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1])), v = cross(u, tangent);
    frames.push({ tangent, u, v });
    if (i) length += Math.hypot(...sub(path[i], path[i - 1]));
    for (let s = 0; s <= sides; s++) {
      const angle = s / sides * Math.PI * 2, n = add(mul(u, Math.cos(angle)), mul(v, Math.sin(angle)));
      P.push(...add(path[i], mul(n, radius))); N.push(...n); U.push(s / sides, length / 0.7);
    }
    if (i) for (let s = 0; s < sides; s++) {
      const k = (i - 1) * (sides + 1) + s, next = k + sides + 1;
      I.push(k, next, next + 1, k, next + 1, k + 1);
    }
  }
  for (const end of [0, path.length - 1]) {
    const { tangent, u, v } = frames[end], n = mul(tangent, end ? 1 : -1), center = P.length / 3;
    P.push(...path[end]); N.push(...n); U.push(0.5, 0.5);
    for (let s = 0; s <= sides; s++) {
      const angle = s / sides * Math.PI * 2;
      P.push(...add(path[end], add(mul(u, radius * Math.cos(angle)), mul(v, radius * Math.sin(angle)))));
      N.push(...n); U.push(0.5 + 0.5 * Math.cos(angle), 0.5 + 0.5 * Math.sin(angle));
      if (s < sides) I.push(...(end ? [center, center + s + 2, center + s + 1] : [center, center + s + 1, center + s + 2]));
    }
  }
  const lo = [0, 1, 2].map((k) => Math.min(...P.filter((_, i) => i % 3 === k))), hi = [0, 1, 2].map((k) => Math.max(...P.filter((_, i) => i % 3 === k)));
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: { min: lo, max: hi } };
  allParts().push(part); return part;
}
export const rod = (m, a, b, r = 0.02, sides = 8) => tube(m, [a, b], r, sides);

export function print(tile, x, y, z, w, h, facing = '+z') {
  const part = decal(M.print, x, y, z, w, h, facing), column = tile % 4, row = Math.floor(tile / 4);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (column * 128 + 2 + part.uvs[i] * 124) / 512;
    part.uvs[i + 1] = (row * 64 + 2 + part.uvs[i + 1] * 60) / 512;
  }
  return part;
}
export function sign(tile, x, y, z, w, h, facing = '+z', material = M.cream) {
  const horizontal = facing === 'up', side = facing.endsWith('x');
  rb(material, x, y, z, side ? 0.025 : w + 0.025, horizontal ? 0.025 : h + 0.025, horizontal ? h + 0.025 : side ? w + 0.025 : 0.025, 0.01);
  const at = [x, y, z], axis = horizontal ? 1 : side ? 0 : 2;
  at[axis] += (facing.startsWith('-') ? -1 : 1) * 0.0134;
  print(tile, ...at, w, h, facing);
}
export function bolt(x, y, z, facing = 'up', radius = 0.017) {
  const delta = facing === 'up' ? [0, 0.008, 0] : facing.endsWith('x') ? [0.008, 0, 0] : [0, 0, 0.008];
  return rod(M.steel, sub([x, y, z], mul(delta, 0.5)), add([x, y, z], mul(delta, 0.5)), radius, 6);
}
export function foot(x, z, size = 0.19, y = 0.08) {
  rb(M.steel, x, y + 0.016, z, size, 0.032, size, 0.01);
  for (const s of [-1, 1]) bolt(x + s * size * 0.31, y + 0.036, z + s * size * 0.31, 'up', 0.014);
}
export function base(row) {
  rb(M.ground, 0, 0.04, 0, row.w, 0.08, row.d, 0.025, { res: 1.1, uv: 1.4 });
  for (const x of [-row.w / 6, row.w / 6]) flat(M.cream, x, 0.0806, 0, 0.008, 0.001, row.d - 0.07);
  for (const x of [-1, 1]) for (const z of [-1, 1]) print(16, x * (row.w / 2 - 0.21), 0.082, z * (row.d / 2 - 0.16), 0.28, 0.12, 'up');
}
export function rails(cx, cz, length = 2.4) {
  for (let i = 0; i < 7; i++) {
    const z = cz - length / 2 + 0.1 + i * (length - 0.2) / 6;
    rb(M.wood, cx, 0.1, z, 1.1, 0.08, 0.1, 0.012);
    for (const x of [-0.38, 0.38]) {
      flat(M.navy, cx + x, 0.146, z, 0.16, 0.012, 0.13);
      for (const s of [-1, 1]) bolt(cx + x + s * 0.06, 0.16, z, 'up', 0.012);
    }
  }
  for (const x of [-0.38, 0.38]) {
    rb(M.teal, cx + x, 0.182, cz, 0.065, 0.09, length, 0.009);
    flat(M.steel, cx + x, 0.229, cz, 0.058, 0.009, length);
  }
}
export function pull(x, y, z, length = 0.13, facing = '+z') {
  const offset = facing === '-z' ? -0.045 : 0.045;
  tube(M.steel, [[x, y - length / 2, z], [x, y - length / 2, z + offset], [x, y + length / 2, z + offset], [x, y + length / 2, z]], 0.012, 6, 3);
}
export function insetRoof(x, top, z, w, d) {
  // The seams sit inside a shallow rolled lip, keeping every printed vertex within catalog height.
  rb(M.cream, x, top - 0.062, z, w, 0.116, d, 0.025, { seg: 2 });
  for (const side of [-1, 1]) {
    rb(M.cream, x, top - 0.005, z + side * (d / 2 - 0.015), w, 0.01, 0.03, 0.004);
    rb(M.cream, x + side * (w / 2 - 0.015), top - 0.005, z, 0.03, 0.01, d - 0.06, 0.004);
  }
  print(26, x, top - 0.0025, z, w - 0.065, d - 0.065, 'up');
}
export function valve(x, y, z, r = 0.07) {
  cyl(M.steel, x, y, z, 0.025, 0.1, { axis: 'z', seg: 8 });
  const pts = Array.from({ length: 13 }, (_, i) => [x + Math.cos(i / 12 * Math.PI * 2) * r, y + Math.sin(i / 12 * Math.PI * 2) * r, z + 0.065]);
  tube(M.peach, pts, 0.012, 6);
  for (const a of [0, Math.PI * 2 / 3, Math.PI * 4 / 3]) rod(M.peach, [x, y, z + 0.065], [x + Math.cos(a) * r, y + Math.sin(a) * r, z + 0.065], 0.008, 6);
}
