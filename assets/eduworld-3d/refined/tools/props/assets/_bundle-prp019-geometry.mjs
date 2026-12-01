import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { M } from './_bundle-prp019-materials.mjs';

export const rb = (mat, x, y, z, w, h, d, r = 0.016, options = {}) =>
  roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 10, uv: 0.65, ...options });
export const slab = (mat, x, y, z, w, h, d) => box(mat, x, y, z, w, h, d, { uv: 0.65 });
export const round = (mat, x, y, z, radius, length, axis = 'y', seg = 10) =>
  cylinder(mat, x, y, z, radius, length, { axis, seg, res: 10 });

export function sticker(tile, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing);
  const ox = tile % 2 * 256, oy = Math.floor(tile / 2) * 64;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (ox + 1 + p.uvs[i] * 254) / 512;
    p.uvs[i + 1] = (oy + 1 + p.uvs[i + 1] * 62) / 512;
  }
  return p;
}

export function beam(mat, a, b, width, depth = width, radius = 0.01) {
  const v = b.map((n, k) => n - a[k]), length = Math.hypot(...v);
  const p = rb(mat, 0, 0, 0, width, length, depth, radius);
  return transform(p, {
    rotX: Math.asin(v[2] / length) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, k) => (n + b[k]) / 2),
  });
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

// Twenty-one vertices per hex head: closed visible cap, six smooth metal sides; its back sits in the plate.
export function bolt(x, y, z, facing = 'up', radius = 0.019) {
  const axis = facing === 'up' ? [0, 1, 0] : facing === '+z' ? [0, 0, 1] : facing === '-z' ? [0, 0, -1] : facing === '+x' ? [1, 0, 0] : [-1, 0, 0];
  const right = facing === 'up' || facing.endsWith('z') ? [1, 0, 0] : [0, 0, 1];
  const up = [axis[1] * right[2] - axis[2] * right[1], axis[2] * right[0] - axis[0] * right[2], axis[0] * right[1] - axis[1] * right[0]];
  const P = [], N = [], U = [], I = [], length = 0.012;
  const add = (r, angle, h, cap) => {
    const normal = cap ? axis : right.map((v, k) => v * Math.cos(angle) + up[k] * Math.sin(angle));
    P.push(...[x, y, z].map((v, k) => v + axis[k] * h + r * (right[k] * Math.cos(angle) + up[k] * Math.sin(angle))));
    N.push(...normal); U.push(r * Math.cos(angle) + 0.5, r * Math.sin(angle) + 0.5);
  };
  add(0, 0, length, true);
  for (let s = 0; s < 6; s++) add(radius, s * Math.PI / 3, length, true);
  for (let s = 0; s < 6; s++) I.push(0, s + 1, (s + 1) % 6 + 1);
  for (const h of [0, length]) for (let s = 0; s <= 6; s++) add(radius, s * Math.PI / 3, h, false);
  for (let s = 0; s < 6; s++) I.push(7 + s, 8 + s, 15 + s, 7 + s, 15 + s, 14 + s);
  const part = { material: M.steel, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) };
  allParts().push(part); return part;
}

export function foundation(x, z, height = 0.08, wide = 0.29) {
  rb(M.teal, x, height + 0.025, z, wide, 0.05, wide, 0.015);
  rb(M.navy, x, height + 0.07, z, wide * 0.56, 0.07, wide * 0.56, 0.01);
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) bolt(x + dx * wide * 0.33, height + 0.05, z + dz * wide * 0.33);
}

export function base(row, joints = true) {
  rb(M.ground, 0, 0.04, 0, row.w, 0.08, row.d, 0.025, { res: 0.8, uv: 1.7 });
  if (joints) for (const x of [-2.12, 2.12]) slab(M.carton, x, 0.0807, 0, 0.012, 0.001, 2.78);
}

// Chamfered rectangular arch ribs. Separate short sections keep the occlusion boxes close to the actual arch.
export function arch(mat, z, height, { radiusX = 1.8, eave = 2, thickness = 0.18, depth = 0.24, steps = 20 } = {}) {
  const rise = height - thickness / 2 - eave, r = thickness / 2, d = depth / 2, bevel = 0.025;
  const cross = [[-r + bevel, -d], [r - bevel, -d], [r, -d + bevel], [r, d - bevel], [r - bevel, d], [-r + bevel, d], [-r, d - bevel], [-r, -d + bevel]];
  const frame = (t) => {
    const a = -Math.PI / 2 + t * Math.PI;
    const nx = Math.sin(a) / radiusX, ny = Math.cos(a) / rise, norm = Math.hypot(nx, ny);
    return { x: radiusX * Math.sin(a), y: eave + rise * Math.cos(a), nx: nx / norm, ny: ny / norm, a };
  };
  for (let s = 0; s < steps; s++) {
    const P = [], N = [], U = [], I = [], frames = [frame(s / steps), frame((s + 1) / steps)];
    for (let edge = 0; edge < 8; edge++) {
      const a = cross[edge], b = cross[(edge + 1) % 8], nx = b[1] - a[1], nz = a[0] - b[0], norm = Math.hypot(nx, nz);
      const start = P.length / 3;
      for (const [fi, point] of [[0, a], [0, b], [1, b], [1, a]]) {
        const f = frames[fi], [u, v] = point;
        P.push(f.x + f.nx * u, f.y + f.ny * u, z + v);
        N.push(f.nx * nx / norm, f.ny * nx / norm, nz / norm);
        U.push((s + fi) / steps * 4, (edge + (point === b ? 1 : 0)) / 8);
      }
      const ab = P.slice(start * 3 + 3, start * 3 + 6).map((v, k) => v - P[start * 3 + k]);
      const ac = P.slice(start * 3 + 6, start * 3 + 9).map((v, k) => v - P[start * 3 + k]);
      const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
      const flip = n.reduce((sum, v, k) => sum + v * N[start * 3 + k], 0) < 0;
      I.push(...(flip ? [start, start + 2, start + 1, start, start + 3, start + 2] : [start, start + 1, start + 2, start, start + 2, start + 3]));
    }
    allParts().push({ material: mat, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) });
  }
  // Closed ends are hidden neatly inside the bearing collars.
  for (const t of [0, 1]) {
    const f = frame(t), P = [], N = [], U = [], I = [];
    const tangent = [radiusX * Math.cos(f.a), -rise * Math.sin(f.a), 0], len = Math.hypot(...tangent), sign = t === 0 ? -1 : 1;
    for (const [u, v] of cross) { P.push(f.x + f.nx * u, f.y + f.ny * u, z + v); N.push(...tangent.map((n) => n / len * sign)); U.push(u + 0.5, v + 0.5); }
    for (let i = 1; i < 7; i++) I.push(...(t ? [0, i + 1, i] : [0, i, i + 1]));
    allParts().push({ material: mat, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) });
  }
}
