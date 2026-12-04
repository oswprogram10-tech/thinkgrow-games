// C11 bookstores: retain the catalog roofs, canopies, posts and rooftop room.
// All three models use the same wood, slate and two Korean sign atlases.
import { allParts, box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, woodTexture, roofTexture, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const scale = (a, t) => a.map(v => v * t);
const linear = c => [...c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const slate = mix(mix(P.charcoal, P.teal, 0.3), P.navy, 0.2);
const forest = scale(mix(P.teal, P.charcoal, 0.22), 0.81);
const blue = scale(mix(P.navy, P.teal, 0.18), 0.79);
const rust = P.clay.map((v, i) => v * [0.90, 0.75, 0.70][i]);
const leaf = scale(P.sage, 0.7);
const glass = mix(P.mint, P.teal, 0.3);
const FONT = 'WenQuanYi Zen Hei';

function text(x, y, size, str, color, anchor = 'middle') {
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${str}</text>`;
}

async function sharedTextures() {
  const main = [
    ['일반 서점', '도서 · 문구 · 어린이책', forest],
    ['독립서점', '골목에서 만나는 한 권', blue],
    ['독립서점', '책방 · 2F 북클럽', scale(mix(P.clay, P.blush, 0.28), 0.62)],
  ];
  const signs = main.map(([name, sub, color], i) => `<g transform="translate(0 ${i * 128})">
    <rect width="512" height="128" rx="5" fill="${hex(color)}"/>
    <rect x="7" y="7" width="498" height="114" rx="3" fill="none" stroke="${hex(P.brass)}" stroke-width="2"/>
    <path d="M27 33 Q53 23 77 36 Q101 23 127 33 V91 Q101 81 77 94 Q53 81 27 91Z" fill="${hex(P.cream)}"/>
    <path d="M77 36 V94 M37 47 Q52 42 66 48 M88 48 Q102 42 117 47 M37 59 Q52 54 66 60 M88 60 Q102 54 117 59" fill="none" stroke="${hex(color)}" stroke-width="2.5"/>
    ${text(314, 68, 61, name, hex(P.ivory))}${text(314, 101, 21, sub, hex(P.butter))}</g>`).join('');
  const tile = (i, bg, content) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 64})"><rect width="128" height="64" fill="${bg}"/><rect x="3" y="3" width="122" height="58" rx="3" fill="none" stroke="${hex(P.brass)}" stroke-width="2"/>${content}</g>`;
  const small = [
    tile(0, hex(forest), text(64, 31, 25, '영업중', hex(P.ivory)) + text(64, 51, 11, '10:00 ~ 20:00', hex(P.butter))),
    tile(1, hex(blue), text(64, 30, 22, '책 반납함', hex(P.ivory)) + text(64, 50, 11, '다 읽은 책은 여기에', hex(P.butter))),
    tile(2, hex(P.cream), text(64, 27, 22, '이달의 책', hex(forest)) + text(64, 49, 13, '한 권의 작은 여행', hex(blue))),
    tile(3, hex(P.peach), text(64, 28, 22, '독서 모임', hex(blue)) + text(64, 50, 13, '토요일 오후 두 시', hex(forest))),
    tile(4, hex(blue), text(64, 44, 36, '11-1', hex(P.ivory))),
    tile(5, hex(forest), text(64, 44, 36, '11-2', hex(P.ivory))),
    tile(6, hex(P.butter), text(64, 28, 21, '책과 함께', hex(blue)) + text(64, 50, 12, '오늘도 좋은 하루', hex(forest))),
    tile(7, hex(blue), text(64, 29, 20, '골목 북클럽', hex(P.ivory)) + text(64, 50, 13, '2F · 함께 읽어요', hex(P.butter))),
  ].join('');
  return [
    await woodTexture('oak', { size: 128, marks: false }),
    await roofTexture(scale(slate, 1.08), { size: 128, rows: 9 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="384">${signs}</svg>`, 512, 384),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${small}</svg>`, 256, 256),
  ];
}

function atlas(part, columns, rows, index) {
  const col = index % columns, row = Math.floor(index / columns);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (col + 0.01 + part.uvs[i] * 0.98) / columns;
    part.uvs[i + 1] = (row + 0.01 + part.uvs[i + 1] * 0.98) / rows;
  }
  return part;
}

// A local wall coordinate system: u runs across the face and n points outwards.
function face(facing, x, z) {
  const normal = { '+z': [0, 1], '-z': [0, -1], '+x': [1, 0], '-x': [-1, 0] }[facing];
  const [nx, nz] = normal, ux = nz, uz = -nx;
  return {
    box: (m, u, y, n, w, h, d, opts) => box(m, x + ux * u + nx * n, y, z + uz * u + nz * n, nz ? w : d, h, nz ? d : w, opts),
    label: (m, u, y, n, w, h, tile) => {
      const p = decal(m, x + ux * u + nx * n, y, z + uz * u + nz * n, w, h, facing);
      return tile === undefined ? p : atlas(p, 2, 4, tile);
    },
  };
}

// Solid wall rectangles surround the openings; no nested wall behind the glazing.
function wall(F, mat, width, height, openings) {
  const low = 0.18, top = height;
  const levels = [...new Set([low, top, ...openings.flatMap(o => [Math.max(low, o.y - o.h / 2), Math.min(top, o.y + o.h / 2)])])].sort((a, b) => a - b);
  for (let i = 1; i < levels.length; i++) {
    const a = levels[i - 1], b = levels[i], y = (a + b) / 2;
    const holes = openings.filter(o => y > o.y - o.h / 2 && y < o.y + o.h / 2).map(o => [o.u - o.w / 2, o.u + o.w / 2]).sort((a, b) => a[0] - b[0]);
    let cursor = -width / 2;
    for (const [l, r] of [...holes, [width / 2, width / 2]]) {
      if (l > cursor + 0.001) F.box(mat, (cursor + l) / 2, y, -0.08, l - cursor, b - a, 0.16);
      cursor = Math.max(cursor, r);
    }
  }
}

function hipRoof(mat, cx, y, cz, w, d, rise) {
  const a = [cx - w / 2, y, cz - d / 2], b = [cx + w / 2, y, cz - d / 2];
  const c = [cx + w / 2, y, cz + d / 2], e = [cx - w / 2, y, cz + d / 2];
  const l = [cx - w / 4, y + rise, cz], r = [cx + w / 4, y + rise, cz];
  const positions = [], normals = [], uvs = [], indices = [];
  for (let tri of [[a, b, r], [a, r, l], [e, l, r], [e, r, c], [a, l, e], [b, c, r]]) {
    let u = tri[1].map((v, i) => v - tri[0][i]), v = tri[2].map((v, i) => v - tri[0][i]);
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[1] < 0) { tri = [tri[0], tri[2], tri[1]]; n = n.map(v => -v); }
    const len = Math.hypot(...n);
    for (const p of tri) { indices.push(positions.length / 3); positions.push(...p); normals.push(...n.map(v => v / len)); uvs.push(p[0] / 2.5, p[2] / 2.5); }
  }
  allParts().push({ material: mat, positions, normals, uvs, indices, box: { min: [cx - w / 2, y, cz - d / 2], max: [cx + w / 2, y + rise, cz + d / 2] } });
}

function window(F, M, u, y, w, h, seed, upper = false) {
  const t = 0.065, insideW = w - t * 2, insideH = h - t * 2, bottom = y - h / 2 + t;
  for (const s of [-1, 1]) {
    F.box(M.trim, u + s * (w - t) / 2, y, 0.045, t, h, 0.12);
    F.box(M.trim, u, y + s * (h - t) / 2, 0.045, w - t * 2, t, 0.12);
  }
  F.box(M.glass, u, y, -0.04, insideW, insideH, 0.018);
  F.box(M.wood, u, bottom + 0.022, 0.027, insideW, 0.045, 0.12, { uv: 0.8 });
  const count = upper ? 4 : 7, bw = Math.min(0.10, (insideW - 0.14) / (count + 1));
  for (let i = 0; i < count; i++) {
    const bh = (upper ? 0.13 : 0.20) + (i + seed) % 3 * 0.025;
    const bu = u - insideW / 2 + 0.065 + i * (bw + 0.022);
    F.box(M.books[(i + seed) % M.books.length], bu, bottom + 0.045 + bh / 2, 0.028, bw, bh, 0.06);
    F.box(M.paper, bu, bottom + bh - 0.008, 0.061, bw * 0.75, 0.014, 0.004);
  }
  F.label(M.pane, u, y, 0.105, insideW, insideH);
  F.box(M.trim, u, y, 0.122, 0.035, insideH, 0.024);
  F.box(M.trim, u, y - 0.0475, 0.122, insideW, 0.035, 0.024);
  F.box(M.trim, u, y - h / 2 - 0.005, 0.06, w + 0.09, 0.07, 0.19);
}

function door(F, M, { height = 1.64, back = false, plate = 4 } = {}) {
  const bottom = 0.15, top = bottom + height, w = back ? 0.65 : 0.72, outer = w + 0.16;
  F.box(M.door, 0, bottom + height / 2, -0.023, w, height, 0.046);
  for (const s of [-1, 1]) F.box(M.trim, s * (w / 2 + 0.04), (0.14 + top + 0.07) / 2, -0.015, 0.08, top + 0.07 - 0.14, 0.10);
  F.box(M.trim, 0, top + 0.035, -0.015, outer, 0.07, 0.1);
  for (const u of [-0.216, 0, 0.216]) F.box(M.brass, u, bottom + height / 2, 0.009, 0.018, height - 0.2, 0.012);
  F.box(M.brass, 0.22, 0.91, 0.043, 0.028, 0.24, 0.026);
  for (const y of [0.81, 1.01]) F.box(M.brass, 0.22, y, 0.023, 0.026, 0.025, 0.035);
  F.box(M.step, 0, 0.045, back ? 0.055 : 0.015, outer + 0.06, 0.09, back ? 0.15 : 0.38);
  F.box(M.step, 0, 0.115, -0.06, outer, 0.05, back ? 0.1 : 0.23);
  if (!back) {
    F.label(M.small, -0.02, 1.36, 0.017, 0.31, 0.155, 0);
    F.box(M.door, 0.40, 1.30, 0.018, 0.22, 0.115, 0.04);
    F.label(M.small, 0.40, 1.30, 0.041, 0.20, 0.10, plate);
  }
  // Wall bracket, warm lantern and cap, clear of the door frame.
  F.box(M.metal, -0.40, top - 0.09, -0.027, 0.11, 0.21, 0.07);
  F.box(M.metal, -0.40, top - 0.06, 0.044, 0.035, 0.035, 0.12);
  F.box(M.light, -0.40, top - 0.13, 0.094, 0.11, 0.14, 0.10);
  F.box(M.metal, -0.40, top - 0.045, 0.094, 0.15, 0.035, 0.135);
}

function pot(M, x, z, size = 1) {
  cylinder(M.clay, x, 0.11 * size, z, 0.12 * size, 0.22 * size, { seg: 8, res: 5 });
  cylinder(M.clay, x, 0.22 * size, z, 0.137 * size, 0.045 * size, { seg: 8, res: 5 });
  box(M.soil, x, 0.24 * size, z, 0.19 * size, 0.01, 0.19 * size);
  for (const [dx, dy, dz, mat] of [[-0.055, 0.36, 0, M.leaf], [0.04, 0.43, -0.025, M.leaf2], [0.055, 0.31, 0.035, M.leaf]]) {
    roundedBox(mat, x + dx * size, dy * size, z + dz * size, 0.16 * size, 0.20 * size, 0.14 * size, 0.035 * size, { seg: 1, res: 5 });
  }
}

function bookCart(M, x, z, seed) {
  // The original six oversized books and their timber rack remain a street landmark.
  for (const s of [-1, 1]) box(M.wood, x + s * 0.535, 0.49, z, 0.05, 0.8, 0.30, { uv: 0.8 });
  box(M.wood, x, 0.15, z, 1.1, 0.10, 0.30, { uv: 0.8 });
  box(M.wood, x, 0.87, z, 1.1, 0.07, 0.30, { uv: 0.8 });
  box(M.wood, x, 0.49, z - 0.13, 1.0, 0.7, 0.04, { uv: 0.8 });
  for (let i = 0; i < 6; i++) {
    const h = 0.55 + i % 3 * 0.065, bx = x - 0.43 + i * 0.17;
    box(M.books[(i + seed) % M.books.length], bx, 0.20 + h / 2, z + 0.15, 0.10, h, 0.08);
    for (const y of [0.27, 0.20 + h - 0.09]) box(M.brass, bx, y, z + 0.193, 0.076, 0.022, 0.006);
    box(M.paper, bx, 0.20 + h - 0.045, z + 0.15, 0.08, 0.012, 0.07);
  }
  for (const s of [-1, 1]) cylinder(M.metal, x + s * 0.43, 0.07, z, 0.07, 0.045, { axis: 'x', seg: 8, res: 5 });
  box(M.trim, x, 0.91, z + 0.06, 0.63, 0.16, 0.045);
  atlas(decal(M.small, x, 0.91, z + 0.086, 0.60, 0.145, '+z'), 2, 4, seed ? 3 : 2);
}

function bench(M, x, z, facing = '-x') {
  const B = face(facing, x, z);
  const F = { box: (m, u, y, n, w, h, d, opts) => B.box(m, u, y, n * 0.65, w, h, d * 0.65, opts) };
  for (const u of [-0.42, 0.42]) {
    F.box(M.metal, u, 0.21, 0, 0.055, 0.42, 0.29);
    F.box(M.metal, u, 0.59, -0.13, 0.045, 0.55, 0.045);
  }
  for (let i = 0; i < 3; i++) F.box(M.wood, 0, 0.44, -0.11 + i * 0.105, 1.05, 0.055, 0.085, { uv: 0.8 });
  for (let i = 0; i < 2; i++) F.box(M.wood, 0, 0.64 + i * 0.12, -0.14, 1.05, 0.09, 0.055, { uv: 0.8 });
  F.box(M.books[2], 0.25, 0.486, 0, 0.23, 0.04, 0.18);
}

function readingBoard(M, x, z, independent) {
  const angle = 10, a = angle * Math.PI / 180, y = 0.4 * Math.cos(a) + 0.016 * Math.sin(a);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const leg = box(M.wood, x + sx * 0.215, y, z + sz * 0.07, 0.035, 0.80, 0.032, { uv: 0.8 });
    transform(leg, { rotX: -sz * angle, about: [x + sx * 0.215, y, z + sz * 0.07] });
  }
  for (const py of [0.23, 0.76]) box(M.wood, x, py, z, 0.48, 0.045, 0.20, { uv: 0.8 });
  box(M.door, x, 0.49, z + 0.04, 0.40, 0.54, 0.035);
  atlas(decal(M.small, x, 0.65, z + 0.061, 0.36, 0.18, '+z'), 2, 4, independent ? 3 : 2);
  for (let i = 0; i < 3; i++) {
    box(M.books[(i + (independent ? 3 : 0)) % M.books.length], x + (i % 2 ? 0.025 : -0.015), 0.31 + i * 0.055, z + 0.062, 0.22 - i * 0.015, 0.045, 0.012);
    box(M.paper, x + (i % 2 ? 0.025 : -0.015), 0.31 + i * 0.055, z + 0.070, 0.17 - i * 0.015, 0.019, 0.006);
  }
}

function bookClub(M, cfg, front, right, windows) {
  const { cx, cz, bw, bd } = cfg;
  // Flower boxes hang directly from the outer upper-window sills.
  for (const win of windows.filter(w => w.upper && Math.abs(w.u) > 0.2)) {
    front.box(M.wood, win.u, 3.07, 0.145, 0.65, 0.14, 0.16, { uv: 0.8 });
    for (const s of [-1, 1]) front.box(M.metal, win.u + s * 0.245, 3.00, 0.09, 0.035, 0.19, 0.18);
    for (let i = 0; i < 3; i++) {
      const u = win.u - 0.21 + i * 0.21;
      front.box(i % 2 ? M.leaf2 : M.leaf, u, 3.16, 0.145, 0.19, 0.09, 0.14);
      const p = cylinder(M.books[(i + 1) % M.books.length], cx + u, 3.22, cz + bd / 2 + 0.17, 0.036, 0.03, { axis: 'z', seg: 6, res: 5 });
    }
  }
  // The club plaque is fixed to the second-storey side wall above the red canopy.
  const u = -bd * 0.17;
  right.box(M.door, u, 3.20, 0.02, 0.86, 0.44, 0.04);
  right.label(M.small, u, 3.20, 0.043, 0.81, 0.405, 7);
  for (const su of [-1, 1]) for (const sy of [-1, 1]) right.box(M.brass, u + su * 0.395, 3.20 + sy * 0.185, 0.045, 0.022, 0.022, 0.008);
  // A shallow louvred vent is attached to the original rooftop room.
  const rx = cx - bw * 0.25, rz = cz - bd * 0.20, rw = bw * 0.36;
  const room = face('+x', rx + rw / 2, rz);
  room.box(M.trim, 0, 4.63, 0.018, 0.47, 0.24, 0.036);
  room.box(M.metal, 0, 4.63, 0.039, 0.39, 0.17, 0.006);
  for (let i = 0; i < 3; i++) room.box(M.ac, 0, 4.575 + i * 0.055, 0.046, 0.37, 0.025, 0.008);
}

function service(M, cfg) {
  const { cx, cz, bw, bd, top, big } = cfg, xb = cx + bw / 2, zb = cz - bd / 2;
  const B = face('-z', cx, zb);
  // AC is fixed to two brackets, with a fan, grille and insulated pipe.
  const u = -bw * 0.23, y = big ? 2.9 : 1.76;
  for (const s of [-1, 1]) B.box(M.metal, u + s * 0.30, y - 0.30, 0.07, 0.045, 0.08, 0.24);
  B.box(M.ac, u, y, 0.105, 0.80, 0.50, 0.23);
  B.box(M.metal, u - 0.14, y, 0.224, 0.33, 0.36, 0.01);
  const x = cx - u + 0.14;
  cylinder(M.fan, x, y, zb - 0.229, 0.14, 0.012, { axis: 'z', seg: 12, res: 5 });
  cylinder(M.ac, x, y, zb - 0.239, 0.045, 0.012, { axis: 'z', seg: 8, res: 5 });
  for (let i = 0; i < 5; i++) B.box(M.ac, u - 0.14, y - 0.13 + i * 0.065, 0.241, 0.30, 0.012, 0.012);
  for (let i = 0; i < 4; i++) B.box(M.metal, u + 0.25, y - 0.12 + i * 0.07, 0.226, 0.14, 0.018, 0.01);
  B.box(M.ac, u + 0.46, y - 0.37, 0.055, 0.035, 0.85, 0.045);
  B.box(M.ac, u + 0.425, y + 0.04, 0.055, 0.105, 0.035, 0.045);
  // A wall-mounted meter and conduit give the service elevation a human scale.
  const meterU = bw * 0.015;
  B.box(M.ac, meterU, 1.12, 0.028, 0.23, 0.32, 0.056);
  B.box(M.metal, meterU, 1.16, 0.061, 0.145, 0.14, 0.010);
  B.box(M.glass, meterU, 1.16, 0.069, 0.12, 0.11, 0.004);
  for (const s of [-1, 1]) B.box(M.brass, meterU + s * 0.04, 1.035, 0.061, 0.025, 0.025, 0.01);
  B.box(M.ac, meterU, 0.55, 0.013, 0.026, 0.82, 0.026);
  // One downpipe at each rear corner, mounted to the wall.
  for (const sx of [-1, 1]) {
    const px = cx + sx * (bw / 2 - 0.13);
    cylinder(M.pipe, px, (top + 0.12) / 2, zb - 0.055, 0.035, top - 0.12, { seg: 8, res: 5 });
    for (const py of [0.45, top - 0.38]) box(M.metal, px, py, zb - 0.033, 0.10, 0.035, 0.075);
  }
  // Small exhaust cowl stays below the original roof silhouette.
  if (!big) {
    box(M.metal, cx + 0.75, 3.095, cz - 0.90, 0.25, 0.20, 0.22);
    box(M.roof, cx + 0.75, 3.21, cz - 0.90, 0.34, 0.045, 0.30);
  } else {
    box(M.ac, cx + 1.45, 4.42, cz - 0.5, 0.70, 0.32, 0.50);
    box(M.metal, cx + 1.45, 4.59, cz - 0.5, 0.76, 0.035, 0.56);
    for (let i = 0; i < 4; i++) box(M.metal, cx + 1.45, 4.33 + i * 0.055, cz - 0.241, 0.5, 0.018, 0.012);
  }
  // Recycling bins stand beside the back door, not inside its opening.
  for (let i = 0; i < 2; i++) {
    const px = cx + bw * 0.1 + i * 0.36;
    box(i ? M.canopy : M.door, px, 0.24, zb - 0.09, 0.28, 0.48, 0.22);
    box(M.metal, px, 0.49, zb - 0.09, 0.30, 0.04, 0.24);
    box(M.paper, px, 0.31, zb - 0.205, 0.12, 0.11, 0.006);
  }
}

export default async function make(row) {
  const big = row.h > 4, independent = !row.id.includes('c11-01-'), signIndex = big ? 2 : independent ? 1 : 0;
  const cx = big ? row.entrance.x : 0, cz = big ? -0.5375 : -0.315;
  const bw = row.w - (big ? 0.775 : 0.5), bd = row.d - (big ? 1.575 : 1.13);
  const top = big ? 4.13 : 2.63, zf = cz + bd / 2, zb = cz - bd / 2;
  const materials = [], add = (name, color, extra = {}) => { materials.push({ name, color: linear(color), ...extra }); return materials.length - 1; };
  const wallColor = big ? mix(P.cream, P.butter, 0.55) : independent ? mix(P.cream, P.peach, 0.35) : mix(P.cream, P.butter, 0.32);
  const M = {
    wall: add('Clear warm plaster', wallColor),
    trim: add('Ivory window joinery', mix(P.ivory, P.butter, 0.1)),
    step: add('Sandstone plinth and steps', mix(P.sand, P.cream, 0.40)),
    wood: add('Oak bookshop joinery', P.white, { color: [1, 1, 1, 1], texture: 0 }),
    roof: add('Original dark slate', P.white, { color: [1, 1, 1, 1], texture: 1 }),
    roofEdge: add('Slate fascia', slate),
    canopy: add('Original green or terracotta canopy', big ? rust : P.sage.map((v, i) => v * (independent ? [0.76, 0.82, 0.65] : [0.78, 0.80, 0.70])[i])),
    stripe: add('Woven canopy stripes', big ? mix(rust, P.peach, 0.36) : mix(P.sage, P.butter, 0.18)),
    door: add('Saturated entrance paint', independent && !big ? blue : forest),
    glass: add('Original aqua glazing backdrop', glass),
    pane: add('Clean aqua outer pane', glass, { color: [...linear(glass).slice(0, 3), 0.14], alpha: 'blend' }),
    brass: add('Brass door and book details', P.brass),
    metal: add('Matte iron brackets', scale(P.charcoal, 0.78)),
    fan: add('AC fan recess', scale(P.charcoal, 0.62)),
    ac: add('Painted AC enclosure', mix(P.cream, P.steel, 0.35)),
    pipe: add('Rainwater pipe', mix(slate, P.teal, 0.18)),
    light: add('Warm door lantern', P.butter),
    clay: add('Terracotta pots', P.clay),
    soil: add('Pot soil', scale(WOODS.walnut.base, 0.55)),
    leaf: add('Deep sage leaves', leaf),
    leaf2: add('Mint leaves', scale(P.mint, 0.75)),
    paper: add('Cream book pages', P.ivory),
    sign: add('Shared Korean bookstore signs', P.white, { color: [1, 1, 1, 1], texture: 2 }),
    small: add('Shared notices and address plates', P.white, { color: [1, 1, 1, 1], texture: 3 }),
  };
  M.books = [P.mint, P.butter, P.peach, P.sky, P.lilac, P.teal].map((c, i) => add('Book cloth ' + i, c));

  const front = face('+z', cx, zf), right = face('+x', cx + bw / 2, cz), back = face('-z', cx, zb);
  const fw = bw * 0.24 + 0.13;
  const windows = [{ u: -bw * 0.31, y: 1.155, w: fw, h: 1.21 }, { u: bw * 0.30, y: 1.155, w: fw, h: 1.21 }];
  if (big) for (const u of [-bw * 0.31, 0, bw * 0.30]) windows.push({ u, y: 3.555, w: bw * 0.20 + 0.13, h: 0.75, upper: true });
  const doorHeight = big ? 1.78 : 1.64, doorTop = 0.15 + doorHeight + 0.07;
  wall(front, M.wall, bw, top, [...windows, { u: row.entrance.x - cx, y: (0.18 + doorTop) / 2, w: 0.90, h: doorTop - 0.18 }]);
  const sideWindows = [{ u: bd * 0.27, y: 1.14, w: 0.78, h: 0.98 }, { u: -bd * 0.22, y: 1.14, w: 0.78, h: 0.98 }];
  wall(right, M.wall, bd, top, sideWindows);
  wall(back, M.wall, bw, top, [{ u: bw * 0.29, y: 0.965, w: 0.81, h: 1.57 }]);
  wall(face('-x', cx - bw / 2, cz), M.wall, bd, top, []);
  box(M.step, cx, 0.09, cz, bw + 0.15, 0.18, bd + 0.15);
  for (const [i, win] of windows.entries()) window(front, M, win.u, win.y, win.w, win.h, i + signIndex, win.upper);
  for (const [i, win] of sideWindows.entries()) window(right, M, win.u, win.y, win.w, win.h, i + 2);

  // Recessed side lights link the original wall to the catalog entrance plane.
  const ex = row.entrance.x, ez = row.entrance.z, entryDepth = ez - zf;
  for (const s of [-1, 1]) {
    box(M.trim, ex + s * 0.425, (0.18 + doorTop) / 2, zf + entryDepth / 2, 0.05, doorTop - 0.18, entryDepth);
    box(M.glass, ex + s * 0.399, 0.90, zf + entryDepth / 2, 0.008, 1.10, entryDepth - 0.045);
  }
  box(M.trim, ex, doorTop + 0.005, zf + entryDepth / 2, 0.90, 0.055, entryDepth);
  door(face('+z', ex, ez), M, { height: doorHeight, plate: independent ? 5 : 4 });
  door(face('-z', cx - bw * 0.29, zb - 0.055), M, { height: 1.45, back: true });

  const canopyY = big ? 2.215 : 2.015, canopyDepth = big ? 1.35 : 0.90;
  const canopyZ = big ? zf + 0.65 : zf + 0.43;
  box(M.canopy, cx, canopyY, canopyZ, bw + (big ? 0.45 : 0.20), 0.13, canopyDepth);
  const stripeCount = big ? 15 : 13, stripeSpan = bw + (big ? 0.35 : 0.10);
  for (let i = 0; i < stripeCount; i++) box(M.stripe, cx - stripeSpan / 2 + (i + 0.5) * stripeSpan / stripeCount, canopyY + 0.068, canopyZ, 0.095, 0.003, canopyDepth - 0.045);
  if (big) {
    // Original ten-centimetre timber posts and side return, at their original places.
    for (const x of [cx - bw / 2 - 0.125, cx + bw / 2 + 0.125]) box(M.wood, x, 1.075, row.d / 2 - 0.10, 0.10, 2.15, 0.10, { uv: 0.8 });
    box(M.canopy, cx + bw / 2 + 0.20, canopyY, cz, 0.65, 0.13, bd + 0.25);
    // Flat slate roof with the original cream parapet, then its separate gabled room.
    box(M.roofEdge, cx, 4.195, cz, bw + 0.40, 0.13, bd + 0.40);
    for (const s of [-1, 1]) {
      box(M.wall, cx + s * (bw / 2 + 0.20), 4.27, cz, 0.10, 0.28, bd + 0.40);
      box(M.wall, cx, 4.27, cz + s * (bd / 2 + 0.20), bw + 0.40, 0.28, 0.10);
    }
    const rx = cx - bw * 0.25, rz = cz - bd * 0.20, rw = bw * 0.36, rd = bd * 0.55;
    box(M.step, rx, 4.22, rz, rw + 0.15, 0.16, rd + 0.15);
    box(M.wall, rx, 4.625, rz, rw, 0.65, rd);
    prism(M.roof, M.roofEdge, rx, 4.95, rz, rw + 0.40, rd + 0.40, 0.70, { ridge: 'x', slab: 0.06, res: 0, uv: 2.5 });
    for (const s of [-1, 1]) box(M.roofEdge, rx, 4.9, rz + s * (rd + 0.40) / 2, rw + 0.40, 0.12, 0.09);
    const cap = cylinder(M.roofEdge, rx, row.h - Math.cos(Math.PI / 6) * 0.05, rz, 0.05, rw + 0.40, { axis: 'x', seg: 6, res: 5 });
    transform(cap, { rotX: 30, about: [rx, row.h - Math.cos(Math.PI / 6) * 0.05, rz] });
  } else {
    const rw = bw + 0.40, rd = bd + 0.40;
    hipRoof(M.roof, cx, 2.63, cz, rw, rd, row.h - 2.63);
    for (const s of [-1, 1]) {
      box(M.roofEdge, cx, 2.63, cz + s * rd / 2, rw, 0.12, 0.10);
      box(M.roofEdge, cx + s * rw / 2, 2.63, cz, 0.10, 0.12, rd);
    }
  }

  // Preserve the standing book sign above the canopy, supported by two short feet.
  const sy = big ? 2.705 : 2.545, sz = big ? zf + 0.395 : zf + 0.395;
  box(M.door, cx, sy, sz, 1.65, 0.75, 0.09);
  const signBottom = sy - 0.375, canopyTop = canopyY + 0.065;
  for (const sx of [-1, 1]) box(M.brass, cx + sx * 0.54, (signBottom + canopyTop) / 2, sz, 0.045, signBottom - canopyTop, 0.06);
  atlas(decal(M.sign, cx, sy, sz + 0.049, 1.60, 0.705, '+z'), 1, 3, signIndex);
  // A neat timber cover hides the roller above each shop window.
  for (const win of windows.filter(w => !w.upper)) front.box(M.trim, win.u, 1.82, 0.065, win.w + 0.08, 0.10, 0.13);

  bookCart(M, cx - bw * 0.32, zf + 0.58, independent ? 1 : 0);
  pot(M, ex + 0.72, Math.min(ez + 0.015, row.d / 2 - 0.15), 0.85);
  bench(M, cx - bw / 2 - 0.13, cz + 0.30);
  // Book return cabinet and its real opening beside the storefront.
  const bx = cx + bw / 2 - 0.27, bz = zf + 0.34;
  box(M.door, bx, 0.43, bz, 0.40, 0.86, 0.28);
  box(M.brass, bx, 0.875, bz, 0.44, 0.03, 0.31);
  box(M.metal, bx, 0.69, bz + 0.145, 0.28, 0.055, 0.012);
  atlas(decal(M.small, bx, 0.48, bz + 0.148, 0.35, 0.175, '+z'), 2, 4, 1);
  service(M, { cx, cz, bw, bd, top, big });
  if (big) bookClub(M, { cx, cz, bw, bd }, front, right, windows);
  else readingBoard(M, cx + bw * 0.22, ez - 0.03, independent);
  return { materials, textures: await sharedTextures(), bake: { strength: 0.15 } };
}
