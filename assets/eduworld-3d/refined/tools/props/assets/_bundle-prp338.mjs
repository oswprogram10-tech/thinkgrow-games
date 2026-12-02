import { allParts } from '../../kit.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];
const materialsFrom = (rows) => rows.map(([name, color]) => ({ name, color: rgb(color) }));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, k) => a.map((v) => v * k);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => mul(a, 1 / (Math.hypot(...a) || 1));

function boundsOf(points) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], points[i + k]); max[k] = Math.max(max[k], points[i + k]);
  }
  return { min, max };
}

function register(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices, box: boundsOf(positions) };
  allParts().push(part); return part;
}

function ellipsoid(material, center, radii, seg = 12, rings = 8) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) {
    const phi = Math.PI * j / rings, sp = Math.sin(phi), cp = Math.cos(phi);
    for (let i = 0; i <= seg; i++) {
      const theta = Math.PI * 2 * i / seg, q = [sp * Math.cos(theta), cp, sp * Math.sin(theta)];
      P.push(center[0] + radii[0] * q[0], center[1] + radii[1] * q[1], center[2] + radii[2] * q[2]);
      N.push(...norm([q[0] / radii[0], q[1] / radii[1], q[2] / radii[2]])); U.push(i / seg, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return register(material, P, N, U, I);
}

function ellipsoidBox(material, box, seg = 12, rings = 8) {
  seg = Math.max(8, Math.round(seg / 4) * 4);
  const center = box.min.map((v, k) => (v + box.max[k]) / 2);
  const radii = box.min.map((v, k) => (box.max[k] - v) / 2);
  return ellipsoid(material, center, radii, seg, rings);
}

function catmull(a, b, c, d, t) {
  return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
}

function tube(material, controls, sides = 8, steps = 3) {
  const path = [];
  for (let s = 0; s < controls.length - 1; s++) {
    const a = controls[Math.max(0, s - 1)], b = controls[s], c = controls[s + 1], d = controls[Math.min(controls.length - 1, s + 2)];
    for (let k = 0; k < steps; k++) {
      const t = k / steps, q = [0, 1, 2, 3].map((i) => catmull(a[i], b[i], c[i], d[i], t));
      q[3] = Math.max(0.0005, q[3]); path.push(q);
    }
  }
  path.push(controls.at(-1));
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < path.length; j++) {
    const p = path[j], tangent = norm(sub(path[Math.min(path.length - 1, j + 1)], path[Math.max(0, j - 1)]));
    const ref = Math.abs(tangent[1]) < 0.92 ? [0, 1, 0] : [1, 0, 0], u = norm(cross(tangent, ref)), v = norm(cross(tangent, u));
    for (let i = 0; i <= sides; i++) {
      const t = i * Math.PI * 2 / sides, radial = add(mul(u, Math.cos(t)), mul(v, Math.sin(t)));
      P.push(p[0] + radial[0] * p[3], p[1] + radial[1] * p[3], p[2] + radial[2] * p[3]);
      N.push(...radial); U.push(i / sides, j / (path.length - 1));
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * (sides + 1) + i, b = a + sides + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const first = P.length / 3; P.push(...path[0].slice(0, 3)); N.push(...norm(sub(path[0], path[1]))); U.push(0.5, 0);
  const last = P.length / 3; P.push(...path.at(-1).slice(0, 3)); N.push(...norm(sub(path.at(-1), path.at(-2)))); U.push(0.5, 1);
  for (let i = 0; i < sides; i++) {
    I.push(first, i + 1, i);
    const q = (path.length - 1) * (sides + 1) + i;
    I.push(last, q, q + 1);
  }
  return register(material, P, N, U, I);
}

function fitTo(part, box) {
  const src = part.box, f = [0, 1, 2].map((k) => (box.max[k] - box.min[k]) / (src.max[k] - src.min[k]));
  const c0 = src.min.map((v, k) => (v + src.max[k]) / 2), c1 = box.min.map((v, k) => (v + box.max[k]) / 2);
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) part.positions[i + k] = c1[k] + (part.positions[i + k] - c0[k]) * f[k];
  for (let i = 0; i < part.normals.length; i += 3) {
    const n = norm([part.normals[i] / f[0], part.normals[i + 1] / f[1], part.normals[i + 2] / f[2]]);
    part.normals.splice(i, 3, ...n);
  }
  part.box = boundsOf(part.positions); return part;
}

function fitModel(row) {
  const parts = allParts(), full = boundsOf(parts.flatMap((p) => p.positions));
  const target = { min: [-row.w / 2, 0, -row.d / 2], max: [row.w / 2, row.h, row.d / 2] };
  const f = [0, 1, 2].map((k) => (target.max[k] - target.min[k]) / (full.max[k] - full.min[k]));
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++)
      part.positions[i + k] = target.min[k] + (part.positions[i + k] - full.min[k]) * f[k];
    for (let i = 0; i < part.normals.length; i += 3) {
      const n = norm([part.normals[i] / f[0], part.normals[i + 1] / f[1], part.normals[i + 2] / f[2]]);
      part.normals.splice(i, 3, ...n);
    }
    part.box = boundsOf(part.positions);
  }
}

function fittedTube(material, controls, box, sides = 8, steps = 3) {
  return fitTo(tube(material, controls, sides, steps), box);
}

function scaleFor(row, original) {
  return [row.w / original[0], row.h / original[1], row.d / original[2]];
}
function scaleBox(box, s) {
  return { min: box.min.map((v, k) => v * s[k]), max: box.max.map((v, k) => v * s[k]) };
}
function scalePoint(p, s) { return [p[0] * s[0], p[1] * s[1], p[2] * s[2]]; }
function scaleControls(controls, s) {
  const r = Math.min(...s);
  return controls.map(([x, y, z, radius]) => [...scalePoint([x, y, z], s), radius * r]);
}
const bbox = (min, max) => ({ min, max });
const mirrorBox = (b, axis = 0) => ({ min: b.min.map((v, k) => k === axis ? -b.max[k] : v), max: b.max.map((v, k) => k === axis ? -b.min[k] : v) });

const octoDirs = [
  [0, 1], [Math.SQRT1_2, Math.SQRT1_2], [1, 0], [Math.SQRT1_2, -Math.SQRT1_2],
  [0, -1], [-Math.SQRT1_2, -Math.SQRT1_2], [-1, 0], [-Math.SQRT1_2, Math.SQRT1_2],
];

function radialBox(kind, dir, s) {
  const [dx, dz] = dir, card = Math.abs(dx) < 1e-6 || Math.abs(dz) < 1e-6;
  if (kind === 'octo') {
    if (card) {
      const b = Math.abs(dx) > 0.5
        ? bbox(dx > 0 ? [0.0361, 0, -0.026] : [-0.3101, 0, -0.026], dx > 0 ? [0.3101, 0.1756, 0.026] : [-0.0361, 0.1756, 0.026])
        : bbox([-0.026, 0, dz > 0 ? 0.0361 : -0.3101], [0.026, 0.1756, dz > 0 ? 0.3101 : -0.0361]);
      return scaleBox(b, s);
    }
    const xb = dx > 0 ? [0.0158, 0.2212] : [-0.2212, -0.0158], zb = dz > 0 ? [0.0158, 0.2212] : [-0.2212, -0.0158];
    return scaleBox(bbox([xb[0], 0, zb[0]], [xb[1], 0.1756, zb[1]]), s);
  }
  if (card) {
    const b = Math.abs(dx) > 0.5
      ? bbox(dx > 0 ? [0.0399, 0.2001, -0.028] : [-0.2362, 0.2001, -0.028], dx > 0 ? [0.2362, 0.3881, 0.028] : [-0.0399, 0.3881, 0.028])
      : bbox([-0.028, 0.2001, dz > 0 ? 0.0399 : -0.2362], [0.028, 0.3881, dz > 0 ? 0.2362 : -0.0399]);
    return scaleBox(b, s);
  }
  const xb = dx > 0 ? [0.0175, 0.1691] : [-0.1691, -0.0175], zb = dz > 0 ? [0.0175, 0.1691] : [-0.1691, -0.0175];
  return scaleBox(bbox([xb[0], 0.2001, zb[0]], [xb[1], 0.3881, zb[1]]), s);
}

function radialArm(material, box, dir, kind, s) {
  const [dx, dz] = dir, tx = dz, tz = -dx, R = kind === 'octo' ? 0.3101 : 0.2362;
  const y0 = kind === 'octo' ? 0 : 0.2001, y1 = kind === 'octo' ? 0.1756 : 0.3881, dh = y1 - y0;
  const raw = [
    [dx * R * 0.045, y0 + dh * 0.89, dz * R * 0.045, 0.018],
    [dx * R * 0.20 + tx * 0.008, y0 + dh * 0.76, dz * R * 0.20 + tz * 0.008, 0.016],
    [dx * R * 0.43 + tx * 0.016, y0 + dh * 0.46, dz * R * 0.43 + tz * 0.016, 0.013],
    [dx * R * 0.68 + tx * 0.012, y0 + dh * 0.22, dz * R * 0.68 + tz * 0.012, 0.009],
    [dx * R * 0.87 - tx * 0.006, y0 + dh * 0.21, dz * R * 0.87 - tz * 0.006, 0.006],
    [dx * R * 0.99, y0 + dh * 0.34, dz * R * 0.99, 0.002],
  ];
  return fittedTube(material, scaleControls(raw, s), box, 9, 3);
}

function addSuckers(material, kind, s) {
  const rs = kind === 'octo' ? [0.156, 0.193, 0.2297] : [0.168, 0.180, 0.1913];
  const ys = kind === 'octo' ? [0.0673, 0.0456, 0.0240] : [0.2707, 0.2474, 0.2241];
  const rxy = kind === 'octo' ? 0.0078 : 0.0084, ry = kind === 'octo' ? 0.0065 : 0.007;
  for (const [dx, dz] of octoDirs) for (let i = 0; i < rs.length; i++) {
    ellipsoid(material, scalePoint([dx * rs[i], ys[i], dz * rs[i]], s), [rxy * s[0], ry * s[1], rxy * s[2]], 8, 5);
  }
}

function buildOctopus(row) {
  const s = scaleFor(row, [0.6202, 0.42804, 0.6202]);
  const materials = materialsFrom([
    ['Octopus skin · #ab7068', [171, 112, 104]], ['Mantle · #957470', [149, 116, 112]],
    ['Suckers · #cec2a6', [206, 194, 166]], ['Eyes · #10161b', [16, 22, 27]], ['Eye glints · #ebd6b7', [235, 214, 183]],
  ]);
  ellipsoidBox(1, scaleBox(bbox([-0.0975, 0.1420, -0.1040], [0.0975, 0.42804, 0.1040]), s), 18, 14);
  for (let i = 0; i < octoDirs.length; i++) radialArm(0, radialBox('octo', octoDirs[i], s), octoDirs[i], 'octo', s);
  addSuckers(2, 'octo', s);
  for (const b of [
    bbox([-0.09463, 0.19832, 0.03764], [-0.05498, 0.25180, 0.08096]),
    bbox([0.05498, 0.19832, 0.03764], [0.09463, 0.25180, 0.08096]),
  ]) ellipsoidBox(3, scaleBox(b, s), 12, 8);
  for (const b of [
    bbox([-0.09725, 0.22448, 0.06096], [-0.08906, 0.23472, 0.06916]),
    bbox([0.08273, 0.22448, 0.07031], [0.09092, 0.23472, 0.07851]),
  ]) ellipsoidBox(4, scaleBox(b, s), 8, 6);
  fitModel(row);
  return { materials, textures: [], bake: { strength: 0.12 } };
}

function fin(material, box, sign, s) {
  const c = box.min.map((v, k) => (v + box.max[k]) / 2);
  const x0 = sign > 0 ? box.min[0] : box.max[0], x1 = sign > 0 ? box.max[0] : box.min[0];
  const raw = [
    [x0, c[1] + 0.010, c[2], 0.020],
    [x0 + (x1 - x0) * 0.17, c[1] + 0.018, c[2], 0.040],
    [x0 + (x1 - x0) * 0.40, c[1] + 0.012, c[2], 0.033],
    [x0 + (x1 - x0) * 0.68, c[1] + 0.004, c[2], 0.021],
    [x0 + (x1 - x0) * 0.90, c[1] - 0.004, c[2], 0.008],
    [x1, c[1] - 0.007, c[2], 0.0008],
  ];
  return fittedTube(material, scaleControls(raw, s), scaleBox(box, s), 10, 4);
}

function makeSquid(row) {
  const s = scaleFor(row, [0.47686, 0.72922, 0.4725]);
  const materials = materialsFrom([
    ['Squid skin and fins · #ab7068', [171, 112, 104]], ['Mantle · #957470', [149, 116, 112]],
    ['Suckers · #cec2a6', [206, 194, 166]], ['Eyes · #10161b', [16, 22, 27]], ['Eye glints · #ebd6b7', [235, 214, 183]],
  ]);
  ellipsoidBox(1, scaleBox(bbox([-0.1050, 0.2812, -0.1120], [0.1050, 0.72922, 0.1120]), s), 18, 15);
  for (const dir of octoDirs) radialArm(0, radialBox('squid', dir, s), dir, 'squid', s);

  const longRight = bbox([0.0121, 0, 0.0091], [0.1077, 0.3557, 0.2182]);
  const longLeft = mirrorBox(longRight);
  for (const [b, sign] of [[longRight, 1], [longLeft, -1]]) {
    const cx = (b.min[0] + b.max[0]) / 2, zc = (b.min[2] + b.max[2]) / 2;
    const raw = [
      [sign * 0.052, 0.348, 0.030, 0.014], [sign * 0.067, 0.265, 0.096, 0.012],
      [sign * 0.084, 0.170, 0.157, 0.009], [sign * 0.098, 0.065, 0.197, 0.005],
      [sign * 0.103, 0.018, 0.214, 0.002],
    ];
    // The controls sit inside the measured source box; fitting preserves its exact part bounds.
    fittedTube(0, scaleControls(raw.map((p) => [p[0] + (cx - sign * 0.06) * 0.08, p[1], p[2] + (zc - 0.11365) * 0.04, p[3]]), s), scaleBox(b, s), 8, 4);
  }

  const rightFin = bbox([0.0507, 0.5590, -0.0804], [0.2384, 0.6438, 0.0524]);
  fin(0, rightFin, 1, s); fin(0, mirrorBox(rightFin), -1, s);
  addSuckers(2, 'squid', s);
  for (const b of [
    bbox([-0.10377, 0.41138, 0.04181], [-0.06097, 0.46897, 0.08847]),
    bbox([0.06097, 0.41138, 0.04181], [0.10377, 0.46897, 0.08847]),
  ]) ellipsoidBox(3, scaleBox(b, s), 12, 8);
  for (const b of [
    bbox([-0.1066, 0.4396, 0.0670], [-0.0978, 0.4506, 0.0758]),
    bbox([0.0910, 0.4396, 0.0770], [0.0997, 0.4506, 0.0858]),
  ]) ellipsoidBox(4, scaleBox(b, s), 8, 6);
  fitModel(row);
  return { materials, textures: [], bake: { strength: 0.12 } };
}

function makeLobster(row) {
  const s = scaleFor(row, [0.2593, 0.09582, 0.34842]);
  const materials = materialsFrom([
    ['Carapace and legs · #9c793b', [156, 121, 59]], ['Antennae · #858d70', [133, 141, 112]],
    ['Claws · #9c774c', [156, 119, 76]], ['Body shade · #927755', [146, 119, 85]],
    ['Eyes · #10161b', [16, 22, 27]], ['Eye glints · #ebd6b7', [235, 214, 183]],
  ]);
  const B = (a, b) => scaleBox(bbox(a, b), s);

  // The narrow, long carapace and five separate, overlapping abdomen bands keep the source's low profile.
  ellipsoidBox(3, B([-0.0314, 0.0148, -0.0799], [0.0314, 0.0880, 0.0875]), 16, 10);
  const tailSegments = [
    [-0.0275, 0.0226, -0.0786, 0.0275, 0.0749, -0.0393],
    [-0.0251, 0.0213, -0.0956, 0.0251, 0.0684, -0.0563],
    [-0.0228, 0.0200, -0.1126, 0.0228, 0.0619, -0.0733],
    [-0.0204, 0.0187, -0.1296, 0.0204, 0.0553, -0.0903],
    [-0.0180, 0.0174, -0.1466, 0.0180, 0.0488, -0.1073],
  ];
  for (const [x0, y0, z0, x1, y1, z1] of tailSegments) ellipsoidBox(0, B([x0, y0, z0], [x1, y1, z1]), 11, 7);

  // Five paired side limbs plus the forward pair remain separate, jointed, and within each source part's bounds.
  const legRows = [
    [0.0091, 0.0435], [-0.0079, 0.0265], [-0.0249, 0.0095], [-0.0419, -0.0075], [-0.0589, -0.0245],
  ];
  for (const [z0, z1] of legRows) for (const sign of [-1, 1]) {
    const b = B(sign < 0 ? [-0.0759, 0.0072, z0] : [0.0208, 0.0072, z0], sign < 0 ? [-0.0208, 0.0654, z1] : [0.0759, 0.0654, z1]);
    const cx = (b.min[0] + b.max[0]) / 2, cy = (b.min[1] + b.max[1]) / 2, cz = (b.min[2] + b.max[2]) / 2;
    const inner = sign > 0 ? b.min[0] + 0.004 : b.max[0] - 0.004, outer = sign > 0 ? b.max[0] - 0.001 : b.min[0] + 0.001;
    const raw = [[inner, b.max[1] - 0.004, cz - 0.006, 0.0045], [cx, cy, cz + 0.007, 0.0037], [outer, b.min[1] + 0.003, cz - 0.006, 0.0020]];
    fittedTube(0, scaleControls(raw, [1, 1, 1]), b, 7, 4);
  }
  const frontLeg = bbox([0.0649, 0, 0.0064], [0.0998, 0.0374, 0.0562]);
  for (const sign of [-1, 1]) {
    const limbBox = sign > 0 ? frontLeg : mirrorBox(frontLeg), b = B(limbBox.min, limbBox.max);
    const raw = [
      [sign * 0.071, 0.031, 0.014, 0.0036], [sign * 0.084, 0.020, 0.038, 0.003], [sign * 0.097, 0.003, 0.050, 0.0015],
    ];
    fittedTube(0, scaleControls(raw, s), b, 7, 3);
  }

  // Three tapered, rounded paddles retain the source's fan at the rear (-z).
  for (const rawBox of [
    bbox([-0.0440, 0.0140, -0.1742], [0.0077, 0.0295, -0.1163]),
    bbox([-0.0183, 0.0140, -0.1711], [0.0183, 0.0295, -0.1213]),
    bbox([-0.0077, 0.0140, -0.1742], [0.0440, 0.0295, -0.1163]),
  ]) {
    const b = scaleBox(rawBox, s), c = b.min.map((v, k) => (v + b.max[k]) / 2);
    const raw = [[c[0], c[1], b.max[2] - 0.002, 0.0015], [c[0], c[1], c[2], 0.010], [c[0], c[1], b.min[2] + 0.002, 0.0010]];
    fittedTube(0, raw, b, 9, 4);
  }

  // Four curved antennae rise from the front, with the original pair of short olive eye stalks.
  const feelerBoxes = [
    bbox([-0.0481, 0.0601, 0.0784], [-0.0137, 0.0958, 0.1742]),
    bbox([-0.0585, 0.0601, 0.0783], [-0.0139, 0.0958, 0.1742]),
    bbox([0.0137, 0.0601, 0.0784], [0.0481, 0.0958, 0.1742]),
    bbox([0.0139, 0.0601, 0.0783], [0.0585, 0.0958, 0.1742]),
  ];
  for (let i = 0; i < feelerBoxes.length; i++) {
    const b = scaleBox(feelerBoxes[i], s), sign = i < 2 ? -1 : 1;
    const x0 = sign > 0 ? b.min[0] : b.max[0], x1 = sign > 0 ? b.max[0] : b.min[0], dx = x1 - x0;
    const raw = [
      [x0, b.min[1] + 0.003, b.min[2] + 0.002, 0.0015],
      [x0 + dx * 0.19, b.min[1] + (b.max[1] - b.min[1]) * 0.34, b.min[2] + 0.024, 0.0014],
      [x0 + dx * 0.46, b.max[1] - 0.002, b.min[2] + 0.050, 0.0012],
      [x0 + dx * 0.75, b.min[1] + (b.max[1] - b.min[1]) * 0.70, b.min[2] + 0.074, 0.0009],
      [x1, b.min[1] + (b.max[1] - b.min[1]) * 0.56, b.max[2] - 0.002, 0.0006],
    ];
    fittedTube(1, raw, b, 7, 5);
  }
  for (const b of [
    bbox([-0.0358, 0.0614, 0.0700], [-0.0243, 0.0885, 0.0789]),
    bbox([0.0243, 0.0614, 0.0700], [0.0358, 0.0885, 0.0789]),
  ]) ellipsoidBox(1, scaleBox(b, s), 10, 7);
  for (const b of [
    bbox([-0.03835, 0.0815, 0.07081], [-0.02600, 0.0952, 0.08220]),
    bbox([0.02600, 0.0815, 0.07081], [0.03835, 0.0952, 0.08287]),
  ]) ellipsoidBox(4, scaleBox(b, s), 10, 7);
  for (const b of [
    bbox([-0.0366, 0.0899, 0.0793], [-0.0343, 0.0925, 0.0817]),
    bbox([0.0313, 0.0899, 0.0805], [0.0336, 0.0925, 0.0829]),
  ]) ellipsoidBox(5, scaleBox(b, s), 8, 5);

  // Paired pincers keep the source's wide front silhouette; narrow fingers leave a visible opening at each tip.
  for (const sign of [-1, 1]) {
    const claw = sign > 0 ? bbox([0.0859, 0.0205, 0.0298], [0.1297, 0.0378, 0.0720]) : bbox([-0.1297, 0.0205, 0.0298], [-0.0859, 0.0378, 0.0720]);
    const b = scaleBox(claw, s), c = b.min.map((v, k) => (v + b.max[k]) / 2);
    const depth = b.max[2] - b.min[2], width = b.max[0] - b.min[0];
    const wrist = bbox([c[0] - width * 0.15, b.min[1], b.min[2]], [c[0] + width * 0.15, b.max[1], b.min[2] + depth * 0.38]);
    ellipsoidBox(2, wrist, 12, 8);
    const outer = sign > 0 ? b.max[0] : b.min[0], inner = sign > 0 ? b.min[0] : b.max[0];
    const outerBend = outer - sign * 0.0035, outerTip = inner + sign * 0.030;
    const innerRoot = inner + sign * 0.010, innerBend = inner + sign * 0.014, innerTip = inner + sign * 0.024;
    tube(2, [[outer - sign * 0.006, c[1], b.min[2] + depth * 0.24, 0.0036], [outerBend, c[1] + 0.001, b.min[2] + depth * 0.73, 0.0032], [outerTip, c[1] + 0.001, b.max[2] - 0.001, 0.0010]], 8, 4);
    tube(2, [[innerRoot, c[1], b.min[2] + depth * 0.24, 0.0036], [innerBend, c[1] - 0.001, b.min[2] + depth * 0.70, 0.0032], [innerTip, c[1], b.max[2] - 0.003, 0.0009]], 8, 4);
    const arm = [[sign * 0.030, 0.057, 0.063, 0.004], [sign * 0.050, 0.046, 0.062, 0.0045], [sign * 0.073, 0.036, 0.055, 0.004], [sign * 0.091, 0.030, 0.047, 0.003]];
    tube(0, scaleControls(arm, s), 8, 4);
  }
  fitModel(row);
  return { materials, textures: [], bake: { strength: 0.12 } };
}

// Species builders are exposed separately because the catalog maps each short to its own asset script.
export async function makeOctopus(row) { return buildOctopus(row); }
export { makeLobster, makeSquid };
export default makeOctopus;
