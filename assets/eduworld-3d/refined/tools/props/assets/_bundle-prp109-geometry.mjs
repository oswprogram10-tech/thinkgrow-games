import { allParts, roundedBox, box, decal, transform, writeGlb } from '../../kit.mjs';
import { regions } from './_bundle-prp109-materials.mjs';

export const soft = (m, x, y, z, w, h, d, r = 0.004, res = 0.6) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res, uv: 0.65 });
export const hidden = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d);

export function print(M, region, x, y, z, w, h, facing = '+z') {
  const p = decal(M.PRINT, x, y, z, w, h, facing), [u, v, rw, rh] = regions[region];
  for (let k = 0; k < p.uvs.length; k += 2) {
    p.uvs[k] = (u + 0.6 + p.uvs[k] * (rw - 1.2)) / 512;
    p.uvs[k + 1] = (v + 0.6 + p.uvs[k + 1] * (rh - 1.2)) / 512;
  }
  return p;
}

function disk(material, x, y, z, radius, facing) {
  const n = facing === '+x' ? [1, 0, 0] : facing === '-z' ? [0, 0, -1] : [0, 0, 1];
  const p = { material, positions: [x, y, z], normals: [...n], uvs: [0.5, 0.5], indices: [], decal: true };
  for (let i = 0; i <= 8; i++) {
    const a = i * Math.PI / 4, u = Math.cos(a) * radius, v = Math.sin(a) * radius;
    p.positions.push(x + (facing === '+x' ? 0 : u * n[2]), y + v, z + (facing === '+x' ? -u : 0));
    p.normals.push(...n); p.uvs.push(0.5 + Math.cos(a) / 2, 0.5 - Math.sin(a) / 2);
    if (i < 8) p.indices.push(0, i + 1, i + 2);
  }
  p.box = bounds(p.positions); allParts().push(p); return p;
}

export function screw(M, x, y, z, facing = '+z', r = 0.005) {
  disk(M.STEEL, x, y, z, r, facing);
  const p = decal(M.LEG, x + (facing === '+x' ? 0.00008 : 0), y, z + (facing === '-z' ? -0.00008 : facing === '+z' ? 0.00008 : 0), r * 1.12, r * 0.19, facing);
  return p;
}

export function book(M, { x, floor, z, w = 0.055, h = 0.2, d = 0.17, material = M.BLUE, title = 0, facing = '+z', lean = 0 }) {
  const first = allParts().length, sign = facing === '-z' ? -1 : 1;
  soft(material, x, floor + h / 2, z, w, h, d, Math.min(w / 5, 0.004));
  print(M, 'pages', x, floor + h + 0.00012, z - sign * 0.004, w * 0.73, d * 0.91, 'up');
  print(M, 'book' + (title % 8), x, floor + h * 0.52, z + sign * (d / 2 + 0.00012), w * 0.72, h * 0.79, facing);
  if (lean) for (const p of allParts().slice(first)) transform(p, { rotZ: lean, about: [x, floor, z] });
}

export function stack(M, x, floor, z, { w = 0.23, d = 0.17, count = 2, facing = '+z' } = {}) {
  const sign = facing === '-z' ? -1 : 1;
  for (let i = 0; i < count; i++) {
    const h = 0.026 + i * 0.004, y = floor + h / 2;
    soft([M.PEACH, M.MINT, M.YELLOW][i % 3], x + i * 0.008, y, z, w - i * 0.012, h, d, 0.003);
    print(M, 'pages', x + i * 0.008, y, z + sign * (d / 2 + 0.00012), w * 0.88 - i * 0.012, h * 0.53, facing);
    floor += h;
  }
}

export function bookend(M, x, floor, z, facing = '+z') {
  // Small folded plates: the book-facing edge is hidden, and the top is softly capped.
  hidden(M.BRASS, x, floor + 0.003, z, 0.075, 0.006, 0.16);
  soft(M.BRASS, x - 0.032, floor + 0.056, z, 0.007, 0.106, 0.15, 0.002);
  screw(M, x - 0.032, floor + 0.075, z + (facing === '-z' ? -0.0751 : 0.0751), facing, 0.003);
}

export function basket(M, x, floor, z, { w = 0.25, h = 0.15, d = 0.21, facing = '+z' } = {}) {
  const sign = facing === '-z' ? -1 : 1;
  soft(M.SAND, x, floor + h / 2, z, w, h, d, 0.009);
  print(M, 'basket', x, floor + h / 2, z + sign * (d / 2 + 0.00012), w * 0.92, h * 0.88, facing);
  soft(M.IVORY, x, floor + h - 0.009, z, w + 0.008, 0.018, d + 0.008, 0.005);
  decal(M.LEG, x, floor + h * 0.7, z + sign * (d / 2 + 0.0003), w * 0.22, 0.018, facing);
  print(M, 'label14', x, floor + h * 0.35, z + sign * (d / 2 + 0.0004), w * 0.55, 0.039, facing);
}

function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]); }
  return { min, max };
}

export function finish(row, materials, textures) {
  const parts = allParts(), b = bounds(parts.flatMap(p => p.positions)), target = [row.w, row.h, row.d];
  // Decals stand fractions of a millimetre proud. Include those in the exact catalog fit.
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      p.positions[i + k] = ((p.positions[i + k] - b.min[k]) / (b.max[k] - b.min[k]) - (k === 1 ? 0 : 0.5)) * target[k];
    }
    p.box = bounds(p.positions);
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  const bytes = writeGlb(materials, textures, { name: row.short, extras: { refines: row.id, style: 'refined pastel v1' } }).length;
  if (points > 6000 || bytes > 300000 || textures.length > 6) throw Error(`${row.short}: budget exceeded: ${points} points, ${bytes} bytes, ${textures.length} textures`);
  return { materials, textures, bake: { strength: 0.34, far: 0.25 } };
}
