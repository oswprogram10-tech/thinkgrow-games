import { allParts, roundedBox, decal } from '../../kit.mjs';
import { M, CELLS } from './_bundle-prp085-materials.mjs';

export const soft = (mat, x, y, z, w, h, d, r = 0.004, extra = {}) =>
  roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 0.35, uv: 0.55, ...extra });

export function sticker(mat, cell, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing);
  const [u, v, sw, sh] = typeof cell === 'string' ? CELLS[cell] : cell;
  p.uvs = p.uvs.map((a, i) => (a * (i % 2 ? sh : sw) + (i % 2 ? v : u)) / 512);
  return p;
}

function addPart(material, positions, normals, uvs, indices) {
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const p = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(p);
  return p;
}

// A continuous, softly bent pull. Its middle ring has a vertical tangent, so
// the outer z coordinate is exactly the catalog front for the wall cabinets.
export function pull(x, y, faceZ, outerZ, height = 0.155, radius = 0.0065) {
  const top = height / 2 - radius, out = outerZ - radius;
  const path = [
    [y - top + 0.008, faceZ + 0.002],
    [y - top, faceZ + 0.014],
    [y - top + 0.005, out - 0.006],
    [y - top + 0.017, out],
    [y, out],
    [y + top - 0.017, out],
    [y + top - 0.005, out - 0.006],
    [y + top, faceZ + 0.014],
    [y + top - 0.008, faceZ + 0.002],
  ];
  const P = [], N = [], U = [], I = [], sides = 8;
  for (let i = 0; i < path.length; i++) {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ty = (b[0] - a[0]) / len, tz = (b[1] - a[1]) / len;
    for (let j = 0; j <= sides; j++) {
      const angle = j / sides * Math.PI * 2, c = Math.cos(angle), s = Math.sin(angle);
      const n = [c, -tz * s, ty * s];
      P.push(x + n[0] * radius, path[i][0] + n[1] * radius, path[i][1] + n[2] * radius);
      N.push(...n); U.push(j / sides, i / (path.length - 1));
      if (i && j < sides) {
        const q = i * (sides + 1) + j, p = q - sides - 1;
        I.push(p, q, q + 1, p, q + 1, p + 1);
      }
    }
  }
  return addPart(M.METAL, P, N, U, I);
}

// Use the shared atlas directly on the top face. This keeps the care marking
// flush with the counter and avoids a decal above the model's catalog height.
export function counterTop(W, D, H) {
  const r = 0.016, seg = 2, res = 0.32;
  const p = soft(M.IVORY, 0, H - 0.04, 0, W, 0.08, D, r, { seg, res, uv: 0.8 });
  const nx = 2 * seg + Math.max(1, Math.ceil((W - 2 * r) / res)) + 1;
  const nz = 2 * seg + Math.max(1, Math.ceil((D - 2 * r) / res)) + 1;
  const count = nx * nz, triangleCount = (nx - 1) * (nz - 1) * 6;
  const P = p.positions.slice(0, count * 3), N = p.normals.slice(0, count * 3), U = [];
  for (let i = 0; i < count; i++) U.push(P[i * 3] / W + 0.5, 0.5 + (P[i * 3 + 2] / D + 0.5) * 0.5);
  const q = addPart(M.COUNTER, P, N, U, p.indices.slice(0, triangleCount));
  q.decal = true;
  p.positions = p.positions.slice(count * 3);
  p.normals = p.normals.slice(count * 3);
  p.uvs = p.uvs.slice(count * 2);
  p.indices = p.indices.slice(triangleCount).map(i => i - count);
  return p;
}
