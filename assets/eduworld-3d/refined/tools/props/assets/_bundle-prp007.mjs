// Healthcare room modules: preserve the original shell, equipment positions and +z entrance.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { M, TILES, materialSet } from './_bundle-prp007-textures.mjs';

const small = { seg: 1, res: 10, uv: 0.5 };
const B = (m, x, y, z, w, h, d, r = 0.012, opt = {}) => roundedBox(m, x, y, z, w, h, d, r, { ...small, ...opt });
const Q = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.5 });
const C = (m, x, y, z, r, len, axis = 'y', seg = 10) => cylinder(m, x, y, z, r, len, { axis, seg, res: 10, uv: 0.4 });

function label(key, x, y, z, w, h, face = '+z') {
  const p = decal(M.print, x, y, z, w, h, face), [u, v, tw, th] = TILES[key];
  p.uvs = p.uvs.map((t, i) => ((i % 2 ? v : u) + 1 + t * ((i % 2 ? th : tw) - 2)) / 512);
  return p;
}

function rod(m, a, b, r = 0.015, seg = 8) {
  const d = b.map((v, i) => v - a[i]), len = Math.hypot(...d), at = a.map((v, i) => (v + b[i]) / 2);
  const p = C(m, ...at, r, len, 'y', seg);
  return transform(p, { about: at, rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI, rotZ: Math.atan2(-d[0], d[1]) * 180 / Math.PI });
}

function bolt(x, y, z, face = 'z') {
  C(M.steel, x, y, z, 0.014, 0.007, face, 6);
  if (face === 'z') Q(M.navy, x, y, z + 0.004, 0.016, 0.0025, 0.001);
}

function pull(x, y, z, w = 0.16) {
  C(M.steel, x - w / 2, y, z + 0.014, 0.013, 0.035, 'z', 6);
  C(M.steel, x + w / 2, y, z + 0.014, 0.013, 0.035, 'z', 6);
  rod(M.steel, [x - w / 2, y, z + 0.032], [x + w / 2, y, z + 0.032], 0.014, 8);
}

function shell(row, type) {
  // The rehabilitation deck protrudes 128 mm past its original 3.6 m room; retain this offset.
  const W = type === 'rehab' ? 3.6 : row.w, D = row.d, x = type === 'rehab' ? -0.064 : 0;
  const left = x - W / 2, right = x + W / 2, back = -D / 2, top = 1.65;
  B(M.floor, x, 0.05, 0, W, 0.1, D, 0.012, { res: 0.65, uv: 1.2 });
  B(M.ivory, x, 0.875, back + 0.05, W, 1.55, 0.1, 0.012, { res: 0.7, uv: 1.2 });
  B(M.ivory, left + 0.05, 0.875, 0, 0.1, 1.55, D, 0.012, { res: 0.7, uv: 1.2 });
  B(M.ivory, right - 0.05, 0.875, -D / 4, 0.1, 1.55, D / 2, 0.012, { res: 0.7, uv: 1.2 });
  // Washable mint lower panels; skirting and a continuous teal protection rail.
  B(M.mint, x, 0.4, back + 0.105, W - 0.2, 0.55, 0.012, 0.004);
  B(M.mint, left + 0.105, 0.4, 0, 0.012, 0.55, D - 0.2, 0.004);
  B(M.mint, right - 0.105, 0.4, -D / 4, 0.012, 0.55, D / 2 - 0.1, 0.004);
  for (const y of [0.17, 0.69]) {
    B(M.teal, x, y, back + 0.12, W - 0.2, y < 0.2 ? 0.09 : 0.035, 0.025, 0.008);
    B(M.teal, left + 0.12, y, 0, 0.025, y < 0.2 ? 0.09 : 0.035, D - 0.2, 0.008);
    B(M.teal, right - 0.12, y, -D / 4, 0.025, y < 0.2 ? 0.09 : 0.035, D / 2 - 0.1, 0.008);
  }
  const signW = D > 3 ? 1.75 : 1.6;
  B(M.ivory, x + 0.32, 1.47, back + 0.12, signW + 0.06, 0.3, 0.035, 0.016);
  label(type, x + 0.32, 1.47, back + 0.139, signW, 0.255);
  // A health poster on the long wall and a wall-mounted hand-sanitiser.
  const poster = type === 'child' ? 'shapes' : type === 'rehab' || type === 'exercise' ? 'steps' : 'chart';
  B(M.teal, left + 0.12, 1.02, 0.65, 0.035, 0.55, 0.44, 0.016);
  label(poster, left + 0.14, 1.02, 0.65, 0.39, 0.5, '+x');
  B(M.ivory, right - 0.13, 1.03, -0.15, 0.065, 0.3, 0.16, 0.028);
  B(M.mint, right - 0.175, 1.02, -0.15, 0.035, 0.15, 0.13, 0.012);
  B(M.teal, right - 0.2, 1.16, -0.15, 0.07, 0.026, 0.1, 0.008);
  label('soap', right - 0.197, 1.04, -0.15, 0.12, 0.06, '-x');
  label('walk', x + 0.38, 0.102, D / 2 - 0.43, 0.48, 0.3, 'up');
  // Cover plates, electrical outlet and a clean corner guard at the open right wall end.
  B(M.white, left + 0.115, 0.9, -0.15, 0.025, 0.11, 0.14, 0.008);
  for (const z of [-0.18, -0.12]) C(M.navy, left + 0.13, 0.9, z, 0.017, 0.004, 'x', 8);
  B(M.teal, right - 0.05, 0.58, 0.002, 0.1, 0.93, 0.026, 0.008);
  return { left, right, back, x, W, D, top };
}

function workstation(x, z, w = 0.9, screen = 'ecg') {
  B(M.ivory, x, 0.765, z, w, 0.09, 0.68, 0.024, { seg: 2 });
  B(M.teal, x, 0.713, z, w - 0.07, 0.02, 0.6, 0.006);
  for (const s of [-1, 1]) {
    B(M.teal, x + s * w * 0.4, 0.41, z, 0.07, 0.62, 0.54, 0.014);
    B(M.rubber, x + s * w * 0.4, 0.12, z, 0.08, 0.04, 0.54, 0.008);
    bolt(x + s * w * 0.4, 0.65, z + 0.276);
  }
  B(M.steel, x, 0.32, z - 0.19, w * 0.8, 0.025, 0.025, 0.007);
  B(M.ivory, x, 0.823, z - 0.19, 0.31, 0.026, 0.2, 0.012);
  B(M.steel, x, 0.858, z - 0.195, 0.075, 0.07, 0.045, 0.008);
  B(M.teal, x, 1.065, z - 0.18, 0.75, 0.41, 0.08, 0.021, { seg: 2 });
  B(M.navy, x, 1.06, z - 0.135, 0.636, 0.32, 0.012, 0.006);
  label(screen, x, 1.06, z - 0.128, 0.6, 0.295);
  C(M.mint, x + 0.32, 0.905, z - 0.134, 0.012, 0.012, 'z', 8);
  label('checked', x + 0.12, 1.03, z - 0.221, 0.3, 0.16, '-z');
  for (let i = 0; i < 4; i++) Q(M.navy, x - 0.25 + i * 0.055, 0.97, z - 0.222, 0.025, 0.09, 0.002);
  B(M.sky, x - 0.04, 0.821, z + 0.16, Math.min(w - 0.15, 0.49), 0.022, 0.16, 0.008);
  label('keys', x - 0.04, 0.833, z + 0.16, Math.min(w - 0.17, 0.47), 0.145, 'up');
  B(M.white, x + w * 0.35, 0.8275, z + 0.12, 0.065, 0.035, 0.1, 0.024);
  Q(M.teal, x + w * 0.35, 0.8453, z + 0.135, 0.0025, 0.001, 0.034);
  B(M.mint, x + w * 0.22, 0.645, z + 0.14, 0.23, 0.11, 0.28, 0.015);
  pull(x + w * 0.22, 0.65, z + 0.285, 0.11);
}

function bench(x, z, type) {
  B(M.ivory, x, 0.765, z, 1.5, 0.09, 0.68, 0.024, { seg: 2 });
  for (const s of [-1, 1]) {
    B(M.teal, x + s * 0.6, 0.41, z, 0.07, 0.62, 0.54, 0.012);
    B(M.rubber, x + s * 0.6, 0.12, z, 0.078, 0.04, 0.54, 0.007);
    bolt(x + s * 0.6, 0.65, z + 0.273);
  }
  B(M.teal, x, 1.12, z - 0.25, 0.7, 0.6, 0.06, 0.018);
  B(M.teal, x, 0.819, z - 0.25, 0.6, 0.025, 0.06, 0.006);
  label(type === 'child' ? 'shapes' : type === 'rehab' ? 'steps' : 'chart', x, 1.12, z - 0.217, 0.5, 0.55);
  // Keep the three characteristic tabletop cylinders, now lidded and banded.
  for (const [i, dx] of [-0.45, 0, 0.45].entries()) {
    const accent = type === 'child' ? [M.peach, M.butter, M.mint][i] : M.teal;
    C(accent, x + dx, 0.926, z, 0.09, 0.232, 'y', 12);
    C(M.ivory, x + dx, 1.047, z, 0.095, 0.026, 'y', 12);
    C(type === 'child' ? M.lilac : M.mint, x + dx, 0.844, z, 0.092, 0.034, 'y', 12);
    label(type === 'child' ? ['circle', 'square', 'triangle'][i] : ['soap', 'gauze', 'swab'][i], x + dx, 0.947, z + 0.091, type === 'child' ? 0.085 : 0.12, type === 'child' ? 0.085 : 0.05);
    if (type === 'child') {
      if (i === 0) C(M.peach, x + dx, 1.086, z, 0.043, 0.052, 'y', 12);
      else B(i === 1 ? M.mint : M.butter, x + dx, 1.091, z, 0.075, 0.062, 0.075, 0.012);
    }
  }
  B(M.mint, x, 0.675, z + 0.08, 0.66, 0.09, 0.4, 0.01);
  pull(x, 0.675, z + 0.284, 0.2);
  label('record', x + 0.23, 0.675, z + 0.284, 0.16, 0.053);
  // Low tray and two neatly folded packets on the free front edge of the existing bench.
  B(M.steel, x - 0.42, 0.82, z + 0.23, 0.3, 0.02, 0.15, 0.009);
  for (let i = 0; i < 2; i++) {
    B(type === 'child' ? [M.sky, M.lilac][i] : M.white, x - 0.49 + i * 0.13, 0.841, z + 0.23, 0.105, 0.022, 0.105, 0.007);
  }
}

function clinicalPanel(type) {
  const baby = type === 'nicu', z = -1.872;
  B(M.ivory, -1.05, 1.12, z, 0.68, 0.26, 0.048, 0.014);
  for (const [i, dx] of [-0.21, 0, 0.21].entries()) {
    C([M.mint, M.butter, M.sky][i], -1.05 + dx, 1.13, z + 0.03, 0.05, 0.025, 'z', 10);
    C(M.steel, -1.05 + dx, 1.13, z + 0.048, 0.023, 0.012, 'z', 8);
  }
  label('care', -1.05, 1.45, z + 0.026, 0.48, 0.25);
  if (!baby) {
    // A protective apron on a wall hook, keeping the room's original open floor.
    C(M.steel, 0.55, 1.2, z + 0.05, 0.025, 0.07, 'z', 8);
    rod(M.steel, [0.55, 1.2, z + 0.09], [0.37, 1.1, z + 0.09], 0.012, 6);
    rod(M.steel, [0.55, 1.2, z + 0.09], [0.73, 1.1, z + 0.09], 0.012, 6);
    B(M.teal, 0.55, 0.75, z + 0.1, 0.5, 0.4, 0.035, 0.022);
    B(M.teal, 0.55, 1.01, z + 0.1, 0.28, 0.28, 0.035, 0.024);
    for (const dx of [-0.11, 0.11]) B(M.ivory, 0.55 + dx, 1.08, z + 0.121, 0.018, 0.21, 0.009, 0.004);
    B(M.blanket, 0.55, 0.75, z + 0.121, 0.41, 0.31, 0.008, 0.004);
    label('checked', 0.55, 1.02, z + 0.121, 0.2, 0.1);
    for (const y of [0.61, 0.94]) B(M.ivory, 0.55, y, z + 0.128, 0.42, 0.012, 0.008, 0.003);
    for (const dx of [-0.27, 0.27]) B(M.ivory, 0.55 + dx, 0.94, z + 0.11, 0.07, 0.025, 0.014, 0.004);
  }
}

function divider(x, z) {
  // Original L-shaped enclosure: the tall mint left leaf and ivory back leaf, open toward +z.
  B(M.mint, x, 0.12, z, 1.5, 0.04, 1.2, 0.012);
  B(M.teal, x - 0.75, 0.69, z, 0.08, 1.18, 1.2, 0.014);
  B(M.blanket, x - 0.75, 0.72, z, 0.084, 1.02, 1.05, 0.012);
  B(M.ivory, x, 0.69, z - 0.6, 1.5, 1.18, 0.08, 0.014);
  B(M.teal, x, 1.269, z - 0.6, 1.5, 0.022, 0.084, 0.006);
  for (const zz of [z - 0.5, z + 0.5]) {
    C(M.steel, x - 0.75, 0.7, zz, 0.013, 1.08, 'y', 8);
    bolt(x - 0.705, 0.27, zz);
  }
  label('care', x - 0.35, 0.99, z - 0.557, 0.31, 0.2);
}

function careBed(x, z, infant = false) {
  B(M.teal, x, 0.45, z, 0.75, 0.18, 1.45, 0.034, { seg: 2 });
  B(M.ivory, x, 0.548, z, 0.72, 0.028, 1.38, 0.012);
  B(M.cloth, x, 0.615, z, 0.68, 0.11, 1.32, 0.04, { seg: 2 });
  B(M.cloth, x, 0.725, z - 0.43, 0.56, 0.11, 0.32, 0.046, { seg: 2 });
  B(M.blanket, x, 0.696, z + 0.39, 0.63, 0.05, 0.43, 0.021);
  for (const zz of [z + 0.22, z + 0.54]) B(M.ivory, x, 0.723, zz, 0.6, 0.008, 0.019, 0.003);
  B(M.teal, x, 0.3, z, 0.51, 0.035, 1.02, 0.012);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const xx = x + sx * 0.3, zz = z + sz * 0.6;
    B(M.steel, xx, 0.29, zz, 0.042, 0.2, 0.042, 0.008);
    C(M.rubber, xx, 0.16, zz, 0.06, 0.044, 'x', 10);
    C(M.ivory, xx + sx * 0.025, 0.16, zz, 0.028, 0.009, 'x', 8);
    B(M.teal, xx, 0.22, zz + 0.024, 0.06, 0.022, 0.065, 0.007);
  }
  B(M.ivory, x, 0.66, z - 0.69, 0.71, 0.25, 0.045, 0.02);
  if (infant) for (const sx of [-1, 1]) {
    const xx = x + sx * 0.355;
    rod(M.ivory, [xx, 0.84, z - 0.51], [xx, 0.84, z + 0.4], 0.022, 10);
    for (const zz of [z - 0.49, z, z + 0.38]) rod(M.steel, [xx, 0.54, zz], [xx, 0.84, zz], 0.014, 8);
    C(M.butter, xx, 0.56, z + 0.38, 0.035, 0.025, 'x', 8);
  }
  B(M.ivory, x, 0.45, z + 0.736, 0.29, 0.16, 0.02, 0.008);
  label('chart', x, 0.46, z + 0.748, 0.2, 0.125);
  B(M.steel, x, 0.525, z + 0.752, 0.1, 0.02, 0.009, 0.004);
  B(M.mint, x, 0.376, z + 0.754, 0.29, 0.02, 0.018, 0.005);
  bolt(x - 0.28, 0.46, z + 0.73);
  bolt(x + 0.28, 0.46, z + 0.73);
}

function treadmill() {
  // Original long deck along x, two high rails along x, bench to its left.
  const x = 0.764, z = -0.54;
  B(M.ivory, x, 0.41, z, 2.2, 0.22, 1.2, 0.032, { seg: 2 });
  B(M.navy, x, 0.531, z, 1.85, 0.028, 0.88, 0.014);
  for (const zz of [z - 0.49, z + 0.49]) {
    B(M.teal, x, 0.55, zz, 2.02, 0.04, 0.095, 0.012);
    for (const xx of [x - 0.85, x + 0.85]) {
      rod(M.steel, [xx, 0.53, zz], [xx, 1.095, zz], 0.027, 10);
      bolt(xx, 0.41, zz + 0.118);
    }
    rod(M.teal, [x - 0.9, 1.1, zz], [x + 0.9, 1.1, zz], 0.035, 12);
    rod(M.rubber, [x - 0.76, 1.102, zz], [x - 0.34, 1.102, zz], 0.037, 10);
  }
  for (const xx of [x - 0.9, x + 0.9]) B(M.rubber, xx, 0.2, z, 0.15, 0.2, 0.9, 0.018);
  for (let i = 0; i < 9; i++) Q(M.teal, x - 0.7 + i * 0.175, 0.546, z, 0.014, 0.002, 0.82);
  B(M.teal, x - 0.88, 1.13, z, 0.22, 0.13, 0.36, 0.018);
  label('keys', x - 0.879, 1.197, z, 0.18, 0.29, 'up');
  rod(M.steel, [x - 0.88, 0.57, z - 0.3], [x - 0.88, 1.12, z - 0.3], 0.022, 8);
  C(M.peach, x - 0.88, 1.205, z + 0.22, 0.034, 0.018, 'y', 10);
  label('checked', x + 0.6, 0.41, z + 0.603, 0.25, 0.12);
}

function ring(m, x, y, z, outer, inner, depth, seg = 24) {
  const P = [], N = [], U = [], I = [];
  // Four annular surfaces, smooth round rim silhouettes without the cost of dozens of rounded boxes.
  for (const face of ['outer', 'inner', 'front', 'back']) {
    const base = P.length / 3;
    for (let row = 0; row < 2; row++) for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const r = face === 'outer' ? outer : face === 'inner' ? inner : row ? inner : outer;
      const zz = face === 'front' ? depth / 2 : face === 'back' ? -depth / 2 : (row - 0.5) * depth;
      P.push(x + c * r, y + s * r, z + zz);
      N.push(...(face === 'outer' ? [c, s, 0] : face === 'inner' ? [-c, -s, 0] : [0, 0, face === 'front' ? 1 : -1]));
      U.push(i / seg, row);
    }
    for (let i = 0; i < seg; i++) {
      const k = base + i, a = [k, k + 1, k + seg + 2, k + seg + 1];
      I.push(...(face === 'inner' || face === 'back' ? [a[0], a[2], a[1], a[0], a[3], a[2]] : [a[0], a[1], a[2], a[0], a[2], a[3]]));
    }
  }
  allParts().push({ material: m, positions: P, normals: N, uvs: U, indices: I, box: { min: [x - outer, y - outer, z - depth / 2], max: [x + outer, y + outer, z + depth / 2] } });
}

function exerciseBike() {
  // Retain both circular flywheels in their original x/y planes and the raised saddle/handle layout.
  for (const z of [-0.4, 0.4]) {
    ring(M.teal, 0, 0.4, z, 0.3, 0.218, 0.12);
    ring(M.steel, 0, 0.4, z + 0.064, 0.264, 0.25, 0.012, 24);
    C(M.navy, 0, 0.4, z, 0.069, 0.15, 'z', 12);
    for (const a of [0, 60, 120]) {
      const r = a * Math.PI / 180;
      rod(M.steel, [-Math.cos(r) * 0.22, 0.4 - Math.sin(r) * 0.22, z], [Math.cos(r) * 0.22, 0.4 + Math.sin(r) * 0.22, z], 0.01, 6);
    }
    B(M.rubber, 0, 0.12, z, 0.5, 0.04, 0.19, 0.01);
  }
  rod(M.teal, [0, 0.4, -0.4], [0, 0.4, 0.4], 0.045, 10);
  rod(M.steel, [0, 0.4, 0], [0, 1.03, 0], 0.033, 10);
  rod(M.teal, [0, 0.4, 0.32], [0.2, 1.22, -0.4], 0.04, 10);
  B(M.navy, 0, 1.05, 0, 0.5, 0.1, 0.3, 0.045, { seg: 2 });
  B(M.cloth, 0, 1.1, 0, 0.46, 0.022, 0.27, 0.01);
  rod(M.teal, [-0.05, 1.225, -0.4], [0.45, 1.225, -0.4], 0.025, 10);
  for (const x of [-0.01, 0.4]) C(M.rubber, x, 1.225, -0.4, 0.033, 0.12, 'x', 10);
  rod(M.steel, [-0.2, 0.44, 0], [0.2, 0.44, 0], 0.025, 10);
  for (const s of [-1, 1]) {
    B(M.navy, s * 0.23, 0.42 + s * 0.07, 0.05, 0.15, 0.04, 0.15, 0.012);
    B(M.mint, s * 0.23, 0.446 + s * 0.07, 0.05, 0.12, 0.008, 0.11, 0.003);
  }
  C(M.butter, 0.06, 0.85, 0.07, 0.032, 0.05, 'z', 10);
  label('checked', 0, 0.4, 0.479, 0.11, 0.065);
}

function laser() {
  B(M.ivory, -1, 0.85, -0.7, 0.18, 1.5, 0.18, 0.04, { seg: 2 });
  B(M.teal, -1, 0.16, -0.7, 0.4, 0.12, 0.43, 0.025);
  // Top of the original cross-arm is the catalog height, 1.690 m.
  const arm = B(M.ivory, -0.5, 1.6, -0.65, Math.hypot(1, 0.1), 0.18, 0.18, 0.04, { seg: 2 });
  transform(arm, { rotY: -Math.atan2(0.1, 1) * 180 / Math.PI, about: [-0.5, 1.6, -0.65] });
  C(M.steel, -1, 1.51, -0.7, 0.104, 0.09, 'y', 12);
  C(M.steel, 0, 1.52, -0.6, 0.101, 0.09, 'y', 12);
  C(M.ivory, 0, 1.3, -0.6, 0.085, 0.6, 'y', 12);
  C(M.teal, 0, 1.0, -0.6, 0.22, 0.08, 'y', 20);
  C(M.ivory, 0, 1.047, -0.6, 0.18, 0.025, 'y', 16);
  C(M.sky, 0, 0.95, -0.6, 0.135, 0.026, 'y', 16);
  C(M.navy, 0, 0.932, -0.6, 0.078, 0.012, 'y', 12);
  for (const x of [-0.12, 0.12]) bolt(x, 0.995, -0.413);
  B(M.teal, -0.94, 0.99, -0.57, 0.24, 0.24, 0.09, 0.02);
  label('keys', -0.94, 0.99, -0.523, 0.2, 0.17);
  C(M.butter, -0.91, 0.84, -0.54, 0.03, 0.03, 'z', 10);
  for (const [a, b] of [
    [[-1.06, 0.32, -0.8], [-1.06, 1.48, -0.8]],
    [[-1.06, 1.48, -0.8], [-0.06, 1.48, -0.7]],
    [[-0.06, 1.48, -0.7], [-0.06, 1.1, -0.7]],
  ]) rod(M.navy, a, b, 0.014, 8);
  B(M.teal, 0.63, 0.14, 0.58, 0.2, 0.08, 0.3, 0.018);
  B(M.navy, 0.63, 0.187, 0.58, 0.15, 0.015, 0.22, 0.006);
  rod(M.navy, [0.63, 0.108, 0.4], [0.62, 0.108, -0.7], 0.008, 6);
  rod(M.navy, [0.62, 0.108, -0.7], [-0.85, 0.108, -0.8], 0.008, 6);
  label('checked', -1, 0.45, -0.606, 0.14, 0.08);
}

export default async function make(row) {
  const type = ({ 'fac-mf-185-v1': 'nicu', 'fac-mf-246-v1': 'rehab', 'fac-mf-444-v1': 'exercise', 'fac-mf-198-v1': 'angio', 'fac-mf-217-v1': 'child', 'fac-mf-437-v1': 'eye' })[row.short];
  if (!type) throw new Error(`Unknown prp007 asset: ${row.short}`);
  shell(row, type);
  if (type === 'nicu') {
    careBed(-1, -0.64, true);
    divider(1.15, -0.72);
    workstation(1.15, -0.72);
    clinicalPanel(type);
  } else if (type === 'rehab') {
    bench(-0.784, -0.48, type);
    treadmill();
  } else if (type === 'exercise') {
    exerciseBike();
    workstation(1, -0.5, 0.7);
  } else if (type === 'angio') {
    bench(-1, -0.64, type);
    clinicalPanel(type);
  } else if (type === 'child') {
    bench(-0.72, -0.48, type);
    divider(0.828, -0.54);
    workstation(0.828, -0.54, 0.9, 'activity');
  } else {
    careBed(0, 0.2);
    laser();
  }
  return { ...await materialSet(), bake: { strength: 0.42, far: 0.25 } };
}
