// Four open transport-service dioramas. Coordinates follow the original shells and
// equipment, including the shallow barrel roofs and the projecting service racks.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, drawing, concreteTexture, woodTexture, metalTexture } from '../../style.mjs';

const linear = (c) => c.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
});
const rgba = (c) => [...linear(c), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const P = PALETTE;
const roofColor = P.teal.map((v, i) => v * 0.60 + P.navy[i] * 0.40);
const M = { wall: 0, inside: 1, trim: 2, roof: 3, accent: 4, dark: 5, glass: 6,
  brass: 7, yellow: 8, ground: 9, wood: 10, metal: 11, sign: 12, label: 13,
  mint: 14, leaf: 15, pot: 16, light: 17, blue: 18, peach: 19 };

const CONFIG = [
  { cx: 0.2201, back: -2.445, front: 2.155, width: 7.2, depth: 4.6,
    roofFront: -0.237, flat: true, accent: P.teal, name: '전기버스 상부급속충전소', code: '12-1',
    table: [-2.4583, 0.0275], cabinet: [2.6751, 0.384], windowSpacing: 1.656 },
  { cx: -0.0893, back: -2.61873, front: 1.48127, width: 9.6, depth: 4.1,
    roofFront: -0.65073, flat: false, accent: P.navy, name: '화물차 메가와트 충전소', code: '12-2',
    table: [3.1843, -0.0975], cabinet: [-0.0893, 1.9995], windowSpacing: 2.208 },
  { cx: 0, back: -2.445, front: 2.155, width: 7.2, depth: 4.6,
    roofFront: -0.237, flat: true, accent: P.teal, name: '수소버스 차고 충전장', code: '12-3',
    windowSpacing: 1.656 },
  { cx: 0.147575, back: -2.94345, front: 1.65655, width: 7.2, depth: 4.6,
    roofFront: -0.73545, flat: false, accent: P.lilac, name: '전기차 배터리 진단센터', code: '12-4',
    table: [0.147575, 2.23845], windowSpacing: 1.656 },
];

// Identical atlases and material textures are reused by all four GLBs.
async function textures() {
  const names = CONFIG.map((c, i) => `<g transform="translate(0 ${i * 64})">
    <rect width="512" height="64" rx="6" fill="${hex(P.ivory)}"/>
    <rect x="3" y="3" width="506" height="58" rx="5" fill="none" stroke="${hex(c.accent)}" stroke-width="5"/>
    <circle cx="30" cy="32" r="19" fill="${hex(c.accent)}"/>
    <path d="M31 16 22 34H30L26 48 40 28H32Z" fill="${hex(P.ivory)}"/>
    <text x="278" y="42" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="28" font-weight="bold" fill="${hex(P.navy)}">${c.name}</text></g>`).join('');
  const words = ['충전중', '정상', '운영실', '출입', '수소', '진단', '재활용', '주의',
    '12-1', '12-2', '12-3', '12-4', '600 kW', 'MCS', 'H₂', '배터리'];
  const labels = words.map((word, i) => {
    const x = (i % 4) * 64, y = Math.floor(i / 4) * 64;
    return `<g transform="translate(${x} ${y})"><rect x="2" y="2" width="60" height="60" rx="4" fill="${hex(i === 7 ? P.butter : P.ivory)}"/>
      <rect x="5" y="5" width="54" height="54" rx="3" fill="none" stroke="${hex(P.teal)}" stroke-width="2"/>
      <text x="32" y="${i === 7 ? 44 : 37}" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${i < 8 ? 16 : 15}" fill="${hex(P.navy)}">${word}</text>
      ${i === 7 ? `<path d="M32 10 22 27H42Z" fill="${hex(P.clay)}"/>` : ''}</g>`;
  }).join('');
  return [
    await concreteTexture(P.sand, { size: 128, joint: 0, seed: 142 }),
    await woodTexture('pine', { size: 128, seed: 42, marks: false }),
    await metalTexture(P.steel, { size: 128, seed: 42 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${names}</svg>`, 512, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${labels}</svg>`, 256, 256),
  ];
}

function sticker(index, x, y, z, w, h, facing = '+z') {
  const p = decal(M.label, x, y, z, w, h, facing);
  const u = (index % 4) / 4, v = Math.floor(index / 4) / 4;
  p.uvs = p.uvs.map((q, i) => (i % 2 ? v : u) + q / 4);
  return p;
}

function nameplate(kind, x, y, z, w, h) {
  box(M.roof, x, y, z - 0.025, w + 0.09, h + 0.08, 0.07);
  const p = decal(M.sign, x, y, z + 0.014, w, h, '+z');
  p.uvs = p.uvs.map((q, i) => i % 2 ? kind / 4 + q / 4 : q);
}

function soft(mat, x, y, z, w, h, d, r = 0.025) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 10 });
}

function pipe(mat, a, b, radius = 0.035, seg = 8) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz);
  const p = cylinder(mat, 0, 0, 0, radius, len, { seg, res: 10 });
  transform(p, { rotZ: -Math.acos(Math.max(-1, Math.min(1, dy / len))) * 180 / Math.PI });
  transform(p, { rotY: -Math.atan2(dz, dx) * 180 / Math.PI,
    move: a.map((v, k) => (v + b[k]) / 2) });
  return p;
}

function cable(points, mat = M.dark, radius = 0.036) {
  for (let i = 0; i + 1 < points.length; i++) pipe(mat, points[i], points[i + 1], radius);
}

function barrel(c) {
  // Same 12-panel elliptical profile as the originals, with a real thin underside.
  const positions = [], normals = [], uvs = [], indices = [];
  const quad = (v, n) => {
    const a = v[1].map((q, k) => q - v[0][k]), b = v[2].map((q, k) => q - v[0][k]);
    const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    if (cross.reduce((sum, q, k) => sum + q * n[k], 0) < 0) v.reverse();
    const k = positions.length / 3;
    positions.push(...v.flat()); normals.push(...n, ...n, ...n, ...n);
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  const n = 12, thick = 0.075, z0 = c.back, z1 = c.roofFront;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * i / n, b = Math.PI * (i + 1) / n;
    const x0 = c.cx + c.width / 2 * Math.cos(a), y0 = 3 + 0.75 * Math.sin(a);
    const x1 = c.cx + c.width / 2 * Math.cos(b), y1 = 3 + 0.75 * Math.sin(b);
    const len = Math.hypot(x1 - x0, y1 - y0), nx = (y1 - y0) / len, ny = (x0 - x1) / len;
    quad([[x0, y0, z0], [x0, y0, z1], [x1, y1, z1], [x1, y1, z0]], [nx, ny, 0]);
    quad([[x1, y1 - thick, z0], [x1, y1 - thick, z1], [x0, y0 - thick, z1], [x0, y0 - thick, z0]], [-nx, -ny, 0]);
    for (const [z, sign] of [[z0, -1], [z1, 1]]) {
      const v = [[x0, y0 - thick, z], [x1, y1 - thick, z], [x1, y1, z], [x0, y0, z]];
      quad(sign === 1 ? v : v.reverse(), [0, 0, sign]);
    }
    // Narrow standing seams follow the original curve; they never exceed its crown.
    if (i > 0 && i < n) pipe(M.accent, [x0, y0 - 0.014, z0 + 0.02], [x0, y0 - 0.014, z1 - 0.02], 0.012, 6);
  }
  for (const s of [-1, 1]) {
    const x = c.cx + s * c.width / 2;
    quad([[x, 2.925, z0], [x, 2.925, z1], [x, 3, z1], [x, 3, z0]], [s, 0, 0]);
  }
  allParts().push({ material: M.roof, positions, normals, uvs, indices,
    box: { min: [c.cx - c.width / 2, 2.925, z0], max: [c.cx + c.width / 2, 3.75, z1] } });
}

function rearWindows(c) {
  const left = c.cx - c.width / 2, right = c.cx + c.width / 2;
  const centers = [-1, 0, 1].map((s) => c.cx + s * c.windowSpacing);
  // Actual openings, so the pane and its projecting frame do not overlap plaster.
  box(M.wall, c.cx, 0.885, c.back + 0.09, c.width, 1.53, 0.18, { res: 1 });
  box(M.wall, c.cx, 2.75, c.back + 0.09, c.width, 0.74, 0.18, { res: 1 });
  const edges = [left, ...centers.flatMap((x) => [x - 0.415, x + 0.415]), right];
  for (let i = 0; i < edges.length; i += 2) {
    box(M.wall, (edges[i] + edges[i + 1]) / 2, 2.015, c.back + 0.09,
      edges[i + 1] - edges[i], 0.73, 0.18);
  }
  for (const x of centers) {
    const z = c.back - 0.055;
    // Original opaque jade glass, with no texture, scratches, or duplicate planes.
    box(M.glass, x, 2.015, z - 0.025, 0.70, 0.60, 0.025);
    for (const sx of [-1, 1]) box(M.trim, x + sx * 0.3825, 2.015, z, 0.065, 0.73, 0.13);
    for (const yy of [1.6825, 2.3475]) box(M.trim, x, yy, z, 0.70, 0.065, 0.13);
    box(M.trim, x, 2.015, z - 0.06, 0.035, 0.60, 0.024);
    box(M.trim, x, 1.9675, z - 0.06, 0.70, 0.035, 0.024);
    box(M.trim, x, 1.645, c.back - 0.13, 0.92, 0.07, 0.19);
    // Interior ledge and small folders visible from the open service bay.
    box(M.wood, x, 1.635, c.back + 0.27, 0.90, 0.055, 0.23);
    for (let j = 0; j < 3; j++) box(j === 1 ? M.peach : M.blue,
      x - 0.26 + j * 0.13, 1.79, c.back + 0.27, 0.075, 0.26, 0.12);
  }
}

function side(c, left, kind) {
  const x = c.cx + (left ? -1 : 1) * (c.width / 2 - 0.09);
  // The projecting original table/rack passes through a genuine side service opening.
  const notch = left && (kind === 0 || kind === 3);
  if (!notch) box(M.wall, x, 1.62, (c.back + c.front) / 2, 0.18, 3, c.depth, { res: 0.85 });
  else {
    const a = kind === 0 ? -1.02 : -1.01, b = kind === 0 ? 1.08 : 0.08;
    const top = kind === 0 ? 1.86 : 2.88;
    box(M.wall, x, 1.62, (c.back + a) / 2, 0.18, 3, a - c.back, { res: 1 });
    box(M.wall, x, 1.62, (b + c.front) / 2, 0.18, 3, c.front - b, { res: 1 });
    box(M.wall, x, (top + 3.12) / 2, (a + b) / 2, 0.18, 3.12 - top, b - a);
    box(M.trim, x, top + 0.025, (a + b) / 2, 0.20, 0.05, b - a);
  }
  // A protected low plinth and clean exposed cut edge, without a front facade.
  box(M.accent, x, 0.20, c.front - 0.12, 0.18, 0.16, 0.24);
  box(M.trim, x, 1.65, c.front + 0.006, 0.18, 2.94, 0.024);
}

function roof(c, kind) {
  if (c.flat) {
    box(M.roof, c.cx, 3.195, (c.back + c.roofFront) / 2, c.width + 0.18, 0.15, 2.208, { res: 1 });
    box(M.mint, c.cx, 3.495, -1.341, 3.24, 0.45, 1.656);
    soft(M.trim, c.cx, 3.78, -1.341, 3.60, 0.12, 1.876, 0.02);
    nameplate(kind, c.cx, 3.49, -0.491, 3.14, 0.39);
    for (const sx of [-1, 1]) {
      const x = c.cx + sx * 2.63;
      box(M.metal, x, 3.39, -1.46, 0.36, 0.24, 0.36);
      box(M.trim, x, 3.52, -1.46, 0.48, 0.045, 0.48);
      for (let j = 0; j < 3; j++) box(M.dark, x, 3.33 + j * 0.06, -1.273, 0.25, 0.018, 0.016);
    }
  } else {
    barrel(c);
    for (const sx of [-1, 1]) box(M.metal, c.cx + sx * 1.72, 3.60, c.roofFront + 0.035, 0.06, 0.20, 0.08);
    nameplate(kind, c.cx, 3.37, c.roofFront + 0.094, 4.75, 0.46);
  }
  // Lights are fixed to the existing roof underside, facing into the open room.
  for (const sx of [-1, 1]) {
    const x = c.cx + sx * c.width * 0.25, y = c.flat ? 3.105 : 3.52;
    if (!c.flat) for (const dx of [-0.33, 0.33]) {
      box(M.metal, x + dx, 3.565, (c.back + c.roofFront) / 2, 0.045, 0.085, 0.07);
    }
    box(M.metal, x, y, (c.back + c.roofFront) / 2, 0.90, 0.065, 0.18);
    box(M.light, x, y - 0.038, (c.back + c.roofFront) / 2, 0.79, 0.018, 0.13);
  }
}

function doorway(row, c, kind) {
  const x = row.entrance.x;
  // The first and third catalog interaction markers are 75 mm beyond their AABB.
  // Preserve the exact AABB, and use its edge as those two thresholds.
  const face = Math.min(row.entrance.z, row.d / 2 - 0.055);
  const floor = 0.045, top = 1.70;
  for (const s of [-1, 1]) box(M.trim, x + s * 0.475, (top + floor) / 2, face - 0.035,
    0.09, top - floor, 0.15);
  box(M.trim, x, top - 0.045, face - 0.035, 0.86, 0.09, 0.15);
  box(M.accent, x, 0.23, face - 0.035, 0.86, 0.37, 0.075);
  box(M.glass, x, 1.0125, face - 0.035, 0.86, 1.195, 0.035);
  for (const dx of [-0.255, 0, 0.255]) box(M.brass, x + dx, 0.99, face - 0.008, 0.018, 1.12, 0.014);
  box(M.brass, x + 0.30, 0.84, face + 0.017, 0.032, 0.23, 0.04);
  box(M.brass, x + 0.30, 0.95, face - 0.008, 0.06, 0.028, 0.045);
  const canopyFront = Math.min(row.d / 2 - 0.012, face + 0.26);
  box(M.roof, x, 1.75, canopyFront - 0.25, 1.35, 0.10, 0.50);
  // Cream edging gives the original solid canopy a striped awning valance.
  for (let j = 0; j < 7; j++) box(j % 2 ? M.trim : M.accent,
    x - 0.58 + j * 0.193, 1.70, canopyFront - 0.015, 0.19, 0.12, 0.035);
  const stepFront = Math.min(row.d / 2, face + 0.30), stepBack = face - 0.25;
  box(M.ground, x, floor / 2, (stepFront + stepBack) / 2, 1.50, floor, stepFront - stepBack);
  box(M.yellow, x, 0.049, stepFront - 0.055, 1.18, 0.012, 0.04);
  box(M.roof, x - 0.62, 1.30, face - 0.015, 0.27, 0.27, 0.06);
  sticker(kind + 8, x - 0.62, 1.30, face + 0.021, 0.23, 0.23);
  box(M.metal, x + 0.58, 1.48, face - 0.035, 0.12, 0.06, 0.13);
  box(M.light, x + 0.58, 1.51, face + 0.015, 0.09, 0.12, 0.08);
  sticker(2, x, 1.48, face - 0.010, 0.29, 0.15);
}

function plant(x, z, floor = 0.12) {
  cylinder(M.pot, x, floor + 0.14, z, 0.16, 0.28, { seg: 8, res: 10 });
  cylinder(M.dark, x, floor + 0.283, z, 0.133, 0.014, { seg: 8, res: 10 });
  pipe(M.leaf, [x, floor + 0.28, z], [x, floor + 0.77, z], 0.018, 6);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4, yy = floor + 0.38 + i * 0.065;
    const q = soft(i % 2 ? M.leaf : M.mint, x + Math.cos(a) * 0.10, yy, z + Math.sin(a) * 0.10,
      0.22, 0.07, 0.105, 0.025);
    transform(q, { rotY: -a * 180 / Math.PI, rotZ: 20, about: [x, yy, z] });
  }
}

function bench(x, z, width = 1.15, floor = 0.12) {
  for (const s of [-1, 1]) {
    box(M.roof, x + s * (width / 2 - 0.12), floor + 0.19, z, 0.07, 0.38, 0.37);
    box(M.roof, x + s * (width / 2 - 0.12), floor + 0.61, z - 0.14, 0.055, 0.46, 0.055);
  }
  for (let j = 0; j < 3; j++) box(M.wood, x, floor + 0.405, z - 0.125 + j * 0.125, width, 0.05, 0.105);
  for (let j = 0; j < 2; j++) box(M.wood, x, floor + 0.60 + j * 0.16, z - 0.14, width, 0.125, 0.04);
}

function utilities(row, c, kind) {
  const z = c.back - 0.065;
  box(M.roof, c.cx, 3.035, z, c.width - 0.12, 0.09, 0.115);
  for (const s of [-1, 1]) {
    const x = c.cx + s * (c.width / 2 - 0.21);
    pipe(M.metal, [x, 0.17, z], [x, 3.04, z], 0.035);
    for (const yy of [0.48, 2.51]) box(M.roof, x, yy, c.back - 0.035, 0.13, 0.065, 0.08);
    pipe(M.metal, [x, 0.17, z], [x - s * 0.16, 0.17, z], 0.035);
  }
  const ax = c.cx + c.width / 2 - 1.05;
  for (const dx of [-0.28, 0.28]) box(M.roof, ax + dx, 0.70, c.back - 0.07, 0.055, 0.18, 0.14);
  soft(M.trim, ax, 1.035, c.back - 0.098, 0.81, 0.52, 0.19);
  cylinder(M.dark, ax + 0.14, 1.035, c.back - 0.201, 0.185, 0.016, { axis: 'z', seg: 12, res: 10 });
  for (let i = 0; i < 5; i++) box(M.metal, ax + 0.14, 0.90 + i * 0.067, c.back - 0.215, 0.31, 0.018, 0.014);
  for (let i = 0; i < 3; i++) box(M.metal, ax - 0.25, 0.96 + i * 0.065, c.back - 0.201, 0.16, 0.018, 0.014);
  const px = c.cx - c.width / 2 + 0.54;
  box(M.accent, px, 0.97, c.back - 0.075, 0.34, 0.43, 0.15);
  sticker(7, px, 0.97, c.back - 0.158, 0.23, 0.27, '-z');
  const bx = row.entrance.x - 0.86, bz = Math.min(c.front + 0.15, row.d / 2 - 0.23);
  const binFloor = bz + 0.175 > c.front ? 0.04 : 0.12;
  soft(M.accent, bx, binFloor + 0.225, bz, 0.31, 0.45, 0.31);
  box(M.roof, bx, binFloor + 0.47, bz, 0.35, 0.055, 0.35);
  box(M.dark, bx, binFloor + 0.475, bz + 0.08, 0.20, 0.025, 0.07);
  sticker(6, bx, binFloor + 0.25, bz + 0.162, 0.24, 0.21);
  const plantX = kind === 0 ? 0.68 : kind === 1 ? 4.13 : kind === 2 ? 3.06 : -0.88;
  plant(plantX, kind === 3 ? -1.81 : c.front - 0.37);
  if (kind === 0) bench(-0.13, -1.79, 1.08);
  if (kind === 1) bench(2.07, 1.16, 1.22);
  if (kind === 2) bench(-1.11, -1.78, 1.16);
  if (kind === 3) bench(0.07, -2.28, 1.14);
}

function platform(c, kind) {
  const [x, z] = c.table;
  box(M.trim, x, 0.6355, z, 3.41, 0.341, kind === 3 ? 1.82 : 1.86);
  for (const sx of [-1, 1]) box(M.roof, x + sx * 1.395, 0.2325, z, 0.233, 0.465, 1.395);
  // Preserve both original contact rails and their 108 mm diameter.
  for (const sz of [-1, 1]) {
    const zz = z + sz * 0.8525;
    pipe(M.roof, [x - 1.395, 1.705, zz], [x + 1.395, 1.705, zz], 0.054);
    for (const sx of [-1, 1]) pipe(M.metal, [x + sx * 1.395, 0.806, zz], [x + sx * 1.395, 1.705, zz], 0.054);
  }
  box(M.accent, x, 0.815, z, 3.22, 0.018, 1.67);
  for (const sx of [-1, 1]) box(M.yellow, x + sx * 1.49, 0.832, z, 0.045, 0.014, 1.67);
  box(M.roof, x, 1.705, z, 0.22, 0.09, 1.60);
  box(M.brass, x, 1.763, z, 0.34, 0.035, 0.48);
  sticker(kind === 3 ? 5 : kind === 1 ? 13 : 12, x, 0.64, z + (kind === 3 ? 0.918 : 0.938), 0.40, 0.20);
  // The original platform stays visually separate from the rail/support assembly.
}

function chargeCabinet(c, kind) {
  const [x, z] = c.cabinet;
  soft(M.roof, x, 0.93, z, 1.86, 1.86, 1.24, 0.035);
  for (const dx of [-0.62, 0, 0.62]) {
    cylinder(M.trim, x + dx, 2.17, z, 0.155, 0.62, { seg: 10, res: 10 });
    cylinder(M.metal, x + dx, 2.495, z, 0.10, 0.03, { seg: 8, res: 10 });
  }
  // Four original thick, separate horizontal cabinet rails.
  for (const yy of [0.418, 0.806, 1.1935, 1.5035]) box(M.trim, x, yy, z + 0.651, 1.705, 0.062, 0.124);
  box(M.dark, x - 0.37, 1.68, z + 0.628, 0.63, 0.25, 0.022);
  sticker(0, x - 0.37, 1.68, z + 0.644, 0.57, 0.20);
  for (let i = 0; i < 3; i++) box(i === 0 ? M.mint : M.yellow, x + 0.18 + i * 0.16, 1.68, z + 0.651, 0.075, 0.075, 0.03);
  const points = kind === 0 ? [[x + 0.74, 1.12, z + 0.64], [x + 0.86, 0.94, z + 0.76],
    [x + 0.86, 0.53, z + 0.88], [x + 0.77, 0.24, z + 0.95], [x + 0.64, 0.24, z + 0.95],
    [x + 0.60, 0.63, z + 0.84]] : [[x + 0.91, 1.12, z + 0.02], [x + 1.09, 0.94, z + 0.16],
    [x + 1.15, 0.53, z + 0.44], [x + 1.08, 0.24, z + 0.66], [x + 0.91, 0.24, z + 0.75],
    [x + 0.84, 0.63, z + 0.62]];
  cable(points, M.roof, 0.054);
  const handleX = x + (kind === 0 ? 0.60 : 0.84), handleZ = z + (kind === 0 ? 0.84 : 0.62);
  soft(M.dark, handleX, 0.78, handleZ, 0.14, 0.32, 0.14);
  box(M.yellow, handleX, 0.82, handleZ + 0.078, 0.09, 0.12, 0.025);
  sticker(kind === 0 ? 12 : 13, x + 0.71, 0.24, z + 0.721, 0.24, 0.21);
  // Visible insulated feed follows the rear wall before reaching the contact rail.
  const [tx, tz] = c.table, routeZ = c.back + 0.37;
  cable([[x, 1.86, z - 0.38], [x, 2.69, z - 0.38], [x, 2.69, routeZ],
    [tx, 2.69, routeZ], [tx, 2.69, tz], [tx, 1.78, tz]], M.roof, 0.033);
  for (const xx of [x, tx]) box(M.metal, xx, 2.69, c.back + 0.27, 0.13, 0.13, 0.23);
}

function truckLane(c) {
  const x = -3.6605;
  for (const dx of [-0.589, 0.589]) box(M.roof, x + dx, 0.2635, -0.415, 0.093, 0.155, 3.72);
  for (let i = 0; i < 7; i++) box(M.wood, x, 0.124, -2.1195 + i * 0.56833, 1.705, 0.124, 0.155);
  box(M.trim, -2.5755, 0.426, -0.415, 0.387, 0.542, 0.93);
  sticker(7, -2.5755, 0.43, 0.057, 0.26, 0.29);
  // Cable tray and visible fasteners make the distinctive inspection rails legible.
  for (const dx of [-0.589, 0.589]) for (let i = 0; i < 7; i++) {
    box(M.metal, x + dx, 0.347, -2.1195 + i * 0.56833, 0.075, 0.018, 0.06);
  }
}

function hydrogen(c) {
  for (const x of [-1.24, 0, 1.24]) {
    cylinder(M.metal, x, 0.115, 1.097, 0.46, 0.08, { seg: 12, res: 10 });
    cylinder(M.accent, x, 1.891, 1.097, 0.434, 3.472, { seg: 12, res: 10 });
    for (const yy of [0.54, 2.84]) cylinder(M.trim, x, yy, 1.097, 0.445, 0.08, { seg: 12, res: 10 });
    cylinder(M.roof, x, 3.689, 1.097, 0.105, 0.124, { seg: 8, res: 10 });
    sticker(14, x, 2.32, 1.537, 0.30, 0.38);
    sticker(7, x, 1.39, 1.537, 0.24, 0.28);
    pipe(M.metal, [x, 0.30, 1.097], [x, 0.30, 0.53], 0.038);
  }
  pipe(M.metal, [-1.24, 0.30, 0.53], [1.24, 0.30, 0.53], 0.038);
  pipe(M.metal, [1.24, 0.30, 0.53], [2.325, 0.30, 0.53], 0.038);
  pipe(M.metal, [2.325, 0.30, 0.53], [2.325, 0.30, 1.407], 0.038);
  box(M.metal, 2.325, 0.1375, 1.717, 0.67, 0.035, 0.67);
  soft(M.trim, 2.325, 1.1235, 1.717, 0.62, 1.937, 0.62, 0.025);
  box(M.roof, 2.325, 1.67, 2.036, 0.45, 0.39, 0.025);
  sticker(1, 2.325, 1.67, 2.055, 0.37, 0.29);
  sticker(4, 2.325, 1.10, 2.035, 0.34, 0.22);
  cylinder(M.roof, 2.325, 1.35, 2.046, 0.105, 0.022, { axis: 'z', seg: 10, res: 10 });
  cylinder(M.trim, 2.325, 1.35, 2.061, 0.077, 0.012, { axis: 'z', seg: 10, res: 10 });
  pipe(M.brass, [2.325, 1.35, 2.075], [2.365, 1.40, 2.075], 0.010, 6);
  cable([[2.59, 1.95, 1.83], [2.76, 1.73, 1.97], [2.79, 0.87, 2.13],
    [2.63, 0.65, 2.30], [2.45, 0.76, 2.25], [2.49, 1.32, 2.04]], M.roof, 0.047);
  box(M.dark, 2.49, 1.40, 2.04, 0.12, 0.26, 0.12);
}

function floorMarkings(c, kind) {
  const x = kind === 0 ? 0.54 : kind === 1 ? 1.32 : kind === 2 ? -2.55 : 0.23;
  const z0 = c.back + 0.65, z1 = kind === 3 ? 0.75 : c.front - 0.22;
  for (const sx of [-1, 1]) box(M.yellow, x + sx * 0.48, 0.123, (z0 + z1) / 2, 0.045, 0.006, z1 - z0);
  for (let i = 0; i < 3; i++) box(M.trim, x, 0.123, z1 - 0.32 - i * 0.19, 0.62, 0.006, 0.075);
  if (kind === 2) {
    // A low, open protection rail leaves the tank silhouettes and labels visible.
    for (const xx of [-1.80, 1.80]) {
      pipe(M.yellow, [xx, 0.12, 1.82], [xx, 0.51, 1.82], 0.045);
      cylinder(M.metal, xx, 0.145, 1.82, 0.105, 0.05, { seg: 8, res: 10 });
    }
    pipe(M.yellow, [-1.80, 0.51, 1.82], [1.80, 0.51, 1.82], 0.045);
  }
}

function batteryRack(c) {
  const x = -2.53085, z = -0.471;
  for (const dx of [-1.1625, 1.1625]) box(M.roof, x + dx, 1.395, z, 0.1085, 2.79, 0.93);
  for (let level = 0; level < 3; level++) {
    const yy = 0.287 + level * 0.93;
    box(M.trim, x, yy, z, 2.325, 0.1085, 0.93);
    for (let col = 0; col < 3; col++) for (let deep = 0; deep < 3; deep++) {
      const xx = x - 0.651 + col * 0.651, zz = z - 0.217 + deep * 0.217;
      box(M.mint, xx, yy + 0.33325, zz, 0.5115, 0.558, 0.05425);
      for (const dx of [-0.15, 0.15]) box(M.brass, xx + dx, yy + 0.63025, zz, 0.075, 0.036, 0.041);
      if (deep === 2) {
        box(M.trim, xx, yy + 0.37, zz + 0.033, 0.034, 0.46, 0.014);
        sticker(15, xx, yy + 0.32, zz + 0.045, 0.37, 0.15);
      }
    }
    box(M.roof, x, yy + 0.08, z + 0.48, 2.325, 0.07, 0.045);
  }
  // The original separate diagnostic plinth, tall controller, and circular tester.
  box(M.roof, 2.553, 0.31, -0.1145, 1.97, 0.62, 1.705);
  box(M.trim, 1.9055, 1.4725, -0.114, 0.465, 1.705, 1.24);
  box(M.accent, 2.9875, 1.124, -0.1145, 1.085, 1.008, 1.007);
  cylinder(M.roof, 2.9875, 1.24, 0.4285, 0.341, 0.093, { axis: 'z', seg: 16, res: 10 });
  cylinder(M.trim, 2.9875, 1.24, 0.483, 0.235, 0.015, { axis: 'z', seg: 12, res: 10 });
  pipe(M.brass, [2.9875, 1.24, 0.499], [3.09, 1.38, 0.499], 0.017, 6);
  box(M.dark, 1.9055, 1.94, 0.514, 0.34, 0.26, 0.018);
  sticker(5, 1.9055, 1.94, 0.529, 0.30, 0.21);
  for (let j = 0; j < 3; j++) box(j === 0 ? M.mint : M.yellow, 1.81 + j * 0.09, 1.64, 0.526, 0.055, 0.055, 0.026);
  cable([[1.91, 1.28, 0.52], [2.16, 1.14, 0.64], [2.36, 0.73, 0.66], [2.64, 0.70, 0.50]], M.roof, 0.035);
}

export default async function makeFacility(row, kind) {
  const c = CONFIG[kind];
  // Full thin forecourt fixes the catalog bounds without changing the original shell.
  box(M.ground, 0, 0.02, 0, row.w, 0.04, row.d, { uv: 2.5, res: 1 });
  box(M.inside, c.cx, 0.08, (c.back + c.front) / 2, c.width, 0.08, c.depth, { res: 1 });
  rearWindows(c); side(c, true, kind); side(c, false, kind); roof(c, kind);
  // A lighter interior lower band reads as a finished room through the open face.
  box(M.inside, c.cx, 0.70, c.back + 0.185, c.width - 0.36, 1.12, 0.012);
  box(M.accent, c.cx, 0.30, c.back + 0.196, c.width - 0.36, 0.10, 0.012);
  doorway(row, c, kind);
  if (kind === 0 || kind === 1) { platform(c, kind); chargeCabinet(c, kind); }
  if (kind === 1) truckLane(c);
  if (kind === 2) hydrogen(c);
  if (kind === 3) { platform(c, kind); batteryRack(c); }
  floorMarkings(c, kind);
  utilities(row, c, kind);
  const materials = [
    { name: 'Clean cream render', color: rgba(P.cream) },
    { name: 'Light interior enamel', color: rgba(P.ivory) },
    { name: 'Ivory frames and canopy edges', color: rgba(P.ivory) },
    { name: 'Blue teal roof and structural tubes', color: rgba(roofColor) },
    { name: 'Facility accent', color: rgba(c.accent) },
    { name: 'Controls and rubber', color: rgba(P.charcoal) },
    { name: 'Original clean opaque jade glazing', color: [0.347, 0.624, 0.558, 1] },
    { name: 'Brass handles and electrical contacts', color: rgba(P.brass) },
    { name: 'Warm safety marking', color: rgba(P.butter) },
    { name: 'Concrete forecourt', texture: 0 },
    { name: 'Pine benches and rail sleepers', texture: 1 },
    { name: 'Matte brushed utility metal', texture: 2 },
    { name: 'Shared Korean facility sign atlas', texture: 3 },
    { name: 'Shared controls and address atlas', texture: 4 },
    { name: 'Mint equipment', color: rgba(P.mint) },
    { name: 'Sage foliage', color: rgba(P.sage) },
    { name: 'Clay plant pots', color: rgba(P.clay) },
    { name: 'Warm diffusers', color: rgba(P.butter) },
    { name: 'Sky office folders', color: rgba(P.sky) },
    { name: 'Peach office folders', color: rgba(P.peach) },
  ];
  return { materials, textures: await textures(), bake: { strength: 0.15 } };
}
