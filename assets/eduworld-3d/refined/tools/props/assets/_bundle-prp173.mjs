// Refined rescue boats and passenger ferries. The hull colors are the exact source vertex colors;
// added fittings use the source's ivory/dark language so each variant still reads as the same craft.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, paintTexture, metalTexture, drawing } from '../../style.mjs';

const SRC = {
  blue: [0.4507857859, 0.5972017646, 0.6444796920],
  green: [0.5457244515, 0.6172065735, 0.3967552185],
  pink: [0.6866853237, 0.5028864741, 0.5775804519],
  ivory: [0.8549926281, 0.8069522381, 0.6866853237],
  dark: [0.3324515224, 0.4072402120, 0.4396571815],
  rescueGlass: [0.515, 0.716, 0.768],
  ferryGlass: [0.558, 0.776, 0.823],
};

const M = { body: 0, ivory: 1, dark: 2, glass: 3, steel: 4, accent: 5, print: 6 };
const rgba = (c) => [...c, 1];
const srgb = (x) => Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055));
const rgb255 = (c) => c.slice(0, 3).map(srgb);
const hex = (c) => '#' + rgb255(c).map((v) => v.toString(16).padStart(2, '0')).join('');
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((v) => v / n); };

const CONFIG = {
  'v96-rescue-boat-001-v1': { type: 'rescue', body: SRC.blue, glass: SRC.rescueGlass, seats: 2, no: '01', finish: 'basic' },
  'v96-rescue-boat-002-v1': { type: 'rescue', body: SRC.green, glass: SRC.rescueGlass, seats: 2, no: '02', finish: 'reinforced' },
  'v96-rescue-boat-003-v1': { type: 'rescue', body: SRC.pink, glass: SRC.rescueGlass, seats: 3, no: '03', finish: 'carrier' },
  'v96-passenger-ferry-001-v1': { type: 'ferry', body: SRC.blue, glass: SRC.ferryGlass, windows: 6, no: '01', finish: 'basic' },
  'v96-passenger-ferry-002-v1': { type: 'ferry', body: SRC.green, glass: SRC.ferryGlass, windows: 7, no: '02', finish: 'upper' },
  'v96-passenger-ferry-003-v1': { type: 'ferry', body: SRC.pink, glass: SRC.ferryGlass, windows: 8, no: '03', finish: 'carrier' },
};

function bounds(p) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]);
    max[k] = Math.max(max[k], p.positions[i + k]);
  }
  p.box = { min, max };
  return p;
}

function mesh(material, build) {
  const p = { material, positions: [], normals: [], uvs: [], indices: [] };
  build(p);
  if (!p.positions.length) return null;
  allParts().push(bounds(p));
  return p;
}

function triangle(p, a, b, c, both = true) {
  const n = unit(cross(sub(b, a), sub(c, a))), base = p.positions.length / 3;
  const push = (v, normal) => { p.positions.push(...v); p.normals.push(...normal); p.uvs.push(v[0] * 1.4, v[1] * 1.4); };
  push(a, n); push(b, n); push(c, n); p.indices.push(base, base + 1, base + 2);
  if (both) { push(c, n.map((v) => -v)); push(b, n.map((v) => -v)); push(a, n.map((v) => -v)); p.indices.push(base + 3, base + 4, base + 5); }
}

function quad(p, a, b, c, d, both = true) {
  triangle(p, a, b, c, both); triangle(p, a, c, d, both);
}

function soft(m, x, y, z, w, h, d, r = 0.012, res = 0.18) {
  return roundedBox(m, x, y, z, w, h, d, Math.min(r, w / 2, h / 2, d / 2), { seg: 1, res, uv: 0.65 });
}

function thin(m, x, y, z, w, h, d) {
  return box(m, x, y, z, w, h, d, { uv: 0.6 });
}

function pipe(m, a, b, radius = 0.012, seg = 7) {
  const d = sub(b, a), length = Math.hypot(...d);
  if (length < 0.001) return null;
  const p = cylinder(m, 0, 0, 0, radius, length, { axis: 'y', seg, bevel: Math.min(radius * 0.28, length * 0.08), res: 0.25, uv: 0.35 });
  transform(p, { rotX: Math.atan2(d[2], d[1]) * 180 / Math.PI, rotZ: -Math.atan2(d[0], Math.hypot(d[1], d[2])) * 180 / Math.PI, move: mid(a, b) });
  return p;
}

function bolt(m, x, y, z, axis = 'y', radius = 0.012) {
  return cylinder(m, x, y, z, radius, Math.max(0.007, radius * 0.7), { axis, seg: 6, bevel: radius * 0.1, res: 0.2, uv: 0.3 });
}

function loop(m, cx, cy, cz, radius, tube, axis = 'y', steps = 12, sides = 4) {
  const p = { material: m, positions: [], normals: [], uvs: [], indices: [] };
  const point = (i, j) => {
    const a = i / steps * Math.PI * 2, q = j / sides * Math.PI * 2, r = radius + tube * Math.cos(q), v = tube * Math.sin(q);
    return axis === 'x' ? [cx + v, cy + r * Math.cos(a), cz + r * Math.sin(a)] : [cx + r * Math.cos(a), cy + v, cz + r * Math.sin(a)];
  };
  for (let i = 0; i <= steps; i++) for (let j = 0; j <= sides; j++) {
    const a = i / steps * Math.PI * 2, q = j / sides * Math.PI * 2;
    const n = axis === 'x' ? [Math.sin(q), Math.cos(q) * Math.cos(a), Math.cos(q) * Math.sin(a)] : [Math.cos(q) * Math.cos(a), Math.sin(q), Math.cos(q) * Math.sin(a)];
    p.positions.push(...point(i, j)); p.normals.push(...n); p.uvs.push(i / steps, j / sides);
  }
  for (let i = 0; i < steps; i++) for (let j = 0; j < sides; j++) {
    const k = i * (sides + 1) + j, q = k + sides + 1;
    p.indices.push(k, q, q + 1, k, q + 1, k + 1);
  }
  allParts().push(bounds(p));
  return p;
}

const CELLS = {
  rescue: [0, 0, 256, 128], number: [256, 0, 128, 128], safety: [384, 0, 128, 128],
  ferry: [0, 128, 256, 128], deck: [256, 128, 256, 128], check: [0, 256, 256, 128],
};

function stamp(cell, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, cw, ch] = CELLS[cell];
  p.uvs = p.uvs.map((t, i) => i % 2 ? (v + 4 + t * (ch - 8)) / 384 : (u + 4 + t * (cw - 8)) / 512);
  return p;
}

function rescueHull(row) {
  const W = row.w, D = row.d;
  const stations = [
    [-0.50, 0.025, 0.018, 0.12, 0.00], [-0.43, 0.25, 0.14, 0.42, 0.035],
    [-0.31, 0.42, 0.27, 0.52, 0.04], [-0.16, 0.50, 0.37, 0.55, 0.045],
    [0.04, 0.50, 0.38, 0.55, 0.045], [0.24, 0.47, 0.33, 0.53, 0.04],
    [0.40, 0.36, 0.23, 0.47, 0.03], [0.50, 0.28, 0.04, 0.16, 0.00],
  ].map(([t, top, bottom, yt, yb]) => ({ z: t * D, top: top * W, bottom: bottom * W, yt: yt * row.h, yb: yb * row.h }));
  const outer = mesh(M.body, (p) => {
    for (const side of [-1, 1]) for (let i = 0; i < stations.length - 1; i++) {
      const a = stations[i], b = stations[i + 1];
      const A = [side * a.bottom, a.yb, a.z], B = [side * a.top, a.yt, a.z], C = [side * b.top, b.yt, b.z], Dn = [side * b.bottom, b.yb, b.z];
      quad(p, A, side > 0 ? B : Dn, C, side > 0 ? Dn : B);
    }
    for (let i = 0; i < stations.length - 1; i++) {
      const a = stations[i], b = stations[i + 1];
      quad(p, [-a.bottom, a.yb, a.z], [a.bottom, a.yb, a.z], [b.bottom, b.yb, b.z], [-b.bottom, b.yb, b.z]);
    }
    const bow = stations[0], stern = stations[stations.length - 1];
    triangle(p, [-bow.top, bow.yt, bow.z], [bow.top, bow.yt, bow.z], [0, bow.yb, bow.z]);
    triangle(p, [-stern.top, stern.yt, stern.z], [0, stern.yb, stern.z], [stern.top, stern.yt, stern.z]);
  });
  const inside = mesh(M.ivory, (p) => {
    const floor = 0.19 * row.h;
    for (const side of [-1, 1]) for (let i = 0; i < stations.length - 1; i++) {
      const a = stations[i], b = stations[i + 1], ai = Math.max(0.018 * W, a.top - 0.032 * W), bi = Math.max(0.018 * W, b.top - 0.032 * W);
      const af = Math.min(ai * 0.55, 0.26 * W), bf = Math.min(bi * 0.55, 0.26 * W);
      const A = [side * af, floor, a.z], B = [side * ai, a.yt - 0.045 * row.h, a.z], C = [side * bi, b.yt - 0.045 * row.h, b.z], Dn = [side * bf, floor, b.z];
      quad(p, A, side > 0 ? Dn : B, C, side > 0 ? B : Dn);
    }
    for (let i = 0; i < stations.length - 1; i++) {
      const a = stations[i], b = stations[i + 1];
      const ai = Math.min(Math.max(0.018 * W, a.top - 0.032 * W) * 0.55, 0.26 * W);
      const bi = Math.min(Math.max(0.018 * W, b.top - 0.032 * W) * 0.55, 0.26 * W);
      quad(p, [-ai, floor, a.z], [ai, floor, a.z], [bi, floor, b.z], [-bi, floor, b.z]);
    }
  });
  for (const side of [-1, 1]) for (let i = 0; i < stations.length - 1; i++) {
    const a = stations[i], b = stations[i + 1];
    pipe(M.body, [side * a.top, a.yt + 0.012 * row.h, a.z], [side * b.top, b.yt + 0.012 * row.h, b.z], 0.019 * W, 6);
    if (i > 0 && i < stations.length - 2) pipe(M.dark, [side * a.top, a.yt - 0.012 * row.h, a.z], [side * b.top, b.yt - 0.012 * row.h, b.z], 0.010 * W, 5);
  }
  soft(M.body, 0, 0.036 * row.h, 0, 0.27 * W, 0.072 * row.h, 0.68 * D, 0.018 * W, 0.22);
  for (const z of [-0.28, 0.01, 0.29].map((t) => t * D)) thin(M.ivory, 0, 0.205 * row.h, z, 0.56 * W, 0.014 * row.h, 0.025 * D);
  return { stations };
}

function rescueDetails(row, cfg, hull) {
  const W = row.w, D = row.d, H = row.h;
  const seats = [];
  const seatZ = cfg.seats === 3 ? [-0.25, 0.01, 0.25] : [-0.14, 0.17];
  for (let i = 0; i < seatZ.length; i++) {
    const z = seatZ[i] * D, y = 0.335 * H;
    soft(M.dark, 0, y, z, 0.58 * W, 0.064 * H, 0.055 * D, 0.015 * W, 0.12);
    for (const side of [-1, 1]) {
      soft(M.steel, side * 0.19 * W, y - 0.060 * H, z, 0.035 * W, 0.11 * H, 0.035 * D, 0.006 * W, 0.20);
      bolt(M.steel, side * 0.21 * W, y + 0.036 * H, z, 'y', 0.010 * W);
    }
    seats.push(z);
  }

  // The original console and its windshield remain toward the pointed -z bow.
  soft(M.ivory, 0, 0.695 * H, -0.105 * D, 0.39 * W, 0.43 * H, 0.145 * D, 0.022 * W, 0.12);
  soft(M.dark, 0, 0.485 * H, -0.105 * D, 0.43 * W, 0.045 * H, 0.17 * D, 0.012 * W, 0.14);
  soft(M.dark, 0, 0.860 * H, -0.205 * D, 0.37 * W, 0.055 * H, 0.040 * D, 0.008 * W, 0.12);
  soft(M.dark, 0, 0.875 * H, -0.225 * D, 0.41 * W, 0.245 * H, 0.022 * D, 0.008 * W, 0.12);
  soft(M.glass, 0, 0.875 * H, -0.239 * D, 0.35 * W, 0.205 * H, 0.009 * D, 0.006 * W, 0.12);
  pipe(M.dark, [-0.11 * W, 0.795 * H, -0.245 * D], [0.095 * W, 0.945 * H, -0.245 * D], 0.006 * W, 5);
  pipe(M.dark, [0.095 * W, 0.945 * H, -0.245 * D], [0.14 * W, 0.945 * H, -0.245 * D], 0.008 * W, 5);
  loop(M.dark, 0, 0.805 * H, -0.238 * D, 0.075 * W, 0.010 * W, 'x', 10, 4);
  cylinder(M.steel, 0, 0.805 * H, -0.238 * D, 0.018 * W, 0.025 * W, { axis: 'x', seg: 8, res: 0.18 });
  for (const x of [-0.12, 0, 0.12].map((v) => v * W)) cylinder(M.accent, x, 0.905 * H, -0.205 * D, 0.012 * W, 0.014 * H, { axis: 'y', seg: 7, bevel: 0.003, res: 0.18 });
  stamp('rescue', 0.205 * W, 0.69 * H, -0.180 * D, 0.17 * W, 0.085 * H, '+x');

  // Stern motor and its short tiller keep the aft identity visible from the back.
  soft(M.dark, 0, 0.385 * H, 0.445 * D, 0.18 * W, 0.16 * H, 0.115 * D, 0.016 * W, 0.12);
  pipe(M.dark, [0, 0.445 * H, 0.465 * D], [0, 0.705 * H, 0.505 * D], 0.014 * W, 7);
  cylinder(M.steel, 0, 0.705 * H, 0.505 * D, 0.040 * W, 0.055 * W, { axis: 'x', seg: 8, bevel: 0.004, res: 0.2 });
  pipe(M.dark, [0, 0.70 * H, 0.505 * D], [0.10 * W, 0.80 * H, 0.455 * D], 0.009 * W, 6);

  // Cleats, side handles, a life ring, and the little working labels make the craft used but tidy.
  for (const side of [-1, 1]) {
    pipe(M.steel, [side * 0.42 * W, 0.53 * H, -0.34 * D], [side * 0.42 * W, 0.53 * H, -0.18 * D], 0.010 * W, 6);
    for (const z of [-0.34, 0.36].map((t) => t * D)) {
      soft(M.ivory, side * 0.41 * W, 0.55 * H, z, 0.08 * W, 0.035 * H, 0.075 * D, 0.007 * W, 0.18);
      bolt(M.steel, side * 0.41 * W, 0.575 * H, z, 'y', 0.009 * W);
    }
  }
  loop(M.accent, -0.27 * W, 0.27 * H, 0.29 * D, 0.080 * D, 0.016 * D, 'y', 12, 4);
  pipe(M.dark, [-0.27 * W, 0.24 * H, 0.22 * D], [-0.27 * W, 0.34 * H, 0.27 * D], 0.006 * W, 5);
  stamp('safety', 0, 0.26 * H, -0.495 * D, 0.18 * W, 0.105 * H, '-z');
  stamp('number', 0.42 * W, 0.30 * H, 0.02 * D, 0.08 * W, 0.075 * H, '+x');

  if (cfg.finish === 'reinforced') {
    for (const side of [-1, 1]) {
      pipe(M.steel, [side * 0.45 * W, 0.26 * H, -0.30 * D], [side * 0.45 * W, 0.36 * H, 0.34 * D], 0.016 * W, 6);
      for (const z of [-0.20, 0.20].map((t) => t * D)) bolt(M.steel, side * 0.45 * W, 0.30 * H, z, 'x', 0.012 * W);
    }
    for (const z of [-0.37, 0.37].map((t) => t * D)) thin(M.dark, 0, 0.28 * H, z, 0.47 * W, 0.018 * H, 0.022 * D);
  }
  if (cfg.finish === 'carrier') {
    soft(M.ivory, 0.22 * W, 0.285 * H, 0.15 * D, 0.25 * W, 0.12 * H, 0.15 * D, 0.014 * W, 0.12);
    thin(M.dark, 0.22 * W, 0.35 * H, 0.15 * D, 0.27 * W, 0.018 * H, 0.16 * D);
    for (const x of [0.15, 0.29].map((v) => v * W)) bolt(M.steel, x, 0.365 * H, 0.15 * D, 'y', 0.010 * W);
    stamp('deck', 0.22 * W, 0.35 * H, 0.15 * D + 0.081 * D, 0.16 * W, 0.065 * H, '+z');
  }
}

function ferryHull(row, cfg) {
  const W = row.w, D = row.d, H = row.h, upper = cfg.finish === 'upper';
  const stations = [
    [-0.50, 0.025, 0.012], [-0.43, 0.32, 0.14], [-0.32, 0.46, 0.30], [-0.17, 0.50, 0.38],
    [0.08, 0.50, 0.39], [0.30, 0.47, 0.33], [0.43, 0.40, 0.23], [0.50, 0.34, 0.05],
  ].map(([t, top, bottom]) => ({ z: t * D, top: top * W, bottom: bottom * W }));
  const lowerY = (upper ? 0.47 : 0.64) * H, upperY = upper ? 0.75 * H : lowerY;
  mesh(M.body, (p) => {
    for (const side of [-1, 1]) for (let i = 0; i < stations.length - 1; i++) {
      const a = stations[i], b = stations[i + 1];
      const A = [side * a.bottom, 0.02 * H, a.z], B = [side * a.top, lowerY, a.z], C = [side * b.top, lowerY, b.z], Dn = [side * b.bottom, 0.02 * H, b.z];
      quad(p, A, side > 0 ? B : Dn, C, side > 0 ? Dn : B);
      if (upper) {
        const ai = a.top * 0.94, bi = b.top * 0.94;
        quad(p, [side * ai, lowerY, a.z], side > 0 ? [side * ai, upperY, a.z] : [side * bi, lowerY, b.z], side > 0 ? [side * bi, upperY, b.z] : [side * bi, upperY, b.z], side > 0 ? [side * bi, lowerY, b.z] : [side * ai, upperY, a.z]);
      }
    }
    for (let i = 0; i < stations.length - 1; i++) {
      const a = stations[i], b = stations[i + 1];
      quad(p, [-a.bottom, 0.02 * H, a.z], [a.bottom, 0.02 * H, a.z], [b.bottom, 0.02 * H, b.z], [-b.bottom, 0.02 * H, b.z]);
    }
    const bow = stations[0], stern = stations[stations.length - 1];
    triangle(p, [-bow.top, lowerY, bow.z], [bow.top, lowerY, bow.z], [0, 0.02 * H, bow.z]);
    triangle(p, [-stern.top, lowerY, stern.z], [0, 0.02 * H, stern.z], [stern.top, lowerY, stern.z]);
  });

  // Ivory deck slabs remain on the same upper planes as the source.
  const deck = (y, scale, zCenter = 0) => soft(M.ivory, 0, y, zCenter, scale * W, 0.045 * H, 0.80 * D, 0.014 * W, 0.22);
  deck(lowerY + 0.015 * H, 0.90);
  if (upper) deck(upperY + 0.015 * H, 0.90, 0.005 * D);
  for (const side of [-1, 1]) for (const z of [-0.42, 0.42].map((t) => t * D)) {
    soft(M.ivory, side * 0.39 * W, lowerY + 0.045 * H, z, 0.050 * W, 0.028 * H, 0.046 * D, 0.006 * W, 0.18);
    bolt(M.steel, side * 0.40 * W, lowerY + 0.064 * H, z, 'y', 0.007 * W);
  }
  return { stations, lowerY, upperY, upper };
}

function ferryWindows(row, cfg, hull) {
  const W = row.w, D = row.d, H = row.h;
  const rows = hull.upper ? [{ y: 0.39 * H, n: cfg.windows }, { y: 0.61 * H, n: cfg.windows - 1 }] : [{ y: 0.50 * H, n: cfg.windows }];
  for (const rowInfo of rows) {
    const n = rowInfo.n, first = -0.31 * D, last = 0.31 * D;
    for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
      const z = n === 1 ? 0 : first + (last - first) * i / (n - 1), width = 0.064 * D;
      // Flat, framed panes are intentionally cheap: there are many of them on a ferry.
      thin(M.dark, side * 0.455 * W, rowInfo.y, z, 0.030 * W, 0.17 * H, width * 1.17);
      thin(M.glass, side * 0.472 * W, rowInfo.y, z, 0.012 * W, 0.135 * H, width);
    }
    for (const side of [-1, 1]) pipe(M.ivory, [side * 0.482 * W, rowInfo.y - 0.082 * H, first - 0.030 * D], [side * 0.482 * W, rowInfo.y - 0.082 * H, last + 0.030 * D], 0.006 * W, 5);
  }
  // End caps and a low painted rubbing strip keep the window band integrated into the hull.
  for (const side of [-1, 1]) {
    pipe(M.dark, [side * 0.47 * W, 0.30 * H, -0.35 * D], [side * 0.47 * W, 0.30 * H, 0.35 * D], 0.009 * W, 5);
    pipe(M.dark, [side * 0.47 * W, (hull.upper ? 0.49 : 0.41) * H, -0.34 * D], [side * 0.47 * W, (hull.upper ? 0.49 : 0.41) * H, 0.34 * D], 0.008 * W, 5);
  }
}

function ferryDetails(row, cfg, hull) {
  const W = row.w, D = row.d, H = row.h, roofY = hull.upper ? 0.77 * H : 0.66 * H, railY = hull.upper ? 0.90 * H : 0.84 * H;
  const sideX = 0.45 * W, railZ = [-0.39, -0.19, 0.02, 0.23, 0.43].map((t) => t * D);
  for (const side of [-1, 1]) {
    pipe(M.dark, [side * sideX, railY, railZ[0]], [side * sideX, railY, railZ[railZ.length - 1]], 0.010 * W, 5);
    for (const z of railZ) pipe(M.dark, [side * sideX, roofY, z], [side * sideX, railY, z], 0.010 * W, 5);
  }
  pipe(M.dark, [-sideX, railY, -0.39 * D], [sideX, railY, -0.39 * D], 0.010 * W, 5);
  pipe(M.dark, [-sideX, railY, 0.43 * D], [sideX, railY, 0.43 * D], 0.010 * W, 5);

  // Chimney stays on the aft half, with a cap and tiny service bands.
  const chimneyBottom = hull.upper ? 0.785 * H : 0.705 * H;
  soft(M.dark, 0, (chimneyBottom + H - 0.015 * H) / 2, 0.22 * D, 0.22 * W, H - chimneyBottom - 0.015 * H, 0.135 * D, 0.020 * W, 0.12);
  soft(M.dark, 0, H - 0.010 * H, 0.22 * D, 0.25 * W, 0.020 * H, 0.155 * D, 0.008 * W, 0.14);
  for (const z of [0.17, 0.22, 0.27].map((t) => t * D)) thin(M.steel, 0, chimneyBottom + 0.12 * H, z, 0.16 * W, 0.009 * H, 0.008 * D);

  // Side doors, handles, porthole-like lights and lifebuoys add working detail without changing the silhouette.
  for (const side of [-1, 1]) {
    soft(M.ivory, side * 0.430 * W, 0.47 * H, 0.38 * D, 0.016 * W, 0.17 * H, 0.052 * D, 0.005 * W, 0.16);
    cylinder(M.dark, side * 0.440 * W, 0.49 * H, 0.39 * D, 0.010 * W, 0.012 * W, { axis: 'x', seg: 6, res: 0.18 });
    loop(M.accent, side * 0.495 * W, 0.48 * H, 0.29 * D, 0.060 * D, 0.013 * D, 'x', 12, 4);
    stamp('safety', side * 0.501 * W, 0.48 * H, 0.29 * D, 0.10 * W, 0.075 * H, side > 0 ? '+x' : '-x');
  }
  for (const side of [-1, 1]) for (const z of [-0.42, 0.42].map((t) => t * D)) {
    cylinder(M.ivory, side * 0.30 * W, roofY + 0.075 * H, z, 0.021 * W, 0.075 * H, { axis: 'y', seg: 8, bevel: 0.005, res: 0.16 });
    bolt(M.steel, side * 0.30 * W, roofY + 0.12 * H, z, 'y', 0.009 * W);
  }
  for (const x of [-0.26, 0, 0.26].map((t) => t * W)) thin(M.dark, x, roofY + 0.041 * H, 0, 0.009 * W, 0.006 * H, 0.67 * D);
  stamp('ferry', 0, roofY + 0.044 * H, -0.09 * D, 0.24 * W, 0.105 * H, 'up');
  stamp('number', 0.49 * W, 0.39 * H, 0.03 * D, 0.08 * W, 0.07 * H, '+x');
  stamp('check', 0, 0.26 * H, -0.497 * D, 0.20 * W, 0.10 * H, '-z');

  if (cfg.finish === 'upper') {
    for (const side of [-1, 1]) {
      for (const z of [-0.30, -0.03, 0.24].map((t) => t * D)) {
        pipe(M.steel, [side * 0.46 * W, 0.48 * H, z], [side * 0.46 * W, 0.78 * H, z], 0.012 * W, 6);
        bolt(M.steel, side * 0.475 * W, 0.56 * H, z, 'x', 0.010 * W);
      }
      pipe(M.steel, [side * 0.49 * W, 0.50 * H, 0.35 * D], [side * 0.49 * W, 0.72 * H, 0.35 * D], 0.010 * W, 6);
    }
    stamp('deck', 0, 0.77 * H + 0.043 * H, 0.31 * D, 0.16 * W, 0.08 * H, 'up');
  }
  if (cfg.finish === 'carrier') {
    // Low tied cargo cases sit on the roof deck, leaving the original exhaust clear.
    for (const z of [0.29, 0.37].map((t) => t * D)) {
      soft(M.ivory, 0.19 * W, roofY + 0.085 * H, z, 0.23 * W, 0.15 * H, 0.095 * D, 0.012 * W, 0.13);
      thin(M.dark, 0.19 * W, roofY + 0.16 * H, z, 0.25 * W, 0.014 * H, 0.015 * D);
      bolt(M.steel, 0.10 * W, roofY + 0.17 * H, z, 'y', 0.009 * W);
    }
    stamp('deck', 0.19 * W, roofY + 0.166 * H, 0.33 * D, 0.16 * W, 0.07 * H, 'up');
  }
}

function normalize(row) {
  const parts = allParts(), solid = parts.filter((p) => !p.decal);
  const min = [0, 1, 2].map((k) => Math.min(...solid.map((p) => p.box.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...solid.map((p) => p.box.max[k])));
  const source = max.map((v, k) => v - min[k]), target = [row.w, row.h, row.d];
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * target[k] / source[k];
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = [p.normals[i] / source[0] * target[0], p.normals[i + 1] / source[1] * target[1], p.normals[i + 2] / source[2] * target[2]];
      const q = unit(n); p.normals.splice(i, 3, ...q);
    }
    bounds(p);
  }
}

async function textures(cfg) {
  const whitePaint = await paintTexture([255, 255, 255], { size: 128, seed: 173, chips: 1, under: [255, 255, 255] });
  const brushed = await metalTexture([255, 255, 255], { size: 128, seed: 174 });
  const glass = await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#fff"/><path d="M-10 106L106 -10M18 140L140 18" stroke="#eef8f7" stroke-width="8"/><path d="M8 8h112v112H8z" fill="none" stroke="#d9e9e9" stroke-width="4"/></svg>', 128, 128);
  const dark = hex(SRC.dark), ivory = hex(SRC.ivory), accent = hex(P.clay);
  const label = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="384"><rect width="512" height="384" fill="#fffaf0"/><g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle"><rect x="4" y="4" width="248" height="120" rx="14" fill="${ivory}" stroke="${dark}" stroke-width="5"/><text x="128" y="55" font-size="31" fill="${dark}">구조정</text><text x="128" y="92" font-size="20" fill="${dark}">안전하게 이동</text><rect x="260" y="4" width="120" height="120" rx="14" fill="${accent}" stroke="${dark}" stroke-width="5"/><text x="320" y="82" font-size="52" fill="${ivory}">${cfg.no}</text><rect x="392" y="4" width="116" height="120" rx="14" fill="${dark}"/><text x="450" y="57" font-size="22" fill="${ivory}">안전</text><text x="450" y="89" font-size="18" fill="${ivory}">구명 장비</text><rect x="4" y="132" width="248" height="120" rx="14" fill="${ivory}" stroke="${dark}" stroke-width="5"/><text x="128" y="183" font-size="29" fill="${dark}">여객선</text><text x="128" y="220" font-size="19" fill="${dark}">천천히 탑승</text><rect x="260" y="132" width="248" height="120" rx="14" fill="${ivory}" stroke="${dark}" stroke-width="5"/><text x="384" y="183" font-size="27" fill="${dark}">갑판</text><text x="384" y="220" font-size="18" fill="${dark}">정리 완료</text><rect x="4" y="260" width="504" height="120" rx="14" fill="#f5d894" stroke="${dark}" stroke-width="5"/><text x="256" y="310" font-size="27" fill="${dark}">안전 제일</text><text x="256" y="346" font-size="20" fill="${dark}">구명조끼를 착용해요</text></g></svg>`, 512, 384);
  return [whitePaint, brushed, glass, label];
}

async function finish(row, cfg) {
  normalize(row);
  const tex = await textures(cfg);
  const materials = [
    { name: 'Original variant hull paint', color: rgba(cfg.body), texture: 0 },
    { name: 'Original warm ivory deck and fittings', color: rgba(SRC.ivory), texture: 0 },
    { name: 'Original dark blue-grey hardware', color: rgba(SRC.dark), texture: 1 },
    { name: 'Original opaque blue window glass', color: rgba(cfg.glass), texture: 2 },
    { name: 'Brushed steel detail hardware', color: [...P.steel.map((v) => v / 255), 1], texture: 1 },
    { name: 'Safety coral equipment', color: [...P.clay.map((v) => v / 255), 1] },
    { name: 'Korean vessel labels', texture: 3 },
  ];
  return { materials, textures: tex, bake: { rays: 32, far: 0.18, strength: 0.24 } };
}

export default async function make(row) {
  const cfg = CONFIG[row.short];
  if (!cfg) throw new Error(`Not part of aquatic props bundle prp173: ${row.short}`);
  if (cfg.type === 'rescue') rescueDetails(row, cfg, rescueHull(row));
  else {
    const hull = ferryHull(row, cfg);
    ferryWindows(row, cfg, hull);
    ferryDetails(row, cfg, hull);
  }
  return finish(row, cfg);
}
