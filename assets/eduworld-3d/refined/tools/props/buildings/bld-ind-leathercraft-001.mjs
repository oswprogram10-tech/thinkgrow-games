// 가죽 공예 & 구두 장인 공방: retain the compact two-storey cream workshop,
// deep slate roof, front door, right-hand work yard, and the original roof-top
// leather display. The extra detail is deliberately small and street-readable.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, roofTexture, woodTexture,
  glassTexture, concreteTexture, drawing,
} from '../../style.mjs';

const linear = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, k) => a.map((v) => v * k);
const css = (c) => `rgb(${c.map(Math.round).join(',')})`;

const C = {
  leather: shade(WOODS.walnut.base, 0.82),
  darkLeather: shade(WOODS.walnut.base, 0.58),
  burgundy: mix(P.clay, P.navy, 0.35),
  blueLeather: mix(P.teal, P.navy, 0.48),
  leaf: mix(P.sage, P.teal, 0.24),
  soil: shade(WOODS.walnut.base, 0.46),
  paving: mix(P.sand, P.ivory, 0.42),
};

const M = {
  plaster: 0, roof: 1, wood: 2, glass: 3, paving: 4, print: 5,
  ivory: 6, burgundy: 7, leather: 8, darkLeather: 9, brass: 10,
  steel: 11, teal: 12, clay: 13, leaf: 14, soil: 15, light: 16,
  charcoal: 17, blueLeather: 18,
};

const CELL = {
  sign: [0, 0, 512, 92],
  windowLeather: [0, 100, 256, 132],
  windowWorkshop: [256, 100, 256, 132],
  open: [0, 240, 100, 46],
  number: [106, 240, 100, 46],
  craft: [212, 240, 150, 46],
  recycle: [368, 240, 144, 46],
  fan: [0, 292, 112, 92],
  boot: [118, 292, 170, 92],
};

const round = (m, x, y, z, w, h, d, r = 0.025) =>
  roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10 });

function label(name, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing);
  const [u, v, a, b] = CELL[name];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? (v + n * b) : (u + n * a)) / 512);
  return p;
}

function face(facing, plane) {
  const isX = facing.endsWith('x'), sign = facing.startsWith('-') ? -1 : 1;
  const at = (u, y, o = 0) => isX
    ? [plane + sign * o, y, -sign * u]
    : [sign * u, y, plane + sign * o];
  return {
    box(m, u, y, o, w, h, d) {
      return box(m, ...at(u, y, o), ...(isX ? [d, h, w] : [w, h, d]));
    },
    decal(m, u, y, o, w, h) { return decal(m, ...at(u, y, o), w, h, facing); },
    label(name, u, y, o, w, h) { return label(name, ...at(u, y, o), w, h, facing); },
  };
}

function windowAt(f, u, y, w, h, scene = null, divided = true) {
  f.box(M.wood, u, y, 0.024, w + 0.14, h + 0.14, 0.08);
  f.box(M.ivory, u, y, 0.066, w, h, 0.038);
  if (scene) f.label(scene, u, y, 0.09, w - 0.035, h - 0.035);
  else f.decal(M.glass, u, y, 0.09, w - 0.035, h - 0.035);
  if (divided) {
    f.box(M.teal, u, y, 0.11, 0.035, h - 0.02, 0.024);
    f.box(M.teal, u, y + 0.08, 0.11, w - 0.02, 0.035, 0.024);
  }
  f.box(M.paving, u, y - h / 2 - 0.075, 0.045, w + 0.22, 0.085, 0.15);
  f.box(M.ivory, u, y + h / 2 + 0.055, 0.035, w + 0.13, 0.06, 0.12);
}

function plant(x, z, scale = 1, flower = false) {
  box(M.clay, x, 0.33, z, 0.34 * scale, 0.42 * scale, 0.34 * scale);
  cylinder(M.soil, x, 0.56 * scale + 0.17, z, 0.13 * scale, 0.025, { seg: 8, res: 10 });
  for (const [dx, dz, h] of [[-0.09, 0, 0.42], [0.08, 0.035, 0.55], [0, -0.07, 0.48]]) {
    box(M.wood, x + dx * scale, 0.57 + h * scale / 2, z + dz * scale,
      0.022 * scale, h * scale, 0.022 * scale);
    box(M.leaf, x + dx * scale, 0.57 + h * scale, z + dz * scale,
      0.17 * scale, 0.18 * scale, 0.12 * scale);
  }
  if (flower) for (const dx of [-0.09, 0.08]) {
    cylinder(M.light, x + dx * scale, 1.06 * scale, z + 0.01, 0.04 * scale, 0.03, { seg: 6, res: 8 });
  }
}

function bench(x, z, w = 1.1) {
  for (const dx of [-w / 2 + 0.12, w / 2 - 0.12]) {
    for (const dz of [-0.12, 0.12]) box(M.charcoal, x + dx, 0.40, z + dz, 0.055, 0.42, 0.055);
  }
  for (const dz of [-0.12, 0, 0.12]) box(M.wood, x, 0.66, z + dz, w, 0.07, 0.085);
  for (const y of [0.82, 0.99]) box(M.wood, x, y, z - 0.12, w, 0.10, 0.055);
  for (const dx of [-w / 2 + 0.12, w / 2 - 0.12]) box(M.charcoal, x + dx, 0.90, z - 0.12, 0.055, 0.50, 0.055);
}

function shoeLast(x, y, z, scale = 1, mat = M.leather) {
  // A low-poly cobbler's last: heel, instep and rounded toe, all supported by a sole.
  round(mat, x - 0.26 * scale, y + 0.12 * scale, z, 0.32 * scale, 0.28 * scale, 0.38 * scale, 0.05);
  round(mat, x + 0.09 * scale, y + 0.18 * scale, z, 0.76 * scale, 0.38 * scale, 0.46 * scale, 0.11);
  round(M.darkLeather, x + 0.23 * scale, y + 0.12 * scale, z, 0.46 * scale, 0.17 * scale, 0.50 * scale, 0.065);
  box(M.brass, x - 0.07 * scale, y + 0.38 * scale, z + 0.24 * scale, 0.08 * scale, 0.035, 0.025);
  box(M.brass, x + 0.08 * scale, y + 0.38 * scale, z + 0.24 * scale, 0.08 * scale, 0.035, 0.025);
}

function leatherRoll(x, y, z, scale = 1, mat = M.burgundy) {
  cylinder(mat, x, y, z, 0.16 * scale, 0.42 * scale, { seg: 10, res: 10 });
  cylinder(M.brass, x, y + 0.20 * scale, z, 0.17 * scale, 0.035 * scale, { seg: 10, res: 10 });
  cylinder(M.brass, x, y - 0.20 * scale, z, 0.17 * scale, 0.035 * scale, { seg: 10, res: 10 });
}

function shopAtlas() {
  const ivory = css(P.ivory), cream = css(P.cream), teal = css(P.teal), brass = css(P.brass);
  const leather = css(C.leather), burgundy = css(C.burgundy), dark = css(P.charcoal);
  const text = (x, y, size, value, fill = dark) =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="${fill}">${value}</text>`;
  const reflections = `<path d="M8 60L58 10H74L8 78ZM146 120L210 56V76L172 120Z" fill="${ivory}" opacity=".26"/>`;
  const shoe = (x, y, s, fill) => `<path d="M${x - 34 * s} ${y + 25 * s}Q${x - 23 * s} ${y - 5 * s} ${x - 3 * s} ${y - 6 * s}L${x + 9 * s} ${y + 12 * s}Q${x + 29 * s} ${y + 11 * s} ${x + 39 * s} ${y + 23 * s}Q${x + 44 * s} ${y + 34 * s} ${x + 27 * s} ${y + 34 * s}H${x - 31 * s}Q${x - 42 * s} ${y + 33 * s} ${x - 34 * s} ${y + 25 * s}Z" fill="${fill}" stroke="${dark}" stroke-width="3"/><path d="M${x - 4 * s} ${y - 4 * s}L${x + 2 * s} ${y + 18 * s}M${x + 13 * s} ${y + 8 * s}L${x + 25 * s} ${y + 19 * s}" stroke="${brass}" stroke-width="4"/>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="384" font-family="WenQuanYi Zen Hei, sans-serif" font-weight="bold">
    <rect width="512" height="384" fill="${ivory}"/>
    <rect x="4" y="4" width="504" height="84" rx="10" fill="${burgundy}" stroke="${brass}" stroke-width="5"/>
    <path d="M23 23H72L61 62H28Z" fill="${leather}" stroke="${brass}" stroke-width="3"/><path d="M31 29H65M29 41H62" stroke="${ivory}" stroke-width="3"/>
    ${text(294, 43, 30, '가죽 공예 &amp; 구두 장인 공방', ivory)}${text(294, 70, 16, '수선 · 맞춤 제작 · 손으로 만드는 신발', css(P.butter))}
    <g transform="translate(0 100)"><rect width="256" height="132" fill="${css(P.sky)}"/><rect x="8" y="7" width="240" height="119" fill="${cream}"/>
      <path d="M14 56H242M14 101H242" stroke="${leather}" stroke-width="6"/><rect x="22" y="72" width="212" height="39" fill="${css(P.sand)}"/>
      ${shoe(67, 73, .74, leather)}${shoe(153, 69, .62, burgundy)}${shoe(215, 75, .50, css(P.teal))}${reflections}</g>
    <g transform="translate(256 100)"><rect width="256" height="132" fill="${css(P.sky)}"/><rect x="8" y="7" width="240" height="119" fill="${ivory}"/>
      <path d="M15 72H241V119H15Z" fill="${css(P.sage)}"/><path d="M16 69H240" stroke="${dark}" stroke-width="5"/>
      <rect x="25" y="25" width="58" height="36" rx="4" fill="${leather}"/><path d="M35 34H73M35 44H73M35 54H65" stroke="${brass}" stroke-width="3"/>
      <path d="M112 26Q132 8 152 26L146 76H118Z" fill="${burgundy}"/><path d="M119 39H145M118 53H143" stroke="${brass}" stroke-width="3"/>
      <path d="M172 30L218 30M172 50L218 50M180 26V64M210 26V64" stroke="${leather}" stroke-width="5"/>${reflections}</g>
    <g transform="translate(0 240)"><rect width="100" height="46" rx="5" fill="${teal}"/>${text(50, 31, 23, '영업중', ivory)}</g>
    <g transform="translate(106 240)"><rect width="100" height="46" rx="5" fill="${burgundy}"/>${text(50, 31, 24, '18-4', ivory)}</g>
    <g transform="translate(212 240)"><rect width="150" height="46" rx="5" fill="${css(P.sand)}"/>${text(75, 30, 20, '수제 · 수선 · 주문', dark)}</g>
    <g transform="translate(368 240)"><rect width="144" height="46" rx="5" fill="${css(P.sage)}"/>${text(72, 30, 18, '가죽 분리수거', dark)}</g>
    <g transform="translate(0 292)"><rect width="112" height="92" fill="${ivory}"/><circle cx="45" cy="46" r="29" fill="${dark}"/><circle cx="45" cy="46" r="22" fill="none" stroke="${css(P.steel)}" stroke-width="3"/><circle cx="45" cy="46" r="5" fill="${css(P.steel)}"/>${[0, 60, 120, 180, 240, 300].map((a) => `<path d="M45 46L${45 + Math.cos(a * Math.PI / 180) * 20} ${46 + Math.sin(a * Math.PI / 180) * 20}" stroke="${css(P.steel)}" stroke-width="3"/>`).join('')}</g>
    <g transform="translate(118 292)"><rect width="170" height="92" fill="${css(P.cream)}"/><path d="M18 73L39 21L57 73ZM77 73L101 17L120 73ZM138 73L158 25L166 73Z" fill="${leather}"/><path d="M24 76H163" stroke="${brass}" stroke-width="5"/>${text(86, 91, 15, '가죽 공방', dark)}</g>
  </svg>`, 512, 384);
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const cx = -0.65, front = 1.72, rear = -2.00;

  // The original full footprint slab and a slightly inset paving course keep every prop grounded.
  box(M.paving, 0, 0.065, 0, W, 0.13, D, { uv: 1.6 });
  box(M.ivory, 0, 0.155, 0, W - 0.14, 0.05, D - 0.14);
  box(M.paving, 0, 0.20, 0, W - 0.28, 0.04, D - 0.28, { uv: 1.0 });
  box(M.leaf, 1.68, 0.225, -0.10, 1.48, 0.014, 4.18);
  for (const z of [-1.72, -0.72, 0.28, 1.28]) box(M.ivory, 1.68, 0.236, z, 1.30, 0.018, 0.035);

  // Two-storey main mass: brick-like warm lower band, plaster upper walls and real roof edges.
  box(M.burgundy, cx, 0.46, (front + rear) / 2, 3.38, 0.52, front - rear, { uv: 1.35 });
  box(M.ivory, cx, 0.73, (front + rear) / 2, 3.44, 0.065, front - rear + 0.06);
  box(M.plaster, cx, 1.94, (front + rear) / 2, 3.38, 2.40, front - rear, { uv: 1.8, res: 0.85 });
  box(M.wood, cx, 3.17, (front + rear) / 2, 3.48, 0.13, front - rear + 0.08);
  for (const x of [cx - 1.71, cx + 1.71]) box(M.wood, x, 1.96, front + 0.025, 0.08, 2.40, 0.08);
  prism(M.roof, M.plaster, cx, 3.25, -0.14, 3.56, 3.94, 0.94, { ridge: 'z', slab: 0.085, uv: 1.45, res: 0.85 });
  box(M.wood, cx, 3.235, -0.14, 3.62, 0.10, 4.00);
  box(M.roof, cx, 4.205, -0.14, 0.16, 0.07, 3.98);
  for (const z of [1.89, -2.17]) for (const s of [-1, 1]) {
    const fascia = box(M.wood, cx + s * 0.89, 3.70, z, 1.82, 0.07, 0.07);
    transform(fascia, { rotZ: -s * 27.3, about: [cx + s * 0.89, 3.70, z] });
  }

  const frontFace = face('+z', front + 0.015);
  const rearFace = face('-z', rear - 0.015);
  const leftFace = face('-x', cx - 1.71);
  const rightFace = face('+x', cx + 1.71);

  // Upper windows and lower shop windows, with sills and workshop scenes behind opaque glass.
  windowAt(frontFace, -1.56, 2.72, 0.68, 0.52, 'windowWorkshop', false);
  windowAt(frontFace, 0.23, 2.72, 0.68, 0.52, 'windowLeather', false);
  windowAt(leftFace, -1.16, 2.71, 0.82, 0.57, null, true);
  windowAt(leftFace, 0.38, 2.71, 0.78, 0.57, 'windowWorkshop', true);
  windowAt(rightFace, -0.88, 2.72, 0.70, 0.56, null, true);
  windowAt(rearFace, 1.02, 2.62, 0.76, 0.52, null, true);
  windowAt(rearFace, -0.28, 2.62, 0.66, 0.52, 'windowLeather', true);
  windowAt(leftFace, -1.16, 1.35, 0.92, 0.72, null, true);

  // Broad signboard echoes the original front trim and makes the Korean role obvious from the street.
  round(M.wood, cx, 2.30, front + 0.12, 3.10, 0.58, 0.15, 0.035);
  label('sign', cx, 2.30, front + 0.205, 3.00, 0.48);
  for (const x of [cx - 1.25, cx + 1.25]) {
    cylinder(M.brass, x, 2.30, front + 0.215, 0.035, 0.07, { seg: 8, res: 8 });
  }

  // Front display bay: shelves of boots under a striped awning.
  windowAt(frontFace, -1.48, 1.32, 1.08, 0.96, 'windowLeather', false);
  for (let i = 0; i < 7; i++) {
    const x = -2.09 + (i + 0.5) * 0.20, mat = i % 2 ? M.ivory : M.burgundy;
    const awning = box(mat, x, 1.99, front + 0.24, 0.20, 0.045, 0.38);
    transform(awning, { rotX: 14, about: [x, 1.99, front + 0.24] });
    box(mat, x, 1.89, front + 0.42, 0.20, 0.13, 0.03);
  }
  box(M.ivory, -1.48, 1.79, front + 0.14, 1.28, 0.08, 0.13);
  for (const x of [-2.04, -0.92]) {
    box(M.brass, x, 1.88, front + 0.25, 0.035, 0.25, 0.035);
    transform(box(M.brass, x, 1.83, front + 0.39, 0.035, 0.035, 0.30), { rotX: -25, about: [x, 1.83, front + 0.39] });
  }

  // Glazed porch puts the catalogue door exactly at the given +z entrance.
  const ex = row.entrance.x, ez = row.entrance.z;
  for (const s of [-1, 1]) {
    box(M.cream, ex + s * 0.54, 1.28, 1.94, 0.075, 2.10, 0.58);
    box(M.burgundy, ex + s * 0.54, 0.39, 1.94, 0.085, 0.36, 0.60);
    decal(M.glass, ex + s * 0.59, 1.44, 1.94, 0.55, 1.35, s > 0 ? '+x' : '-x');
    box(M.ivory, ex + s * 0.59, 1.45, 1.94, 0.035, 1.42, 0.045);
  }
  box(M.wood, ex, 1.26, ez - 0.055, 1.02, 2.00, 0.10);
  box(M.burgundy, ex, 1.27, ez - 0.005, 0.88, 1.88, 0.035);
  decal(M.glass, ex, 1.50, ez + 0.016, 0.70, 1.00, '+z');
  box(M.ivory, ex, 0.71, ez + 0.018, 0.73, 0.30, 0.025);
  for (const s of [-1, 1]) box(M.ivory, ex + s * 0.49, 1.28, ez - 0.04, 0.07, 2.04, 0.11);
  box(M.ivory, ex, 2.26, ez - 0.04, 1.06, 0.07, 0.11);
  box(M.brass, ex + 0.22, 1.17, ez - 0.01, 0.34, 0.035, 0.025);
  box(M.brass, ex, 1.17, ez - 0.025, 0.52, 0.038, 0.02);
  label('open', ex, 1.92, ez + 0.038, 0.48, 0.20);
  label('number', ex, 2.39, ez + 0.037, 0.34, 0.15);
  box(M.paving, ex, 0.25, 2.05, 1.16, 0.07, 0.34);
  box(M.ivory, ex, 0.30, 2.16, 1.04, 0.035, 0.22);
  round(M.ivory, ex, 2.38, 1.98, 1.20, 0.10, 0.52, 0.024);
  for (let i = 0; i < 7; i++) {
    const x = ex - 0.52 + i * 0.173, mat = i % 2 ? M.ivory : M.teal;
    box(mat, x, 2.438, 1.98, 0.173, 0.018, 0.51);
    box(mat, x, 2.34, 2.24, 0.173, 0.14, 0.025);
  }
  // Lantern and enamel number plate beside the door.
  box(M.wood, 0.68, 1.93, front + 0.11, 0.08, 0.22, 0.08);
  box(M.brass, 0.68, 2.03, front + 0.16, 0.19, 0.035, 0.045);
  box(M.light, 0.68, 1.91, front + 0.18, 0.14, 0.16, 0.11);

  // Right-hand low work yard: the original side wing becomes a sheltered cutting and repair bay.
  box(M.paving, 1.70, 0.275, 0.34, 1.37, 0.10, 3.15, { uv: 1.0 });
  box(M.burgundy, 1.70, 2.48, 0.34, 1.34, 0.12, 3.06);
  for (const x of [1.16, 2.28]) for (const z of [-1.03, 1.58]) {
    box(M.wood, x, 1.36, z, 0.105, 2.30, 0.105);
    box(M.paving, x, 0.37, z, 0.17, 0.13, 0.17);
  }
  box(M.wood, 1.70, 2.39, 1.58, 1.22, 0.11, 0.10);
  box(M.wood, 2.28, 2.40, 0.34, 0.10, 0.12, 2.70);
  label('craft', 1.70, 2.50, 1.645, 1.02, 0.30);
  for (const z of [-0.72, 0.12, 0.96]) {
    box(M.wood, 1.70, 2.60, z, 1.22, 0.045, 0.04);
    for (const x of [1.40, 1.77, 2.10]) box(M.leaf, x, 2.66, z + 0.06, 0.19, 0.15, 0.11);
  }
  // Cutting table, leather rolls, shoe last and a small rack of finished shoes.
  box(M.wood, 1.67, 0.79, 0.50, 0.82, 0.12, 1.08);
  for (const x of [1.31, 2.03]) for (const z of [0.08, 0.92]) box(M.charcoal, x, 0.47, z, 0.06, 0.52, 0.06);
  box(M.brass, 1.67, 0.87, 0.50, 0.66, 0.025, 0.90);
  shoeLast(1.62, 0.93, 0.32, 0.70, M.burgundy);
  leatherRoll(1.92, 1.13, 0.77, 0.85, M.leather);
  leatherRoll(1.92, 1.13, 0.25, 0.72, M.blueLeather);
  box(M.wood, 1.35, 1.14, 1.35, 0.055, 1.15, 0.55);
  for (const [z, mat] of [[1.19, M.leather], [1.43, M.burgundy], [1.67, M.blueLeather]]) shoeLast(1.35, 1.18, z, 0.40, mat);
  // A readable standing boot display preserves the original burgundy/yellow side prop.
  box(M.paving, 1.72, 0.45, 1.53, 0.94, 0.12, 0.66);
  round(M.burgundy, 1.72, 1.15, 1.53, 0.76, 1.30, 0.55, 0.065);
  box(M.darkLeather, 1.72, 1.80, 1.53, 0.54, 0.48, 0.43);
  box(M.brass, 1.72, 1.24, 1.83, 0.38, 0.08, 0.035);
  box(M.brass, 1.72, 1.24, 1.23, 0.38, 0.08, 0.035);
  label('boot', 1.72, 1.41, 1.82, 0.50, 0.27);

  // Rear service door, AC condenser and drainpipes make the quiet side believable.
  box(M.burgundy, -0.08, 1.17, rear - 0.04, 0.68, 1.80, 0.07);
  for (const x of [-0.43, 0.27]) box(M.ivory, x, 1.17, rear - 0.085, 0.045, 1.90, 0.09);
  for (const y of [0.63, 0.76, 0.89]) box(M.ivory, -0.08, y, rear - 0.095, 0.46, 0.022, 0.014);
  box(M.brass, -0.31, 1.18, rear - 0.10, 0.12, 0.028, 0.03);
  label('craft', -0.08, 1.70, rear - 0.095, 0.44, 0.14, '-z');
  box(M.paving, -0.08, 0.25, rear - 0.10, 0.80, 0.06, 0.26);
  round(M.ivory, -1.30, 1.28, rear - 0.09, 0.88, 0.52, 0.28, 0.035);
  label('fan', -1.30, 1.28, rear - 0.235, 0.48, 0.39, '-z');
  for (const x of [-1.58, -0.98]) {
    box(M.steel, x, 0.92, rear - 0.10, 0.05, 0.06, 0.28);
    box(M.steel, x, 1.06, rear + 0.02, 0.05, 0.27, 0.045);
  }
  box(M.ivory, -0.77, 1.14, rear - 0.03, 0.045, 1.04, 0.045);
  box(M.ivory, -0.86, 1.34, rear - 0.10, 0.22, 0.045, 0.045);
  for (const x of [-2.34, 1.05]) {
    cylinder(M.teal, x, 1.70, -2.10, 0.035, 2.82, { seg: 8, res: 10 });
    for (const y of [0.48, 1.62, 2.82]) box(M.steel, x, y, -2.08, 0.10, 0.035, 0.10);
    box(M.teal, x, 0.29, -2.17, 0.065, 0.065, 0.22);
  }

  // Roof display: the original giant leather boot, buckle and spur remain the visual landmark.
  round(M.leather, -1.42, 4.94, -0.18, 0.72, 1.48, 0.68, 0.07);
  round(M.darkLeather, -0.92, 4.47, -0.18, 1.22, 0.56, 0.78, 0.10);
  round(M.burgundy, -0.49, 4.39, -0.18, 0.70, 0.43, 0.82, 0.13);
  box(M.brass, -1.42, 5.17, 0.18, 0.40, 0.11, 0.045);
  box(M.brass, -1.42, 5.17, 0.22, 0.10, 0.22, 0.045);
  box(M.brass, -1.42, 5.17, 0.14, 0.10, 0.22, 0.045);
  box(M.burgundy, -1.42, 5.27, 0.19, 0.62, 0.10, 0.045);
  box(M.burgundy, -1.42, 4.66, 0.19, 0.52, 0.055, 0.04);
  box(M.leather, -1.42, 5.72, -0.18, 0.84, 0.18, 0.78);
  for (const x of [-1.77, -1.08]) box(M.brass, x, 5.72, 0.18, 0.055, 0.055, 0.04);
  box(M.brass, -1.88, 4.38, -0.18, 0.48, 0.045, 0.045);
  round(M.brass, -2.12, 4.38, -0.18, 0.18, 0.16, 0.12, 0.025);
  box(M.wood, -1.42, 4.19, -0.18, 0.88, 0.10, 0.62);
  // Small satchel beside the boot, echoing the second original roof ornament.
  round(M.burgundy, 0.23, 4.47, -0.18, 0.72, 0.72, 0.38, 0.06);
  box(M.leather, 0.23, 4.60, 0.025, 0.62, 0.10, 0.05);
  box(M.brass, 0.23, 4.33, 0.025, 0.34, 0.10, 0.045);
  for (const x of [0.05, 0.41]) box(M.brass, x, 4.33, 0.06, 0.045, 0.12, 0.025);
  label('boot', 0.23, 4.53, 0.035, 0.36, 0.16);
  // Two short drying vents sit on the rear roof slope below the height landmark.
  for (const x of [-0.13, 0.46]) {
    cylinder(M.steel, x, 3.82, -1.05, 0.11, 0.30, { seg: 8, res: 8 });
    cylinder(M.charcoal, x, 3.98, -1.05, 0.14, 0.045, { seg: 8, res: 8 });
  }

  // Street life: plants, a bench, a sorting bin and a neat leather offcut crate.
  plant(-2.10, 1.98, 0.82, true);
  plant(2.12, 1.96, 0.72, false);
  bench(-1.38, -2.00, 1.12);
  round(M.teal, 1.93, 0.52, -1.67, 0.44, 0.58, 0.42, 0.035);
  box(M.ivory, 1.93, 0.83, -1.67, 0.48, 0.07, 0.45);
  label('recycle', 1.93, 0.55, -1.89, 0.30, 0.12, '-z');
  box(M.wood, -1.98, 0.46, 1.82, 0.70, 0.32, 0.48);
  box(M.soil, -1.98, 0.64, 1.82, 0.58, 0.024, 0.37);
  for (const [x, z, mat] of [[-2.20, 1.74, M.leather], [-2.04, 1.88, M.burgundy], [-1.84, 1.74, M.blueLeather]]) shoeLast(x, 0.66, z, 0.24, mat);

  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Leathercraft workshop exceeds town budget: ${points} points`);
  return {
    materials: [
      { name: 'Warm cream plaster', texture: 0 },
      { name: 'Slate roof tiles', texture: 1 },
      { name: 'Oak and walnut joinery', texture: 2 },
      { name: 'Opaque reflected window glass', texture: 3 },
      { name: 'Paving and stone sills', texture: 4 },
      { name: 'Korean leathercraft signs and labels', texture: 5 },
      ...[
        ['Ivory trim', P.ivory], ['Burgundy painted trim', C.burgundy], ['Chestnut leather', C.leather],
        ['Deep leather shadow', C.darkLeather], ['Soft brass fittings', P.brass], ['Galvanized steel', P.steel],
        ['Muted teal paint', P.teal], ['Terracotta pots', P.clay], ['Sage foliage', C.leaf],
        ['Potting soil', C.soil], ['Warm door light', P.butter], ['Charcoal hardware', P.charcoal],
        ['Blue leather accent', C.blueLeather],
      ].map(([name, color]) => ({ name, color: linear(color) })),
    ],
    textures: [
      await plasterTexture(P.cream, { size: 128, seed: 91041 }),
      await roofTexture(P.navy, { size: 128, rows: 8, seed: 91042 }),
      await woodTexture('oak', { size: 128, seed: 91043, marks: false }),
      await glassTexture({ tint: mix(P.sky, P.teal, 0.10), curtain: P.ivory, size: 128, seed: 91044 }),
      await concreteTexture(C.paving, { size: 128, joint: 0.55, seed: 91045 }),
      await shopAtlas(),
    ],
    bake: { rays: 48, far: 1.05, strength: 0.40 },
  };
}
