// Healthcare cutaway scenes: retain the catalog originals' fronts, wall returns,
// furniture centres and equipment silhouettes. All dimensions are in metres.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { healthcareMaterials, REGIONS } from './_bundle-prp012-textures.mjs';

let M;
const round = (m, x, y, z, w, h, d, r = 0.015, fine = false) =>
  roundedBox(M[m], x, y, z, w, h, d, r, { seg: fine ? 2 : 1, res: 4, uv: m.startsWith('cloth') ? 0.38 : 0.8 });
const flat = (m, x, y, z, w, h, d) => box(M[m], x, y, z, w, h, d, { uv: 0.8 });
const cyl = (m, x, y, z, r, len, axis = 'y', seg = 12) =>
  cylinder(M[m], x, y, z, r, len, { axis, seg, res: 4, uv: 0.3 });

function print(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, a, b] = REGIONS[key];
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (u + 1 + p.uvs[i] * (a - 2)) / 512;
    p.uvs[i + 1] = (v + 1 + p.uvs[i + 1] * (b - 2)) / 512;
  }
  return p;
}

function ellipsoid(m, x, y, z, rx, ry, rz, seg = 20, rings = 10) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const v = j / rings, u = i / seg, t = v * Math.PI, a = u * Math.PI * 2;
    const n = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)];
    P.push(x + rx * n[0], y + ry * n[1], z + rz * n[2]);
    const q = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...q);
    N.push(...q.map((c) => c / len)); U.push(u, v);
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const p = { material: M[m], positions: P, normals: N, uvs: U, indices: I,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } };
  allParts().push(p); return p;
}

function ring(m, x, y, z, radius, radial, vertical, seg = 36, sides = 8) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= seg; j++) for (let i = 0; i <= sides; i++) {
    const a = j / seg * 2 * Math.PI, t = i / sides * 2 * Math.PI;
    const r = radius + Math.cos(t) * radial;
    P.push(x + Math.cos(a) * r, y + Math.sin(t) * vertical, z + Math.sin(a) * r);
    const nx = Math.cos(a) * Math.cos(t) / radial, ny = Math.sin(t) / vertical, nz = Math.sin(a) * Math.cos(t) / radial;
    const len = Math.hypot(nx, ny, nz); N.push(nx / len, ny / len, nz / len); U.push(j / seg, i / sides);
  }
  for (let j = 0; j < seg; j++) for (let i = 0; i < sides; i++) {
    const a = j * (sides + 1) + i, b = a + sides + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const p = { material: M[m], positions: P, normals: N, uvs: U, indices: I,
    box: { min: [x - radius - radial, y - vertical, z - radius - radial], max: [x + radius + radial, y + vertical, z + radius + radial] } };
  allParts().push(p); return p;
}

function rod(m, a, b, radius = 0.012, seg = 8) {
  const direction = b.map((v, i) => v - a[i]), length = Math.hypot(...direction), n = direction.map((v) => v / length);
  const tangent = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let u = [tangent[1] * n[2] - tangent[2] * n[1], tangent[2] * n[0] - tangent[0] * n[2], tangent[0] * n[1] - tangent[1] * n[0]];
  const ul = Math.hypot(...u); u = u.map((v) => v / ul);
  const v = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]];
  const p = cyl(m, 0, 0, 0, radius, length, 'y', seg);
  const map = (q) => [0, 1, 2].map((k) => u[k] * q[0] + n[k] * q[1] + v[k] * q[2]);
  for (let i = 0; i < p.positions.length; i += 3) {
    const pos = map(p.positions.slice(i, i + 3)), nor = map(p.normals.slice(i, i + 3));
    for (let k = 0; k < 3; k++) { p.positions[i + k] = pos[k] + (a[k] + b[k]) / 2; p.normals[i + k] = nor[k]; }
  }
  p.box = { min: [0, 1, 2].map((k) => Math.min(...p.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map((k) => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  return p;
}

function screw(x, y, z, facing = '+z') {
  const axis = facing.endsWith('x') ? 'x' : 'z';
  cyl('metal', x, y, z, 0.012, 0.005, axis, 8);
  if (axis === 'z') flat('navy', x, y, z + (facing === '+z' ? 0.003 : -0.003), 0.014, 0.0025, 0.001);
}

function shell(row, title, accent = 'mint') {
  const { w: W, d: D } = row, wh = 1.65;
  // The original has a full back and left wall, and a half-depth right return.
  roundedBox(M.floor, 0, 0.05, 0, W, 0.10, D, 0.012, { seg: 1, res: 0.65, uv: 3.2 });
  for (const [x, z, w, d] of [[0, -D / 2 + 0.053, W, 0.094], [-W / 2 + 0.05, 0, 0.1, D], [W / 2 - 0.05, -D / 4, 0.1, D / 2]]) {
    roundedBox(M.cream, x, (wh + 0.1) / 2, z, w, wh - 0.1, d, 0.012, { seg: 1, res: 0.7, uv: 1.4 });
    round('ivory', x, wh - 0.018, z, w, 0.036, d, 0.009);
  }
  // Colour at the lower wall, a wipe-clean skirting, and birch protection rails.
  flat(accent, 0, 0.36, -D / 2 + 0.103, W - 0.21, 0.42, 0.006);
  flat(accent, -W / 2 + 0.103, 0.36, 0, 0.006, 0.42, D - 0.2);
  flat(accent, W / 2 - 0.103, 0.36, -D / 4, 0.006, 0.42, D / 2 - 0.1);
  round('wood', 0, 0.59, -D / 2 + 0.119, W - 0.23, 0.045, 0.035, 0.01);
  round('wood', -W / 2 + 0.119, 0.59, 0, 0.035, 0.045, D - 0.22, 0.01);
  flat('ivory', 0, 0.15, -D / 2 + 0.112, W - 0.22, 0.09, 0.02);
  flat('ivory', -W / 2 + 0.112, 0.15, 0, 0.02, 0.09, D - 0.22);
  flat('ivory', W / 2 - 0.112, 0.15, -D / 4, 0.02, 0.09, D / 2 - 0.11);
  if (title !== 'youth') {
    round('ivory', 0, 1.43, -D / 2 + 0.12, 1.46, 0.29, 0.035, 0.02);
    print(title, 0, 1.43, -D / 2 + 0.139, 1.39, 0.25);
  }
  // These partitions have finished outside faces too.
  flat(accent, 0, 0.29, -D / 2 + 0.005, W - 0.18, 0.25, 0.001);
  print(title, 0, 1.27, -D / 2 + 0.004, 1.12, 0.21, '-z');
  for (const x of [-W / 2 + 0.36, W / 2 - 0.36]) {
    flat('ivory', x, 0.37, -D / 2 + 0.114, 0.10, 0.105, 0.018);
    for (const dx of [-0.018, 0.018]) flat('navy', x + dx, 0.37, -D / 2 + 0.124, 0.008, 0.027, 0.002);
  }
}

function bench(x, z, w, floor = 0.1) {
  round('ivory', x, 0.765, z, w, 0.09, 0.68, 0.025, true);
  flat('wood', x, 0.735, z + 0.339, w - 0.06, 0.025, 0.006);
  const dx = w * 0.4;
  for (const s of [-1, 1]) {
    round('teal', x + s * dx, (floor + 0.72) / 2, z, 0.07, 0.72 - floor, 0.54, 0.012);
    round('navy', x + s * dx, floor + 0.025, z, 0.083, 0.05, 0.55, 0.009);
    screw(x + s * dx, 0.67, z + 0.275);
  }
  round('teal', x, 0.40, z - 0.24, w * 0.8, 0.035, 0.035, 0.008);
  round('cream', x, 0.675, z + 0.19, w * 0.57, 0.09, 0.25, 0.009);
  round('metal', x, 0.68, z + 0.327, Math.min(0.19, w * 0.28), 0.017, 0.027, 0.006);
}

function chair(x, z, pad = 'mint') {
  // z denotes the centre of the seat; the original chair faces the open +z side.
  round('teal', x, 0.49, z, 0.60, 0.09, 0.60, 0.035);
  round('cloth-teal', x, 0.551, z + 0.01, 0.566, 0.055, 0.558, 0.024, true);
  round('wood', x, 0.91, z - 0.26, 0.60, 0.70, 0.10, 0.032, true);
  round('cloth-' + pad, x, 0.94, z - 0.199, 0.51, 0.47, 0.037, 0.017);
  round('navy', x, 1.215, z - 0.208, 0.15, 0.026, 0.004, 0.012);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cyl('teal', x + sx * 0.24, 0.305, z + sz * 0.23, 0.022, 0.35, 'y', 8);
    flat('navy', x + sx * 0.24, 0.119, z + sz * 0.23, 0.049, 0.038, 0.049);
  }
  for (const sx of [-1, 1]) screw(x + sx * 0.23, 0.64, z - 0.203);
}

function caddy(x, z) {
  round('teal', x, 1.010, z, 0.30, 0.40, 0.30, 0.018);
  flat('navy', x, 1.206, z, 0.24, 0.009, 0.24);
  for (let i = 0; i < 3; i++) {
    const dx = (i - 1) * 0.073, h = [0.27, 0.31, 0.245][i];
    round(['butter', 'mint', 'peach'][i], x + dx, 0.90 + h / 2, z + 0.160, 0.055, h, 0.025, 0.005);
    flat('ivory', x + dx, 1.00, z + 0.174, 0.035, 0.045, 0.002);
  }
  print('books', x, 0.862, z + 0.152, 0.23, 0.058);
}

function activityTray(x, z, dental = false) {
  cyl('brass', x, 0.89, z, 0.20, 0.16, 'y', 20);
  cyl('butter', x, 0.976, z, 0.176, 0.012, 'y', 20);
  if (dental) {
    round('ivory', x, 1.010, z, 0.22, 0.062, 0.16, 0.022);
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (0.12 + i * 0.19);
      round('ivory', x + Math.cos(a) * 0.083, 1.055, z + Math.sin(a) * 0.045, 0.034, 0.038, 0.043, 0.011);
    }
  } else {
    for (const [dx, dz, m] of [[-0.065, -0.035, 'peach'], [0.06, 0.04, 'mint'], [-0.035, 0.065, 'lilac']])
      round(m, x + dx, 1.002, z + dz, 0.065, 0.04, 0.065, 0.014);
  }
}

function notebook(x, z, key = 'youthBook') {
  round('ivory', x, 0.821, z, 0.27, 0.022, 0.20, 0.006);
  print(key, x, 0.833, z, 0.263, 0.192, 'up');
  rod('brass', [x + 0.18, 0.819, z - 0.05], [x + 0.18, 0.819, z + 0.11], 0.009, 6);
  flat('navy', x + 0.18, 0.819, z + 0.115, 0.013, 0.013, 0.018);
}

function bed(x, z, blanket = 'teal') {
  round('teal', x, 0.45, z, 0.75, 0.18, 1.45, 0.025);
  round('ivory', x, 0.565, z, 0.70, 0.06, 1.36, 0.024);
  round('cloth-ivory', x, 0.635, z, 0.68, 0.11, 1.32, 0.044, true);
  round('cloth-ivory', x, 0.733, z - 0.43, 0.56, 0.095, 0.32, 0.042, true);
  round('cloth-' + blanket, x, 0.706, z + 0.40, 0.66, 0.042, 0.44, 0.016);
  for (const dz of [0.22, 0.27]) flat('ivory', x, 0.729, z + dz, 0.61, 0.002, 0.012);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const xx = x + sx * 0.30, zz = z + sz * 0.60;
    round('teal', xx, 0.28, zz, 0.05, 0.22, 0.05, 0.008);
    flat('metal', xx, 0.181, zz, 0.045, 0.055, 0.078);
    cyl('navy', xx, 0.15, zz, 0.049, 0.04, 'x', 10);
    cyl('metal', xx + sx * 0.023, 0.15, zz, 0.022, 0.005, 'x', 8);
  }
  for (const sx of [-1, 1]) {
    const xx = x + sx * 0.35;
    round('metal', xx, 0.83, z - 0.02, 0.025, 0.032, 0.71, 0.01);
    for (const dz of [-0.29, 0.23]) round('metal', xx, 0.725, z + dz, 0.022, 0.20, 0.022, 0.006);
    round('ivory', xx, 0.83, z - 0.02, 0.036, 0.038, 0.40, 0.012);
  }
  round('ivory', x, 0.52, z + 0.738, 0.47, 0.23, 0.035, 0.013);
  print('bed', x, 0.545, z + 0.758, 0.40, 0.15);
  round('navy', x + 0.20, 0.432, z + 0.757, 0.065, 0.035, 0.025, 0.007);
}

function display(x, z, key = 'calm', w = 0.75, h = 0.45) {
  round('teal', x, 0.8275, z, 0.27, 0.035, 0.16, 0.01);
  round('metal', x, 0.88, z, 0.05, 0.12, 0.05, 0.01);
  round('navy', x, 1.045, z, w, h, 0.08, 0.022, true);
  print(key, x, 1.045, z + 0.041, w - 0.09, h - 0.10);
  cyl('mint', x + w / 2 - 0.046, 0.852, z + 0.043, 0.009, 0.004, 'z', 8);
  print('service', x, 1.04, z - 0.041, w * 0.53, 0.12, '-z');
}

function youth(row) {
  shell(row, 'youth', 'mint');
  round('wood', 0, 1.30, -1.10, 2.0, 0.60, 0.06, 0.018);
  flat('sage', 0, 1.30, -1.068, 1.94, 0.54, 0.003);
  print('board', 0, 1.265, -1.064, 0.64, 0.42);
  print('breathe', -0.65, 1.265, -1.064, 0.43, 0.40);
  print('chart', 0.65, 1.265, -1.064, 0.43, 0.40);
  print('youth', 0, 1.55, -1.064, 1.60, 0.09);
  for (const [x, y, m] of [[-0.65, 1.43, 'peach'], [0.65, 1.43, 'butter'], [0.33, 1.16, 'mint']]) cyl(m, x, y, -1.061, 0.023, 0.01, 'z', 10);
  for (const [x, pad] of [[-0.75, 'mint'], [0.75, 'peach']]) {
    bench(x, 0, 1.10); chair(x, 0.70, pad); caddy(x - 0.35, 0); activityTray(x + 0.30, 0);
    notebook(x - 0.04, 0.16);
    const hook = [[x + 0.44, 0.66, 0.272], [x + 0.44, 0.66, 0.335], [x + 0.44, 0.59, 0.335], [x + 0.44, 0.61, 0.37]];
    for (let i = 1; i < hook.length; i++) rod('metal', hook[i - 1], hook[i], 0.010, 6);
  }
}

function shock(row) {
  shell(row, 'shock', 'mint'); bed(0, 0.20);
  // The original's round treatment head and its elbow stand remain to the right.
  round('teal', 1, 0.34, 0.20, 0.16, 0.48, 0.16, 0.024);
  round('navy', 1, 0.13, 0.20, 0.40, 0.06, 0.40, 0.022);
  rod('teal', [1, 0.56, 0.20], [0.65, 0.90, 0.20], 0.078, 12);
  cyl('brass', 1.012, 0.56, 0.20, 0.082, 0.18, 'z', 16);
  ellipsoid('teal', 0.65, 0.90, 0.20, 0.38, 0.38, 0.38, 24, 12);
  ring('ivory', 0.65, 0.90, 0.20, 0.378, 0.009, 0.011, 24, 6);
  round('ivory', 0.65, 0.96, 0.562, 0.29, 0.17, 0.06, 0.028);
  print('controls', 0.65, 0.96, 0.594, 0.25, 0.12);
  cyl('brass', 0.79, 0.78, 0.554, 0.028, 0.02, 'z', 12);
  cyl('mint', 0.50, 0.78, 0.546, 0.020, 0.015, 'z', 10);
  for (let i = 0; i < 4; i++) {
    const y = 1.095 + i * 0.028, z = 0.20 + Math.sqrt(0.38 ** 2 - (y - 0.90) ** 2) + 0.001;
    flat('navy', 0.65, y, z, 0.13, 0.008, 0.003);
  }
  cyl('ivory', 0.315, 0.76, 0.20, 0.105, 0.095, 'x', 16);
  cyl('mint', 0.264, 0.76, 0.20, 0.092, 0.012, 'x', 16);
  round('navy', 1.10, 0.125, 0.74, 0.23, 0.05, 0.32, 0.018);
  round('teal', 1.10, 0.155, 0.74, 0.19, 0.025, 0.24, 0.012);
  for (const [a, b] of [[[1.10, 0.12, 0.58], [1.22, 0.115, 0.42]], [[1.22, 0.115, 0.42], [1.20, 0.115, 0.22]], [[1.20, 0.115, 0.22], [1.07, 0.19, 0.20]]]) rod('navy', a, b, 0.012, 6);
  round('ivory', -0.78, 0.98, -1.36, 0.50, 0.38, 0.035, 0.013);
  print('chart', -0.78, 0.98, -1.34, 0.44, 0.32);
}

function laboratory(row) {
  shell(row, 'lab', 'butter'); bench(0, 0, 2.20); caddy(-0.35, 0);
  // Original box-shaped kiln, gold front, and round casting turntable.
  round('cream', -0.60, 1.095, 0, 0.55, 0.55, 0.50, 0.031, true);
  round('brass', -0.60, 1.12, 0.271, 0.40, 0.35, 0.04, 0.017);
  round('navy', -0.60, 1.16, 0.295, 0.29, 0.18, 0.012, 0.009);
  print('furnace', -0.60, 1.16, 0.302, 0.27, 0.16);
  round('metal', -0.36, 1.12, 0.28, 0.026, 0.18, 0.033, 0.008);
  for (const x of [-0.73, -0.48]) cyl('navy', x, 0.96, 0.29, 0.022, 0.022, 'z', 10);
  for (let i = 0; i < 3; i++) flat('navy', -0.603, 1.29 + i * 0.025, 0.253, 0.24, 0.008, 0.003);
  for (const x of [-0.83, -0.38]) screw(x, 0.88, 0.252);
  for (let i = 0; i < 3; i++) flat('navy', -0.60, 1.00 + i * 0.043, -0.252, 0.28, 0.012, 0.003);
  print('service', -0.60, 1.26, -0.252, 0.37, 0.085, '-z');
  for (const y of [1.00, 1.24]) round('metal', -0.848, y, 0.273, 0.026, 0.08, 0.023, 0.007);
  print('warning', -0.60, 1.03, 0.295, 0.27, 0.059);
  activityTray(0.30, 0, true);
  round('teal', 0.77, 0.83, 0.06, 0.43, 0.04, 0.39, 0.015);
  round('ivory', 0.77, 0.852, 0.06, 0.38, 0.012, 0.34, 0.005);
  for (let i = 0; i < 3; i++) {
    const x = 0.65 + i * 0.11;
    rod('metal', [x, 0.867, -0.065], [x + 0.03, 0.867, 0.16], 0.008, 6);
    cyl(i === 0 ? 'mint' : 'metal', x, 0.87, -0.055, 0.025, 0.013, 'y', 10);
  }
  print('tools', 0.77, 0.831, 0.258, 0.32, 0.045);
  print('lab', 0, 0.677, 0.321, 0.53, 0.07);
  round('ivory', 0.77, 0.91, -1.35, 0.58, 0.53, 0.045, 0.014);
  print('chart', 0.77, 0.91, -1.325, 0.48, 0.46);
}

function panorama(row) {
  shell(row, 'pano', 'mint');
  round('navy', 0, 0.13, -0.30, 0.72, 0.06, 0.65, 0.025);
  round('teal', 0, 1.05, -0.30, 0.20, 1.90, 0.20, 0.025, true);
  round('ivory', 0, 1.96, -0.30, 0.20, 0.08, 0.20, 0.02);
  round('metal', 0, 1.08, -0.191, 0.092, 1.56, 0.018, 0.008);
  for (let i = 0; i < 12; i++) flat('navy', 0.074, 0.50 + i * 0.10, -0.191, 0.027, 0.008, 0.003);
  cyl('navy', -0.115, 1.03, -0.30, 0.043, 0.05, 'x', 16);
  cyl('brass', -0.144, 1.03, -0.30, 0.017, 0.01, 'x', 10);
  round('ivory', 0, 1.70, -0.32, 0.26, 0.12, 0.31, 0.02);
  ring('ivory', 0, 1.70, 0.20, 0.60, 0.055, 0.06, 40, 8);
  ring('teal', 0, 1.672, 0.20, 0.60, 0.057, 0.012, 40, 6);
  // The hanging scanner stays at the original ring's right side.
  round('ivory', 0.50, 1.365, 0.20, 0.18, 0.72, 0.25, 0.028, true);
  round('teal', 0.50, 1.35, 0.336, 0.14, 0.55, 0.035, 0.015);
  round('navy', 0.50, 1.36, 0.357, 0.09, 0.43, 0.009, 0.004);
  flat('mint', 0.50, 1.36, 0.363, 0.045, 0.35, 0.004);
  print('warning', 0.50, 1.645, 0.356, 0.15, 0.055);
  print('service', 0.50, 1.38, 0.073, 0.145, 0.095, '-z');
  screw(0.50, 1.06, 0.338);
  round('teal', 0, 0.89, 0.08, 0.12, 0.055, 0.56, 0.013);
  round('ivory', 0, 0.95, 0.33, 0.24, 0.13, 0.18, 0.024);
  round('sage', 0, 1.024, 0.33, 0.22, 0.04, 0.16, 0.018);
  for (const sx of [-1, 1]) {
    rod('metal', [sx * 0.16, 0.89, 0.25], [sx * 0.16, 1.11, 0.25], 0.016, 10);
    round('navy', sx * 0.16, 1.035, 0.25, 0.045, 0.13, 0.045, 0.013);
  }
  print('foot', 0, 0.102, 0.65, 0.55, 0.32, 'up');
  print('service', 0, 0.35, -0.405, 0.17, 0.08, '-z');
  round('ivory', 1.25, 1.02, -1.86, 0.65, 0.54, 0.06, 0.017);
  print('xray', 1.25, 1.04, -1.826, 0.56, 0.39);
  round('teal', 1.25, 0.68, -1.79, 0.73, 0.055, 0.25, 0.013);
  print('controls', 1.25, 0.71, -1.78, 0.54, 0.17, 'up');
}

function memory(row) {
  shell(row, 'memory', 'sage'); bed(-0.72, -0.48, 'sage'); chair(-1.37, -0.28, 'peach');
  round('wood', -0.72, 0.65, -1.22, 0.77, 0.40, 0.06, 0.024);
  round('mint', -0.72, 0.76, -1.184, 0.64, 0.12, 0.018, 0.008);
  // Keep the bed-side divider's original x/z position and the low TV table.
  round('wood', -0.12, 0.75, -0.88, 0.09, 1.30, 0.70, 0.018);
  round('cloth-mint', -0.065, 0.79, -0.88, 0.025, 1.14, 0.57, 0.011);
  round('cloth-mint', -0.175, 0.79, -0.88, 0.025, 1.14, 0.57, 0.011);
  for (const z of [-1.1, -0.93, -0.76]) flat('ivory', -0.049, 0.79, z, 0.003, 1.05, 0.009);
  bench(0.03, -0.08, 0.60); display(0.03, -0.26, 'calm');
  round('navy', 0.20, 0.829, 0.09, 0.062, 0.025, 0.16, 0.009);
  for (let i = 0; i < 3; i++) flat(i === 0 ? 'mint' : 'ivory', 0.20, 0.843, 0.04 + i * 0.032, 0.024, 0.003, 0.012);
  round('ivory', 0.94, 0.95, -1.35, 0.52, 0.57, 0.045, 0.017);
  print('calendar', 0.94, 0.95, -1.325, 0.46, 0.50);
  print('care', -0.72, 0.41, 0.267, 0.29, 0.085);
}

function trauma(row) {
  shell(row, 'trauma', 'mint');
  round('cloth-teal', -0.72, 0.108, -0.48, 1.50, 0.016, 1.20, 0.007);
  round('mint', -1.47, 0.69, -0.48, 0.08, 1.18, 1.20, 0.02);
  round('cloth-mint', -1.424, 0.80, -0.48, 0.016, 0.74, 0.92, 0.007);
  for (const z of [-0.75, -0.48, -0.21]) flat('mint', -1.4145, 0.80, z, 0.003, 0.66, 0.008);
  round('cream', -0.72, 0.69, -1.08, 1.50, 1.18, 0.08, 0.02);
  round('wood', -1.47, 1.272, -0.48, 0.085, 0.025, 1.20, 0.009);
  round('wood', -0.72, 1.272, -1.08, 1.50, 0.025, 0.085, 0.009);
  bench(-0.72, -0.48, 0.90); display(-0.72, -0.66, 'breathe');
  notebook(-0.79, -0.25, 'books');
  // Original right therapy station: green plinth, two pale side panels, caddy and tray.
  round('sage', 0.828, 0.11, -0.54, 1.80, 0.02, 1.40, 0.009);
  bench(0.828, -0.54, 0.90, 0.12);
  for (const x of [0.128, 1.528]) {
    round('cream', x, 0.42, -0.54, 0.18, 0.60, 1.10, 0.028);
    round('wood', x, 0.731, -0.54, 0.19, 0.035, 1.10, 0.012);
    flat('teal', x, 0.35, 0.014, 0.095, 0.23, 0.01);
    screw(x, 0.55, 0.019);
  }
  caddy(0.478, -0.54); activityTray(1.128, -0.54);
  round('ivory', 0.75, 0.87, -0.45, 0.22, 0.12, 0.17, 0.016);
  flat('navy', 0.75, 0.933, -0.45, 0.10, 0.004, 0.015);
  const tissue = round('ivory', 0.75, 0.98, -0.45, 0.07, 0.10, 0.018, 0.007);
  transform(tissue, { rotZ: -12, about: [0.75, 0.94, -0.45] });
  print('calm', 0.828, 0.675, -0.214, 0.45, 0.075);
  round('wood', 0.63, 1.03, -1.35, 0.43, 0.43, 0.04, 0.014);
  print('breathe', 0.63, 1.03, -1.327, 0.36, 0.36);
}

const MODELS = {
  'fac-mf-227-v1': youth, 'fac-mf-436-v1': shock, 'fac-mf-448-v1': laboratory,
  'fac-mf-447-v1': panorama, 'fac-mf-225-v1': memory, 'fac-mf-229-v1': trauma,
};

export default async function make(row) {
  const { materials, textures, M: ids } = await healthcareMaterials(); M = ids;
  const model = MODELS[row.short]; if (!model) throw new Error('Unknown prp012 model: ' + row.short);
  model(row);
  return { materials, textures, bake: { strength: 0.42, far: 0.31 } };
}
