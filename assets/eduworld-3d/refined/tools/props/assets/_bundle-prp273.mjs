// Street fence family. Shared ironwork helpers keep the catalogue silhouettes and original colour assignments.
import { allParts, roundedBox, cylinder, transform } from '../../kit.mjs';

const C = {
  iron: [0.012983, 0.036889, 0.026241],
  brass: [0.760525, 0.434154, 0.039546],
  steel: [0.042311, 0.057805, 0.074214],
  foot: [0.012983, 0.017642, 0.023153],
  cable: [0.686685, 0.745404, 0.791298],
  wood: [0.577580, 0.223228, 0.054480],
  white: [0.904661, 0.921582, 0.938686],
};
const rgba = (c) => [...c, 1];

function rb(mat, x, y, z, w, h, d, r = 0.008, res = 0.24) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: Math.max(res, 0.5), uv: 1 });
}

function rod(mat, a, b, radius, seg = 6) {
  const v = b.map((n, i) => n - a[i]), length = Math.hypot(...v);
  const part = cylinder(mat, 0, 0, 0, radius, length, { axis: 'y', seg, res: 0.45 });
  return transform(part, {
    rotX: Math.asin(v[2] / length) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, i) => (n + b[i]) / 2),
  });
}

function pyramid(mat, x, y, z, w, h, d) {
  const corners = [
    [x - w / 2, y, z - d / 2], [x + w / 2, y, z - d / 2],
    [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2],
  ], tip = [x, y + h, z], P = [], N = [], U = [], I = [];
  const addFace = (points, uv) => {
    const u = points[1].map((v, i) => v - points[0][i]);
    const v = points[2].map((n, i) => n - points[0][i]);
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n); n = n.map((q) => q / l);
    const faceCenter = points.reduce((s, p) => s.map((q, i) => q + p[i] / 3), [0, 0, 0]);
    const outward = [faceCenter[0] - x, faceCenter[1] - (y + h * 0.25), faceCenter[2] - z];
    if (n.reduce((s, q, i) => s + q * outward[i], 0) < 0) { points = [points[0], points[2], points[1]]; uv = [uv[0], uv[2], uv[1]]; n = n.map((q) => -q); }
    const base = P.length / 3;
    for (let i = 0; i < 3; i++) { P.push(...points[i]); N.push(...n); U.push(...uv[i]); }
    I.push(base, base + 1, base + 2);
  };
  for (let i = 0; i < 4; i++) addFace([corners[i], corners[(i + 1) % 4], tip], [[0, 0], [1, 0], [0.5, 1]]);
  const base = P.length / 3;
  for (const p of corners) { P.push(...p); N.push(0, -1, 0); U.push((p[0] - (x - w / 2)) / w, (p[2] - (z - d / 2)) / d); }
  I.push(base, base + 2, base + 1, base, base + 3, base + 2);
  const part = { material: mat, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [x - w / 2, y, z - d / 2], max: [x + w / 2, y + h, z + d / 2] } };
  allParts().push(part);
  return part;
}

function disk(mat, x, y, z, radius, depth, axis = 'z', seg = 10) {
  return cylinder(mat, x, y, z, radius, depth, { axis, seg: Math.min(seg, 8), res: 0.4 });
}

function boltZ(mat, x, y, z, radius = 0.009) {
  disk(mat, x, y, z, radius, 0.008, 'z', 6);
}

function boltY(mat, x, y, z, radius = 0.008) {
  disk(mat, x, y, z, radius, 0.008, 'y', 6);
}

function centers(count, span) {
  return Array.from({ length: count }, (_, i) => -span / 2 + span * i / (count - 1));
}

function feet(row, mat, footMat, xs = [-1.13, 1.13]) {
  for (const x of xs) {
    rb(footMat, x, 0.035, 0, 0.14, 0.07, row.d, 0.012, 0.2);
    rb(mat, x, 0.071, 0, 0.112, 0.022, Math.min(0.09, row.d * 0.7), 0.006, 0.2);
    for (const dx of [-0.044, 0.044]) for (const z of [-row.d * 0.30, row.d * 0.30]) boltY(mat, x + dx, 0.084, z);
  }
}

function darkIronFence(row, ornate = false) {
  const iron = 0, brass = 1, postX = [-1.145, 1.145], footDepth = row.d;
  for (const x of postX) {
    rb(iron, x, 0.535, 0, 0.11, 0.99, 0.082, 0.014, 0.22);
    rb(iron, x, 0.13, 0, 0.105, 0.035, 0.092, 0.008, 0.18);
    rb(iron, x, 0.95, 0, 0.105, 0.035, 0.092, 0.008, 0.18);
  }
  feet(row, iron, iron, postX.map((x) => x < 0 ? -1.13 : 1.13));
  rb(iron, 0, 0.15, 0, 0.055, 0.30, 0.062, 0.009, 0.18);

  const count = ornate ? 13 : 11;
  const xs = centers(count, ornate ? 2.04 : 2.04);
  const bottomY = ornate ? 0.295 : 0.265;
  const barTop = ornate ? 0.855 : 1.035;
  const railYs = ornate ? [0.33, 0.84] : [0.30, 0.80, 0.91];
  for (const y of railYs) rb(iron, 0, y, 0, 2.28, ornate ? 0.062 : 0.05, 0.055, 0.012, 0.28);
  for (const [i, x] of xs.entries()) {
    rod(iron, [x, bottomY, 0], [x, barTop, 0], ornate ? 0.014 : 0.015, 6);
    if (ornate) {
      // Repeated square loop crests are the defining bowtop detail.
      const half = 0.027, low = 0.868, high = 1.028;
      for (const sx of [-1, 1]) rod(iron, [x + sx * half, low, 0], [x + sx * half, high, 0], 0.008, 6);
      rod(iron, [x - half, high, 0], [x + half, high, 0], 0.008, 6);
      if (i % 2 === 0) disk(iron, x, 0.815, 0, 0.019, 0.014, 'y', 6);
    } else {
      pyramid(brass, x, 1.04, 0, 0.052, 0.11, 0.052);
    }
  }
  // Visible fasteners sit on the original ironwork and stay in its dark green finish.
  for (const x of postX) for (const y of (ornate ? [0.33, 0.84] : [0.30, 0.80, 0.91])) boltZ(iron, x, y, 0.048, 0.009);
  if (ornate) {
    for (const x of postX) {
      rb(brass, x, 1.035, 0, 0.096, 0.025, 0.088, 0.008, 0.15);
      pyramid(brass, x, 1.045, 0, 0.09, 0.075, 0.075);
    }
  } else {
    // The central eight-sided badge and the small gold spear points match this module's original ornament.
    for (const x of postX) {
      rb(brass, x, 1.045, 0, 0.10, 0.022, 0.09, 0.007, 0.15);
      pyramid(brass, x, 1.052, 0, 0.10, 0.098, 0.09);
    }
    disk(brass, 0, 0.56, 0.049, 0.103, 0.024, 'z', 8);
    disk(iron, 0, 0.56, 0.067, 0.070, 0.014, 'z', 12);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      disk(brass, Math.cos(a) * 0.084, 0.56 + Math.sin(a) * 0.084, 0.074, 0.008, 0.008, 'z', 8);
    }
  }
}

function cableFence(row) {
  const steel = 0, foot = 1, cable = 2, wood = 3;
  const posts = [-1.145, 0, 1.145];
  for (const x of posts) {
    const width = x === 0 ? 0.072 : 0.11;
    rb(steel, x, 0.56, 0, width, 1.04, 0.082, 0.012, 0.22);
    const footX = x === 0 ? 0 : Math.sign(x) * 1.13;
    rb(foot, footX, 0.036, 0, x === 0 ? 0.11 : 0.14, 0.072, row.d, 0.012, 0.2);
    rb(steel, footX, 0.079, 0, x === 0 ? width + 0.012 : 0.112, 0.022, 0.09, 0.006, 0.18);
    for (const dx of [-width * 0.28, width * 0.28]) for (const z of [-row.d * 0.30, row.d * 0.30]) boltY(steel, footX + dx, 0.092, z, 0.007);
  }
  rb(wood, 0, 1.07, 0, 2.36, 0.06, 0.12, 0.012, 0.3);
  // Five tensioned silver runs; sleeves at the three uprights make each cable connection legible.
  for (const y of [0.24, 0.43, 0.62, 0.81, 1.00]) {
    rod(cable, [-1.176, y, 0], [1.176, y, 0], 0.014, 10);
    for (const x of posts) disk(cable, x, y, 0, 0.022, 0.036, 'x', 10);
  }
  // Compact post caps finish at the catalogue top; the orange board remains the continuous top rail.
  for (const x of [-1.145, 1.145]) {
    rb(steel, x, 1.09, 0, 0.11, 0.02, 0.10, 0.006, 0.15);
    pyramid(steel, x, 1.10, 0, 0.10, 0.05, 0.10);
    for (const z of [-0.043, 0.043]) boltZ(cable, x, 1.071, z, 0.008);
  }
  rb(steel, 0, 1.116, 0, 0.085, 0.028, 0.092, 0.008, 0.15);
  for (const x of [-0.88, 0.88]) boltZ(cable, x, 1.07, 0.064, 0.008);
  // Tension adjusters on the outside faces are small and stay within the post depth.
  for (const x of [-1.145, 1.145]) for (const y of [0.32, 0.70, 0.90]) {
    rb(steel, x, y, 0.046, 0.09, 0.045, 0.018, 0.006, 0.12);
    boltZ(cable, x, y, 0.058, 0.008);
  }
}

function whitePicketFence(row) {
  const white = 0, postX = [-1.145, 1.145];
  for (const x of postX) rb(white, x, 0.565, 0, 0.11, 1.03, 0.09, 0.012, 0.22);
  feet(row, white, white, [-1.13, 1.13]);
  rb(white, 0, 0.15, 0, 0.056, 0.30, 0.065, 0.009, 0.18);
  for (const y of [0.30, 0.58, 0.86]) rb(white, 0, y, 0, 2.28, 0.055, 0.06, 0.012, 0.28);

  for (const x of centers(13, 2.04)) {
    rb(white, x, 0.635, 0, 0.028, 0.80, 0.042, 0.006, 0.24);
    pyramid(white, x, 1.035, 0, 0.046, 0.075, 0.048);
    // Small raised rail collars are white like the original painted timber.
    for (const y of [0.30, 0.58, 0.86]) rb(white, x, y, 0.024, 0.042, 0.022, 0.012, 0.004, 0.12);
  }
  for (const x of postX) {
    rb(white, x, 1.08, 0, 0.13, 0.025, 0.105, 0.006, 0.15);
    pyramid(white, x, 1.09, 0, 0.10, 0.06, 0.09);
    for (const y of [0.30, 0.58, 0.86]) {
      rb(white, x, y, 0.047, 0.13, 0.065, 0.014, 0.006, 0.12);
      boltZ(white, x, y, 0.058, 0.008);
    }
  }
}

export default async function make(row) {
  const materialsByShort = {
    'prop-street-fence-004': [
      { name: 'Deep green round ironwork', color: rgba(C.iron) },
      { name: 'Original warm brass finials', color: rgba(C.brass) },
    ],
    'prop-street-fence-002': [
      { name: 'Blue charcoal steel posts', color: rgba(C.steel) },
      { name: 'Original dark steel footing', color: rgba(C.foot) },
      { name: 'Bright silver cable and fittings', color: rgba(C.cable) },
      { name: 'Warm orange brown wood cap', color: rgba(C.wood) },
    ],
    'prop-street-fence-001': [
      { name: 'Deep green wrought iron', color: rgba(C.iron) },
      { name: 'Original warm gold ornament', color: rgba(C.brass) },
    ],
    'prop-street-fence-003': [
      { name: 'Original bright white painted timber', color: rgba(C.white) },
    ],
  };
  const builders = {
    'prop-street-fence-004': () => darkIronFence(row, true),
    'prop-street-fence-002': () => cableFence(row),
    'prop-street-fence-001': () => darkIronFence(row, false),
    'prop-street-fence-003': () => whitePicketFence(row),
  };
  if (!builders[row.short]) throw new Error(`Not part of street fence bundle prp273: ${row.short}`);
  builders[row.short]();
  return { materials: materialsByShort[row.short], textures: [], bake: { strength: 0.12 } };
}
