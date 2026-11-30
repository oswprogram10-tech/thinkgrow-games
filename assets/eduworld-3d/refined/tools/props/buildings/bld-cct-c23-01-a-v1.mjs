// 공구대여점 · A · 기본형: a compact Korean neighbourhood tool-rental shop.
// The original low cream box, broad shallow hip roof, central front door and
// side windows remain the organising mass; the frontage now reads as a lived-in
// little shop with rented tools visible behind the glass.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, roofTexture, concreteTexture, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map((v) => (v / 255) * k), 1];
const ink = (c, k = 1) => `rgb(${c.map((v) => Math.round(v * k)).join(',')})`;
// Visible street props keep a single bevel ring; this is enough softness at the
// viewer distance while leaving the town vertex budget for readable windows.
const soft = { seg: 1, res: 0.70 };

// A small atlas keeps every notice and sticker on one texture.
function atlas(material, cx, cy, cz, w, h, facing, rect, tw = 512, th = 256) {
  const p = decal(material, cx, cy, cz, w, h, facing);
  const [x, y, rw, rh] = rect;
  const u0 = x / tw, u1 = (x + rw) / tw, v0 = y / th, v1 = (y + rh) / th;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

// Roof faces are deliberately light: one quad per slope preserves the source
// silhouette and leaves enough budget for the shop's small street details.
function roofFace(material, vertices, outward) {
  let vs = vertices.slice();
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  let n = cross(vs[1].map((v, i) => v - vs[0][i]), vs[2].map((v, i) => v - vs[0][i]));
  if (dot(n, outward) < 0) { vs = [vs[0], vs[3], vs[2], vs[1]]; n = cross(vs[1].map((v, i) => v - vs[0][i]), vs[2].map((v, i) => v - vs[0][i])); }
  const len = Math.hypot(...n) || 1, normal = n.map((v) => v / len);
  const positions = vs.flat(), normals = vs.flatMap(() => normal), uvs = vs.flatMap((p) => [p[0] / 1.15, p[2] / 1.15]);
  const part = { material, positions, normals, uvs, indices: [0, 1, 2, 0, 2, 3], box: { min: [0, 1, 2].map((k) => Math.min(...vs.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...vs.map((p) => p[k]))) } };
  allParts().push(part);
  return part;
}

function frontWindow({ pane, trim, sill, x, y, z, w, h, cell, facing = '+z' }) {
  const sign = facing === '+z' ? 1 : -1, face = z + sign * 0.035, frame = 0.055;
  atlas(pane, x, y, face, w - frame * 2, h - frame * 2, facing, [(cell % 4) * 128, Math.floor(cell / 4) * 128, 128, 128], 512, 256);
  for (const sx of [-1, 1]) box(trim, x + sx * (w / 2 - frame / 2), y, face + sign * 0.035, frame, h, 0.075);
  for (const sy of [-1, 1]) box(trim, x, y + sy * (h / 2 - frame / 2), face + sign * 0.035, w, frame, 0.075);
  box(trim, x - 0.22, y, face + sign * 0.075, 0.035, h - frame * 2, 0.04);
  box(trim, x, y + 0.04, face + sign * 0.077, w - frame * 2, 0.035, 0.04);
  const sillDepth = facing === '+z' ? 0.18 : 0.12;
  roundedBox(sill, x, y - h / 2 - 0.055, z + sign * 0.045, w + 0.16, 0.09, sillDepth, 0.018, soft);
  // A slim shutter cassette makes the storefront feel maintained rather than blank.
  box(trim, x, y + h / 2 + 0.065, face + sign * 0.01, w + 0.12, 0.13, 0.11);
  for (let i = 0; i < 3; i++) box(sill, x, y + h / 2 + 0.025 + i * 0.028, face + sign * 0.07, w + 0.07, 0.012, 0.012);
}

function sideWindow({ pane, trim, sill, side, z, y, w, h, cell }) {
  const wallX = side * 2.28, face = wallX + side * 0.035, frame = 0.05, facing = side > 0 ? '+x' : '-x';
  atlas(pane, face, y, z, w - frame * 2, h - frame * 2, facing, [(cell % 4) * 128, Math.floor(cell / 4) * 128, 128, 128], 512, 256);
  for (const sz of [-1, 1]) box(trim, face + side * 0.035, y, z + sz * (w / 2 - frame / 2), 0.075, h, frame);
  for (const sy of [-1, 1]) box(trim, face + side * 0.035, y + sy * (h / 2 - frame / 2), z, 0.075, frame, w);
  box(trim, face + side * 0.03, y, z, 0.04, h - frame * 2, 0.04);
  roundedBox(sill, face + side * 0.025, y - h / 2 - 0.05, z, 0.12, 0.085, w + 0.15, 0.018, soft);
}

function rodBetween(material, a, b, radius = 0.018) {
  const d = b.map((v, i) => v - a[i]), c = a.map((v, i) => (v + b[i]) / 2);
  const part = cylinder(material, ...c, radius, Math.hypot(...d), { seg: 8, res: 1 });
  transform(part, { about: c, rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI, rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI });
  return part;
}

async function displayTexture() {
  const bg = (x, title, accent, tool) => `<g transform="translate(${x} 0)"><rect width="128" height="128" fill="#c9dfe0"/><rect y="74" width="128" height="54" fill="#d7c2a1"/><rect y="69" width="128" height="7" fill="#92785f"/><path d="M10 14h108" stroke="#fff8e7" stroke-width="5" opacity=".7"/><rect x="9" y="23" width="110" height="8" rx="3" fill="#667b7b"/><text x="64" y="29" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" fill="#fff8e7">${title}</text>` +
    (tool === 'hammer'
      ? `<path d="M28 55l20-20 9 9-20 20z" fill="${accent}"/><path d="M47 48l26 31" stroke="#9a6e49" stroke-width="7" stroke-linecap="round"/><rect x="74" y="78" width="32" height="18" rx="3" fill="#edd18b"/><text x="90" y="91" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" fill="#5d5144">대여</text>`
      : tool === 'wrench'
        ? `<path d="M27 42a17 17 0 0 0 21 19l30 29 9-9-30-30a17 17 0 0 0-21-21l12 12-9 9z" fill="${accent}"/><rect x="18" y="79" width="38" height="17" rx="3" fill="#f0d79a"/><text x="37" y="91" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="9" fill="#5d5144">렌치</text>`
        : `<rect x="17" y="43" width="28" height="34" rx="3" fill="${accent}"/><rect x="51" y="37" width="26" height="40" rx="3" fill="#e7ad75"/><rect x="82" y="48" width="27" height="29" rx="3" fill="#9dc7bb"/><path d="M20 84h88" stroke="#78624f" stroke-width="4"/><text x="64" y="103" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" fill="#5d5144">공구 대여</text>`) +
    `<path d="M15 15l44 91" stroke="#fff" stroke-width="5" opacity=".18"/></g>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${bg(0, '전동공구', '#e3a078', 'hammer')}${bg(128, '수공구', '#7fa8b4', 'wrench')}${bg(256, '작업용품', '#d58a86', 'boxes')}${bg(384, '안전용품', '#a9bd83', 'boxes')}</svg>`, 512, 256);
}

async function signTexture() {
  const text = (x, y, value, size, color = P.ivory) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${ink(color)}">${value}</text>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#f7efdc"/>
    <rect x="0" y="0" width="512" height="132" rx="12" fill="#5f827e"/><rect x="7" y="7" width="498" height="118" rx="9" fill="none" stroke="#f6e9c8" stroke-width="5"/>
    <path d="M40 83l17-30 17 30h-11v19H51V83zM23 61h68" fill="none" stroke="#f8e8b3" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M32 37l-9 11m30-11-9 11" stroke="#f8e8b3" stroke-width="7" stroke-linecap="round"/>
    ${text(302, 72, '공구대여점', 55)}${text(302, 105, '필요한 공구를 빌려드려요', 19, P.butter)}
    <rect x="8" y="145" width="116" height="96" rx="9" fill="#e4eee6" stroke="#71968b" stroke-width="4"/>${text(66, 185, '12-5', 31, P.navy)}${text(66, 218, '동네 공구', 17, P.teal)}
    <rect x="136" y="145" width="116" height="96" rx="9" fill="#fff8e7" stroke="#d4937e" stroke-width="4"/>${text(194, 190, '영업중', 27, [190, 101, 84])}${text(194, 220, '09:00–19:00', 15, P.navy)}
    <rect x="264" y="145" width="116" height="96" rx="9" fill="#e9dfc7" stroke="#9d8669" stroke-width="4"/>${text(322, 183, '대여', 29, P.teal)}${text(322, 216, '드릴 · 렌치', 17, P.navy)}
    <rect x="392" y="145" width="112" height="96" rx="9" fill="#dce9df" stroke="#71968b" stroke-width="4"/>${text(448, 185, '안전', 26, P.navy)}${text(448, 218, '보호장비', 17, P.teal)}
  </svg>`, 512, 256);
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h;
  const WALL = 0, ROOF = 1, CONC = 2, DISPLAY = 3, SIGN = 4;
  const TRIM = 5, DOOR = 6, DARK = 7, AWN_A = 8, AWN_B = 9, METAL = 10, BRASS = 11;
  const LEAF = 12, POT = 13, LIGHT = 14, WOOD = 15, CRATE = 16, BLUE = 17;

  const textures = [
    await plasterTexture([240, 230, 206], { seed: 223, size: 256 }),
    await roofTexture([92, 112, 120], { rows: 8, seed: 224, size: 256 }),
    await concreteTexture(P.sand, { seed: 225, size: 128 }),
    await displayTexture(),
    await signTexture(),
  ];
  const materials = [
    { name: 'Warm cream plaster', texture: 0 }, { name: 'Muted blue grey hip roof', texture: 1 }, { name: 'Speckled stone and concrete', texture: 2 },
    { name: 'Opaque tool displays behind glass', texture: 3 }, { name: 'Korean tool rental signs', texture: 4 },
    { name: 'Ivory frames and trim', color: rgb(P.ivory) }, { name: 'Deep teal doors', color: rgb([82, 128, 126]) },
    { name: 'Dark recesses', color: rgb(P.charcoal, 0.82) }, { name: 'Sage awning', color: rgb(P.sage) }, { name: 'Ivory awning', color: rgb(P.ivory) },
    { name: 'Painted steel', color: rgb(P.steel, 0.86) }, { name: 'Warm brass', color: rgb(P.brass) }, { name: 'Leaf green', color: rgb([116, 157, 108]) },
    { name: 'Terracotta pots', color: rgb(P.clay) }, { name: 'Warm entry lights', color: rgb(P.butter, 1.08) }, { name: 'Oak street furniture', color: rgb(WOODS.oak.base) },
    { name: 'Tool crate', color: rgb(P.peach, 0.82) }, { name: 'Blue utility paint', color: rgb(P.sky, 0.82) },
  ];

  // Original massing: a single shallow cream volume under a broad low hip roof.
  const doorZ = row.entrance?.z ?? 2.2425;
  const front = doorZ - 0.06, back = -2.34, bodyD = front - back, bodyZ = (front + back) / 2;
  box(CONC, 0, 0.10, bodyZ, 4.68, 0.20, bodyD + 0.14, { uv: 0.9 });
  box(WALL, 0, 1.45, bodyZ, 4.56, 2.46, bodyD, { uv: 1.4, res: 0.8 });
  box(CONC, 0, 0.235, bodyZ, 4.60, 0.13, bodyD + 0.04, { uv: 0.8 });
  box(TRIM, 0, 2.665, bodyZ, 4.66, 0.11, bodyD + 0.06, { uv: 0.7 });

  // Exact-footprint roof base and four sloping planes retain the original hip.
  box(ROOF, 0, 2.715, 0, W, 0.09, D, { uv: 1.15 });
  const e = 2.76, r = H, rx = 1.04;
  roofFace(ROOF, [[-W / 2, e, D / 2], [W / 2, e, D / 2], [rx, r, 0], [-rx, r, 0]], [0, 1, 1]);
  roofFace(ROOF, [[W / 2, e, -D / 2], [-W / 2, e, -D / 2], [-rx, r, 0], [rx, r, 0]], [0, 1, -1]);
  roofFace(ROOF, [[-W / 2, e, -D / 2], [-W / 2, e, D / 2], [-rx, r, 0]], [-1, 1, 0]);
  roofFace(ROOF, [[W / 2, e, D / 2], [W / 2, e, -D / 2], [rx, r, 0]], [1, 1, 0]);
  box(ROOF, 0, 2.77, D / 2 - 0.045, W - 0.10, 0.11, 0.09, { uv: 0.5 });
  box(ROOF, 0, 2.77, -D / 2 + 0.045, W - 0.10, 0.11, 0.09, { uv: 0.5 });
  box(ROOF, W / 2 - 0.045, 2.77, 0, 0.09, 0.11, D - 0.10, { uv: 0.5 });
  box(ROOF, -W / 2 + 0.045, 2.77, 0, 0.09, 0.11, D - 0.10, { uv: 0.5 });

  // Front display windows: real trim, mullions, sills and tool stock behind opaque glazing.
  frontWindow({ pane: DISPLAY, trim: TRIM, sill: CONC, x: -1.30, y: 1.23, z: front, w: 1.28, h: 1.10, cell: 0 });
  frontWindow({ pane: DISPLAY, trim: TRIM, sill: CONC, x: 1.30, y: 1.23, z: front, w: 1.28, h: 1.10, cell: 1 });
  // Side windows preserve the original visible right-hand rhythm and add a quiet left window.
  sideWindow({ pane: DISPLAY, trim: TRIM, sill: CONC, side: 1, z: 0.48, y: 1.22, w: 0.92, h: 1.08, cell: 2 });
  sideWindow({ pane: DISPLAY, trim: TRIM, sill: CONC, side: 1, z: -1.18, y: 1.22, w: 0.92, h: 1.08, cell: 3 });
  sideWindow({ pane: DISPLAY, trim: TRIM, sill: CONC, side: -1, z: -0.50, y: 1.22, w: 0.88, h: 1.02, cell: 1 });

  // Central glazed entrance at the catalog entrance, with push bar, warm light and steps.
  roundedBox(TRIM, 0, 1.13, doorZ, 1.00, 2.10, 0.12, 0.035, soft);
  box(DOOR, 0, 1.12, doorZ + 0.055, 0.79, 1.96, 0.06);
  atlas(DISPLAY, 0, 1.58, doorZ + 0.09, 0.57, 0.82, '+z', [128, 0, 128, 128]);
  box(TRIM, 0, 1.58, doorZ + 0.108, 0.035, 0.82, 0.04);
  box(TRIM, 0, 1.98, doorZ + 0.108, 0.59, 0.035, 0.04);
  box(METAL, 0.16, 1.01, doorZ + 0.12, 0.45, 0.035, 0.025);
  box(BRASS, 0.27, 1.10, doorZ + 0.13, 0.03, 0.22, 0.025);
  box(CONC, 0, 0.075, doorZ + 0.11, 1.14, 0.15, 0.18);
  box(CONC, 0, 0.035, doorZ + 0.20, 1.28, 0.07, 0.08);
  atlas(SIGN, -0.20, 1.71, doorZ + 0.125, 0.27, 0.17, '+z', [136, 145, 116, 96]);
  atlas(SIGN, 0.67, 1.67, doorZ + 0.08, 0.26, 0.16, '+z', [8, 145, 116, 96]);
  roundedBox(LIGHT, 0.68, 2.00, doorZ + 0.12, 0.10, 0.15, 0.07, 0.018, soft);
  box(METAL, 0.68, 2.10, doorZ + 0.10, 0.15, 0.035, 0.06);

  // Shallow striped canopy fits under the catalogue roof and stays inside the footprint.
  const awnW = 4.18, awnY = 2.03, awnZ = 2.34, awnD = 0.25;
  for (let i = 0; i < 10; i++) {
    const x = -awnW / 2 + (i + 0.5) * awnW / 10;
    const p = box(i % 2 ? AWN_B : AWN_A, x, awnY, awnZ, awnW / 10 + 0.012, 0.045, awnD, { uv: 0.6 });
    transform(p, { rotX: 8, about: [x, awnY, awnZ] });
    box(i % 2 ? AWN_B : AWN_A, x, 1.96, 2.445, awnW / 10 + 0.012, 0.10, 0.045);
  }
  box(TRIM, 0, 2.00, 2.205, awnW + 0.08, 0.09, 0.08);
  for (const x of [-1.78, 0, 1.78]) { box(METAL, x, 2.02, 2.25, 0.035, 0.30, 0.035); box(METAL, x, 1.88, 2.35, 0.035, 0.035, 0.24); }

  // Large readable Korean sign and a tiny house-number plate.
  roundedBox(AWN_A, 0, 2.50, front + 0.065, 3.35, 0.44, 0.105, 0.025, soft);
  atlas(SIGN, 0, 2.50, front + 0.123, 3.18, 0.39, '+z', [0, 0, 512, 132]);
  roundedBox(TRIM, 2.10, 2.48, front + 0.13, 0.47, 0.25, 0.045, 0.018, soft);
  atlas(SIGN, 2.10, 2.48, front + 0.158, 0.40, 0.19, '+z', [8, 145, 116, 96]);

  // Rear service door and small transom keep the back view as finished as the storefront.
  const rearZ = back - 0.035;
  box(CONC, 0.72, 0.075, rearZ - 0.055, 1.05, 0.15, 0.10);
  roundedBox(TRIM, 0.72, 1.10, rearZ, 0.95, 2.00, 0.09, 0.025, soft);
  box(DOOR, 0.72, 1.10, rearZ - 0.055, 0.78, 1.88, 0.05);
  atlas(DISPLAY, 0.72, 1.53, rearZ - 0.085, 0.54, 0.65, '-z', [256, 0, 128, 128]);
  box(BRASS, 0.48, 1.02, rearZ - 0.08, 0.035, 0.25, 0.025);
  atlas(SIGN, 0.72, 1.93, rearZ - 0.085, 0.34, 0.15, '-z', [264, 145, 116, 96]);
  for (const x of [-1.25, 1.75]) frontWindow({ pane: DISPLAY, trim: TRIM, sill: CONC, x, y: 1.22, z: back, w: 0.82, h: 0.92, cell: x < 0 ? 2 : 3, facing: '-z' });

  // Compact AC outdoor unit on the visible right wall, with bracket and grille.
  const acX = 2.22;
  roundedBox(TRIM, acX, 1.76, -1.72, 0.22, 0.50, 0.70, 0.04, soft);
  box(METAL, acX + 0.115, 1.76, -1.72, 0.025, 0.38, 0.57);
  for (let i = 0; i < 5; i++) box(DARK, acX + 0.132, 1.60 + i * 0.075, -1.72, 0.015, 0.018, 0.50);
  cylinder(METAL, acX + 0.138, 1.78, -1.72, 0.10, 0.018, { axis: 'x', seg: 10, res: 1 });
  box(METAL, acX, 1.47, -1.72, 0.16, 0.04, 0.72);
  box(METAL, acX, 1.49, -2.03, 0.16, 0.05, 0.05);

  // Gutters, drainpipes and a modest rooftop vent, all grounded against the shell.
  for (const z of [1.46, -2.18]) {
    cylinder(METAL, 2.33, 1.48, z, 0.032, 2.40, { seg: 8, res: 0.3 });
    for (const y of [0.42, 1.45, 2.48]) box(BRASS, 2.33, y, z, 0.08, 0.035, 0.07);
  }
  box(METAL, 0, 2.77, -D / 2 + 0.11, W - 0.18, 0.06, 0.08);
  box(CONC, 1.02, 3.205, -0.62, 0.28, 0.035, 0.28);
  cylinder(METAL, 1.02, 3.25, -0.62, 0.055, 0.08, { seg: 8, res: 0.2 });
  cylinder(DARK, 1.02, 3.30, -0.62, 0.085, 0.02, { seg: 8, res: 0.2 });

  // Street dressing stays just inside the front boundary: tool crate, bins, a bench and plants.
  const frontPropZ = Math.min(2.27, D / 2 - 0.16);
  roundedBox(CRATE, -2.02, 0.18, frontPropZ, 0.42, 0.30, 0.32, 0.025, soft);
  for (const x of [-2.16, -2.02, -1.88]) box(WOOD, x, 0.31, frontPropZ + 0.01, 0.025, 0.20, 0.34);
  for (const x of [2.02, 2.29]) {
    roundedBox(BLUE, x, 0.28, frontPropZ, 0.22, 0.48, 0.25, 0.025, soft);
    box(TRIM, x, 0.54, frontPropZ, 0.12, 0.025, 0.13);
  }
  const benchX = 1.22;
  for (const x of [benchX - 0.34, benchX + 0.34]) for (const z of [frontPropZ - 0.08, frontPropZ + 0.08]) box(METAL, x, 0.22, z, 0.035, 0.42, 0.035);
  roundedBox(WOOD, benchX, 0.45, frontPropZ - 0.08, 0.82, 0.08, 0.25, 0.025, soft);
  for (const x of [-1.48, 1.68]) {
    roundedBox(POT, x, 0.18, frontPropZ, 0.28, 0.36, 0.26, 0.05, soft);
    cylinder(LEAF, x, 0.51, frontPropZ, 0.11, 0.34, { seg: 8, bevel: 0.02, res: 0.3 });
    for (const dx of [-0.09, 0, 0.09]) roundedBox(LEAF, x + dx, 0.70 + Math.abs(dx) * 0.4, frontPropZ, 0.13, 0.20, 0.11, 0.035, soft);
  }
  const boardX = -0.78;
  const board = roundedBox(DARK, boardX, 0.42, frontPropZ + 0.01, 0.46, 0.72, 0.045, 0.018, soft);
  const notice = atlas(SIGN, boardX, 0.43, frontPropZ + 0.038, 0.38, 0.48, '+z', [264, 145, 116, 96]);
  transform(board, { rotX: -7, about: [boardX, 0.42, frontPropZ + 0.01] });
  transform(notice, { rotX: -7, about: [boardX, 0.43, frontPropZ + 0.038] });

  return { materials, textures, bake: { rays: 48, far: 1.1, strength: 0.48 } };
}
