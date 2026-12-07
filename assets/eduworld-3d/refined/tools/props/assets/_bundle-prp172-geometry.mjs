import { allParts, roundedBox, cylinder, decal, box } from '../../kit.mjs';

export { cylinder, decal, box };
export const soft = (m, x, y, z, w, h, d, r = 0.012) =>
  roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10, uv: 0.5 });
const sub = (a, b) => a.map((v, k) => v - b[k]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const n = Math.hypot(...a) || 1; return a.map(v => v / n); };

function part(material, positions, normals, uvs, indices, isDecal = false) {
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const p = { material, positions, normals, uvs, indices, box: { min, max } };
  if (isDecal) p.decal = true;
  allParts().push(p);
  return p;
}

export function quad(material, corners, hint, isDecal = false, uv) {
  const n = norm(cross(sub(corners[1], corners[0]), sub(corners[2], corners[0])));
  const flip = hint && n.reduce((s, v, k) => s + v * hint[k], 0) < 0;
  if (flip) for (let k = 0; k < 3; k++) n[k] *= -1;
  return part(material, corners.flat(), corners.flatMap(() => n),
    uv || corners.flatMap(p => [p[2], p[1]]), flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3], isDecal);
}

// A continuous low-sided tube, shared vertices along its path. Also used for
// rounded gunwales, standing rigging, ropes, steering wheels and flange beads.
export function tube(material, path, radius, sides = 6, caps = false) {
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i < path.length; i++) {
    const t = norm(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(0, i - 1)]));
    const ref = Math.abs(t[1]) < 0.92 ? [0, 1, 0] : [0, 0, 1];
    const a = norm(cross(t, ref)), b = cross(t, a);
    for (let j = 0; j <= sides; j++) {
      const th = j * Math.PI * 2 / sides;
      const n = a.map((v, k) => v * Math.cos(th) + b[k] * Math.sin(th));
      P.push(...path[i].map((v, k) => v + radius * n[k]));
      N.push(...n); U.push(j / sides, i / Math.max(1, path.length - 1));
    }
  }
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j, b = a + sides + 1;
    I.push(a, a + 1, b + 1, a, b + 1, b);
  }
  if (caps) for (const end of [0, path.length - 1]) {
    const c = P.length / 3;
    P.push(...path[end]);
    const n = norm(sub(path[end], path[end ? end - 1 : 1]));
    N.push(...n); U.push(0.5, 0.5);
    for (let j = 0; j < sides; j++) {
      const a = end * (sides + 1) + j;
      I.push(...(end ? [c, a, a + 1] : [c, a + 1, a]));
    }
  }
  return part(material, P, N, U, I);
}

export const rod = (m, a, b, r = 0.012, sides = 6) => tube(m, [a, b], r, sides, true);

export function torus(m, x, y, z, radius, thickness, axis = 'y', segments = 18, sides = 5) {
  const path = Array.from({ length: segments + 1 }, (_, i) => {
    const a = i * Math.PI * 2 / segments, c = radius * Math.cos(a), s = radius * Math.sin(a);
    return axis === 'x' ? [x, y + c, z + s] : axis === 'z' ? [x + c, y + s, z] : [x + c, y, z + s];
  });
  return tube(m, path, thickness, sides);
}

export function coil(m, x, y, z, radius = 0.105) {
  return tube(m, Array.from({ length: 43 }, (_, i) => {
    const t = i / 42, r = radius * (0.45 + 0.55 * t), a = t * Math.PI * 4.5;
    return [x + r * Math.cos(a), y + 0.006 * t, z + r * Math.sin(a)];
  }), 0.008, 4);
}

// The five stations and six basic cross-section levels come from the original
// GLBs. The bow is at -z and the motor/working end at +z in those files.
export function hullShape(W, D, motor) {
  const end = motor ? D / 2 - 0.24 : D / 2;
  const length = end + D / 2;
  const stations = [
    [-D / 2, 0.035],
    [-D / 2 + length * 0.08, W * 0.28],
    [-D / 2 + length * 0.30, W / 2],
    [-D / 2 + length * 0.84, W * 0.47],
    [end, W * 0.32],
  ];
  function width(z) {
    let i = 0;
    while (i < stations.length - 2 && z > stations[i + 1][0]) i++;
    const [z0, v0] = stations[i], [z1, v1] = stations[i + 1];
    const t = Math.max(0, Math.min(1, (z - z0) / (z1 - z0)));
    // Monotone Hermite interpolation keeps the catalog's exact widest station.
    const slope = k => {
      if (k === 0) return (stations[1][1] - stations[0][1]) / (stations[1][0] - stations[0][0]);
      if (k === stations.length - 1) return (stations[k][1] - stations[k - 1][1]) / (stations[k][0] - stations[k - 1][0]);
      const a = (stations[k][1] - stations[k - 1][1]) / (stations[k][0] - stations[k - 1][0]);
      const b = (stations[k + 1][1] - stations[k][1]) / (stations[k + 1][0] - stations[k][0]);
      return a * b <= 0 ? 0 : 2 * a * b / (a + b);
    };
    return (2 * t ** 3 - 3 * t ** 2 + 1) * v0 + (t ** 3 - 2 * t ** 2 + t) * (z1 - z0) * slope(i)
      + (-2 * t ** 3 + 3 * t ** 2) * v1 + (t ** 3 - t ** 2) * (z1 - z0) * slope(i + 1);
  }
  const zs = stations.flatMap(([z], i) => i === stations.length - 1 ? [z] :
    Array.from({ length: 4 }, (_, j) => z + (stations[i + 1][0] - z) * j / 4));
  return { end, stations, zs, width };
}

export function makeHull(shape, M) {
  const profile = (z, side) => {
    const w = shape.width(z), inside = Math.max(0.012, w - 0.045);
    return [[0, 0], [w * 0.72, 0.15], [w - 0.008, 0.515], [w, 0.53],
      [w - 0.008, 0.54], [inside, 0.54], [inside * 0.65, 0.28], [0, 0.18]]
      .map(([x, y]) => [side * x, y, z]);
  };
  for (const s of [-1, 1]) {
    for (let i = 0; i < shape.zs.length - 1; i++) {
      const a = profile(shape.zs[i], s), b = profile(shape.zs[i + 1], s);
      for (let j = 0; j < a.length - 1; j++) {
        const hint = j < 4 ? [s, -0.2, 0] : j === 4 ? [0, 1, 0] : [-s, 1, 0];
        quad(j < 4 ? M.body : M.ivory, [a[j], b[j], b[j + 1], a[j + 1]], hint);
      }
    }
    const rim = tube(M.ivory, shape.zs.map(z => [s * (shape.width(z) - 0.022), 0.542, z]), 0.014, 5);
    // Trim the bevel at the end planes; its circular section must not extend
    // the catalog depth beyond either original end of the vessel.
    for (let i = 2; i < rim.positions.length; i += 3)
      rim.positions[i] = Math.max(shape.zs[0], Math.min(shape.end, rim.positions[i]));
    rim.box.min[2] = shape.zs[0]; rim.box.max[2] = shape.end;
  }
  // Cap only the thickness of the U-shaped shell. The original stern is low
  // and open: a full-height transom would hide the ivory V-shaped interior.
  for (const z of [shape.zs[0], shape.end]) {
    const w = shape.width(z), n = [0, 0, z === shape.end ? 1 : -1];
    const inside = Math.max(0.012, w - 0.045);
    for (const s of [-1, 1]) {
      quad(M.ivory, [[0, 0, z], [s * w * 0.72, 0.15, z],
        [s * inside * 0.65, 0.28, z], [0, 0.18, z]], n);
      quad(M.ivory, [[s * w * 0.72, 0.15, z], [s * w, 0.53, z],
        [s * inside, 0.54, z], [s * inside * 0.65, 0.28, z]], n);
    }
  }
  return shape;
}

export function tile(p, x, y) {
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (x * 128 + 2 + p.uvs[i] * 124) / 512;
    p.uvs[i + 1] = (y * 128 + 2 + p.uvs[i + 1] * 124) / 256;
  }
  return p;
}

export const sticker = (mat, x, y, z, w, h, facing, tx, ty) => tile(decal(mat, x, y, z, w, h, facing), tx, ty);

export function hullName(shape, M, motor) {
  for (const side of [-1, 1]) {
    const zc = motor ? -0.56 : -0.44, half = motor ? 0.25 : 0.30;
    const corners = [];
    for (const [z, y] of [[zc - half, 0.345], [zc + half, 0.345], [zc + half, 0.455], [zc - half, 0.455]]) {
      const w = shape.width(z), x = w * 0.72 + (w - 0.008 - w * 0.72) * (y - 0.15) / 0.365;
      corners.push([side * (x + 0.002), y, z]);
    }
    const p = quad(M.print, corners, [side, -0.4, 0], true,
      side > 0 ? [0, 1, 1, 1, 1, 0, 0, 0] : [1, 1, 0, 1, 0, 0, 1, 0]);
    tile(p, motor ? 1 : 2, 0);
  }
}

export function cleat(M, x, y, z) {
  box(M.frame, x, y + 0.007, z, 0.067, 0.014, 0.04);
  rod(M.metal, [x, y + 0.016, z], [x, y + 0.045, z], 0.01, 5);
  rod(M.frame, [x - 0.05, y + 0.046, z], [x + 0.05, y + 0.046, z], 0.012, 6);
}

export function hatch(M, x, y, z, w, d) {
  soft(M.seam, x, y, z, w, 0.024, d, 0.01);
  soft(M.ivory, x, y + 0.012, z, w - 0.018, 0.012, d - 0.018, 0.005);
  sticker(M.print, x, y + 0.019, z, w - 0.055, d - 0.055, 'up', 0, 1);
  box(M.frame, x, y + 0.023, z + d * 0.22, 0.075, 0.009, 0.024);
  for (const s of [-1, 1]) cylinder(M.metal, x + s * (w / 2 - 0.028), y + 0.023, z - d / 2 + 0.03,
    0.009, 0.005, { seg: 6, res: 10 });
}
