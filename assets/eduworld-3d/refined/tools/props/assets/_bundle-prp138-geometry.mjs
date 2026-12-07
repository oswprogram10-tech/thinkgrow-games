import { roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { M, TILES } from './_bundle-prp138-materials.mjs';

// All placements use the original 001 model's coordinates. Scale x/z independently
// to the exact catalog envelope, including the original handles' front extent.
export function space(row, w, d, h) {
  const sx = row.w / w, sy = row.h / h, sz = row.d / d;
  const B = (mat, x, y, z, a, b, c, r = 0.005, options = {}) =>
    roundedBox(mat, x * sx, y * sy, z * sz, a * sx, b * sy, c * sz, r * Math.min(sx, sy, sz), { seg: 1, res: 2, uv: 0.65, ...options });
  const Q = (mat, x, y, z, a, b, c) => box(mat, x * sx, y * sy, z * sz, a * sx, b * sy, c * sz, { uv: 0.4 });
  const C = (mat, x, y, z, r, len, axis = 'y', seg = 8) => {
    const p = cylinder(mat, 0, 0, 0, r, len, { axis, seg, res: 4 });
    for (let i = 0; i < p.positions.length; i += 3) {
      p.positions[i] *= sx; p.positions[i + 1] *= sy; p.positions[i + 2] *= sz;
    }
    return transform(p, { move: [x * sx, y * sy, z * sz] });
  };
  const stamp = (tile, x, y, z, a, b, facing = '+z') => {
    const [u, v, tw, th] = TILES[tile];
    const p = decal(M.print, x * sx, y * sy, z * sz, a * (facing === '+x' || facing === '-x' ? sz : sx), b * (facing === 'up' ? sz : sy), facing);
    for (let i = 0; i < p.uvs.length; i += 2) {
      p.uvs[i] = (u + 1 + p.uvs[i] * (tw - 2)) / 512;
      p.uvs[i + 1] = (v + 1 + p.uvs[i + 1] * (th - 2)) / 512;
    }
    return p;
  };
  const turn = (p, rotX, x, y, z) => transform(p, { rotX, about: [x * sx, y * sy, z * sz] });
  const screw = (x, y, z, facing = '+z', size = 0.012) => stamp('screw', x, y, z, size, size, facing);
  return { B, Q, C, stamp, screw, turn };
}

export function verticalPull(g, x, y, faceZ, frontZ) {
  const { B, Q, screw } = g;
  for (const dy of [-0.067, 0.067]) {
    Q(M.frame, x, y + dy, (faceZ + frontZ - 0.014) / 2, 0.016, 0.017, frontZ - faceZ - 0.014);
    screw(x, y + dy, faceZ + 0.0008, '+z', 0.016);
  }
  B(M.frame, x, y, frontZ - 0.007, 0.016, 0.164, 0.014, 0.006);
}

export function horizontalPull(g, x, y, faceZ, frontZ) {
  const { B, Q, screw } = g;
  for (const dx of [-0.073, 0.073]) {
    Q(M.frame, x + dx, y, (faceZ + frontZ - 0.014) / 2, 0.015, 0.015, frontZ - faceZ - 0.014);
    screw(x + dx, y, faceZ + 0.0008, '+z', 0.017);
  }
  B(M.frame, x, y - 0.005, frontZ - 0.007, 0.166, 0.014, 0.014, 0.005);
}

export function plate(g, tile, x, y, z, w, h, facing = '+z') {
  if (facing === '+z' || facing === '-z') {
    g.Q(M.steel, x, y, z, w + 0.01, h + 0.008, 0.004);
    g.stamp(tile, x, y, z + (facing === '+z' ? 0.0022 : -0.0022), w, h, facing);
  } else if (facing === '+x' || facing === '-x') {
    g.Q(M.steel, x, y, z, 0.004, h + 0.008, w + 0.01);
    g.stamp(tile, x + (facing === '+x' ? 0.0022 : -0.0022), y, z, w, h, facing);
  }
}
