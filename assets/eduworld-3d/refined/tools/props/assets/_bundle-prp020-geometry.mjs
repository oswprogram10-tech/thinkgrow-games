import { roundedBox, box, cylinder, transform, allParts } from '../../kit.mjs';
import { M, stamp } from './_bundle-prp020-materials.mjs';

export const r = (m, x, y, z, w, h, d, radius = 0.012, options = {}) => roundedBox(m, x, y, z, w, h, d, radius, { seg: 1, res: 20, uv: 0.65, ...options });
export const b = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.65 });
export const c = (m, x, y, z, radius, length, axis = 'y', seg = 10) => cylinder(m, x, y, z, radius, length, { axis, seg, res: 20, uv: 0.4 });

export function rod(m, a, end, radius = 0.02, seg = 8) {
  const d = end.map((v, i) => v - a[i]), length = Math.hypot(...d);
  const p = c(m, 0, 0, 0, radius, length, 'z', seg);
  transform(p, { rotX: -Math.asin(d[1] / length) * 180 / Math.PI });
  return transform(p, { rotY: Math.atan2(d[0], d[2]) * 180 / Math.PI, move: a.map((v, i) => (v + end[i]) / 2) });
}

export function bolt(x, y, z, facing = '+z', radius = 0.013) {
  const axis = facing === 'up' ? 'y' : facing.includes('x') ? 'x' : 'z';
  return c(M.steel, x, y, z, radius, 0.009, axis, 6);
}

export function pull(x, y, z, length = 0.16, horizontal = false) {
  const dx = horizontal ? length / 2 : 0, dy = horizontal ? 0 : length / 2;
  for (const s of [-1, 1]) r(M.steel, x + s * dx, y + s * dy, z + 0.014, 0.033, 0.033, 0.035, 0.008);
  r(M.steel, x, y, z + 0.04, horizontal ? length + 0.03 : 0.026, horizontal ? 0.026 : length + 0.03, 0.025, 0.01);
}

export function floor(row, z = 0) {
  r(M.floor, 0, 0.04, z, row.w, 0.08, 3, 0.018, { res: 0.8 });
  for (const x of [-1.7, 0, 1.7]) b(M.joint, x, 0.0805, z, 0.008, 0.001, 2.88);
  for (const dz of [-0.5, 0.5]) b(M.joint, 0, 0.0805, z + dz, 4.86, 0.001, 0.008);
}

export function feet(x, z, w, d, y = 0.11) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) r(M.ink, x + sx * (w / 2 - 0.055), y, z + sz * (d / 2 - 0.055), 0.08, 0.06, 0.08, 0.008);
}

export function hatch(x, y, z, w, h, facing = '+z') {
  const s = facing === '-z' ? -1 : 1;
  r(M.navy, x, y, z, w, h, 0.014, 0.02);
  r(M.teal, x, y, z + s * 0.011, w - 0.045, h - 0.045, 0.016, 0.015);
  for (const dx of [-w / 2 + 0.04, w / 2 - 0.04]) for (const dy of [-h / 2 + 0.04, h / 2 - 0.04]) bolt(x + dx, y + dy, z + s * 0.024, facing, 0.009);
}

export function vent(x, y, z, w, h, facing = '+z') {
  stamp('vent', x, y, z, w, h, facing);
}

// Keep the catalog envelope exact, including the original pump rail's unusual depth.
// The correction is limited to rounding/rail end caps; layout coordinates stay faithful to the originals.
export function finish(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]); max[k] = Math.max(max[k], part.positions[i + k]);
  }
  const desired = [row.w, row.h, row.d], scale = desired.map((v, i) => v / (max[i] - min[i]));
  if (scale.some(s => Math.abs(s - 1) > 0.02)) throw Error('Unexpected change to original envelope: ' + scale.join(', '));
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - (k === 1 ? min[k] : (min[k] + max[k]) / 2)) * scale[k];
      const n = part.normals.slice(i, i + 3).map((v, k) => v / scale[k]), length = Math.hypot(...n);
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k] / length;
    }
    transform(part);
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error('Bundle point budget exceeded: ' + points);
}
