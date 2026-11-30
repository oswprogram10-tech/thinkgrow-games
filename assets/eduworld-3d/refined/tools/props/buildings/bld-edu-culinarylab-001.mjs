// Culinary academy practice wing: retain the original compact flat-roof mass and
// playful pastry roof pieces, while dressing it as a lived-in Korean lesson building.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, brickTexture, roofTexture,
  glassTexture, concreteTexture, drawing,
} from '../../style.mjs';

const M = {
  wall: 0, brick: 1, roof: 2, glass: 3, atlas: 4, paving: 5,
  trim: 6, teal: 7, blush: 8, navy: 9, ivory: 10, cream: 11,
  steel: 12, brass: 13, wood: 14, clay: 15, dark: 16, leaf: 17,
  soil: 18, red: 19, butter: 20, light: 21, pink: 22, cocoa: 23,
};

const rgb = (c) => [...c.map((n) => n / 255), 1];
const C = Object.fromEntries([
  ...Object.entries(P), ['wood', WOODS.oak.base], ['walnut', WOODS.walnut.base], ['red', P.clay],
].map(([k, v]) => [k, `rgb(${v.join(',')})`]));
const soft = { seg: 1, res: 0.34 };

const CELL = {
  sign: [0, 0, 512, 112],
  display: [0, 122, 246, 176],
  classroom: [266, 122, 246, 176],
  pastry: [0, 308, 246, 192],
  open: [266, 308, 112, 82],
  number: [390, 308, 122, 82],
};

function patch(material, x, y, z, w, h, cell, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  const [u, v, rw, rh] = CELL[cell];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? (v + n * rh) / 512 : (u + n * rw) / 512));
  return p;
}

function frontWindow(x, y, w, h, scene = null) {
  box(M.dark, x, y, 2.16, w + 0.14, h + 0.14, 0.12);
  box(M.ivory, x, y, 2.238, w, h, 0.035);
  if (scene) patch(M.atlas, x, y, 2.262, w - 0.06, h - 0.06, scene);
  else decal(M.glass, x, y, 2.262, w - 0.06, h - 0.06, '+z');
  box(M.teal, x, y, 2.282, 0.035, h - 0.03, 0.026);
  box(M.teal, x, y, 2.282, w - 0.03, 0.035, 0.026);
  box(M.paving, x, y - h / 2 - 0.06, 2.29, w + 0.18, 0.085, 0.15);
  box(M.cream, x, y + h / 2 + 0.05, 2.29, w + 0.14, 0.055, 0.14);
}

function sideWindow(x, y, z, w, h, facing, scene = null) {
  const s = facing === '+x' ? 1 : -1;
  box(M.dark, x, y, z, 0.10, h + 0.14, w + 0.14);
  box(M.ivory, x + s * 0.055, y, z, 0.035, h, w);
  if (scene) patch(M.atlas, x + s * 0.078, y, z, w - 0.06, h - 0.06, scene, facing);
  else decal(M.glass, x + s * 0.078, y, z, w - 0.06, h - 0.06, facing);
  box(M.teal, x + s * 0.085, y, z, 0.026, h - 0.03, 0.035);
  box(M.teal, x + s * 0.085, y, z, 0.026, 0.035, w - 0.03);
  box(M.paving, x + s * 0.10, y - h / 2 - 0.06, z, 0.15, 0.085, w + 0.18);
}

function backWindow(x, y, w, h, scene = null) {
  box(M.dark, x, y, -2.265, w + 0.14, h + 0.14, 0.12);
  box(M.ivory, x, y, -2.338, w, h, 0.035);
  if (scene) patch(M.atlas, x, y, -2.362, w - 0.06, h - 0.06, scene, '-z');
  else decal(M.glass, x, y, -2.362, w - 0.06, h - 0.06, '-z');
  box(M.teal, x, y, -2.382, 0.035, h - 0.03, 0.026);
  box(M.teal, x, y, -2.382, w - 0.03, 0.035, 0.026);
  box(M.paving, x, y - h / 2 - 0.06, -2.35, w + 0.18, 0.085, 0.15);
}

function pipe(x, z, side = 1) {
  cylinder(M.teal, x, 1.98, z, 0.035, 3.20, { seg: 8, res: 0.5 });
  box(M.teal, x, 3.61, z + side * 0.035, 0.12, 0.08, 0.16);
  box(M.teal, x - side * 0.06, 3.65, z + 0.02, 0.14, 0.08, 0.12);
  for (const y of [0.58, 1.72, 2.84]) box(M.brass, x, y, z, 0.085, 0.035, 0.085);
}

function lamp(x, y, z, facing = '+z') {
  const s = facing === '+z' ? 1 : -1;
  box(M.dark, x, y, z, 0.16, 0.24, 0.06);
  box(M.brass, x, y - 0.02, z + s * 0.042, 0.11, 0.13, 0.025);
  box(M.light, x, y - 0.02, z + s * 0.057, 0.07, 0.08, 0.009);
}

function planter(x, z, flower = false) {
  roundedBox(M.clay, x, 0.27, z, 0.38, 0.34, 0.38, 0.035, soft);
  cylinder(M.soil, x, 0.46, z, 0.14, 0.025, { seg: 8, res: 0.08 });
  for (const [dx, dz, h, s] of [[-0.09, 0.01, 0.30, 0.20], [0.08, -0.03, 0.42, 0.22], [0.01, 0.08, 0.25, 0.18]]) {
    box(M.wood, x + dx, 0.50 + h / 2, z + dz, 0.025, h, 0.025);
    roundedBox(M.leaf, x + dx, 0.55 + h, z + dz, s, 0.24, s, 0.055, soft);
  }
  if (flower) {
    cylinder(M.pink, x - 0.08, 0.99, z + 0.02, 0.06, 0.035, { seg: 6, res: 0.08 });
    cylinder(M.brass, x - 0.08, 1.015, z + 0.02, 0.018, 0.018, { seg: 6, res: 0.08 });
  }
}

function benchAndBins() {
  // A shallow rear bench is kept inside the lot, so it reads from the back camera.
  for (const x of [-1.86, -0.62]) {
    box(M.dark, x, 0.31, -2.28, 0.08, 0.45, 0.10);
    box(M.dark, x, 0.75, -2.28, 0.07, 0.78, 0.07);
  }
  box(M.wood, -1.24, 0.54, -2.28, 1.48, 0.10, 0.16);
  box(M.wood, -1.24, 0.84, -2.28, 1.48, 0.07, 0.07);
  for (const [x, mat] of [[0.78, M.teal], [1.22, M.blush]]) {
    roundedBox(mat, x, 0.42, -2.28, 0.30, 0.64, 0.34, 0.035, soft);
    box(M.steel, x, 0.755, -2.28, 0.27, 0.04, 0.31);
    box(M.dark, x, 0.78, -2.28, 0.13, 0.018, 0.10);
  }
}

function bicycleRack() {
  box(M.steel, 2.27, 0.18, 0.66, 0.07, 0.12, 1.12);
  box(M.steel, 2.32, 0.62, 0.12, 0.035, 0.76, 0.035);
  box(M.steel, 2.32, 0.62, 0.84, 0.035, 0.76, 0.035);
  for (const z of [0.25, 0.58, 0.91]) box(M.brass, 2.33, 0.32, z, 0.04, 0.07, 0.08);
}

function windowAwning(x, w) {
  roundedBox(M.dark, x, 1.88, 2.25, w + 0.18, 0.08, 0.36, 0.018, soft);
  for (let i = 0; i < 7; i++) {
    box(i % 2 ? M.ivory : M.blush, x - (w + 0.12) / 2 + 0.09 + i * (w + 0.12) / 7,
      1.84, 2.41, (w + 0.12) / 7 - 0.012, 0.06, 0.035);
  }
  box(M.brass, x - (w + 0.16) / 2, 1.79, 2.41, 0.035, 0.18, 0.04);
  box(M.brass, x + (w + 0.16) / 2, 1.79, 2.41, 0.035, 0.18, 0.04);
}

function acUnit() {
  // Compact outdoor condenser on the right service wall, with a visible grille and cable.
  box(M.steel, 2.50, 2.18, -0.08, 0.22, 0.56, 0.82);
  box(M.dark, 2.618, 2.18, -0.08, 0.018, 0.39, 0.58);
  for (const y of [2.02, 2.10, 2.18, 2.26, 2.34]) box(M.ivory, 2.632, y, -0.08, 0.018, 0.025, 0.54);
  box(M.dark, 2.50, 1.86, -0.08, 0.30, 0.08, 0.10);
  box(M.dark, 2.50, 1.85, 0.27, 0.30, 0.08, 0.10);
  box(M.steel, 2.51, 2.49, -0.08, 0.05, 0.05, 0.08);
}

function menuBoard() {
  // A small A-frame recipe board sits beside the entrance, inside the lot line.
  box(M.wood, -2.10, 0.42, 2.28, 0.045, 0.84, 0.045);
  box(M.wood, -1.62, 0.42, 2.28, 0.045, 0.84, 0.045);
  box(M.dark, -1.86, 0.52, 2.31, 0.50, 0.68, 0.035);
  patch(M.atlas, -1.86, 0.52, 2.335, 0.44, 0.60, 'number');
  box(M.brass, -1.86, 0.18, 2.28, 0.58, 0.04, 0.07);
}

// A tapered kit cylinder gives frosting, wrappers and cones a clear silhouette
// without spending the town's vertex budget on many tiny bevel rings.
function pastryTaper(material, x, z, bottom, top, r0, r1, seg = 12) {
  const h = top - bottom, cy = (bottom + top) / 2;
  const p = cylinder(material, x, cy, z, 1, h, { seg, res: h });
  const slope = (r0 - r1) / h, n = Math.hypot(1, slope);
  for (let i = 0; i < p.positions.length; i += 3) {
    const t = (p.positions[i + 1] - bottom) / h, r = r0 + (r1 - r0) * t;
    p.positions[i] = x + (p.positions[i] - x) * r;
    p.positions[i + 2] = z + (p.positions[i + 2] - z) * r;
    if (p.normals[i + 1] === 0) {
      p.normals[i] /= n;
      p.normals[i + 1] = slope / n;
      p.normals[i + 2] /= n;
    }
  }
  p.box = {
    min: [x - Math.max(r0, r1), bottom, z - Math.max(r0, r1)],
    max: [x + Math.max(r0, r1), top, z + Math.max(r0, r1)],
  };
}

function rooftopPastries() {
  // The original's oversized pastries are the landmark, rather than roof vents.
  // All three sit on the roof at 3.98 m; the cherry stem fixes the 5.84 m height.
  const x = -0.95, z = 0.40;
  cylinder(M.brass, x, 4.02, z, 0.69, 0.08, { seg: 12, res: 1 });
  pastryTaper(M.cocoa, x, z, 4.06, 4.87, 0.52, 0.86);
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI * 2 / 10;
    const rib = box(M.clay, 0, 0, 0, 0.055, 0.77, 0.045);
    transform(rib, { rotZ: -Math.atan2(0.34, 0.81) * 180 / Math.PI });
    transform(rib, { rotY: -a * 180 / Math.PI, move: [x + Math.cos(a) * 0.696, 4.465, z + Math.sin(a) * 0.696] });
  }
  cylinder(M.butter, x, 4.90, z, 0.90, 0.08, { seg: 12, res: 1, bevel: 0.018 });
  pastryTaper(M.ivory, x, z, 4.94, 5.18, 0.91, 0.73);
  pastryTaper(M.ivory, x, z, 5.18, 5.41, 0.73, 0.38);
  pastryTaper(M.ivory, x, z, 5.41, 5.56, 0.38, 0.12);
  cylinder(M.red, x, 5.66, z, 0.15, 0.28, { seg: 10, res: 1, bevel: 0.11 });
  cylinder(M.cocoa, x, 5.815, z, 0.032, 0.05, { seg: 6, res: 1 });

  // Pink lower sponge, mint upper tier, thick icing and a strawberry peak.
  const cx = 0.95, cz = 0.67;
  cylinder(M.brass, cx, 4.03, cz, 0.75, 0.10, { seg: 12, res: 1 });
  cylinder(M.blush, cx, 4.38, cz, 0.68, 0.60, { seg: 12, res: 1, bevel: 0.025 });
  cylinder(M.ivory, cx, 4.735, cz, 0.73, 0.11, { seg: 12, res: 1, bevel: 0.025 });
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const drip = box(M.ivory, 0, 0, 0, 0.09, i % 2 ? 0.15 : 0.20, 0.045);
    transform(drip, { rotY: a * 180 / Math.PI, move: [cx + Math.sin(a) * 0.68, 4.65, cz + Math.cos(a) * 0.68] });
  }
  cylinder(M.teal, cx, 5.045, cz, 0.45, 0.51, { seg: 12, res: 1, bevel: 0.02 });
  cylinder(M.ivory, cx, 5.35, cz, 0.49, 0.10, { seg: 12, res: 1, bevel: 0.02 });
  pastryTaper(M.red, cx, cz, 5.40, 5.70, 0.17, 0.012);

  // A third, rainbow piping-cone sculpture remains separate from both cakes.
  const tx = 1.20, tz = -1.10;
  cylinder(M.brass, tx, 4.02, tz, 0.51, 0.08, { seg: 10, res: 1 });
  pastryTaper(M.blush, tx, tz, 4.06, 4.45, 0.48, 0.35, 10);
  pastryTaper(M.teal, tx, tz, 4.45, 4.81, 0.35, 0.25, 10);
  cylinder(M.ivory, tx, 4.45, tz, 0.355, 0.04, { seg: 10, res: 1 });
  pastryTaper(M.butter, tx, tz, 4.81, 5.12, 0.25, 0.13, 10);
  pastryTaper(M.red, tx, tz, 5.12, 5.40, 0.13, 0.008, 10);
}

function roofVent(x, z) {
  cylinder(M.steel, x, 4.16, z, 0.10, 0.42, { seg: 8, res: 0.08, bevel: 0.02 });
  cylinder(M.navy, x, 4.39, z, 0.15, 0.06, { seg: 8, res: 0.03, bevel: 0.01 });
  box(M.brass, x, 4.44, z, 0.20, 0.035, 0.20);
}

function atlasSvg() {
  const text = (x, y, size, str, fill = C.charcoal, anchor = 'middle') =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${str}</text>`;
  const pastry = (x, y, r, fill = C.peach) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${C.brass}" stroke-width="5"/><path d="M${x - r * 0.55} ${y - r * 0.1} Q${x} ${y - r * 0.65} ${x + r * 0.55} ${y - r * 0.1}" fill="none" stroke="${C.ivory}" stroke-width="6"/>`;
  const windowBase = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C.sky}"/><path d="M${x + 8} ${y + 8} L${x + w * 0.56} ${y + 8} L${x + 8} ${y + h * 0.56}Z" fill="${C.white}" opacity=".35"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" font-family="WenQuanYi Zen Hei">
    <rect width="512" height="512" fill="${C.ivory}"/>
    <rect x="4" y="4" width="504" height="104" rx="14" fill="${C.navy}" stroke="${C.brass}" stroke-width="5"/>
    ${text(256, 51, 35, '조리학원 제과제빵 실습동', C.ivory)}${text(256, 84, 18, '오늘도 맛있는 수업  ·  COOKING LAB', C.butter)}
    <g>${windowBase(0, 122, 246, 176)}<rect x="14" y="142" width="218" height="35" fill="${C.wood}"/><rect x="14" y="173" width="218" height="8" fill="${C.brass}"/>
      ${pastry(49, 157, 20, C.peach)}${pastry(101, 157, 20, C.sage)}${pastry(153, 157, 20, C.butter)}
      <rect x="20" y="204" width="200" height="57" fill="${C.walnut}"/><path d="M28 216H212M28 232H212M28 248H212" stroke="${C.brass}" stroke-width="4"/>
      ${pastry(53, 231, 12, C.blush)}${pastry(109, 231, 12, C.peach)}${pastry(165, 231, 12, C.sage)}${text(123, 282, 14, '오늘의 구움과자', C.ivory)}</g>
    <g>${windowBase(266, 122, 246, 176)}<rect x="281" y="142" width="216" height="30" fill="${C.ivory}" stroke="${C.brass}" stroke-width="4"/><rect x="286" y="179" width="205" height="68" fill="${C.sage}"/>
      <path d="M300 196H470M300 218H470" stroke="${C.wood}" stroke-width="5"/><rect x="310" y="190" width="36" height="25" fill="${C.steel}"/><rect x="362" y="190" width="36" height="25" fill="${C.steel}"/><rect x="414" y="190" width="36" height="25" fill="${C.steel}"/>
      ${text(389, 162, 19, '제과제빵 실습실', C.navy)}${text(389, 270, 14, '반죽 · 오븐 · 데코레이션', C.navy)}</g>
    <g>${windowBase(0, 308, 246, 192)}<rect x="16" y="326" width="214" height="38" fill="${C.wood}"/><rect x="16" y="357" width="214" height="7" fill="${C.brass}"/>
      ${pastry(55, 346, 14, C.peach)}${pastry(101, 346, 14, C.blush)}${pastry(147, 346, 14, C.butter)}${text(123, 389, 17, '따뜻한 오븐실', C.navy)}
      <rect x="28" y="414" width="190" height="58" fill="${C.ivory}" stroke="${C.teal}" stroke-width="4"/><path d="M48 442 Q72 411 96 442 M116 442 Q140 411 164 442 M184 442 Q196 418 208 442" fill="none" stroke="${C.clay}" stroke-width="8"/>${text(123, 493, 13, '학생 작품 전시', C.teal)}</g>
    <g><rect x="266" y="308" width="112" height="82" rx="8" fill="${C.cream}" stroke="${C.red}" stroke-width="5"/>${text(322, 358, 25, '영업중', C.red)}</g>
    <g><rect x="390" y="308" width="122" height="82" rx="8" fill="${C.navy}" stroke="${C.brass}" stroke-width="5"/>${text(451, 357, 28, '12-3', C.ivory)}</g>
    <text x="322" y="426" font-size="17" fill="${C.navy}" text-anchor="middle">안전 · 위생 · 즐거운 조리</text><path d="M276 452H502" stroke="${C.teal}" stroke-width="5"/><circle cx="306" cy="474" r="18" fill="${C.peach}"/><circle cx="364" cy="474" r="18" fill="${C.sage}"/><circle cx="422" cy="474" r="18" fill="${C.butter}"/><circle cx="480" cy="474" r="18" fill="${C.blush}"/>
  </svg>`;
}

export default async function make(row) {
  // The plinth fixes the catalog footprint and keeps every street prop grounded.
  box(M.paving, 0, 0.06, 0, row.w, 0.12, row.d, { uv: 1.1, res: 1 });
  box(M.brick, 0, 0.37, -0.05, 4.88, 0.50, 4.40, { uv: 0.85 });
  box(M.wall, 0, 1.20, -0.05, 4.82, 1.55, 4.34, { uv: 1.25, res: 0.78 });
  box(M.teal, 0, 2.01, -0.05, 4.93, 0.10, 4.46);
  box(M.blush, 0, 2.09, -0.05, 4.92, 0.08, 4.45);
  box(M.wall, 0, 2.82, -0.05, 4.82, 1.42, 4.34, { uv: 1.25, res: 0.78 });
  box(M.teal, 0, 3.58, -0.05, 4.93, 0.09, 4.46);
  box(M.cream, 0, 3.68, -0.05, 4.98, 0.12, 4.52);
  box(M.roof, 0, 3.80, -0.05, 5.00, 0.22, 4.56, { uv: 1.1, res: 1.1 });
  box(M.dark, 0, 3.94, -0.05, 5.02, 0.08, 4.58);

  // Front display windows and the high practice-room windows echo the old facade rhythm.
  frontWindow(-1.53, 1.23, 1.28, 1.08, 'display');
  frontWindow(1.23, 1.23, 1.10, 1.08, 'pastry');
  windowAwning(-1.53, 1.30);
  windowAwning(1.23, 1.12);
  frontWindow(-1.55, 3.08, 1.02, 0.62, 'classroom');
  frontWindow(1.15, 3.08, 1.02, 0.62, 'classroom');

  // Large Korean sign, placed between the two floors as on the original.
  roundedBox(M.dark, 0, 2.48, 2.195, 4.12, 0.58, 0.19, 0.035, { seg: 1, res: 1 });
  roundedBox(M.teal, 0, 2.48, 2.30, 4.02, 0.48, 0.035, 0.025, { seg: 1, res: 1 });
  patch(M.atlas, 0, 2.48, 2.325, 3.94, 0.42, 'sign');
  for (const x of [-1.90, 1.90]) box(M.brass, x, 2.48, 2.34, 0.035, 0.37, 0.018);

  // Glazed front door sits on the catalog entrance line, with a warm lamp and address plate.
  box(M.dark, 0, 1.18, 2.30, 1.20, 2.22, 0.13);
  box(M.ivory, 0, 1.18, 2.375, 1.08, 2.10, 0.045);
  box(M.teal, 0, 1.19, 2.405, 0.98, 2.00, 0.035);
  decal(M.glass, 0, 1.53, 2.432, 0.72, 1.22, '+z');
  box(M.teal, 0, 0.73, 2.42, 0.88, 0.07, 0.025);
  box(M.brass, 0.35, 1.28, 2.425, 0.035, 0.40, 0.03);
  box(M.brass, 0.35, 1.28, 2.425, 0.10, 0.07, 0.045);
  patch(M.atlas, 0, 1.98, 2.434, 0.46, 0.20, 'open');
  box(M.navy, 0.80, 1.92, 2.20, 0.46, 0.26, 0.13);
  patch(M.atlas, 0.80, 1.92, 2.27, 0.42, 0.22, 'number');
  lamp(-0.78, 2.06, 2.15);
  // Two shallow steps and a tightly contained canopy give the threshold a believable landing.
  box(M.paving, 0, 0.17, 2.18, 1.45, 0.10, 0.24);
  box(M.paving, 0, 0.27, 2.32, 1.30, 0.18, 0.26);
  box(M.cream, 0, 0.38, 2.32, 1.32, 0.035, 0.26);
  roundedBox(M.dark, 0, 2.40, 2.30, 1.40, 0.09, 0.26, 0.02, soft);
  for (let i = 0; i < 8; i++) box(i % 2 ? M.ivory : M.blush, -0.70 + i * 0.20, 2.35, 2.395, 0.19, 0.045, 0.09);

  // Side and rear glazing shows occupied lesson rooms from the back camera too.
  sideWindow(-2.42, 1.22, -0.92, 0.82, 0.86, '-x', 'classroom');
  sideWindow(-2.42, 1.22, 0.68, 0.82, 0.86, '-x');
  sideWindow(2.42, 1.22, -0.82, 0.84, 0.88, '+x', 'display');
  sideWindow(2.42, 3.04, 0.42, 0.78, 0.62, '+x', 'classroom');
  backWindow(-1.38, 1.22, 1.02, 0.86, 'pastry');
  backWindow(0.18, 1.22, 1.02, 0.86);
  backWindow(-1.28, 3.08, 0.92, 0.62, 'classroom');
  backWindow(0.25, 3.08, 0.92, 0.62, 'classroom');
  box(M.dark, 1.45, 1.15, -2.30, 0.90, 2.05, 0.12);
  box(M.brass, 1.73, 1.15, -2.38, 0.045, 0.42, 0.025);
  patch(M.atlas, 1.45, 1.88, -2.382, 0.38, 0.20, 'number', '-z');
  pipe(-2.38, -1.86, -1);
  pipe(2.38, 1.54, 1);

  // Roofline utility details: two exhaust caps belong to the practice kitchens.
  roofVent(-1.95, -1.72);
  roofVent(2.02, -1.75);
  rooftopPastries();

  // Small street furniture completes the service side without changing the footprint.
  planter(-2.16, 1.93, true);
  planter(1.94, 1.94, false);
  bicycleRack();
  menuBoard();
  acUnit();
  benchAndBins();

  const materials = [
    { name: 'Warm cream plaster', texture: 0 },
    { name: 'Soft brick base', texture: 1 },
    { name: 'Charcoal tiled roof', texture: 2 },
    { name: 'Opaque reflected glass', texture: 3 },
    { name: 'Culinary signs and lesson scenes', texture: 4 },
    { name: 'Concrete paving', texture: 5 },
    ...[
      ['trim', 'ivory'], ['teal', 'teal'], ['blush', 'blush'], ['navy', 'navy'],
      ['ivory', 'ivory'], ['cream', 'cream'], ['steel', 'steel'], ['brass', 'brass'],
      ['wood', 'sand'], ['clay', 'clay'], ['dark', 'charcoal'], ['leaf', 'sage'],
      ['soil', 'charcoal'], ['red', 'clay'], ['butter', 'butter'], ['light', 'butter'],
      ['pink', 'blush'],
    ].map(([name, key]) => ({ name, color: rgb(P[key]) })),
    { name: 'Cocoa cupcake wrapper', color: rgb(WOODS.walnut.base) },
  ];
  const textures = [
    await plasterTexture(P.cream, { size: 256 }),
    await brickTexture(P.clay, { rows: 10, size: 256 }),
    await roofTexture(P.charcoal, { rows: 7, size: 256 }),
    await glassTexture({ tint: P.sky, size: 128 }),
    await drawing(atlasSvg(), 512, 512),
    await concreteTexture(P.warmGrey, { size: 128, joint: 0.25 }),
  ];
  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.50 } };
}
