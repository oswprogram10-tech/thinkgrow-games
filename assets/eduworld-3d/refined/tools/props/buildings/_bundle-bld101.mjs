// Neighbourhood gymnastics halls. Preserve A's parapet and B's transverse
// gable, their projecting entrance pavilions, high windows and green canopies.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, drawing, woodTexture, brickTexture, concreteTexture,
} from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const linear = c => [...c.map(v => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const css = c => `rgb(${c.join(',')})`;
const tube = (m, x, y, z, r, h, axis = 'y', seg = 8) =>
  cylinder(m, x, y, z, r, h, { axis, seg, res: 10 });
const soft = (m, x, y, z, w, h, d, r = 0.018) =>
  roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10 });

// The same six texture images are generated for both variants. Glass and
// large plaster faces use flat colours, with no noise or painted reflections.
async function sharedTextures() {
  const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="192">
    <rect width="512" height="192" rx="8" fill="${css(P.teal)}"/>
    <rect x="6" y="6" width="500" height="180" rx="6" fill="none" stroke="${css(P.cream)}" stroke-width="3"/>
    <circle cx="83" cy="62" r="45" fill="${css(P.cream)}"/>
    <g fill="none" stroke="${css(P.navy)}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="87" cy="37" r="8" fill="${css(P.navy)}" stroke="none"/>
      <path d="M83 52 L75 71 L49 83 M80 60 L105 55 L117 36 M75 71 L99 89 L115 89"/>
    </g>
    <text x="317" y="79" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="58" font-weight="bold" fill="${css(P.ivory)}">체조훈련장</text>
    <text x="317" y="116" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="${css(P.butter)}">마음껏 몸을 펼쳐요</text>
    <path d="M38 136 H474" stroke="${css(P.butter)}" stroke-width="3"/>
  </svg>`, 512, 192);
  const atlas = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${css(P.ivory)}"/>
    <g stroke="${css(P.teal)}" stroke-width="3" fill="none">
      <rect x="3" y="3" width="122" height="58" rx="5"/><rect x="131" y="3" width="122" height="58" rx="5"/>
      <rect x="3" y="67" width="122" height="58" rx="4"/><rect x="131" y="67" width="122" height="58" rx="4"/>
      <rect x="3" y="131" width="122" height="58" rx="4"/><rect x="131" y="131" width="122" height="58" rx="4"/>
    </g>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${css(P.navy)}">
      <text x="64" y="43" font-size="33">12-1</text><text x="192" y="43" font-size="33">12-2</text>
      <text x="64" y="94" font-size="20">수업 안내</text><text x="64" y="116" font-size="14">09:00 - 18:00</text>
      <text x="192" y="94" font-size="20">함께 체조!</text><text x="192" y="116" font-size="13">어린이 · 청소년</text>
      <text x="64" y="157" font-size="19">환영합니다</text><text x="64" y="178" font-size="14">신발을 털어 주세요</text>
      <text x="192" y="156" font-size="20">관계자 출입</text><text x="192" y="178" font-size="13">사용 후 문을 닫아 주세요</text>
      <text x="64" y="225" font-size="19">재활용</text><text x="64" y="246" font-size="13">깨끗한 우리 동네</text>
      <text x="192" y="225" font-size="19">오늘도 도전!</text><text x="192" y="246" font-size="13">준비 운동부터</text>
    </g>
  </svg>`, 256, 256);
  const sports = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="252" height="96">
    <rect width="252" height="96" fill="${css(P.cream)}"/>
    <g fill="none" stroke="${css(P.teal.map(v => Math.round(v * 0.62)))}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="42" cy="22" r="6" fill="${css(P.teal.map(v => Math.round(v * 0.62)))}" stroke="none"/>
      <path d="M42 34 L42 52 M22 38 L42 41 L63 30 M42 52 L27 73 M42 52 L61 72"/>
      <circle cx="127" cy="23" r="6" fill="${css(P.teal.map(v => Math.round(v * 0.62)))}" stroke="none"/>
      <path d="M125 35 L119 51 L99 58 M122 43 L144 43 L153 28 M119 51 L137 69 L154 69"/>
      <circle cx="209" cy="35" r="6" fill="${css(P.teal.map(v => Math.round(v * 0.62)))}" stroke="none"/>
      <path d="M205 47 L192 61 L184 76 M193 58 L213 65 L232 61 M205 48 L228 41 M191 60 L173 47"/>
    </g>
    <g stroke="${css(P.clay)}" stroke-width="3"><path d="M19 85 H66 M102 85 H150 M185 85 H234"/></g>
  </svg>`, 252, 96);
  return [sign, atlas,
    await woodTexture('oak', { size: 128, marks: false }),
    await brickTexture(P.sand, { size: 128, rows: 8, mortar: P.cream }),
    await concreteTexture(P.sand, { size: 128, joint: 0 }),
    sports,
  ];
}

function card(m, x, y, z, w, h, face, index) {
  const p = decal(m, x, y, z, w, h, face);
  const u = (index % 2) / 2, v = Math.floor(index / 2) / 4;
  p.uvs = [u, v + 0.25, u + 0.5, v + 0.25, u + 0.5, v, u, v];
  return p;
}

function pot(M, x, z, scale = 1, flower = false) {
  const r = 0.16 * scale, h = 0.27 * scale;
  tube(M.clay, x, h / 2, z, r, h);
  tube(M.cream, x, h - 0.027 * scale, z, r + 0.018 * scale, 0.045 * scale);
  tube(M.soil, x, h + 0.001, z, r * 0.85, 0.012);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.3;
    const xx = x + Math.cos(a) * 0.075 * scale;
    const zz = z + Math.sin(a) * 0.075 * scale;
    const yy = h + (0.10 + (i % 2) * 0.08) * scale;
    box(M.leaf, xx, h + 0.11 * scale, zz, 0.022, 0.22 * scale, 0.022);
    const p = soft(M.leaf, xx, yy, zz, 0.15 * scale, 0.065 * scale, 0.08 * scale);
    transform(p, { rotZ: (i % 2 ? 1 : -1) * 26, about: [xx, yy, zz] });
    if (flower) tube(i % 2 ? M.butter : M.blush, xx, yy + 0.075 * scale, zz, 0.055 * scale, 0.06 * scale);
  }
}

function bench(M, x, z, width = 1.15) {
  for (const sx of [-1, 1]) {
    box(M.metal, x + sx * (width / 2 - 0.13), 0.215, z, 0.065, 0.43, 0.38);
    box(M.metal, x + sx * (width / 2 - 0.13), 0.52, z - 0.16, 0.04, 0.45, 0.045);
  }
  for (let i = 0; i < 3; i++) soft(M.wood, x, 0.43, z - 0.13 + i * 0.13, width, 0.055, 0.115, 0.009);
  for (let i = 0; i < 2; i++) soft(M.wood, x, 0.59 + i * 0.13, z - 0.16, width, 0.105, 0.05, 0.008);
}

function bin(M, x, z) {
  soft(M.accent, x, 0.29, z, 0.37, 0.58, 0.34, 0.035);
  soft(M.metal, x, 0.605, z, 0.41, 0.065, 0.38, 0.014);
  box(M.dark, x, 0.62, z + 0.055, 0.24, 0.038, 0.10);
  card(M.notices, x, 0.37, z + 0.172, 0.29, 0.145, '+z', 6);
}

function wallLamp(M, x, y, z, sign = 1) {
  box(M.metal, x, y, z + sign * 0.018, 0.13, 0.22, 0.04);
  box(M.metal, x, y + 0.04, z + sign * 0.085, 0.055, 0.045, 0.15);
  soft(M.butter, x, y - 0.015, z + sign * 0.13, 0.135, 0.14, 0.07, 0.016);
  box(M.metal, x, y + 0.07, z + sign * 0.13, 0.16, 0.035, 0.10);
}

function serviceDoor(M, x, wallZ) {
  // The door, frame and small step all connect to the rear wall.
  box(M.cream, x, 1.10, wallZ - 0.035, 0.98, 1.84, 0.07);
  box(M.accent, x, 1.07, wallZ - 0.077, 0.80, 1.68, 0.035);
  for (const sy of [0.51, 1.20]) box(M.trim, x, sy, wallZ - 0.098, 0.65, 0.45, 0.013);
  box(M.stone, x, 0.085, wallZ - 0.085, 1.03, 0.17, 0.17);
  box(M.brass, x - 0.26, 1.04, wallZ - 0.123, 0.045, 0.22, 0.035);
  card(M.notices, x, 1.57, wallZ - 0.101, 0.58, 0.27, '-z', 5);
  wallLamp(M, x + 0.67, 1.93, wallZ, -1);
}

function airConditioner(M, x, wallZ, y) {
  for (const sx of [-1, 1]) {
    box(M.metal, x + sx * 0.32, y - 0.30, wallZ - 0.085, 0.045, 0.07, 0.17);
    box(M.metal, x + sx * 0.32, y - 0.23, wallZ - 0.025, 0.045, 0.20, 0.045);
  }
  soft(M.cream, x, y, wallZ - 0.085, 0.96, 0.51, 0.14, 0.018);
  tube(M.metal, x - 0.17, y, wallZ - 0.162, 0.187, 0.014, 'z', 12);
  tube(M.steel, x - 0.17, y, wallZ - 0.173, 0.157, 0.012, 'z', 12);
  for (let i = -2; i <= 2; i++) {
    box(M.metal, x - 0.17, y + i * 0.052, wallZ - 0.184, 0.29, 0.015, 0.01);
    box(M.metal, x - 0.17 + i * 0.052, y, wallZ - 0.187, 0.015, 0.29, 0.01);
  }
  for (let i = 0; i < 5; i++) box(M.metal, x + 0.28, y - 0.12 + i * 0.055, wallZ - 0.17, 0.19, 0.016, 0.015);
  // Refrigerant trunking runs from the body into the wall.
  box(M.cream, x + 0.53, y - 0.20, wallZ - 0.035, 0.055, 0.55, 0.06);
}

function sideWindow(M, wallX, z, width) {
  const y = 2.39, h = 0.78, f = 0.065;
  // Frames are rings rather than opaque boxes behind the complete pane.
  for (const sy of [-1, 1]) box(M.cream, wallX + 0.0365, y + sy * (h - f) / 2, z, 0.075, f, width);
  for (const sz of [-1, 1]) box(M.cream, wallX + 0.0365, y, z + sz * (width - f) / 2, 0.075, h - 2 * f, f);
  box(M.glass, wallX + 0.087, y, z, 0.036, h - 2 * f, width - 2 * f);
  box(M.cream, wallX + 0.113, y, z, 0.024, h - 2 * f, 0.035);
  box(M.cream, wallX + 0.113, y - 0.047, z, 0.024, 0.035, width - 2 * f);
  box(M.cream, wallX + 0.100, 1.995, z, 0.19, 0.07, width + 0.09);
  // A wooden gymnastics wall bar and rolled mat sit on the room side.
  for (const sz of [-1, 1]) box(M.wood, wallX - 0.09, 2.38, z + sz * width * 0.29, 0.045, 0.48, 0.035);
  for (let i = 0; i < 3; i++) box(M.wood, wallX - 0.08, 2.22 + i * 0.13, z, 0.04, 0.035, width * 0.61);
}

function frontWindow(M, x, faceZ, width) {
  const y = 1.165, h = 1.23, f = 0.065;
  for (const sy of [-1, 1]) box(M.cream, x, y + sy * (h - f) / 2, faceZ + 0.0365, width, f, 0.075);
  for (const sx of [-1, 1]) box(M.cream, x + sx * (width - f) / 2, y, faceZ + 0.0365, f, h - 2 * f, 0.075);
  box(M.glass, x, y, faceZ + 0.087, width - 2 * f, h - 2 * f, 0.036);
  box(M.cream, x, y, faceZ + 0.113, 0.035, h - 2 * f, 0.024);
  box(M.cream, x, 1.1175, faceZ + 0.113, width - 2 * f, 0.035, 0.024);
  box(M.cream, x, 0.545, faceZ + 0.10, width + 0.09, 0.07, 0.19);
}

export default async function make(row) {
  const B = /-b-v1$/.test(row.short || row.id || '') || /B ·/.test(row.name);
  const materials = [], M = {};
  const color = (name, c, k = 1) => { M[name] = materials.push({ name, color: rgb(c, k) }) - 1; };
  const tex = (name, texture) => { M[name] = materials.push({ name, texture }) - 1; };
  color('wall', B ? P.peach : P.butter);
  color('cream', P.ivory); color('trim', B ? P.sky : P.mint);
  color('accent', B ? P.navy : P.teal);
  M.canopy = materials.push({ name: 'Original green full-width canopy', color: [0.2831, 0.3663, 0.1812, 1] }) - 1;
  color('canopySeam', P.sage, 0.58);
  M.roof = materials.push({ name: B ? 'Blue standing-seam gable' : 'Original blue-green flat roof',
    color: B ? linear(P.navy) : [0.1221, 0.1779, 0.2016, 1] }) - 1;
  M.roofSeam = materials.push({ name: 'Roof joints and rain gutters',
    color: (B ? linear(P.navy) : [0.1221, 0.1779, 0.2016, 1]).map((v, i) => i < 3 ? v * 0.83 : v) }) - 1;
  M.door = materials.push({ name: B ? 'Blue entrance joinery' : 'Original dark green entrance joinery',
    color: B ? linear(P.navy) : [0.1384, 0.2623, 0.227, 1] }) - 1;
  color('metal', P.charcoal, 0.68); color('steel', P.steel, 0.60);
  color('brass', P.brass, 0.78); color('clay', P.clay);
  color('leaf', P.teal, 0.70); color('soil', P.charcoal, 0.60);
  color('butter', P.butter); color('blush', P.blush); color('dark', P.charcoal, 0.72);
  M.glass = materials.push({ name: 'Original flat jade glazing', color: [0.3467, 0.624, 0.5583, 1] }) - 1;
  tex('sign', 0); tex('notices', 1); tex('wood', 2); tex('brick', 3); tex('stone', 4); tex('sports', 5);

  const C = B ? {
    cx: -0.06, cz: -0.7525, wallW: 6.616, wallD: 4.9572, wallTop: 3.98,
    front: 1.7261, back: -3.2311, right: 3.248, left: -3.368,
    vx: row.entrance.x, vz: 2.0261, vw: 3.9696, vd: 1.5, vf: 2.7761,
    canopyW: 4.2196, canopyZ: 3.0761, frontWindows: [-2.3094, 0.0723],
    frontWindowW: 1.043, sideWindowW: 0.9727, sideWindows: [-2.23965, -0.7525, 0.73465],
  } : {
    cx: 0, cz: -0.6125, wallW: 6.1, wallD: 5.24, wallTop: 3.53,
    front: 2.0075, back: -3.2325, right: 3.05, left: -3.05,
    vx: row.entrance.x, vz: 2.3075, vw: 2.745, vd: 0.95, vf: 2.7825,
    canopyW: 2.995, canopyZ: 3.0825, frontWindows: [-0.8235, 0.8235],
    frontWindowW: 0.7614, sideWindowW: 1.0208, sideWindows: [-2.1845, -0.6125, 0.9595],
  };

  // The foundation follows the building's two original masses, with no plaza.
  box(M.brick, C.cx, 0.10, C.cz, C.wallW + 0.15, 0.16, C.wallD + 0.15, { uv: 1.25 });
  // A closed hall shell, with real openings behind the opaque original glass.
  const wallY = (C.wallTop + 0.18) / 2, wallH = C.wallTop - 0.18, t = 0.16;
  for (const z of [C.back + t / 2, C.front - t / 2]) {
    box(M.wall, C.cx, wallY, z, C.wallW, wallH, t, { res: 1.7 });
  }
  box(M.wall, C.left + t / 2, wallY, C.cz, t, wallH, C.wallD - 2 * t, { res: 1.7 });
  box(M.wall, C.right - t / 2, 1.09, C.cz, t, 1.82, C.wallD - 2 * t, { res: 1.7 });
  box(M.wall, C.right - t / 2, (C.wallTop + 2.78) / 2, C.cz, t, C.wallTop - 2.78, C.wallD - 2 * t, { res: 1.7 });
  let edge = C.back + t;
  for (const z of C.sideWindows) {
    const next = z - C.sideWindowW / 2;
    box(M.wall, C.right - t / 2, 2.39, (edge + next) / 2, t, 0.78, next - edge);
    edge = z + C.sideWindowW / 2;
  }
  box(M.wall, C.right - t / 2, 2.39, (edge + C.front - t) / 2, t, 0.78, C.front - t - edge);
  box(M.wood, C.cx, 0.19, C.cz, C.wallW - 2 * t, 0.02, C.wallD - 2 * t, { uv: 1.8 });
  for (const side of [-1, 1]) {
    box(M.brick, C.cx, 0.30, C.cz + side * (C.wallD / 2 + 0.0025), C.wallW + 0.025, 0.24, 0.02, { uv: 1.25 });
    box(M.brick, C.cx + side * (C.wallW / 2 + 0.0025), 0.30, C.cz, 0.02, 0.24, C.wallD - 0.015, { uv: 1.25 });
    box(M.cream, C.cx, 0.445, C.cz + side * (C.wallD / 2 + 0.005), C.wallW + 0.04, 0.05, 0.03);
    box(M.cream, C.cx + side * (C.wallW / 2 + 0.005), 0.445, C.cz, 0.03, 0.05, C.wallD - 0.02);
  }

  // Thin corner pilasters connect the plinth to the cornice.
  for (const x of [C.left + 0.045, C.right - 0.045]) {
    box(M.cream, x, (C.wallTop + 0.47) / 2, C.front + 0.018, 0.09, C.wallTop - 0.47, 0.045);
    box(M.cream, x, (C.wallTop + 0.47) / 2, C.back - 0.018, 0.09, C.wallTop - 0.47, 0.045);
  }

  if (B) {
    // Original gable ridge runs along x. The cap fixes the catalog peak.
    prism(M.roof, M.wall, C.cx, 3.98, C.cz, 6.716, 5.2572, 0.85,
      { ridge: 'x', slab: 0.10, res: 0 });
    soft(M.roofSeam, C.cx, row.h - 0.035, C.cz, 6.716, 0.07, 0.17, 0.018);
    const angle = Math.atan2(0.85, 5.2572 / 2) * 180 / Math.PI;
    const len = Math.hypot(5.2572 / 2, 0.85);
    for (let i = 0; i < 7; i++) for (const side of [-1, 1]) {
      const x = -3.38 + i * 1.095;
      const p = box(M.roofSeam, x, 4.405 + 0.056, C.cz + side * 5.2572 / 4, 0.018, 0.014, len);
      transform(p, { rotX: side * angle, about: [x, 4.405, C.cz + side * 5.2572 / 4] });
    }
    for (const z of [-3.3811, 1.8761]) tube(M.roofSeam, C.cx, 3.945, z, 0.045, 6.716, 'x');
    // The original small rear roof ventilator remains in the same place.
    box(M.cream, -2.1771, 4.495, -1.8431, 0.90, 0.23, 0.585);
    box(M.cream, -2.1771, 4.625, -1.8431, 0.96, 0.035, 0.63);
    for (let i = 0; i < 3; i++) box(M.metal, -2.1771, 4.455 + i * 0.05, -1.5446, 0.72, 0.02, 0.022);
  } else {
    box(M.roof, 0, 3.595, C.cz, 6.4, 0.13, 5.54);
    for (const x of [-3.2, 3.2]) box(M.cream, x, 3.67, C.cz, 0.10, 0.28, 5.54);
    for (const z of [-3.3825, 2.1575]) box(M.cream, 0, 3.67, z, 6.4, 0.28, 0.10);
    // Low mushroom vents stay below the original parapet's highest edge.
    for (const x of [-2.2, 1.9]) {
      tube(M.steel, x, 3.70, -2.35, 0.13, 0.08);
      tube(M.cream, x, 3.765, -2.35, 0.23, 0.045, 'y', 12);
    }
    for (const x of [-1.1, 1.1]) box(M.roofSeam, x, 3.665, C.cz, 0.013, 0.01, 5.3);
  }

  // Original entrance pavilion, including its entire projecting canopy.
  box(M.brick, C.vx, 0.10, C.vz, C.vw + 0.15, 0.16, C.vd + 0.15, { uv: 1.25 });
  for (const side of [-1, 1]) {
    box(M.cream, C.vx + side * (C.vw / 2 - 0.07), 1.23, C.vz, 0.14, 2.10, C.vd);
  }
  box(M.cream, C.vx, 1.23, C.vz - C.vd / 2 + 0.07, C.vw - 0.28, 2.10, 0.14);
  box(M.cream, C.vx, 2.03, C.vf - 0.07, C.vw - 0.28, 0.50, 0.14);
  const openings = [
    ...C.frontWindows.map(x => [x - C.frontWindowW / 2, x + C.frontWindowW / 2]),
    [C.vx - 0.45, C.vx + 0.45],
  ].sort((a, b) => a[0] - b[0]);
  let pierEdge = C.vx - C.vw / 2 + 0.14;
  for (const [a, b] of openings) {
    if (a - pierEdge > 0.003) box(M.cream, (a + pierEdge) / 2, 0.98, C.vf - 0.07, a - pierEdge, 1.60, 0.14);
    pierEdge = Math.max(pierEdge, b);
  }
  const pierEnd = C.vx + C.vw / 2 - 0.14;
  if (pierEnd > pierEdge) box(M.cream, (pierEnd + pierEdge) / 2, 0.98, C.vf - 0.07, pierEnd - pierEdge, 1.60, 0.14);
  for (const x of C.frontWindows) box(M.cream, x, 0.365, C.vf - 0.07, C.frontWindowW, 0.37, 0.14);
  box(M.wood, C.vx, 0.19, C.vz, C.vw - 0.28, 0.02, C.vd - 0.28, { uv: 1.8 });
  box(M.butter, C.vx, 2.265, C.vz, 0.42, 0.03, 0.17);
  const shoeX = C.frontWindows[0];
  for (const side of [-1, 1]) box(M.wood, shoeX + side * C.frontWindowW * 0.27, 0.34, C.vf - 0.29, 0.04, 0.28, 0.18);
  box(M.wood, shoeX, 0.495, C.vf - 0.29, C.frontWindowW * 0.75, 0.05, 0.23);
  box(M.blush, shoeX, 0.61, C.vf - 0.29, 0.25, 0.18, 0.14);
  for (const x of [C.vx - C.vw / 2 + 0.04, C.vx + C.vw / 2 - 0.04]) {
    box(M.trim, x, 1.19, C.vf + 0.018, 0.08, 2.02, 0.045);
  }
  const rimW = C.vw + 0.50, rimD = C.vd + 0.50;
  box(M.roof, C.vx, 2.345, C.vz, rimW - 0.10, 0.13, rimD - 0.10);
  for (const sx of [-1, 1]) box(M.cream, C.vx + sx * (rimW / 2 - 0.05), 2.42, C.vz, 0.10, 0.28, rimD - 0.10);
  for (const sz of [-1, 1]) box(M.cream, C.vx, 2.42, C.vz + sz * (rimD / 2 - 0.05), rimW - 0.10, 0.28, 0.10);
  box(M.canopy, C.vx, 2.115, C.canopyZ, C.canopyW, 0.13, 0.70);
  // Restrained alternating canvas bands refine the original green awning.
  const bands = B ? 12 : 9;
  for (let i = 0; i < bands; i += 2) {
    box(M.canopySeam, C.vx - C.canopyW / 2 + (i + 0.5) * C.canopyW / bands,
      2.182, C.canopyZ, C.canopyW / bands * 0.28, 0.004, 0.69);
  }
  box(M.canopy, C.vx, 2.065, C.canopyZ + 0.344, C.canopyW, 0.055, 0.012);
  for (const sx of [-1, 1]) {
    const x = C.vx + sx * (C.canopyW / 2 - 0.12);
    const p = box(M.accent, x, 1.95, C.canopyZ - 0.14, 0.035, 0.035, 0.42);
    transform(p, { rotX: -27, about: [x, 1.95, C.canopyZ - 0.14] });
  }

  for (const x of C.frontWindows) frontWindow(M, x, C.vf, C.frontWindowW);
  for (const z of C.sideWindows) sideWindow(M, C.right, z, C.sideWindowW);
  // Three ceramic exercise pictograms make the hall recognisable side-on.
  for (let i = 0; i < C.sideWindows.length; i++) {
    const z = C.sideWindows[i];
    box(M.trim, C.right + 0.018, 1.30, z, 0.036, 0.55, 0.49);
    const p = decal(M.sports, C.right + 0.039, 1.30, z, 0.43, 0.49, '+x');
    p.uvs = [i / 3, 1, (i + 1) / 3, 1, (i + 1) / 3, 0, i / 3, 0];
  }

  // Door front is exactly at the catalog entrance, with its normal toward +z.
  const ex = row.entrance.x, ez = row.entrance.z;
  box(M.cream, ex, 1.005, (C.vf + ez) / 2, 0.90, 1.65, ez - C.vf);
  box(M.door, ex, 0.98, ez - 0.025, 0.72, 1.60, 0.05);
  for (const sx of [-1, 1]) {
    box(M.glass, ex + sx * 0.17, 1.26, ez + 0.008, 0.225, 0.74, 0.016);
    box(M.brass, ex + sx * 0.065, 0.97, ez + 0.04, 0.018, 0.38, 0.028);
    for (const sy of [-1, 1]) box(M.brass, ex + sx * 0.065, 0.97 + sy * 0.16, ez + 0.021, 0.018, 0.023, 0.025);
    box(M.trim, ex + sx * 0.17, 0.49, ez + 0.008, 0.23, 0.33, 0.018);
  }
  box(M.cream, ex, 1.26, ez + 0.023, 0.034, 0.79, 0.025);
  box(M.stone, ex, 0.04, ez - 0.02, 0.94, 0.08, 0.28);
  box(M.stone, ex, 0.10, ez + 0.10, 0.94, 0.08, 0.28);
  box(M.dark, ex, 0.145, ez + 0.11, 0.65, 0.01, 0.20);
  card(M.notices, ex, 1.56, ez + 0.027, 0.40, 0.14, '+z', 4);
  wallLamp(M, ex + 0.57, 1.91, C.vf + 0.015);
  box(M.accent, ex - 0.59, 1.90, C.vf + 0.046, 0.33, 0.18, 0.06);
  card(M.notices, ex - 0.59, 1.90, C.vf + 0.080, 0.30, 0.15, '+z', B ? 1 : 0);

  // Keep the original sign's location and circular gymnastics crest.
  box(M.accent, ex, 2.695, C.vf + 0.08, 1.80, 0.75, 0.09);
  for (const sx of [-1, 1]) box(M.accent, ex + sx * 0.65, 2.44, C.vf + 0.035, 0.055, 0.23, 0.08);
  decal(M.sign, ex, 2.695, C.vf + 0.129, 1.74, 0.69, '+z');

  // Attached drainage and service equipment complete the side and back views.
  for (const x of [C.left + 0.14, C.right - 0.14]) {
    tube(M.steel, x, (C.wallTop + 0.18) / 2, C.back - 0.065, 0.032, C.wallTop - 0.18);
    box(M.steel, x, C.wallTop - 0.035, C.back - 0.11, 0.064, 0.07, 0.13);
    for (const y of [0.7, 2.0, C.wallTop - 0.30]) box(M.metal, x, y, C.back - 0.035, 0.09, 0.035, 0.07);
    box(M.steel, x, 0.22, C.back - 0.09, 0.064, 0.064, 0.11);
  }
  airConditioner(M, C.cx - 1.55, C.back, 1.34);
  serviceDoor(M, C.cx + 1.47, C.back);
  box(M.cream, C.cx + 0.06, 2.85, C.back - 0.035, 0.84, 0.42, 0.07);
  for (let i = 0; i < 5; i++) box(M.accent, C.cx + 0.06, 2.70 + i * 0.07, C.back - 0.079, 0.70, 0.024, 0.02);

  const benchX = B ? 2.20 : 2.22;
  bench(M, benchX, C.front + 0.29, B ? 1.22 : 1.05);
  pot(M, B ? 1.22 : 1.66, B ? 2.79 : 2.75, 1, true);
  pot(M, B ? -3.19 : -1.72, B ? 2.65 : 2.72, B ? 0.88 : 1.08);
  bin(M, B ? 3.07 : -2.45, C.front + 0.26);
  // A wall-mounted programme case sits beside the entrance wing.
  const noticeX = B ? 1.48 : -2.35;
  box(M.accent, noticeX, 1.48, C.front + 0.043, 0.68, 0.89, 0.085);
  card(M.notices, noticeX, 1.60, C.front + 0.089, 0.57, 0.30, '+z', 2);
  card(M.notices, noticeX, 1.23, C.front + 0.089, 0.57, 0.30, '+z', B ? 7 : 3);
  if (B) {
    // The extension has a compact two-place bicycle stand and a mat trolley.
    for (const x of [2.15, 2.57]) {
      for (const z of [2.70, 3.13]) box(M.steel, x, 0.24, z, 0.035, 0.48, 0.035);
      box(M.steel, x, 0.47, 2.915, 0.035, 0.035, 0.465);
    }
    soft(M.accent, -2.65, 0.19, 3.10, 0.55, 0.08, 0.34);
    for (let i = 0; i < 3; i++) tube(i % 2 ? M.trim : M.blush, -2.82 + i * 0.17, 0.57, 3.10, 0.075, 0.68);
    for (const sx of [-1, 1]) tube(M.metal, -2.65 + sx * 0.20, 0.075, 3.10, 0.065, 0.055, 'x');
    for (const sx of [-1, 1]) {
      box(M.metal, -2.65 + sx * 0.20, 0.13, 3.10, 0.045, 0.07, 0.055);
      box(M.metal, -2.65 + sx * 0.22, 0.61, 2.98, 0.025, 0.78, 0.025);
    }
    box(M.metal, -2.65, 0.995, 2.98, 0.465, 0.025, 0.025);
  }

  return { materials, textures: await sharedTextures(), bake: { strength: 0.15 } };
}
