import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { M } from './_bundle-prp065-materials.mjs';

export const rb = (mat, x, y, z, w, h, d, r = .005, opts = {}) => roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 1, uv: .6, ...opts });
export const cy = (mat, x, y, z, radius, length, opts = {}) => cylinder(mat, x, y, z, radius, length, { seg: 12, res: 1, uv: .3, ...opts });

export function scalePart(part, sx = 1, sy = 1, sz = 1, origin = [0, 0, 0]) {
  const s = [sx, sy, sz];
  for (let i = 0; i < part.positions.length; i += 3) {
    const normal = part.normals.slice(i, i + 3).map((n, k) => n / s[k]), length = Math.hypot(...normal) || 1;
    for (let k = 0; k < 3; k++) { part.positions[i + k] = origin[k] + (part.positions[i + k] - origin[k]) * s[k]; part.normals[i + k] = normal[k] / length; }
  }
  updateBounds(part);
  return part;
}

export function updateBounds(part) {
  const P = part.positions;
  part.box = {
    min: [0, 1, 2].map((k) => Math.min(...P.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map((k) => Math.max(...P.filter((_, i) => i % 3 === k))),
  };
}

export function ellipse(mat, x, y, z, width, depth, height, bevel = .004, segments = 40) {
  return scalePart(cy(mat, x, y, z, width / 2, height, { bevel, seg: segments }), 1, 1, depth / width, [x, y, z]);
}

export function finishTop(part, width, depth) {
  const keep = [], top = [], remap = new Map(), P = [], N = [], U = [];
  for (let i = 0; i < part.indices.length; i += 3) {
    const triangle = part.indices.slice(i, i + 3);
    if (triangle.every((j) => part.normals[j * 3 + 1] > .99999)) top.push(...triangle);
    else keep.push(...triangle);
  }
  const I = top.map((old) => {
    if (!remap.has(old)) {
      const point = part.positions.slice(old * 3, old * 3 + 3);
      remap.set(old, P.length / 3); P.push(...point); N.push(0, 1, 0);
      U.push(point[0] / width + .5, point[2] / depth + .5);
    }
    return remap.get(old);
  });
  part.indices = keep;
  const cap = { material: M.finish, positions: P, normals: N, uvs: U, indices: I, decal: true };
  updateBounds(cap); allParts().push(cap);
}

export function annulus(mat, x, y, z, rx, rz, width = .001, segments = 48) {
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i <= segments; i++) {
    const angle = i / segments * Math.PI * 2;
    for (const side of [-1, 1]) {
      const px = x + Math.cos(angle) * (rx + side * width / 2), pz = z + Math.sin(angle) * (rz + side * width / 2);
      P.push(px, y, pz); N.push(0, 1, 0); U.push(px, pz);
    }
    if (i < segments) { const k = i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const part = { material: mat, positions: P, normals: N, uvs: U, indices: I, decal: true };
  updateBounds(part); allParts().push(part); return part;
}

export function beam(mat, from, to, width = .021, depth = width) {
  const vector = to.map((v, k) => v - from[k]), length = Math.hypot(...vector);
  const p = rb(mat, 0, 0, 0, width, length, depth, Math.min(width, depth) * .22);
  transform(p, { rotZ: -Math.atan2(vector[0], vector[1]) * 180 / Math.PI });
  const planar = Math.hypot(vector[0], vector[1]);
  // Beams here lie in radial vertical planes; rotate their horizontal direction about y.
  if (Math.abs(vector[2]) > 1e-8) {
    const P = p.positions, N = p.normals;
    const direction = vector.map((v) => v / length), right = [direction[1], -direction[0], 0];
    const rl = Math.hypot(...right) || 1;
    for (let k = 0; k < 3; k++) right[k] /= rl;
    const back = [right[1] * direction[2], -right[0] * direction[2], right[0] * direction[1] - right[1] * direction[0]];
    // Recreate this small part from its unrotated local basis.
    transform(p, { rotZ: Math.atan2(vector[0], vector[1]) * 180 / Math.PI });
    for (let i = 0; i < P.length; i += 3) {
      const a = P.slice(i, i + 3), n = N.slice(i, i + 3);
      for (let k = 0; k < 3; k++) { P[i + k] = a[0] * right[k] + a[1] * direction[k] + a[2] * back[k]; N[i + k] = n[0] * right[k] + n[1] * direction[k] + n[2] * back[k]; }
    }
  }
  transform(p, { move: from.map((v, k) => (v + to[k]) / 2) });
  return p;
}

export function screw(x, y, z, facing = '+z', radius = .005) {
  const axis = facing.includes('x') ? 'x' : facing === 'up' ? 'y' : 'z';
  const sign = facing.startsWith('-') ? -1 : 1, depth = .0024;
  cy(M.metal, x, y, z, radius, depth, { axis, seg: 8 });
  if (axis === 'y') box(M.dark, x, y + .0013, z, radius * 1.3, .0004, radius * .21);
  else if (axis === 'x') box(M.dark, x + sign * .0013, y, z, .0004, radius * .21, radius * 1.3);
  else box(M.dark, x, y, z + sign * .0013, radius * 1.3, radius * .21, .0004);
}

export function print(code, x, y, z, width, height, facing = '+z') {
  const part = decal(M.print, x, y, z, width, height, facing);
  part.uvs = part.uvs.map((n, i) => i % 2 ? (Math.floor(code / 4) * 64 + 2 + n * 60) / 128 : (code % 4 * 128 + 2 + n * 124) / 512);
  return part;
}

// A small, rounded rectangular welt or stitched line, using a compact tube mesh.
export function welt(mat, width, depth, y, corner = .022, radius = .0015, dashed = false) {
  const centers = [], steps = 7;
  for (let c = 0; c < 4; c++) {
    const angle0 = -Math.PI / 2 + c * Math.PI / 2;
    const cx = [1, 1, -1, -1][c] * (width / 2 - corner), cz = [-1, 1, 1, -1][c] * (depth / 2 - corner);
    for (let j = 0; j <= steps; j++) {
      const angle = angle0 + j / steps * Math.PI / 2;
      centers.push([cx + Math.cos(angle) * corner, cz + Math.sin(angle) * corner]);
    }
  }
  if (dashed) {
    for (let i = 0; i < centers.length; i++) {
      const a = centers[i], b = centers[(i + 1) % centers.length], length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const count = Math.max(1, Math.ceil(length / .017));
      for (let j = 0; j < count; j++) {
        const t0 = (j + .15) / count, t1 = (j + .52) / count, middle = (t0 + t1) / 2;
        const p = decal(mat, a[0] + (b[0] - a[0]) * middle, y, a[1] + (b[1] - a[1]) * middle, length * (t1 - t0), radius * 2, 'up');
        transform(p, { rotY: -Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, about: [a[0] + (b[0] - a[0]) * middle, y, a[1] + (b[1] - a[1]) * middle] });
      }
    }
    return;
  }
  const P = [], N = [], U = [], I = [], count = centers.length;
  for (let i = 0; i <= count; i++) {
    const at = centers[i % count], before = centers[(i + count - 1) % count], after = centers[(i + 1) % count];
    const dx = after[0] - before[0], dz = after[1] - before[1], length = Math.hypot(dx, dz) || 1;
    for (let j = 0; j <= 4; j++) {
      const angle = j / 4 * Math.PI * 2, nx = dz / length * Math.cos(angle), ny = Math.sin(angle), nz = -dx / length * Math.cos(angle);
      P.push(at[0] + nx * radius, y + ny * radius, at[1] + nz * radius); N.push(nx, ny, nz); U.push(i / count, j / 4);
    }
    if (i < count) for (let j = 0; j < 4; j++) { const k = i * 5 + j; I.push(k, k + 1, k + 6, k, k + 6, k + 5); }
  }
  const part = { material: mat, positions: P, normals: N, uvs: U, indices: I };
  updateBounds(part); allParts().push(part); return part;
}
