import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';

export const B = (m, x, y, z, w, h, d, r = .006) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 4, uv: .4 });
export const C = (m, x, y, z, r, len, axis = 'y', seg = 10) => cylinder(m, x, y, z, r, len, { axis, seg, res: 4, uv: .3 });

// Smooth rounded slab with independent top material and very few vertices.
// A swept quarter-circle profile gives the broad pad/tray a soft, continuous rim.
export function slab(side, top, x, y, z, w, h, d, corner = .025, bevel = .008) {
  bevel = Math.min(bevel, h * .45, corner * .7);
  corner = Math.min(corner, w * .45, d * .45);
  const outline = inset => {
    const result = [];
    for (let q = 0; q < 4; q++) {
      const angle = q * Math.PI / 2;
      const sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1;
      for (let i = 0; i <= 3; i++) {
        const a = angle + i * Math.PI / 6;
        result.push([sx * (w / 2 - corner) + Math.cos(a) * (corner - inset), sz * (d / 2 - corner) + Math.sin(a) * (corner - inset), Math.cos(a), Math.sin(a)]);
      }
    }
    return result;
  };
  const box = { min: [x - w / 2, y - h / 2, z - d / 2], max: [x + w / 2, y + h / 2, z + d / 2] };
  const levels = [
    [-h / 2, bevel, -1, 0], [-h / 2 + bevel * .292893, bevel * .292893, -.707107, .707107],
    [-h / 2 + bevel, 0, 0, 1], [h / 2 - bevel, 0, 0, 1],
    [h / 2 - bevel * .292893, bevel * .292893, .707107, .707107], [h / 2, bevel, 1, 0],
  ];
  const P = [], N = [], U = [], I = [], count = 16;
  for (const [yy, inset, ny, nr] of levels) for (const [xx, zz, nx, nz] of outline(inset)) {
    P.push(x + xx, y + yy, z + zz); N.push(nx * nr, ny, nz * nr); U.push(xx / .4, yy / .4 + zz / .4);
  }
  for (let ring = 0; ring < levels.length - 1; ring++) for (let k = 0; k < count; k++) {
    const a = ring * count + k, b = ring * count + (k + 1) % count, c = b + count, e = a + count;
    I.push(a, e, b, b, e, c);
  }
  allParts().push({ material: side, positions: P, normals: N, uvs: U, indices: I, box });
  for (const sign of [-1, 1]) {
    const positions = [x, y + sign * h / 2, z], normals = [0, sign, 0], uvs = [.5, .5], indices = [];
    for (const [xx, zz] of outline(bevel)) { positions.push(x + xx, y + sign * h / 2, z + zz); normals.push(0, sign, 0); uvs.push(xx / w + .5, zz / d + .5); }
    for (let k = 0; k < count; k++) { const a = k + 1, b = (k + 1) % count + 1; indices.push(...(sign > 0 ? [0, b, a] : [0, a, b])); }
    allParts().push({ material: sign > 0 ? top : side, positions, normals, uvs, indices, box });
  }
}

export function label(m, cell, x, y, z, w, h, facing = '+z') {
  const part = decal(m, x, y, z, w, h, facing);
  const col = cell % 2, row = Math.floor(cell / 2);
  part.uvs = part.uvs.map((n, i) => i % 2 ? (row + .018 + n * .964) / 8 : (col + .008 + n * .984) / 2);
  return part;
}

export function bolt(metal, slot, x, y, z, facing = '+z', r = .0055) {
  const sign = facing === '-z' ? -1 : 1;
  C(metal, x, y, z, r, .002, 'z', 8);
  decal(slot, x, y, z + sign * .00115, r * 1.15, .0012, facing);
}

export function fit(row, original) {
  const scale = [row.w / original[0], row.h / original[2], row.d / original[1]];
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) { p.positions[i + k] *= scale[k]; p.normals[i + k] /= scale[k]; }
      const length = Math.hypot(...p.normals.slice(i, i + 3));
      for (let k = 0; k < 3; k++) p.normals[i + k] /= length;
    }
    // Shared box objects intentionally keep slab caps out of their own AO.
  }
  const boxes = new Set(allParts().map(p => p.box));
  for (const box of boxes) for (let k = 0; k < 3; k++) { box.min[k] *= scale[k]; box.max[k] *= scale[k]; }
}
