import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { M, REGIONS } from './_bundle-prp049-materials.mjs';

// Weld the kit's coincident bevel vertices. Keeping one UV on the tiny bevels
// preserves the soft silhouette while leaving room for real books and hardware.
function compact(part) {
  const seen = new Map(), ids = [], P = [], N = [], U = [];
  for (let i = 0; i < part.positions.length / 3; i++) {
    const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3);
    const key = [...p, ...n].map((v) => Math.round(v * 1e8)).join(',');
    let id = seen.get(key);
    if (id === undefined) {
      id = P.length / 3; seen.set(key, id); P.push(...p); N.push(...n); U.push(...part.uvs.slice(i * 2, i * 2 + 2));
    }
    ids.push(id);
  }
  part.positions = P; part.normals = N; part.uvs = U;
  part.indices = part.indices.map((i) => ids[i]);
  return part;
}
export const soft = (m, x, y, z, w, h, d, r = 0.004, opts = {}) =>
  compact(roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 2, uv: 0.8, ...opts }));
export const rod = (m, x, y, z, r, l, axis = 'y', seg = 10) =>
  compact(cylinder(m, x, y, z, r, l, { axis, seg, res: 2, uv: 0.25 }));
export { allParts, box, transform };

export function stamp(key, x, y, z, w, h, facing = 'up') {
  const p = decal(M.print, x, y, z, w, h, facing), [rx, ry, rw, rh] = REGIONS[key];
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (rx + 1 + p.uvs[i] * (rw - 2)) / 512;
    p.uvs[i + 1] = (ry + 1 + p.uvs[i + 1] * (rh - 2)) / 512;
  }
  return p;
}

export function screw(x, y, z, facing = '+z', r = 0.0045) {
  const axis = facing === 'up' ? 'y' : facing.includes('x') ? 'x' : 'z';
  rod(M.metal, x, y, z, r, 0.0018, axis, 8);
  const n = facing === 'up' ? [0, 1, 0] : facing === '+z' ? [0, 0, 1] : facing === '-z' ? [0, 0, -1] : facing === '+x' ? [1, 0, 0] : [-1, 0, 0];
  stamp('screw', x + n[0] * 0.001, y + n[1] * 0.001, z + n[2] * 0.001, r * 1.45, r * 1.45, facing);
}

export function uprightBook(x, floor, front, w, h, d, color, lean = 0) {
  const start = allParts().length, z = front - d / 2;
  soft(M.books + color, x, floor + h / 2, z, w, h, d, Math.min(0.003, w / 7), { uv: 0.23 });
  stamp('spine' + color, x, floor + h / 2, front + 0.0004, w - 0.001, h - 0.002, '+z');
  const top = decal(M.paper, x, floor + h / 2 + h / 2 + 0.0004, z - 0.002, w - 0.005, d - 0.012, 'up');
  const side = decal(M.paper, x + w / 2 + 0.0003, floor + h / 2, z - 0.003, d - 0.014, h - 0.011, '+x');
  top.uvs = [0, 1, 1, 1, 1, 0, 0, 0];
  side.uvs = [0, 1, 1, 1, 1, 0, 0, 0];
  if (lean) {
    const parts = allParts().slice(start);
    for (const p of parts) transform(p, { rotZ: lean, about: [x, floor, z] });
    const low = Math.min(...parts.filter((p) => !p.decal).map((p) => p.box.min[1]));
    for (const p of parts) transform(p, { move: [0, floor - low, 0] });
  }
}

export function flatBook(x, floor, z, w, d, h, color, turn = 0) {
  const start = allParts().length;
  soft(M.books + color, x, floor + h / 2, z, w, h, d, 0.003, { uv: 0.23 });
  box(M.paper, x, floor + h / 2, z + d / 2 + 0.0002, w - 0.012, h - 0.007, 0.001, { uv: 0.18 });
  stamp('cover', x, floor + h + 0.0004, z, w - 0.015, d - 0.014);
  if (turn) for (const p of allParts().slice(start)) transform(p, { rotY: turn, about: [x, floor, z] });
}

export function bookend(x, floor, z, h) {
  box(M.frame, x - 0.024, floor + 0.002, z, 0.062, 0.004, 0.15);
  soft(M.frame, x, floor + h / 2, z, 0.009, h, 0.15, 0.003);
  for (const yy of [0.38, 0.68]) rod(M.metal, x + 0.005, floor + h * yy, z + 0.035, 0.003, 0.0015, 'x', 6);
}

export function scaleXZ(part, sx, sz) {
  for (let i = 0; i < part.positions.length; i += 3) {
    part.positions[i] *= sx; part.positions[i + 2] *= sz;
    const n = [part.normals[i] / sx, part.normals[i + 1], part.normals[i + 2] / sz], length = Math.hypot(...n);
    for (let k = 0; k < 3; k++) part.normals[i + k] = n[k] / length;
  }
  part.box = {
    min: [0, 1, 2].map((k) => Math.min(...part.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map((k) => Math.max(...part.positions.filter((_, i) => i % 3 === k))),
  };
  return part;
}
