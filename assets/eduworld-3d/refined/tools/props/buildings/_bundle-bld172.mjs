// L04 mining/electricity museums. The measured source envelopes, porticos,
// rooftop pavilions and entrance roofs are shared by the two variant pairs.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, roofTexture, woodTexture, concreteTexture, drawing } from '../../style.mjs';

const rgb = (c, alpha = 1) => [...c.map((v) => v / 255), alpha];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);

// All four files embed the same four images, including both Korean names.
const ATLAS = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
  <rect width="512" height="256" fill="#f8f4e8"/>
  <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
    <rect x="2" y="2" width="508" height="52" rx="5" fill="#27574b" stroke="#d5b875" stroke-width="3"/>
    <text x="256" y="42" fill="#fff2ce" font-size="39" font-weight="bold" textLength="440" lengthAdjust="spacingAndGlyphs">광업박물관</text>
    <rect x="2" y="58" width="508" height="52" rx="5" fill="#284d65" stroke="#d5b875" stroke-width="3"/>
    <text x="256" y="98" fill="#fff2ce" font-size="39" font-weight="bold" textLength="440" lengthAdjust="spacingAndGlyphs">전력박물관</text>
    <rect x="3" y="116" width="122" height="40" rx="4" fill="#f0dea0" stroke="#355e50" stroke-width="2"/>
    <text x="64" y="145" font-size="25" fill="#355e50">12-7</text>
    <rect x="131" y="116" width="122" height="40" rx="4" fill="#27574b"/>
    <text x="192" y="144" font-size="23" fill="#fff2ce">개관중</text>
    <rect x="259" y="116" width="122" height="40" rx="4" fill="#e7efdd"/>
    <text x="320" y="143" font-size="17" fill="#355e50">09:00–18:00</text>
    <rect x="387" y="116" width="122" height="40" rx="4" fill="#f0dea0"/>
    <text x="448" y="143" font-size="20" fill="#355e50">어린이 전시</text>
    <rect x="3" y="164" width="122" height="88" rx="4" fill="#e4eddb" stroke="#82694a" stroke-width="2"/>
    <text x="64" y="184" font-size="17" fill="#6d573c">땅속의 보물</text>
    <path d="M23 230l23-34 25 34z" fill="#c98e70"/><path d="M65 231l20-29 24 29z" fill="#d7b36c"/>
    <circle cx="48" cy="223" r="5" fill="#6b9591"/><path d="M18 239h92" stroke="#82694a" stroke-width="3"/>
    <rect x="131" y="164" width="122" height="88" rx="4" fill="#dbe9ec" stroke="#355f72" stroke-width="2"/>
    <text x="192" y="184" font-size="17" fill="#355f72">빛과 전기의 역사</text>
    <path d="M198 192l-19 26h15l-7 23 26-34h-16z" fill="#d7b36c"/>
    <path d="M149 211h22M218 211h22M157 199l12 6M216 229l12 6" stroke="#719993" stroke-width="3"/>
    <rect x="259" y="164" width="122" height="88" rx="4" fill="#f5e6c6" stroke="#82694a" stroke-width="2"/>
    <text x="320" y="184" font-size="17" fill="#6d573c">광산 장비 전시</text>
    <path d="M281 207h70l-8 24h-55z" fill="#bd8063"/><circle cx="296" cy="235" r="6" fill="#40565b"/>
    <circle cx="337" cy="235" r="6" fill="#40565b"/><path d="M276 244h87" stroke="#82694a" stroke-width="3"/>
    <rect x="387" y="164" width="122" height="88" rx="4" fill="#e4eddb" stroke="#355f72" stroke-width="2"/>
    <text x="448" y="184" font-size="17" fill="#355f72">전기 안전 탐구</text>
    <circle cx="447" cy="212" r="15" fill="#e6c46e"/><path d="M438 225v9h18v-9M438 239h18" stroke="#5d7475" stroke-width="5"/>
  </g>
</svg>`;

const CELLS = {
  mine: [0, 0, 512, 56], power: [0, 56, 512, 56],
  number: [0, 112, 128, 48], open: [128, 112, 128, 48],
  hours: [256, 112, 128, 48], children: [384, 112, 128, 48],
  minerals: [0, 160, 128, 96], electricity: [128, 160, 128, 96],
  equipment: [256, 160, 128, 96], safety: [384, 160, 128, 96],
};

function label(M, key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.sign, x, y, z, w, h, facing);
  const [u, v, a, b] = CELLS[key];
  p.uvs = [u / 512, (v + b) / 256, (u + a) / 512, (v + b) / 256,
    (u + a) / 512, v / 256, u / 512, v / 256];
  return p;
}

function face(material, points, scale = 1) {
  let ps = points;
  const a = ps[1].map((v, i) => v - ps[0][i]);
  const b = ps[2].map((v, i) => v - ps[0][i]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (n[1] < 0) { ps = [...ps].reverse(); n = n.map((v) => -v); }
  const len = Math.hypot(...n) || 1;
  n = n.map((v) => v / len);
  const part = {
    material, positions: ps.flat(), normals: ps.flatMap(() => n),
    uvs: ps.flatMap((p) => [p[0] / scale, p[2] / scale]),
    indices: ps.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map((k) => Math.min(...ps.map((p) => p[k]))),
      max: [0, 1, 2].map((k) => Math.max(...ps.map((p) => p[k]))) },
  };
  allParts().push(part);
  return part;
}

function hip(M, x, z, w, d, eave, top) {
  // The source ridge spans half the roof width; its four slopes are retained.
  const a = w / 2, b = d / 2, r = w / 4;
  face(M.roof, [[x - a, eave, z + b], [x + a, eave, z + b], [x + r, top, z], [x - r, top, z]], 2);
  face(M.roof, [[x + a, eave, z - b], [x - a, eave, z - b], [x - r, top, z], [x + r, top, z]], 2);
  face(M.roof, [[x + a, eave, z + b], [x + a, eave, z - b], [x + r, top, z]], 2);
  face(M.roof, [[x - a, eave, z - b], [x - a, eave, z + b], [x - r, top, z]], 2);
  for (const s of [-1, 1]) {
    box(M.slate, x, eave, z + s * b, w, 0.12, 0.10);
    box(M.slate, x + s * a, eave, z, 0.10, 0.12, d);
  }
}

function dome(M, z, radius, eave, rise) {
  const positions = [], normals = [], uvs = [], indices = [], seg = 24, rings = 6;
  for (let j = 0; j <= rings; j++) {
    const p = j / rings * Math.PI / 2;
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      positions.push(radius * Math.cos(p) * c, eave + rise * Math.sin(p), z + radius * Math.cos(p) * s);
      const n = [Math.cos(p) * c / radius, Math.sin(p) / rise, Math.cos(p) * s / radius];
      const len = Math.hypot(...n);
      normals.push(...n.map((v) => v / len)); uvs.push(i / seg, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i;
    indices.push(k, k + seg + 1, k + 1, k + 1, k + seg + 1, k + seg + 2);
  }
  allParts().push({ material: M.slate, positions, normals, uvs, indices,
    box: { min: [-radius, eave, z - radius], max: [radius, eave + rise, z + radius] } });
}

function frontDoor(M, x, wallZ, { w = 0.98, h = 2.04, facing = '+z', stepFront, reveal = 0 } = {}) {
  const n = facing === '+z' ? 1 : -1;
  const at = (m, dx, y, width, height, depth, out) => box(m, x + dx, y, wallZ + n * out, width, height, depth);
  at(M.door, 0, 0.18 + h / 2, w, h, 0.055 + reveal, 0.045 - reveal / 2);
  for (const s of [-1, 1]) at(M.cream, s * (w / 2 + 0.045), 0.18 + h / 2, 0.09, h + 0.12, 0.10 + reveal, 0.035 - reveal / 2);
  at(M.cream, 0, h + 0.24, w + 0.18, 0.09, 0.10 + reveal, 0.035 - reveal / 2);
  for (const s of [-1, 0, 1]) at(M.brass, s * w * 0.30, 1.10, 0.018, 1.55, 0.013, 0.081);
  at(M.brass, w * 0.34, 1.13, 0.045, 0.25, 0.045, 0.10);
  const end = stepFront ?? wallZ + n * 0.40;
  const depth = Math.abs(end - wallZ);
  box(M.stone, x, 0.065, (end + wallZ) / 2, w + 0.34, 0.13, depth);
  at(M.stone, 0, 0.145, w + 0.20, 0.03, Math.min(0.22, depth), n * (end - wallZ) / 2);
}

function lamp(M, x, y, z) {
  box(M.slate, x, y, z + 0.055, 0.16, 0.27, 0.11);
  box(M.light, x, y, z + 0.116, 0.10, 0.18, 0.025);
  box(M.brass, x, y + 0.14, z + 0.07, 0.20, 0.035, 0.16);
}

function portico(M, w, front) {
  const pw = w * 0.78, z = front + 0.55;
  // Four round columns: original diameter .15, locations .1/.3 of body width.
  for (const x of [-w * 0.30, -w * 0.10, w * 0.10, w * 0.30]) {
    cylinder(M.cream, x, 1.55, z, 0.075, 2.80, { seg: 12, res: 0.70 });
    box(M.cream, x, 0.075, z, 0.19, 0.15, 0.19);
    box(M.cream, x, 2.915, z, 0.19, 0.07, 0.19);
  }
  box(M.cream, 0, 3.05, front + 0.35, pw, 0.20, 1.05);
  box(M.cream, 0, 3.17, front + 0.35, pw + 0.035, 0.04, 1.05);
  // Recessed ceiling lights stay attached to the deep entablature.
  for (const x of [-pw * 0.30, pw * 0.30]) box(M.light, x, 2.945, front + 0.34, 0.34, 0.018, 0.24);
  // An attached hanging name plaque remains legible from the street below
  // the portico; the original sign position on the recessed wall also stays.
  for (const x of [-0.84, 0.84]) box(M.brass, x, 2.925, front + 0.76, 0.025, 0.05, 0.035);
  box(M.door, 0, 2.78, front + 0.76, 2.30, 0.28, 0.065);
  label(M, M.title, 0, 2.78, front + 0.80, 2.20, 0.23);
}

function miningCanopy(M, D, wallZ) {
  // Original narrow gabled slate strip: both 45-degree slopes and full length.
  const back = -2.35374, end = D / 2, z = (back + end) / 2;
  face(M.roof, [[-0.55, 3.15, back], [-0.55, 3.15, end], [0, 3.70, end], [0, 3.70, back]], 2);
  face(M.roof, [[0, 3.70, back], [0, 3.70, end], [0.55, 3.15, end], [0.55, 3.15, back]], 2);
  face(M.slate, [[-0.55, 3.05, end], [0.55, 3.05, end], [0, 3.70, end]]);
  for (const x of [-0.55, 0.55]) box(M.slate, x, 3.10, z, 0.09, 0.12, end - back);
  // The ridge finishes at the main roof instead of streaking across its top.
  box(M.slate, 0, 3.705, (wallZ + 0.20 + end) / 2, 0.07, 0.035, end - wallZ - 0.20);
}

function wallWindow(M, faceName, u, y, w = 0.95, h = 1.16, { awning = false } = {}) {
  const lateral = faceName.endsWith('x'), sign = faceName[0] === '+' ? 1 : -1;
  const wall = faceName === '+x' ? M.halfW : faceName === '-x' ? -M.halfW : M.back;
  const at = (m, du, yy, out, ww, hh, dd) => lateral
    ? box(m, wall + sign * out, yy, u + du, dd, hh, ww)
    : box(m, u + du, yy, wall + sign * out, ww, hh, dd);
  at(M.slate, 0, y, 0.026, w + 0.11, h + 0.11, 0.045);
  // A single flat pane retains the original saturated green glazing.
  at(M.glass, 0, y, 0.054, w, h, 0.018);
  for (const s of [-1, 1]) {
    at(M.cream, s * (w / 2 + 0.0325), y, 0.070, 0.065, h + 0.13, 0.050);
    at(M.cream, 0, y + s * (h / 2 + 0.0325), 0.070, w, 0.065, 0.050);
  }
  at(M.cream, 0, y, 0.075, 0.035, h, 0.035);
  at(M.cream, 0, y - 0.045, 0.077, w, 0.035, 0.035);
  at(M.stone, 0, y - h / 2 - 0.095, 0.08, w + 0.20, 0.075, 0.22);
  if (awning) {
    at(M.accent, 0, y + h / 2 + 0.18, 0.10, w + 0.22, 0.055, 0.25);
    for (let i = -2; i <= 2; i++) at(i % 2 ? M.cream : M.accent, i * (w + 0.20) / 5,
      y + h / 2 + 0.115, 0.218, (w + 0.20) / 5, 0.12, 0.025);
  }
}

function caseDisplay(M, x, wallZ, power, mineral = false) {
  const y = 1.59, w = 1.30, h = 1.09;
  box(M.slate, x, y, wallZ + 0.035, w + 0.13, h + 0.13, 0.06);
  box(M.inner, x, y, wallZ + 0.072, w, h, 0.025);
  for (const s of [-1, 1]) {
    box(M.cream, x + s * (w / 2 + 0.026), y, wallZ + 0.16, 0.052, h + 0.10, 0.21);
    box(M.cream, x, y + s * (h / 2 + 0.026), wallZ + 0.16, w, 0.052, 0.21);
  }
  box(M.wood, x, y - 0.35, wallZ + 0.16, w - 0.10, 0.045, 0.15);
  if (power) {
    box(M.accent, x - 0.24, y - 0.06, wallZ + 0.14, 0.30, 0.51, 0.11);
    box(M.brass, x - 0.24, y + 0.06, wallZ + 0.205, 0.18, 0.18, 0.015);
    cylinder(M.brass, x + 0.26, y + 0.05, wallZ + 0.16, 0.16, 0.055, { axis: 'z', seg: 10, res: 1 });
    box(M.slate, x + 0.26, y - 0.22, wallZ + 0.15, 0.07, 0.28, 0.08);
  } else if (mineral) {
    for (const [dx, mat, hh] of [[-0.30, M.clay, 0.34], [0.02, M.brass, 0.43], [0.31, M.accent, 0.27]]) {
      const p = box(mat, x + dx, y - 0.29 + hh / 2, wallZ + 0.17, 0.18, hh, 0.13);
      transform(p, { rotZ: dx * 24, about: [x + dx, y - 0.29, wallZ + 0.17] });
    }
  } else {
    box(M.clay, x, y - 0.08, wallZ + 0.15, 0.68, 0.29, 0.13);
    for (const dx of [-0.23, 0.23]) cylinder(M.slate, x + dx, y - 0.28, wallZ + 0.20, 0.095, 0.035, { axis: 'z', seg: 8, res: 1 });
    box(M.metal, x, y - 0.39, wallZ + 0.18, 1.02, 0.025, 0.12);
  }
  // New display cases use a clean tinted pane so the actual exhibits show.
  decal(M.caseGlass, x, y, wallZ + 0.273, w - 0.025, h - 0.025, '+z');
  label(M, power ? 'electricity' : mineral ? 'minerals' : 'equipment', x, 0.79, wallZ + 0.054, 1.30, 0.32);
}

function drains(M, roofY) {
  for (const [x, z] of [[M.halfW + 0.035, M.back + 0.14], [-M.halfW - 0.035, M.front - 0.12]]) {
    cylinder(M.metal, x, roofY / 2, z, 0.038, roofY, { seg: 8, res: 0.8 });
    for (const y of [0.55, 1.75, 2.80]) box(M.slate, x, y, z, 0.10, 0.035, 0.09);
  }
}

function acUnit(M, z) {
  const x = M.halfW;
  for (const dz of [-0.25, 0.25]) box(M.slate, x + 0.10, 2.03, z + dz, 0.20, 0.05, 0.045);
  box(M.cream, x + 0.12, 2.29, z, 0.22, 0.46, 0.72);
  cylinder(M.metal, x + 0.237, 2.29, z - 0.12, 0.16, 0.017, { axis: 'x', seg: 12, res: 1 });
  for (const dz of [-0.07, 0, 0.07]) box(M.slate, x + 0.242, 2.29, z - 0.12 + dz, 0.008, 0.26, 0.014);
  for (let i = 0; i < 4; i++) box(M.metal, x + 0.237, 2.17 + i * 0.065, z + 0.23, 0.012, 0.015, 0.15);
}

function plant(M, x, z) {
  cylinder(M.clay, x, 0.14, z, 0.15, 0.28, { seg: 8, res: 1 });
  cylinder(M.clay, x, 0.285, z, 0.17, 0.045, { seg: 8, res: 1 });
  cylinder(M.soil, x, 0.312, z, 0.135, 0.013, { seg: 8, res: 1 });
  for (const [dx, hh] of [[-0.09, 0.29], [0.02, 0.45], [0.10, 0.23]]) {
    cylinder(M.leaf, x + dx, 0.31 + hh / 2, z, 0.016, hh, { seg: 6, res: 1 });
    const p = roundedBox(M.leaf, x + dx, 0.35 + hh, z, 0.16, 0.24, 0.14, 0.055, { seg: 1, res: 1 });
    transform(p, { rotZ: -dx * 170, about: [x + dx, 0.35 + hh, z] });
  }
}

function bench(M, x, z) {
  for (const dx of [-0.45, 0.45]) box(M.slate, x + dx, 0.25, z, 0.065, 0.50, 0.36);
  for (const dz of [-0.12, 0, 0.12]) box(M.wood, x, 0.53, z + dz, 1.25, 0.065, 0.105);
  for (const dx of [-0.45, 0.45]) box(M.slate, x + dx, 0.72, z - 0.15, 0.045, 0.44, 0.045);
  for (const yy of [0.70, 0.86]) box(M.wood, x, yy, z - 0.15, 1.25, 0.12, 0.045);
}

function tank(M, x, z) {
  for (const dx of [-0.27, 0.27]) for (const dz of [-0.27, 0.27]) box(M.metal, x + dx, 3.91, z + dz, 0.045, 0.20, 0.045);
  cylinder(M.accent, x, 4.29, z, 0.42, 0.58, { seg: 12, res: 0.60 });
  for (const y of [4.02, 4.57]) cylinder(M.metal, x, y, z, 0.435, 0.04, { seg: 12, res: 1 });
  cylinder(M.slate, x, 4.63, z, 0.16, 0.09, { seg: 10, res: 1 });
}

export async function makeMuseum(row, { power = false, B = false } = {}) {
  const { w: W, d: D, h: H } = row;
  const wall = power ? (B ? P.butter : P.mint) : (B ? P.peach : mix(P.butter, P.cream, 0.28));
  const materials = [
    { name: 'Clear flat museum render', color: rgb(wall) },
    { name: 'Cream portico and parapet', color: rgb([242, 222, 181]) },
    { name: 'Shared blue slate shingles', texture: 0 },
    { name: 'Dark slate roof edges and dome', color: rgb([31, 45, 51]) },
    { name: 'Original flat green window glass', color: rgb([88, 159, 142]) },
    { name: 'Shared Korean museum signs', texture: 1 },
    { name: 'Shared warm oak', texture: 2 },
    { name: 'Shared sandstone steps', texture: 3 },
    { name: 'Saturated dark green entrance', color: rgb([35, 67, 58]) },
    { name: 'Museum accent paint', color: rgb(power ? (B ? P.teal : P.navy) : (B ? P.teal : P.clay)) },
    { name: 'Matte darkened metal', color: rgb(P.steel.map((v) => v * 0.42)) },
    { name: 'Warm brass', color: rgb(P.brass.map((v) => v * 0.70)) },
    { name: 'Warm door and ceiling lights', color: rgb(P.butter) },
    { name: 'Exhibit case interior', color: rgb(P.ivory) },
    { name: 'New exhibit case flat green pane', color: rgb([88, 159, 142], 0.25), alpha: 'blend' },
    { name: 'Clay pots and mining cart', color: rgb(P.clay) },
    { name: 'Plant foliage', color: rgb(P.sage.map((v) => v * 0.55)) },
    { name: 'Potting soil', color: rgb(WOODS.walnut.base.map((v) => v * 0.30)) },
  ];
  const M = { wall: 0, cream: 1, roof: 2, slate: 3, glass: 4, sign: 5, wood: 6,
    stone: 7, door: 8, accent: 9, metal: 10, brass: 11, light: 12, inner: 13,
    caseGlass: 14, clay: 15, leaf: 16, soil: 17 };
  M.title = power ? 'power' : 'mine';
  M.halfW = (W - 0.50) / 2;
  M.back = -D / 2 + 0.25;
  // The A markers and mining B marker are approach points .175 m in front of
  // their porticos; placing the leaf there would erase the source recess.
  M.front = B ? (power ? 1.58970 : row.entrance.z - 1.05) : D / 2 - 0.875;
  const bodyD = M.front - M.back, cz = (M.front + M.back) / 2;
  const bodyW = W - 0.50, bodyTop = B ? 3.68 : 3.38;

  box(M.stone, 0, 0.09, cz, bodyW + 0.15, 0.18, bodyD + 0.15);
  box(M.wall, 0, (0.18 + bodyTop) / 2, cz, bodyW, bodyTop - 0.18, bodyD, { res: 1.1 });
  box(M.cream, 0, 0.235, cz, bodyW + 0.025, 0.11, bodyD + 0.025);

  if (!B) {
    hip(M, 0, cz, W - 0.10, bodyD + 0.40, 3.38, H);
    portico(M, bodyW, M.front);
  } else {
    // Flat main roof, cream parapet, and a separate low wide hipped pavilion.
    const roofD = bodyD + 0.40;
    box(M.slate, 0, 3.745, cz, W - 0.10, 0.13, roofD);
    for (const s of [-1, 1]) {
      box(M.cream, s * (W / 2 - 0.05), 3.82, cz, 0.10, 0.28, roofD);
      box(M.cream, 0, 3.82, cz + s * roofD / 2, W - 0.10, 0.28, 0.10);
    }
    const px = power ? -2.12741 : -2.08619;
    const pz = power ? -1.81832 : -2.51432;
    const pw = power ? 3.88483 : 3.80957, pd = power ? 3.40802 : 3.48874;
    box(M.cream, px, 4.23, pz, pw, 0.84, pd);
    hip(M, px, pz, pw + 0.40, pd + 0.40, 4.65, H);
    // Shallow louvres read as equipment on the existing service block.
    box(M.slate, px, 4.18, pz + pd / 2 + 0.018, 1.68, 0.36, 0.035);
    for (let i = 0; i < 4; i++) box(M.metal, px, 4.055 + i * 0.08, pz + pd / 2 + 0.044, 1.56, 0.035, 0.018);
    if (power) tank(M, 2.73, -2.62);
    else {
      box(M.metal, 2.62, 3.96, -2.62, 1.05, 0.30, 0.72);
      for (let i = 0; i < 5; i++) box(M.slate, 2.62, 3.86 + i * 0.047, -2.245, 0.86, 0.018, 0.025);
    }
    if (!power) { portico(M, bodyW, M.front); miningCanopy(M, D, M.front); }
  }

  if (power && B) {
    const drumZ = 1.78970, radius = 2.12741;
    cylinder(M.cream, 0, 1.485, drumZ, radius, 2.65, { seg: 24, res: 0.65, caps: false });
    cylinder(M.cream, 0, 0.12, drumZ, radius + 0.045, 0.24, { seg: 24, res: 1 });
    cylinder(M.slate, 0, 2.82, drumZ, radius + 0.12, 0.075, { seg: 24, res: 1 });
    dome(M, drumZ, radius + 0.12, 2.81, 0.75);
    const doorZ = row.entrance.z - 0.0725;
    frontDoor(M, row.entrance.x, doorZ, { w: 1.04, h: 1.88, stepFront: D / 2, reveal: 0.24 });
    box(M.door, 0, 2.43, 3.940, 1.76, 0.49, 0.23);
    label(M, 'power', 0, 2.43, 4.062, 1.66, 0.37);
    lamp(M, -0.89, 2.04, 3.705);
    box(M.cream, 0.84, 1.78, 3.765, 0.39, 0.18, 0.14);
    label(M, 'number', 0.84, 1.78, 3.842, 0.36, 0.15);
    label(M, 'open', 0, 1.73, row.entrance.z + 0.007, 0.45, 0.15);
    caseDisplay(M, -bodyW * 0.34, M.front, true);
    const posterX = bodyW * 0.34;
    box(M.cream, posterX, 1.61, M.front + 0.026, 1.18, 0.94, 0.06);
    label(M, 'safety', posterX, 1.61, M.front + 0.063, 1.07, 0.82);
  } else {
    frontDoor(M, row.entrance?.x ?? 0, M.front + 0.055, { stepFront: M.front + 0.48 });
    box(M.door, 0, 2.61, M.front + 0.060, 2.34, 0.48, 0.10);
    label(M, power ? 'power' : 'mine', 0, 2.61, M.front + 0.118, 2.21, 0.37);
    lamp(M, 0.91, 2.10, M.front);
    label(M, 'number', -0.91, 1.93, M.front + 0.014, 0.42, 0.17);
    label(M, 'open', 0, 1.75, M.front + 0.140, 0.47, 0.17);
    for (const s of [-1, 1]) caseDisplay(M, s * bodyW * 0.265, M.front, power, s > 0);
  }

  const backX = bodyW * 0.34;
  for (const s of [-1, 1]) wallWindow(M, '-z', s * backX, 1.34, 0.80, 1.15);
  frontDoor(M, 0, M.back - 0.012, { w: 0.84, h: 1.92, facing: '-z', stepFront: M.back - 0.23 });
  label(M, 'hours', 0, 2.40, M.back - 0.025, 0.86, 0.23, '-z');
  for (const side of ['+x', '-x']) for (const t of [-0.25, 0.25]) {
    wallWindow(M, side, cz + bodyD * t, 1.43, 0.95, 1.16, { awning: side === '-x' && t > 0 });
  }
  drains(M, B ? 3.82 : 3.38);
  acUnit(M, cz);

  // Street furnishings stay next to the actual wall, including mining B's
  // deeply recessed front, rather than floating at the canopy's far end.
  bench(M, bodyW * 0.36, M.front + 0.30);
  plant(M, bodyW * 0.46, M.front + 0.43);
  plant(M, -bodyW * 0.46, M.front + 0.43);
  const binX = -bodyW * 0.37;
  roundedBox(M.accent, binX, 0.30, M.front + 0.24, 0.34, 0.60, 0.32, 0.025, { seg: 1, res: 1 });
  box(M.slate, binX, 0.615, M.front + 0.24, 0.36, 0.05, 0.34);
  box(M.cream, binX, 0.37, M.front + 0.407, 0.13, 0.13, 0.016);
  label(M, 'children', -bodyW * 0.38, 2.47, M.front + 0.013, 1.17, 0.30);

  if (!B) {
    // Vents emerge from the existing rear roof slope, below the original ridge.
    const vz = cz - 1.58, roofY = 3.38 + (H - 3.38) * (1 - 3.16 / (bodyD + 0.40));
    for (const x of [-2.12, 2.12]) {
      cylinder(M.metal, x, roofY + 0.08, vz, 0.10, 0.25, { seg: 8, res: 1 });
      cylinder(M.slate, x, roofY + 0.22, vz, 0.15, 0.04, { seg: 8, res: 1 });
    }
  }

  const textures = [
    await roofTexture(mix(P.navy, P.teal, 0.38), { size: 256, rows: 8, seed: 172 }),
    await drawing(ATLAS, 512, 256),
    await woodTexture('oak', { size: 128, seed: 172, marks: false }),
    await concreteTexture(P.sand, { size: 128, seed: 172 }),
  ];
  return { materials, textures, bake: { strength: 0.15, rays: 48, far: 1.2 } };
}

export default async function make(row) {
  const B = /-b-v1$/.test(row.short || row.id || '') || /·\s*B\s*·/.test(row.name || '');
  return makeMuseum(row, { power: /전력/.test(row.name || ''), B });
}
