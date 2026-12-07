import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { M, CELLS } from './_bundle-prp022-look.mjs';

export const rb = (m, x, y, z, w, h, d, r = 0.012, options = {}) =>
  roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 2, uv: 0.65, ...options });
export const small = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.6 });
export function cy(m, x, y, z, r, length, axis = 'y', options = {}) {
  const p = cylinder(m, x, y, z, r, length, { axis, seg: 12, res: 2, uv: 0.5, ...options });
  // The kit swaps y/z for this axis; compensate for that reflection in our own parts.
  if (axis === 'z') for (let i = 0; i < p.indices.length; i += 3) {
    [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  }
  return p;
}

export function print(cell, x, y, z, w, h, facing = '+z', crop) {
  const p = decal(M.print, x, y, z, w, h, facing);
  const [u, v, tw, th] = crop || CELLS[cell];
  // Half-pixel inset keeps neighboring atlas cells out of the mipmapped plates.
  p.uvs = p.uvs.map((q, i) => ((i % 2 ? v : u) + 0.7 + q * ((i % 2 ? th : tw) - 1.4)) / 512);
  return p;
}

export function screw(x, y, z, facing = '+z', radius = 0.014) {
  cy(M.steel, x, y, z, radius, 0.008, facing === 'up' ? 'y' : 'z', { seg: 6 });
  decal(M.rubber, x, y + (facing === 'up' ? 0.0045 : 0), z + (facing === 'up' ? 0 : 0.0045), radius * 1.25, 0.003, facing);
}

export function rod(m, a, b, radius = 0.012, seg = 8) {
  const d = b.map((v, i) => v - a[i]), len = Math.hypot(...d);
  const p = cy(m, 0, 0, 0, radius, len, 'y', { seg });
  return transform(p, {
    rotX: Math.asin(d[2] / len) * 180 / Math.PI,
    rotZ: Math.atan2(-d[0], d[1]) * 180 / Math.PI,
    move: a.map((v, i) => (v + b[i]) / 2),
  });
}

export function pull(x, y, z, width = 0.2, material = M.steel) {
  for (const s of [-1, 1]) rb(material, x + s * width / 2, y, z + 0.014, 0.024, 0.046, 0.048, 0.008);
  rb(material, x, y, z + 0.043, width + 0.025, 0.026, 0.025, 0.01);
}

// Rounded annular extrusion, axis +z. Kept local because the kit cylinder has solid caps.
export function ring(m, x, y, z, outer, inner, length, seg = 40, bevel = 0.008) {
  const b = Math.min(bevel, (outer - inner) / 3, length / 3), h = length / 2;
  const profile = [
    [outer - b, -h, 0, -1], [outer, -h + b, 1, 0], [outer, h - b, 1, 0],
    [outer - b, h, 0, 1], [inner + b, h, 0, 1], [inner, h - b, -1, 0],
    [inner, -h + b, -1, 0], [inner + b, -h, 0, -1], [outer - b, -h, 0, -1],
  ];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const [r, zz, nr, nz] of profile) for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    positions.push(x + r * c, y + r * s, z + zz);
    normals.push(nr * c, nr * s, nz);
    uvs.push(i / seg, zz * 2);
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i, n = k + seg + 1;
    indices.push(k, k + 1, n + 1, k, n + 1, n);
  }
  const p = { material: m, positions, normals, uvs, indices, box: {
    min: [x - outer, y - outer, z - h], max: [x + outer, y + outer, z + h],
  } };
  allParts().push(p);
  return p;
}

export function foundation(row, cell) {
  rb(M.ground, 0, 0.04, 0, row.w, 0.08, row.d, 0.018, { res: 1.3 });
  // Shallow expansion joints and an inset identification tile on the existing slab.
  for (const x of [-2.13, 2.13]) small(M.sand, x, 0.0804, 0, 0.008, 0.001, 2.8);
  print(cell, -1.45, 0.0815, 1.14, 0.94, 0.235, 'up');
  for (const x of [-2.3, 2.3]) small(M.ivory, x, 0.081, 1.18, 0.08, 0.002, 0.25);
}
