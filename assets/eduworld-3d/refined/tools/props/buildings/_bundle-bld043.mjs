// Four open transport workshops. Dimensions and equipment locations follow the
// original dioramas, including their partial flat roof and raised rooflight.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, concreteTexture, woodTexture, brickTexture } from '../../style.mjs';

const NAMES = [
  ['전기차 화재격리 보관장', '전기차 안전 · 격리 보관'],
  ['압축천연가스 버스충전소', 'CNG BUS · 안전 충전'],
  ['자동차 구조변경 검사동', '자동차 검사 · 안전 확인'],
  ['이륜차 전문 검사동', '이륜차 검사 · 배출가스 측정'],
];
const linear = (n) => n / 255 <= 0.04045 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4;
const rgba = (c) => [...c.map(linear), 1];
const css = (c) => `rgb(${c.join(',')})`;
const opts = { seg: 1, res: 20 };

function soft(m, x, y, z, w, h, d, r = 0.025) {
  return roundedBox(m, x, y, z, w, h, d, r, opts);
}
function cyl(m, x, y, z, r, h, axis = 'y', seg = 12) {
  return cylinder(m, x, y, z, r, h, { axis, seg, res: 20 });
}
function boundsBox(m, lo, hi, dy = 0) {
  return box(m, (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2 + dy, (lo[2] + hi[2]) / 2,
    hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
}
function rod(m, a, b, radius = 0.025, seg = 8) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const length = Math.hypot(dx, dy, dz), at = a.map((v, k) => (v + b[k]) / 2);
  const p = cyl(m, ...at, radius, length, 'y', seg);
  transform(p, { rotZ: -Math.atan2(Math.hypot(dx, dz), dy) * 180 / Math.PI,
    rotY: 0, about: at });
  // transform applies Y before Z: rotate toward the z direction in a second step.
  transform(p, { rotY: -Math.atan2(dz, dx) * 180 / Math.PI, about: at });
  return p;
}
function cell(m, x, y, z, w, h, index, facing = '+z', cols = 4, rows = 4) {
  const p = decal(m, x, y, z, w, h, facing), u = index % cols / cols, v = Math.floor(index / cols) / rows;
  p.uvs = [u, v + 1 / rows, u + 1 / cols, v + 1 / rows, u + 1 / cols, v, u, v];
  return p;
}

async function surfaces(id) {
  const materials = [], M = {};
  function add(name, color, extra = {}) {
    M[name] = materials.push({ name, color: rgba(color), ...extra }) - 1;
  }
  add('render', P.cream);
  add('inside', P.ivory);
  add('trim', P.ivory);
  add('roof', id === 386 || id === 388 ? P.navy : P.teal);
  add('accent', [P.teal, P.sage, P.sky, P.peach][id - 385]);
  add('mint', P.mint);
  add('navy', P.navy);
  add('steel', P.steel);
  add('dark', P.charcoal);
  add('brass', P.brass);
  add('clay', P.clay);
  add('leaf', P.sage);
  add('leafDark', P.teal);
  add('warning', P.butter);
  add('red', P.clay);
  add('light', P.butter);
  add('blush', P.blush);
  // Original opaque glazing stays a flat, untextured pane in its original colour.
  M.glass = materials.push({ name: 'Original clean jade glass', color: [0.347, 0.624, 0.558, 1] }) - 1;
  const titles = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${NAMES.map(([title, sub], i) => {
    const y = i * 64, c = [P.teal, P.sage, P.sky, P.peach][i];
    return `<rect x="0" y="${y}" width="512" height="64" fill="${css(P.ivory)}"/>
      <rect x="0" y="${y}" width="14" height="64" fill="${css(c)}"/>
      <path d="M20 ${y + 61}H505" stroke="${css(c)}" stroke-width="4"/>
      <text x="263" y="${y + 33}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="29" fill="${css(P.navy)}">${title}</text>
      <text x="263" y="${y + 53}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="${css(P.charcoal)}">${sub}</text>`;
  }).join('')}</svg>`;
  const labels = ['385', '386', '387', '388', '관제실', '충전중', '검사중', '이륜차', '분리수거', '안전수칙', '전원', '출입', '01', 'CNG', '격리중', '작업중'];
  const little = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${labels.map((label, i) => {
    const x = i % 4 * 64, y = Math.floor(i / 4) * 64;
    const bg = i === 14 || i === 9 ? P.butter : i >= 12 ? P.mint : P.ivory;
    return `<rect x="${x}" y="${y}" width="64" height="64" fill="${css(bg)}"/>
      <rect x="${x + 3}" y="${y + 3}" width="58" height="58" rx="4" fill="none" stroke="${css(P.navy)}" stroke-width="2"/>
      <text x="${x + 32}" y="${y + 35}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${i < 4 ? 26 : label.length > 3 ? 12 : 17}" fill="${css(P.navy)}">${label}</text>
      <path d="M${x + 13} ${y + 47}h38M${x + 20} ${y + 53}h24" stroke="${css(P.teal)}" stroke-width="2"/>`;
  }).join('')}</svg>`;
  const textures = [
    await drawing(titles, 512, 256),
    await drawing(little, 256, 256),
    await concreteTexture(P.sand, { size: 128, joint: 1, seed: 43 }),
    await woodTexture('oak', { size: 128, seed: 43, marks: false }),
    await brickTexture(P.clay, { size: 128, rows: 8, mortar: P.cream, seed: 43 }),
  ];
  for (const [name, texture] of [['sign', 0], ['labels', 1], ['floor', 2], ['wood', 3], ['brick', 4]]) {
    M[name] = materials.push({ name, texture }) - 1;
  }
  return { materials, textures, M };
}

function shell(row, id, M) {
  const sw = id === 388 ? 6.2 : 7.2, sd = id === 388 ? 4 : 4.6;
  const cx = row.entrance.x + sw * 0.34;
  const front = row.entrance.z - 0.59, back = front - sd;
  const left = cx - sw / 2, right = cx + sw / 2;
  const roofFront = back + sd * 0.48, roofZ = back + sd * 0.24;
  box(M.floor, cx, 0.06, (back + front) / 2, sw, 0.12, sd, { uv: 1.2 });
  // Only the original three walls. There is no front wall or replacement facade.
  // Preserve the back wall while opening its three original window reveals.
  const rearSpan = (x0, x1, y0, y1) => {
    box(M.render, (x0 + x1) / 2, (y0 + y1) / 2, back + 0.09, x1 - x0, y1 - y0, 0.18);
    box(M.inside, (x0 + x1) / 2, (y0 + y1) / 2, back + 0.182, x1 - x0, y1 - y0, 0.004);
  };
  rearSpan(left, right, 0.12, 1.715);
  rearSpan(left, right, 2.315, 3.12);
  let edge = left;
  for (const dx of [-sw * 0.23, 0, sw * 0.23]) {
    rearSpan(edge, cx + dx - 0.35, 1.715, 2.315);
    edge = cx + dx + 0.35;
  }
  rearSpan(edge, right, 1.715, 2.315);
  for (const x of [left + 0.09, right - 0.09]) box(M.render, x, 1.62, back + sd / 2, 0.18, 3, sd);
  // Separate inner finish and the low masonry plinth, inset into the existing walls.
  for (const [x, sign] of [[left, -1], [right, 1]]) {
    box(M.brick, x + sign * 0.002, 0.265, back + sd / 2, 0.009, 0.28, sd - 0.04, { uv: 1.3 });
    box(M.trim, x - sign * 0.09, 1.64, front - 0.022, 0.18, 2.96, 0.044);
    box(M.accent, x - sign * 0.09, 0.38, front + 0.003, 0.18, 0.3, 0.016);
  }
  box(M.brick, cx, 0.265, back - 0.005, sw - 0.04, 0.28, 0.01, { uv: 1.3 });
  // The original flat, rear half-roof, with the same low raised rectangular rooflight.
  box(M.roof, cx, 3.195, roofZ, sw + 0.18, 0.15, sd * 0.48);
  box(M.accent, cx, 3.495, roofZ, sw * 0.45, 0.45, sd * 0.36);
  box(M.trim, cx, 3.78, roofZ, sw * 0.5, 0.12, sd * 0.408);
  for (const side of [-1, 1]) {
    box(M.glass, cx, 3.51, roofZ + side * (sd * 0.18 + 0.003), sw * 0.45 - 0.16, 0.27, 0.006);
    for (const dx of [-sw * 0.13, 0, sw * 0.13]) {
      box(M.trim, cx + dx, 3.51, roofZ + side * (sd * 0.18 + 0.009), 0.035, 0.29, 0.018);
    }
  }
  // Raised seams stop at the rooflight rather than crossing its cap.
  for (let x = left + 0.28; x < right; x += 0.63) {
    if (Math.abs(x - cx) < sw * 0.255) continue;
    box(M.steel, x, 3.274, roofZ, 0.012, 0.008, sd * 0.45);
  }
  box(M.trim, cx, 3.125, roofFront + 0.006, sw + 0.18, 0.028, 0.032);
  // A sign suspended directly from the existing roof fascia, leaving the bay open.
  soft(M.roof, cx, 2.985, roofFront + 0.029, sw * 0.64, 0.43, 0.058, 0.018);
  cell(M.sign, cx, 2.985, roofFront + 0.061, sw * 0.624, 0.395, id - 385, '+z', 1, 4);
  for (const dx of [-sw * 0.25, sw * 0.25]) box(M.steel, cx + dx, 3.11, roofFront - 0.005, 0.035, 0.15, 0.07);
  // Rear windows keep the original frame, sill and clean jade glazing dimensions.
  for (const dx of [-sw * 0.23, 0, sw * 0.23]) rearWindow(M, cx + dx, back);
  soft(M.roof, cx, 2.765, back - 0.028, sw * 0.64, 0.38, 0.05, 0.015);
  cell(M.sign, cx, 2.765, back - 0.057, sw * 0.624, 0.354, id - 385, '-z', 1, 4);
  // Gutter and connected downpipe, all within the original overall envelope.
  box(M.roof, cx, 3.105, back - 0.045, sw + 0.1, 0.055, 0.07);
  const pipeX = right - 0.15, pipeZ = back - 0.082;
  cyl(M.roof, pipeX, 1.635, pipeZ, 0.032, 2.89, 'y', 8);
  for (const y of [0.46, 1.48, 2.75]) box(M.steel, pipeX, y, back - 0.041, 0.1, 0.04, 0.09);
  rod(M.roof, [pipeX, 0.2, pipeZ], [pipeX - 0.15, 0.14, pipeZ - 0.01], 0.033);
  // Small roof vent and strip lights under the existing roof.
  cyl(M.steel, right - 0.42, 3.4, roofZ + 0.45, 0.095, 0.25);
  cyl(M.roof, right - 0.42, 3.55, roofZ + 0.45, 0.15, 0.05);
  for (const dx of [-sw * 0.27, sw * 0.27]) {
    box(M.navy, cx + dx, 3.083, roofFront - 0.37, 0.95, 0.055, 0.2);
    box(M.light, cx + dx, 3.048, roofFront - 0.37, 0.85, 0.016, 0.15);
  }
  // Painted access lane and inset drain use geometry just above the slab.
  for (const x of [cx - 0.67, cx + 0.67]) box(M.warning, x, 0.122, front - 0.8, 0.025, 0.004, 1.5);
  box(M.dark, cx, 0.123, front - 0.18, 1.23, 0.006, 0.11);
  for (let i = 0; i < 13; i++) box(M.steel, cx - 0.57 + i * 0.095, 0.128, front - 0.18, 0.035, 0.004, 0.1);
  return { cx, sw, sd, front, back, left, right, roofFront };
}

function rearWindow(M, x, back) {
  // The opening is expressed as a frame ring, never a solid panel beneath glass.
  const z = back - 0.1075, outerW = 0.83, bottom = 1.65, top = 2.38;
  box(M.trim, x, bottom + 0.0325, z, outerW, 0.065, 0.075);
  box(M.trim, x, top - 0.0325, z, outerW, 0.065, 0.075);
  for (const side of [-1, 1]) box(M.trim, x + side * 0.3825, 2.015, z, 0.065, 0.6, 0.075);
  box(M.glass, x, 2.015, back - 0.117, 0.7, 0.6, 0.036);
  box(M.trim, x, 2.015, back - 0.143, 0.035, 0.6, 0.024);
  box(M.trim, x, 1.9675, back - 0.143, 0.7, 0.035, 0.024);
  box(M.trim, x, 1.645, back - 0.13, 0.92, 0.07, 0.19);
  // Curtains and books genuinely sit behind the original opaque glass. They are
  // also visible from the open bay; nothing is drawn on the clean outer pane.
  for (const dx of [-0.305, 0.305]) box(M.inside, x + dx, 2.02, back + 0.015, 0.07, 0.53, 0.055);
  box(M.trim, x, 1.69, back + 0.08, 0.92, 0.05, 0.27);
  for (let i = 0; i < 3; i++) box([M.accent, M.blush, M.navy][i], x - 0.19 + i * 0.06,
    1.805 + i % 2 * 0.025, back + 0.08, 0.05, 0.18 + i % 2 * 0.05, 0.13);
}

function entrance(row, id, M, S) {
  const x = row.entrance.x;
  // In 386–388 the catalog navigation anchor is 75 mm outside the bounding box.
  // Its doorway faces +z at the footprint edge, on the anchor's exact x axis.
  const face = Math.min(row.entrance.z, row.d / 2 - 0.002);
  const baseZ = face - 0.11;
  box(M.floor, x, 0.0225, Math.min(face - 0.2, row.d / 2 - 0.275), 1.5, 0.045, 0.55, { uv: 1.2 });
  box(M.trim, x, 0.087, Math.min(baseZ, row.d / 2 - 0.155), 1.16, 0.085, 0.31);
  // Keep the original 1.62 m door portal and slim awning, with a real frame ring.
  for (const side of [-1, 1]) box(M.trim, x + side * 0.465, 0.845, face - 0.08, 0.08, 1.55, 0.08);
  box(M.trim, x, 1.58, face - 0.08, 1.01, 0.08, 0.08);
  box(M.navy, x, 0.82, face - 0.07, 0.85, 1.5, 0.05);
  box(M.glass, x, 1.03, face - 0.039, 0.69, 0.94, 0.012);
  box(M.accent, x, 0.32, face - 0.036, 0.69, 0.29, 0.018);
  for (const dx of [-0.255, 0, 0.255]) box(M.brass, x + dx, 0.8, face - 0.027, 0.018, 1.3, 0.012);
  rod(M.brass, [x + 0.245, 0.64, face - 0.016], [x + 0.245, 0.93, face - 0.016], 0.014);
  for (const y of [0.66, 0.91]) rod(M.brass, [x + 0.245, y, face - 0.035], [x + 0.245, y, face - 0.016], 0.008);
  cell(M.labels, x - 0.12, 1.13, face - 0.025, 0.27, 0.21, 11);
  const awningFront = Math.min(face + 0.05, row.d / 2 - 0.002);
  box(M.roof, x, 1.75, awningFront - 0.25, 1.35, 0.1, 0.5);
  box(M.accent, x, 1.695, awningFront - 0.013, 1.35, 0.035, 0.026);
  for (let i = 0; i < 7; i++) {
    box(i % 2 ? M.trim : M.accent, x - 0.57 + i * 0.19, 1.803, awningFront - 0.25, 0.09, 0.006, 0.48);
  }
  // Awning brackets fasten to the original door posts rather than floating.
  for (const side of [-1, 1]) {
    box(M.roof, x + side * 0.465, 1.64, face - 0.08, 0.055, 0.12, 0.055);
    rod(M.roof, [x + side * 0.465, 1.46, face - 0.065], [x + side * 0.465, 1.7, awningFront - 0.025], 0.018);
  }
  box(M.roof, x - 0.465, 1.27, face - 0.045, 0.1, 0.17, 0.06);
  box(M.light, x - 0.465, 1.27, face - 0.009, 0.075, 0.12, 0.012);
  cell(M.labels, x + 0.465, 1.27, face - 0.035, 0.135, 0.14, id - 385);
  // Side-by-side planters and recycling box sit clear of the doorway.
  plant(M, x - 0.79, Math.min(face - 0.17, row.d / 2 - 0.19), 0, 0.84);
  bin(M, x + 0.86, Math.min(face - 0.18, row.d / 2 - 0.2));
  return face;
}

function plant(M, x, z, bottom = 0.12, scale = 1) {
  const y = (v) => bottom + v * scale;
  cyl(M.clay, x, y(0.13), z, 0.145 * scale, 0.26 * scale, 'y', 10);
  cyl(M.trim, x, y(0.245), z, 0.16 * scale, 0.045 * scale, 'y', 10);
  cyl(M.dark, x, y(0.27), z, 0.124 * scale, 0.006 * scale, 'y', 10);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.39996, end = [x + Math.cos(a) * 0.13 * scale, y(0.43 + i % 2 * 0.1), z + Math.sin(a) * 0.13 * scale];
    rod(M.leafDark, [x, y(0.25), z], end, 0.011 * scale, 6);
    const p = soft(i % 2 ? M.leaf : M.leafDark, ...end, 0.21 * scale, 0.055 * scale, 0.095 * scale, 0.023 * scale);
    transform(p, { rotY: -a * 180 / Math.PI, rotZ: i % 2 ? 22 : -24, about: end });
  }
}
function bin(M, x, z) {
  soft(M.accent, x, 0.24, z, 0.32, 0.48, 0.3, 0.025);
  box(M.roof, x, 0.492, z, 0.34, 0.045, 0.33);
  box(M.dark, x, 0.445, z + 0.153, 0.2, 0.07, 0.009);
  cell(M.labels, x, 0.27, z + 0.156, 0.24, 0.2, 8);
}
function bench(M, x, z, width = 1.25, bottom = 0.12) {
  for (const dx of [-width * 0.36, width * 0.36]) {
    box(M.roof, x + dx, bottom + 0.2, z, 0.06, 0.4, 0.36);
    box(M.roof, x + dx, bottom + 0.66, z - 0.18, 0.045, 0.6, 0.045);
  }
  for (const dz of [-0.13, 0, 0.13]) box(M.wood, x, bottom + 0.43, z + dz, width, 0.055, 0.115, { uv: 0.8 });
  for (const y of [0.65, 0.82]) box(M.wood, x, bottom + y, z - 0.185, width, 0.13, 0.04, { uv: 0.8 });
}

function utilities(row, id, M, S) {
  const { cx, left, right, back, front } = S;
  const acZ = back + 0.71, acX = right + 0.135;
  soft(M.trim, acX, 1.62, acZ, 0.27, 0.55, 0.76, 0.025);
  // Fan grille is on the outer side; four louvres do not intersect its plane.
  cyl(M.dark, acX + 0.14, 1.62, acZ + 0.15, 0.195, 0.012, 'x', 12);
  cyl(M.steel, acX + 0.153, 1.62, acZ + 0.15, 0.067, 0.014, 'x', 10);
  for (let j = -2; j <= 2; j++) box(M.trim, acX + 0.164, 1.62 + j * 0.061, acZ + 0.15, 0.014, 0.016, 0.34);
  for (const dz of [-0.25, 0.25]) {
    box(M.roof, right + 0.135, 1.315, acZ + dz, 0.32, 0.04, 0.04);
    box(M.roof, right + 0.018, 1.4, acZ + dz, 0.036, 0.2, 0.04);
  }
  rod(M.steel, [right + 0.035, 1.9, acZ - 0.29], [right + 0.035, 2.43, acZ - 0.29], 0.021);
  rod(M.steel, [right + 0.035, 2.43, acZ - 0.29], [right - 0.02, 2.43, acZ - 0.29], 0.021);
  box(M.roof, cx + 1.05, 1.42, back + 0.25, 0.56, 0.76, 0.14);
  cell(M.labels, cx + 1.05, 1.42, back + 0.325, 0.39, 0.39, 9);
  rod(M.steel, [cx + 1.05, 1.82, back + 0.25], [cx + 1.05, 2.9, back + 0.25], 0.018);
  // Small sill pots fit within the original back-window projection.
  for (const dx of [-S.sw * 0.23, S.sw * 0.23]) {
    const px = cx + dx + 0.19;
    cyl(M.clay, px, 1.745, back - 0.143, 0.055, 0.13, 'y', 8);
    box(M.leaf, px, 1.84, back - 0.143, 0.12, 0.09, 0.07);
  }
  bench(M, cx + 0.42, back + 0.56, 1.15);
  box(M.trim, cx - 0.08, 0.6125, back + 0.56, 0.22, 0.07, 0.28);
  box(M.blush, cx - 0.07, 0.6585, back + 0.56, 0.24, 0.022, 0.29);
  // Interior safety cupboard and a separate extinguisher on its own wall bracket.
  box(M.accent, left + 0.31, 0.63, back + 0.44, 0.25, 1.02, 0.55);
  for (const y of [0.47, 0.72, 0.97]) box(M.trim, left + 0.31, y, back + 0.724, 0.22, 0.025, 0.025);
  const fx = right - 0.3, fz = front - 0.67;
  cyl(M.red, fx, 0.49, fz, 0.085, 0.49, 'y', 10);
  box(M.roof, fx, 0.765, fz, 0.14, 0.07, 0.07);
  box(M.trim, fx, 0.52, fz + 0.081, 0.1, 0.14, 0.009);
  box(M.steel, right - 0.16, 0.38, fz, 0.22, 0.035, 0.2);
  rod(M.dark, [fx + 0.07, 0.76, fz], [fx + 0.12, 0.43, fz], 0.018);
}

function monitor(M, x, bottom, z, width = 0.9, height = 0.62) {
  box(M.roof, x, bottom + height / 2, z, width, height, 0.1);
  box(M.mint, x, bottom + height / 2, z + 0.057, width - 0.13, height - 0.12, 0.012);
  // Flat data marks are behind a clean front pane, with clear offsets.
  for (let i = 0; i < 4; i++) box(M.trim, x - width * 0.24 + i * width * 0.16,
    bottom + 0.19 + i % 2 * 0.06, z + 0.066, width * 0.09, 0.07 + i * 0.04, 0.004);
  box(M.roof, x, bottom - 0.05, z, 0.065, 0.1, 0.08);
  box(M.roof, x, bottom - 0.105, z + 0.03, 0.32, 0.035, 0.25);
}
function gauge(M, x, y, z, radius = 0.12) {
  cyl(M.roof, x, y, z, radius, 0.045, 'z', 12);
  cyl(M.trim, x, y, z + 0.028, radius * 0.82, 0.012, 'z', 12);
  rod(M.red, [x, y, z + 0.037], [x + radius * 0.47, y + radius * 0.34, z + 0.037], 0.009, 6);
}

function tank(M, x, z, radius, top, baseRadius, bandYs) {
  cyl(M.floor, x, 0.093, z, baseRadius, 0.186, 'y', 16);
  cyl(M.trim, x, (0.186 + top) / 2, z, radius, top - 0.186, 'y', 16);
  // Original dark bands are separate rings, not oversized solid cylinders.
  for (const y of bandYs) cylinder(M.roof, x, y, z, radius + 0.028, 0.062,
    { inner: radius + 0.01, seg: 16, res: 20, caps: false });
  cyl(M.roof, x, top + 0.05425, z, radius * 0.92, 0.1085, 'y', 16);
  // Height markings, inspection plate, short outlet and valve.
  for (let j = 0; j < 4; j++) box(M.steel, x + radius * 0.38, 0.5 + j * 0.26,
    z + radius * 0.925, 0.1, 0.018, 0.016);
  cell(M.labels, x, Math.min(top - 0.33, 1.32), z + radius + 0.004, 0.34, 0.29, 13);
  rod(M.steel, [x + radius * 0.55, 0.4, z + radius * 0.5], [x + radius * 0.55, 0.4, z + radius + 0.14], 0.035);
  cyl(M.red, x + radius * 0.55, 0.47, z + radius + 0.1, 0.065, 0.025, 'y', 8);
}

function isolation(M) {
  // Left immersion/isolation basin: original four thick walls and teal water bed.
  boundsBox(M.floor, [-4.1478, 0, -1.61795], [-1.2338, 0.217, 0.67605]);
  boundsBox(M.mint, [-4.0083, 0.217, -1.47845], [-1.3733, 0.279, 0.53655]);
  const walls = [
    [[-4.1013, 0.217, -1.47845], [-3.9153, 0.7595, 0.53655]],
    [[-1.4663, 0.217, -1.47845], [-1.2803, 0.7595, 0.53655]],
    [[-4.0083, 0.217, -1.57145], [-1.3733, 0.7595, -1.38545]],
    [[-4.0083, 0.217, 0.44355], [-1.3733, 0.7595, 0.62955]],
  ];
  for (const [lo, hi] of walls) boundsBox(M.trim, lo, hi);
  for (const z of [-1.47845, 0.53655]) box(M.accent, -2.6908, 0.766, z, 2.79, 0.026, 0.2);
  // Existing crossbar, now attached to visible end brackets.
  boundsBox(M.roof, [-4.0858, 0.8525, -0.6027], [-1.2958, 0.9765, -0.3392]);
  for (const x of [-4.0083, -1.3733]) box(M.steel, x, 0.805, -0.471, 0.065, 0.105, 0.17);
  cell(M.labels, -2.6908, 0.52, 0.635, 0.7, 0.25, 14);
  // Right screened workbench and original monitor position.
  boundsBox(M.roof, [1.28025, 0, -1.04445], [3.60525, 0.124, 0.81555]);
  boundsBox(M.accent, [1.21825, 0.124, -1.04445], [1.34225, 1.984, 0.81555]);
  boundsBox(M.render, [1.28025, 0.124, -1.10645], [3.60525, 1.984, -0.98245]);
  boundsBox(M.wood, [1.74525, 1.116, -0.64145], [3.14025, 1.2555, 0.41255]);
  for (const x of [1.88475, 3.00075]) box(M.roof, x, 0.62, -0.11445, 0.1085, 0.992, 0.837);
  monitor(M, 2.44275, 1.378, -0.39345, 1.1625, 0.5905);
  box(M.dark, 2.44275, 1.27, 0.1, 0.64, 0.025, 0.22);
  box(M.accent, 3.35, 0.45, 0.2, 0.3, 0.65, 0.38);
  // Original raised front isolation mat, emergency shower and cylindrical vessel.
  boundsBox(M.roof, [-1.1749, 0, 1.38595], [1.1501, 0.3875, 3.09095]);
  boundsBox(M.mint, [-1.0974, 0.3875, 1.46345], [1.0726, 0.5115, 3.01345]);
  for (let i = 0; i < 6; i++) box(M.warning, -0.95 + i * 0.37, 0.516, 2.91, 0.16, 0.009, 0.06);
  const showerZ = 2.23845;
  rod(M.trim, [0.2, 0.5115, showerZ], [0.2, 2.79, showerZ], 0.055, 12);
  rod(M.trim, [0.2, 2.79, showerZ], [-0.79, 2.79, showerZ], 0.055, 12);
  cyl(M.roof, -0.79, 2.737, showerZ, 0.15, 0.06, 'y', 12);
  rod(M.brass, [-0.2, 2.71, showerZ], [-0.2, 2.08, showerZ], 0.015);
  box(M.warning, -0.2, 2.055, showerZ, 0.16, 0.06, 0.035);
  tank(M, 1.3826, showerZ, 0.3875, 1.736, 0.5115, [0.6975]);
  // The large front table and its separate rails remain in their original places.
  // Four slab pieces leave a real service cutout around the separate vessel.
  boundsBox(M.trim, [0.7378, 0.465, 1.30845], [0.94, 0.806, 3.16245]);
  boundsBox(M.trim, [1.83, 0.465, 1.30845], [4.1478, 0.806, 3.16245]);
  boundsBox(M.trim, [0.94, 0.465, 1.30845], [1.83, 0.806, 1.79]);
  boundsBox(M.trim, [0.94, 0.465, 2.69], [1.83, 0.806, 3.16245]);
  box(M.trim, 2.4428, 0.79, 3.16545, 3.41, 0.032, 0.006);
  box(M.trim, 2.4428, 0.481, 3.16545, 3.41, 0.032, 0.006);
  for (const [lo, hi] of [[1.54095, 1.7], [2.78, 2.93595]]) {
    box(M.roof, 1.0478, 0.2325, (lo + hi) / 2, 0.2325, 0.465, hi - lo);
  }
  box(M.roof, 3.8378, 0.2325, showerZ, 0.2325, 0.465, 1.395);
  for (const z of [1.38595, 3.09095]) {
    cyl(M.roof, 2.4428, 1.705, z, 0.05425, 2.79, 'x', 12);
    for (const x of [1.11, 3.77]) rod(M.steel, [x, 0.806, z], [x, 1.65, z], 0.026);
  }
  // Keep the vessel and its gauge readable above the service cutout.
  gauge(M, 1.3826, 1.21, showerZ + 0.395, 0.11);
  cell(M.labels, 3.22, 0.635, 3.16645, 0.52, 0.22, 15);
}

function gasStation(M) {
  tank(M, -2.7373, 0.0275, 1.023, 2.511, 1.147, [0.6975, 1.705]);
  tank(M, -1.4198, 0.4925, 0.465, 1.736, 0.589, [0.6975]);
  // Original compressor body, three top risers and four broad horizontal louvres.
  boundsBox(M.roof, [1.4663, 0, -0.236], [3.3263, 1.86, 1.004]);
  for (const x of [1.7763, 2.3963, 3.0163]) {
    cyl(M.trim, x, 2.17, 0.384, 0.155, 0.62, 'y', 10);
    cyl(M.steel, x, 1.93, 0.384, 0.17, 0.035, 'y', 10);
  }
  for (const y of [0.4185, 0.806, 1.1935, 1.5035]) box(M.trim, 2.3963, y, 1.035, 1.705, 0.062, 0.124);
  // The original external delivery pipe is retained, now with joints and a nozzle.
  rod(M.roof, [3.7953, 0.239, 1.12], [3.5, 1.13, 0.39], 0.078, 12);
  cyl(M.roof, 3.7953, 0.239, 1.12, 0.089, 0.178, 'x', 12);
  rod(M.steel, [3.3263, 1.08, 0.384], [3.5, 1.13, 0.39], 0.055, 10);
  box(M.steel, 3.7953, 0.078, 1.12, 0.13, 0.156, 0.13);
  gauge(M, 2.92, 1.69, 1.023, 0.1);
  soft(M.trim, 1.82, 1.67, 1.033, 0.44, 0.26, 0.045, 0.012);
  cell(M.labels, 1.82, 1.67, 1.06, 0.4, 0.22, 5);
  // A visible connection between the two original vessels, routed below the lid.
  rod(M.steel, [-1.85, 1.17, 0.54], [-1.6, 1.17, 0.54], 0.038);
  rod(M.steel, [-1.6, 1.17, 0.54], [-1.6, 1.48, 0.54], 0.038);
  gauge(M, -2.7373, 1.32, 1.061, 0.16);
  box(M.warning, 2.3963, 0.035, 1.36, 1.92, 0.07, 0.12);
  for (let i = 0; i < 5; i++) box(M.dark, 1.63 + i * 0.38, 0.075, 1.36, 0.14, 0.01, 0.11);
  // Meter pedestal touches the floor and has a short hose to the compressor.
  soft(M.accent, 0.4, 0.67, 0.37, 0.43, 1.1, 0.4, 0.025);
  box(M.navy, 0.4, 0.91, 0.58, 0.31, 0.23, 0.02);
  cell(M.labels, 0.4, 0.5, 0.58, 0.27, 0.27, 13);
  rod(M.dark, [0.61, 0.9, 0.39], [0.84, 0.42, 0.58], 0.027);
  rod(M.dark, [0.84, 0.42, 0.58], [1.1, 0.4, 0.58], 0.027);
  rod(M.dark, [1.1, 0.4, 0.58], [1.4663, 0.88, 0.58], 0.027);
}

function workbench(M, x, z) {
  // Workbench dimensions, monitor upright and the three original sample cylinders.
  box(M.wood, x, 1.18575, z, 2.325, 0.1395, 1.054, { uv: 1.2 });
  for (const dx of [-0.98425, 0.87575]) box(M.roof, x + dx, 0.618, z, 0.1085, 0.996, 0.837);
  box(M.roof, x, 0.38, z - 0.36, 1.86, 0.045, 0.045);
  // The monitor and the original containers stay individually readable.
  monitor(M, x, 1.378, z - 0.36, 1.085, 0.823);
  for (const dx of [-0.6975, 0, 0.6975]) {
    cyl(M.accent, x + dx, 1.457, z, 0.1395, 0.372, 'y', 10);
    cyl(M.trim, x + dx, 1.652, z, 0.145, 0.018, 'y', 10);
    box(M.trim, x + dx, 1.44, z + 0.135, 0.15, 0.09, 0.01);
  }
  box(M.navy, x, 1.27, z + 0.32, 0.55, 0.025, 0.19);
  soft(M.accent, x + 0.48, 0.67, z + 0.46, 0.46, 0.09, 0.4, 0.025);
  cyl(M.steel, x + 0.48, 0.42, z + 0.46, 0.035, 0.4, 'y', 8);
  for (const dx of [-0.18, 0.18]) rod(M.roof, [x + 0.48, 0.22, z + 0.46], [x + 0.48 + dx, 0.135, z + 0.46], 0.023);
}

function vehicleInspection(M) {
  workbench(M, -2.83805, 0.0275);
  // Original wide, low inspection bed and the two high parallel guide rails.
  boundsBox(M.trim, [0.59055, 0.465, -0.546], [4.00055, 0.806, 1.314]);
  for (const x of [0.90055, 3.69055]) box(M.roof, x, 0.2925, 0.384, 0.2325, 0.345, 1.395);
  for (const z of [-0.4685, 1.2365]) {
    cyl(M.roof, 2.29555, 1.705, z, 0.05425, 2.79, 'x', 12);
    for (const x of [0.96, 3.63]) rod(M.steel, [x, 0.806, z], [x, 1.65, z], 0.026);
  }
  // Two flush test tracks, an inspection plate, tool chest, and floor wheel stops.
  for (const z of [-0.16, 0.93]) {
    box(M.steel, 2.29555, 0.813, z, 2.95, 0.014, 0.25);
    for (const x of [1.18, 3.42]) box(M.warning, x, 0.85, z, 0.12, 0.06, 0.25);
  }
  cell(M.labels, 2.29555, 0.635, 1.32, 0.78, 0.25, 6);
  soft(M.accent, 0.1, 0.52, -0.05, 0.63, 0.79, 0.47, 0.025);
  for (const y of [0.28, 0.46, 0.64, 0.82]) {
    box(M.trim, 0.1, y, 0.191, 0.55, 0.025, 0.016);
    box(M.brass, 0.1, y - 0.05, 0.21, 0.21, 0.018, 0.024);
  }
  box(M.wood, 0.1, 0.94, -0.05, 0.69, 0.045, 0.51);
}

function motorbikeInspection(M) {
  workbench(M, -2.2878, 0.005);
  // Original twin roof stacks, same 0.36 diameter and exact 4.63 m top.
  for (const x of [-1.8414, 1.3826]) {
    cyl(M.trim, x, 3.955, -1.265, 0.18, 1.35, 'y', 16);
    cyl(M.roof, x, 3.31, -1.265, 0.21, 0.06, 'y', 12);
    cyl(M.steel, x, 4.555, -1.265, 0.185, 0.035, 'y', 12);
    cyl(M.dark, x, 4.631 - 0.005, -1.265, 0.125, 0.008, 'y', 12);
  }
  // The original box-like test chamber, ochre face and side duct are preserved.
  boundsBox(M.render, [0.8153, 0, -0.615], [3.4503, 2.17, 1.245]);
  box(M.accent, 2.1328, 1.0385, 1.276, 1.86, 1.395, 0.062);
  for (const x of [1.2028, 3.0628]) box(M.trim, x, 1.0385, 1.316, 0.055, 1.45, 0.035);
  box(M.trim, 2.1328, 1.766, 1.316, 1.92, 0.055, 0.035);
  cell(M.labels, 2.1328, 1.61, 1.331, 0.74, 0.23, 7);
  for (let i = 0; i < 6; i++) box(M.roof, 2.1328, 1.07 + i * 0.06, 1.311, 1.41, 0.012, 0.008);
  cyl(M.trim, 2.9078, 2.79, -0.15, 0.2015, 1.24, 'y', 16);
  cyl(M.roof, 2.9078, 3.3925, -0.15, 0.215, 0.035, 'y', 12);
  // Original narrow front roller table, seven separate slats and square legs.
  for (const x of [1.57475, 2.6908]) box(M.roof, x, 0.50375, 1.865, 0.1395, 1.0075, 0.992);
  box(M.roof, 2.1328, 1.1005, 1.865, 1.395, 0.186, 0.961);
  for (let i = 0; i < 7; i++) box(M.trim, 1.533 + i * 0.19995, 1.23225, 1.865, 0.155, 0.0465, 0.93);
  for (const x of [1.57475, 2.6908]) {
    cyl(M.steel, x, 1.14, 2.355, 0.045, 0.018, 'z', 10);
    box(M.warning, x, 0.25, 2.365, 0.13, 0.28, 0.01);
  }
  // Raised control buttons on the existing chamber side, with a connected cable.
  box(M.roof, 3.15, 1.58, 1.3, 0.22, 0.35, 0.085);
  for (const [y, m] of [[1.65, M.red], [1.52, M.mint]]) cyl(m, 3.15, y, 1.352, 0.045, 0.028, 'z', 10);
  rod(M.steel, [3.15, 1.38, 1.3], [3.15, 0.14, 1.3], 0.019);
}

export async function makeBuilding(row, id) {
  const { materials, textures, M } = await surfaces(id);
  const S = shell(row, id, M);
  entrance(row, id, M, S);
  utilities(row, id, M, S);
  if (id === 385) isolation(M);
  if (id === 386) gasStation(M);
  if (id === 387) vehicleInspection(M);
  if (id === 388) motorbikeInspection(M);
  return { materials, textures, bake: { strength: 0.15 } };
}
