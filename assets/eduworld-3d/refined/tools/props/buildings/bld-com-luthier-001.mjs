// 바이올린 하우스: retain the little gabled workshop, low right annex, and its two violin emblems.
import { box, roundedBox, cylinder, decal, prism, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, concreteTexture, roofTexture,
  glassTexture, woodTexture, drawing,
} from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, k) => a.map((v) => v * k);
const linear = (a) => [...a.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];

const M = {
  wall: 0, paving: 1, roof: 2, glass: 3, print: 4, wood: 5,
  ivory: 6, teal: 7, dark: 8, brass: 9, steel: 10, clay: 11,
  leaf: 12, soil: 13, light: 14, blue: 15, blush: 16, violin: 17,
};
const C = {
  roof: mix(P.teal, P.navy, 0.52),
  teal: mix(P.teal, P.navy, 0.24),
  leaf: mix(P.sage, P.teal, 0.22),
  soil: shade(WOODS.walnut.base, 0.58),
  walnut: WOODS.walnut.base,
};

const CELL = {
  sign: [0, 0, 512, 96],
  windowBench: [0, 102, 208, 148],
  windowInstruments: [214, 102, 208, 148],
  open: [0, 258, 126, 48],
  number: [132, 258, 94, 48],
  recycle: [232, 258, 80, 72],
  fan: [320, 258, 72, 72],
};

function rgb(a) { return `rgb(${a.map(Math.round).join(',')})`; }

function instrument(x, y, s, color) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 -28 C-13 -37 -17 -27 -11 -17 C-23 -8 -22 5 -12 12 C-19 24 -10 39 0 33 C10 39 19 24 12 12 C22 5 23 -8 11 -17 C17 -27 13 -37 0 -28Z" fill="${color}" stroke="${rgb(shade(WOODS.walnut.base, 0.65))}" stroke-width="2"/>
    <path d="M-2 -25 L-2 -46 L2 -46 L2 -25 M0 -45 L0 -55" fill="none" stroke="${rgb(P.charcoal)}" stroke-width="4" stroke-linecap="round"/>
    <path d="M-7 0 Q-12 -6 -9 -13 M7 0 Q12 -6 9 -13" fill="none" stroke="${rgb(P.cream)}" stroke-width="2"/>
    <path d="M-4 8 L4 8 M0 -22 L0 20" fill="none" stroke="${rgb(P.butter)}" stroke-width="1.5"/>
  </g>`;
}

function windowScene(kind) {
  const blue = rgb(mix(P.sky, P.teal, 0.12)), wood = rgb(WOODS.oak.base), dark = rgb(P.charcoal);
  const cream = rgb(P.ivory), brass = rgb(P.brass), walnut = rgb(WOODS.walnut.base);
  const inner = kind === 'bench'
    ? `<rect x="18" y="25" width="172" height="69" rx="3" fill="${rgb(P.sand)}"/>
       <path d="M18 46 H190 M18 77 H190" stroke="${wood}" stroke-width="7"/>
       ${instrument(57, 50, 0.57, walnut)}${instrument(108, 49, 0.48, rgb(P.clay))}${instrument(158, 49, 0.43, walnut)}
       <rect x="16" y="99" width="176" height="26" fill="${wood}"/><rect x="20" y="98" width="168" height="7" fill="${brass}"/>
       <path d="M32 127 V139 M175 127 V139" stroke="${dark}" stroke-width="5"/>
       <rect x="28" y="109" width="38" height="13" rx="2" fill="${brass}"/><rect x="72" y="109" width="32" height="13" rx="2" fill="${cream}"/>`
    : `<rect x="18" y="26" width="172" height="68" rx="3" fill="${rgb(P.cream)}"/>
       <path d="M26 41 H182 M26 71 H182" stroke="${wood}" stroke-width="6"/>
       ${instrument(59, 55, 0.57, walnut)}${instrument(119, 57, 0.48, rgb(P.clay))}
       <rect x="35" y="98" width="139" height="29" rx="3" fill="${wood}"/><path d="M44 104 H165 M50 113 H156" stroke="${cream}" stroke-width="3"/>
       <path d="M28 131 H181" stroke="${dark}" stroke-width="5"/><path d="M42 131 V143 M166 131 V143" stroke="${dark}" stroke-width="5"/>`;
  return `<rect width="208" height="148" fill="${blue}"/>
    <rect x="8" y="7" width="192" height="134" fill="${rgb(P.cream)}"/>
    <rect x="13" y="12" width="182" height="123" fill="${blue}"/>
    <path d="M14 13 L83 13 L14 76Z" fill="${cream}" opacity=".28"/>
    <path d="M20 16 V131 M188 16 V131" stroke="${cream}" stroke-width="10" opacity=".72"/>
    ${inner}
    <path d="M14 105 H194" stroke="${cream}" stroke-width="4" opacity=".8"/>
    <rect x="7" y="6" width="194" height="136" fill="none" stroke="${walnut}" stroke-width="4"/>`;
}

function shopAtlas() {
  const teal = rgb(C.teal), cream = rgb(P.ivory), brass = rgb(P.brass), ink = rgb(P.charcoal);
  const text = (x, y, size, label, color = ink) =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="${color}">${label}</text>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="384" font-family="WenQuanYi Zen Hei" font-weight="bold">
    <rect width="512" height="384" fill="${cream}"/>
    <g><rect x="2" y="2" width="508" height="92" rx="10" fill="${teal}" stroke="${brass}" stroke-width="5"/>
      <rect x="10" y="10" width="492" height="76" rx="7" fill="none" stroke="${cream}" stroke-width="2"/>
      <path d="M25 15 V81 M487 15 V81" stroke="${brass}" stroke-width="3"/>
      ${text(256, 43, 34, '바이올린 하우스', cream)}${text(256, 73, 18, '수제 악기 공방  ·  조율 · 수리', rgb(P.butter))}</g>
    <g transform="translate(0 102)">${windowScene('bench')}</g>
    <g transform="translate(214 102)">${windowScene('instruments')}</g>
    <g><rect x="2" y="260" width="122" height="44" rx="5" fill="${cream}" stroke="${teal}" stroke-width="4"/>${text(63, 290, 23, '영업중', teal)}</g>
    <g><rect x="134" y="260" width="90" height="44" rx="5" fill="${teal}" stroke="${brass}" stroke-width="3"/>${text(179, 290, 23, '12-7', cream)}</g>
    <g transform="translate(232 258)"><rect width="80" height="72" rx="5" fill="${rgb(P.sage)}" stroke="${teal}" stroke-width="3"/>
      <path d="M37 13 L47 29 H40 L35 23 L29 34 H18Z M52 30 L62 43 H44 V37 H53 L47 29Z M33 51 H16 L25 36 L31 39 L27 45 H38Z" fill="${teal}"/>
      ${text(61, 65, 11, '분리배출', teal)}</g>
    <g transform="translate(320 258)"><rect width="72" height="72" rx="5" fill="${rgb(P.ivory)}"/>
      <circle cx="36" cy="36" r="26" fill="${rgb(P.steel)}" stroke="${ink}" stroke-width="3"/>
      <circle cx="36" cy="36" r="20" fill="none" stroke="${rgb(P.warmGrey)}" stroke-width="2"/>
      <circle cx="36" cy="36" r="5" fill="${ink}"/><path d="M36 16 V31 M18 45 L31 38 M54 45 L41 38" stroke="${ink}" stroke-width="4"/></g>
  </svg>`, 512, 384);
}

function atlasDecal(name, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, cw, ch] = CELL[name];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? (v + n * ch) / 384 : (u + n * cw) / 512));
  return p;
}

function face(facing, plane) {
  const isX = facing.endsWith('x'), sign = facing.startsWith('-') ? -1 : 1;
  const at = (u, y, o = 0) => isX ? [plane + sign * o, y, -sign * u] : [sign * u, y, plane + sign * o];
  return {
    box(m, u, y, o, w, h, d) { return box(m, ...at(u, y, o), ...(isX ? [d, h, w] : [w, h, d])); },
    glass(u, y, o, w, h) { return decal(M.glass, ...at(u, y, o), w, h, facing); },
    atlas(name, u, y, o, w, h) { return atlasDecal(name, ...at(u, y, o), w, h, facing); },
  };
}

function windowAt(f, u, y, w, h, art = null, divided = true) {
  f.box(M.wood, u, y, 0.028, w + 0.10, h + 0.10, 0.07);
  f.box(M.ivory, u, y, 0.069, w, h, 0.035);
  if (art) f.atlas(art, u, y, 0.090, w - 0.035, h - 0.035);
  else f.glass(u, y, 0.090, w - 0.035, h - 0.035);
  if (divided) {
    f.box(M.teal, u, y, 0.105, 0.035, h - 0.02, 0.022);
    f.box(M.teal, u, y + 0.08, 0.105, w - 0.02, 0.035, 0.022);
  }
  f.box(M.paving, u, y - h / 2 - 0.055, 0.045, w + 0.17, 0.075, 0.15);
  f.box(M.ivory, u, y + h / 2 + 0.045, 0.034, w + 0.11, 0.055, 0.11);
}

function pot(x, z, flower = false, h = 0.88) {
  box(M.paving, x, 0.235, z, 0.40, 0.07, 0.40);
  cylinder(M.clay, x, 0.355, z, 0.16, 0.24, { seg: 8, res: 8 });
  cylinder(M.ivory, x, 0.485, z, 0.175, 0.04, { seg: 8, res: 8 });
  cylinder(M.soil, x, 0.51, z, 0.14, 0.012, { seg: 8, res: 8 });
  cylinder(M.leaf, x, 0.67, z, 0.025, 0.32, { seg: 6, res: 8 });
  for (const [dx, dz, dy, s] of [[-0.10, 0.00, 0.02, 0.23], [0.09, 0.03, 0.08, 0.25], [0.00, -0.08, 0.12, 0.24]]) {
    roundedBox(M.leaf, x + dx, h - dy, z + dz, s, 0.22, s, 0.07, { seg: 1, res: 0.3 });
  }
  if (flower) for (const dx of [-0.09, 0.08]) {
    cylinder(M.blush, x + dx, h + 0.055, z + 0.015, 0.055, 0.035, { seg: 6, res: 8 });
    cylinder(M.brass, x + dx, h + 0.078, z + 0.015, 0.018, 0.012, { seg: 6, res: 8 });
  }
}

function violinBody(x, y, z, scale, depth) {
  // A local low-point extrusion gives the distinctive bouts and waist without stacked spheres.
  const outline = [[0,-0.62],[-0.21,-0.61],[-0.35,-0.53],[-0.40,-0.39],[-0.40,-0.26],[-0.36,-0.14],
    [-0.23,0],[-0.24,0.11],[-0.34,0.20],[-0.33,0.36],[-0.22,0.49],[-0.12,0.50],[-0.10,0.43],
    [0.10,0.43],[0.12,0.50],[0.22,0.49],[0.33,0.36],[0.34,0.20],[0.24,0.11],[0.23,0],
    [0.36,-0.14],[0.40,-0.26],[0.40,-0.39],[0.35,-0.53],[0.21,-0.61]].reverse();
  const positions = [], normals = [], uvs = [], indices = [], n = outline.length;
  const vertex = (px, py, pz, nx, ny, nz, u, v) => {
    positions.push(px, py, pz); normals.push(nx, ny, nz); uvs.push(u, v);
    return positions.length / 3 - 1;
  };
  for (const sign of [-1, 1]) {
    const cz = z + sign * depth / 2, c = vertex(x, y, cz, 0, 0, sign, 0.5, 0.5);
    for (const [a, b] of outline) vertex(x + a * scale, y + b * scale, cz, 0, 0, sign, a + 0.5, b + 0.62);
    for (let i = 0; i < n; i++) {
      const a = c + 1 + i, b = c + 1 + (i + 1) % n;
      indices.push(...(sign > 0 ? [c, a, b] : [c, b, a]));
    }
  }
  for (let i = 0; i < n; i++) {
    const [a, b] = outline[i], [c, d] = outline[(i + 1) % n], len = Math.hypot(c - a, d - b);
    const nx = (d - b) / len, ny = -(c - a) / len, base = positions.length / 3;
    for (const [px, py, pz] of [[a,b,-1],[c,d,-1],[c,d,1],[a,b,1]])
      vertex(x + px * scale, y + py * scale, z + pz * depth / 2, nx, ny, 0, (px + 0.5), (py + 0.62));
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  allParts().push({ material: M.violin, positions, normals, uvs, indices,
    box: { min: [x - 0.40 * scale, y - 0.62 * scale, z - depth / 2], max: [x + 0.40 * scale, y + 0.50 * scale, z + depth / 2] } });
}

function violinDetails(x, y, z, scale) {
  const front = z + 0.097;
  box(M.dark, x, y + 0.28 * scale, front, 0.065 * scale, 0.86 * scale, 0.018);
  box(M.dark, x, y - 0.42 * scale, front, 0.12 * scale, 0.18 * scale, 0.02);
  box(M.brass, x, y - 0.14 * scale, front + 0.012, 0.24 * scale, 0.035, 0.025);
  for (const side of [-1, 1]) {
    const f = box(M.dark, x + side * 0.19 * scale, y - 0.06 * scale, front, 0.032, 0.17 * scale, 0.018);
    transform(f, { rotZ: side * -16, about: [x + side * 0.19 * scale, y - 0.06 * scale, front] });
  }
  for (const dx of [-0.020, 0.020]) box(M.ivory, x + dx * scale, y + 0.07 * scale, front + 0.014, 0.006, 0.88 * scale, 0.007);
}

function roofViolin(x, z) {
  box(M.paving, x, 3.88, z, 1.08, 0.46, 0.72);
  roundedBox(M.brass, x, 4.105, z, 1.18, 0.11, 0.80, 0.025, { seg: 1, res: 1 });
  box(M.dark, x, 4.23, z - 0.02, 0.12, 0.18, 0.12);
  violinBody(x, 4.84, z, 1.0, 0.18);
  box(M.wood, x, 5.50, z, 0.14, 0.61, 0.15);
  box(M.dark, x, 5.49, z + 0.081, 0.07, 0.59, 0.023);
  roundedBox(M.violin, x, 5.80, z, 0.22, 0.16, 0.22, 0.045, { seg: 1, res: 1 });
  for (const [dx, dy] of [[-0.14, 5.65], [0.14, 5.73]]) box(M.dark, x + dx, dy, z - 0.025, 0.18, 0.045, 0.07);
  violinDetails(x, 4.84, z, 1.0);
  box(M.wood, x, 4.77, z + 0.18, 1.62, 0.045, 0.04);
  box(M.ivory, x, 4.745, z + 0.18, 1.46, 0.009, 0.018);
}

function violinStreetSign(x, z) {
  box(M.paving, x, 0.44, z, 0.74, 0.20, 0.64);
  box(M.brass, x, 0.565, z, 0.57, 0.05, 0.48);
  box(M.teal, x, 0.96, z - 0.025, 0.10, 0.78, 0.10);
  violinBody(x, 1.65, z, 0.64, 0.16);
  box(M.wood, x, 2.095, z, 0.10, 0.43, 0.13);
  roundedBox(M.violin, x, 2.285, z, 0.15, 0.12, 0.15, 0.025, { seg: 1, res: 1 });
  violinDetails(x, 1.65, z - 0.008, 0.64);
}

export default async function make(row) {
  // The original full-width paving datum fixes the catalog footprint and ground plane.
  box(M.paving, 0, 0.10, 0, row.w, 0.20, row.d, { uv: 1.0, res: 0.65 });
  box(M.ivory, 0, 0.215, 0, 4.88, 0.07, 4.48);
  box(M.paving, 0, 0.255, 0, 4.64, 0.05, 4.25);

  // Main cream workshop body, with the lower right repair-room wing kept in place.
  box(M.paving, -0.45, 0.30, 0.05, 4.08, 0.20, 4.25);
  box(M.wall, -0.45, 1.70, 0.05, 4.08, 2.80, 4.25, { uv: 1.0, res: 0.72 });
  box(M.teal, -0.45, 0.62, 0.05, 4.10, 0.09, 4.27);
  // Soft ceramic eaves and a steep dark tiled gable retain the original cottage silhouette.
  prism(M.roof, M.wall, -0.45, 3.10, 0.075, 4.18, 4.50, 1.23, { ridge: 'z', slab: 0.12, uv: 1.15, res: 0.60 });
  box(M.ivory, -0.45, 3.10, 0.075, 4.20, 0.09, 4.52);
  box(M.roof, -0.45, 4.33, 0.075, 0.20, 0.10, 4.50);

  // Low attached annex: compact repair room with a shallow roof and ventilator.
  box(M.paving, 1.88, 0.30, -0.45, 1.28, 0.20, 2.48);
  box(M.wall, 1.88, 1.28, -0.45, 1.28, 1.78, 2.48, { uv: 0.9, res: 0.55 });
  box(M.ivory, 1.88, 2.20, -0.45, 1.38, 0.12, 2.58);
  box(M.roof, 1.88, 2.30, -0.45, 1.40, 0.10, 2.62, { uv: 0.75 });
  box(M.teal, 1.88, 2.37, -0.45, 1.34, 0.035, 2.56);
  // Seated metal roof vent, with a hood and a collar.
  box(M.paving, 1.91, 2.405, -0.93, 0.44, 0.06, 0.42);
  cylinder(M.steel, 1.91, 2.64, -0.93, 0.13, 0.40, { seg: 10, res: 8 });
  cylinder(M.brass, 1.91, 2.84, -0.93, 0.16, 0.045, { seg: 10, res: 8 });
  cylinder(M.steel, 1.91, 2.89, -0.93, 0.11, 0.045, { seg: 10, res: 8 });

  // Shopfront: wooden display windows and opaque art panels showing violin workbenches.
  const front = face('+z', 2.20), back = face('-z', -2.075);
  const left = face('-x', -2.49), right = face('+x', 2.52);
  windowAt(front, -1.53, 1.48, 0.89, 1.16, 'windowBench', false);
  windowAt(front, 1.02, 1.48, 0.86, 1.16, 'windowInstruments', false);
  // Three small high panes preserve the original row of dark upper windows.
  for (const x of [-1.55, -0.45, 0.65]) {
    box(M.wood, x, 3.35, 2.292, 0.34, 0.48, 0.055);
    box(M.ivory, x, 3.35, 2.322, 0.28, 0.41, 0.025);
    decal(M.glass, x, 3.35, 2.337, 0.22, 0.35, '+z');
    box(M.teal, x, 3.35, 2.343, 0.035, 0.34, 0.018);
    box(M.paving, x, 3.105, 2.318, 0.39, 0.055, 0.12);
  }

  // Warm walnut fascia with the shop's Korean name and craft description.
  roundedBox(M.wood, -0.45, 2.77, 2.25, 3.44, 0.49, 0.14, 0.035, { seg: 1, res: 0.35 });
  roundedBox(M.teal, -0.45, 2.77, 2.326, 3.34, 0.41, 0.025, 0.018, { seg: 1, res: 0.35 });
  atlasDecal('sign', -0.45, 2.77, 2.342, 3.29, 0.39);
  for (const x of [-2.10, 1.20]) box(M.brass, x, 2.77, 2.343, 0.035, 0.34, 0.018);

  // Catalog entrance remains centered on +z at (0, 2.35): timber door, glazed upper panel and push bar.
  box(M.wood, 0, 1.39, 2.285, 1.04, 1.98, 0.13);
  box(M.ivory, 0, 1.39, 2.348, 0.94, 1.88, 0.035);
  box(M.teal, 0, 1.39, 2.352, 0.84, 1.80, 0.022);
  decal(M.glass, 0, 1.62, 2.35, 0.67, 1.28, '+z');
  box(M.wood, 0, 0.68, 2.349, 0.78, 0.38, 0.025);
  box(M.brass, 0, 1.00, 2.352, 0.72, 0.045, 0.025);
  box(M.brass, 0.30, 1.28, 2.354, 0.04, 0.32, 0.035);
  box(M.brass, 0.30, 1.28, 2.37, 0.10, 0.07, 0.045);
  atlasDecal('open', 0, 2.03, 2.35, 0.44, 0.17);
  // Two seated stone treads reach the door while staying inside the 4.7 m footprint.
  box(M.paving, 0, 0.26, 2.06, 1.34, 0.12, 0.48);
  box(M.ivory, 0, 0.325, 2.06, 1.30, 0.025, 0.43);
  box(M.paving, 0, 0.35, 2.20, 1.14, 0.12, 0.20);
  box(M.ivory, 0, 0.415, 2.20, 1.10, 0.025, 0.17);
  // Striped canvas hood over the entry, with a shallow valance and two brackets.
  box(M.wood, 0, 2.46, 2.24, 1.35, 0.10, 0.22);
  for (let i = 0; i < 9; i++) {
    const x = -0.6075 + i * 0.151875, m = i % 2 ? M.ivory : M.teal;
    const stripe = box(m, x, 2.425, 2.345, 0.151875, 0.035, 0.22);
    transform(stripe, { rotX: 7, about: [x, 2.425, 2.345] });
    box(m, x, 2.365, 2.348, 0.151875, 0.09, 0.025);
  }
  for (const x of [-0.58, 0.58]) box(M.brass, x, 2.30, 2.30, 0.035, 0.16, 0.045);
  // Warm door lantern and small address plate on the right jamb.
  box(M.wood, -0.76, 1.94, 2.255, 0.17, 0.22, 0.10);
  box(M.brass, -0.76, 1.94, 2.313, 0.13, 0.15, 0.025);
  box(M.light, -0.76, 1.94, 2.329, 0.075, 0.095, 0.012);
  box(M.wood, 0.76, 1.95, 2.265, 0.38, 0.20, 0.08);
  atlasDecal('number', 0.76, 1.95, 2.307, 0.32, 0.15);

  // Annex street-facing window, then modest side and rear panes with stone sills.
  const annexFront = face('+z', 0.79);
  windowAt(annexFront, -1.90, 1.28, 0.82, 0.78, 'windowBench', false);
  windowAt(left, 0.90, 1.45, 0.82, 1.04, null, true);
  windowAt(right, 1.08, 1.40, 0.78, 0.90, null, true);
  windowAt(back, -1.36, 1.45, 0.84, 1.06, null, true);
  windowAt(back, 0.55, 1.45, 0.78, 1.06, null, true);

  // Outdoor AC on brackets, its fan grille facing the lane.
  box(M.steel, 2.435, 1.00, -0.12, 0.19, 0.075, 0.66);
  box(M.steel, 2.435, 1.00, -0.78, 0.19, 0.075, 0.07);
  box(M.ivory, 2.455, 1.30, -0.45, 0.17, 0.52, 0.78);
  box(M.steel, 2.548, 1.30, -0.45, 0.018, 0.43, 0.68);
  face('+x', 2.548).atlas('fan', -0.45, 1.30, 0.002, 0.42, 0.42);
  for (const y of [1.08, 1.15, 1.45, 1.52]) box(M.dark, 2.554, y, -0.45, 0.012, 0.018, 0.60);
  box(M.teal, 2.49, 0.78, -0.96, 0.045, 0.42, 0.045);

  // Gutters, clipped downpipes and elbow shoes on the exposed workshop corners.
  cylinder(M.steel, -0.45, 3.035, 2.245, 4.02, 0.045, { axis: 'x', seg: 8, res: 8 });
  cylinder(M.steel, -0.45, 3.035, -2.17, 4.02, 0.045, { axis: 'x', seg: 8, res: 8 });
  for (const [x, z] of [[-2.49, 2.18], [1.58, 2.18], [-2.49, -2.06]]) {
    cylinder(M.teal, x, 1.71, z, 0.035, 2.62, { seg: 8, res: 8 });
    for (const y of [0.60, 1.58, 2.58, 2.90]) box(M.steel, x, y, z, 0.085, 0.035, 0.08);
    box(M.teal, x, 0.39, z + (z > 0 ? 0.055 : -0.055), 0.07, 0.08, 0.15);
  }

  // A small violin-shaped standing sign by the annex recalls the original street emblem.
  violinStreetSign(2.12, 1.58);
  // A padded instrument case and flowering pots make the narrow shopfront feel in use.
  roundedBox(M.wood, -2.02, 0.39, 1.26, 0.72, 0.25, 0.38, 0.08, { seg: 1, res: 0.25 });
  box(M.brass, -2.02, 0.395, 1.457, 0.54, 0.035, 0.018);
  box(M.dark, -2.02, 0.535, 1.26, 0.22, 0.035, 0.06);
  pot(-2.20, 1.72, true, 0.90);
  pot(1.52, 1.20, false, 0.82);

  // Recycling bin with its Korean recycling mark, grounded on the paving by the wing.
  box(M.teal, 1.49, 0.51, 1.43, 0.44, 0.56, 0.39);
  box(M.ivory, 1.49, 0.81, 1.43, 0.49, 0.07, 0.43);
  box(M.dark, 1.49, 0.56, 1.632, 0.32, 0.34, 0.018);
  atlasDecal('recycle', 1.49, 0.56, 1.643, 0.27, 0.25);

  // Roof sculpture: the original violin on its little golden saddle is preserved as the landmark.
  roofViolin(-0.45, -0.38);

  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Luthier shop exceeds town budget: ${points} points`);
  return {
    materials: [
      { name: 'Warm cream plaster', texture: 0 }, { name: 'Limestone paving and sills', texture: 1 },
      { name: 'Deep teal roof tiles', texture: 2 }, { name: 'Opaque reflected window glass', texture: 3 },
      { name: 'Korean sign, workshop displays and address labels', texture: 4 }, { name: 'Oak and walnut timber', texture: 5 },
      { name: 'Ivory ceramic trim', color: linear(P.ivory) }, { name: 'Muted teal painted wood', color: linear(C.teal) },
      { name: 'Charcoal iron fittings', color: linear(P.charcoal) }, { name: 'Soft brass details', color: linear(P.brass) },
      { name: 'Matte galvanized steel', color: linear(P.steel) }, { name: 'Terracotta planters', color: linear(P.clay) },
      { name: 'Sage foliage', color: linear(C.leaf) }, { name: 'Potting soil', color: linear(C.soil) },
      { name: 'Warm lantern glass', color: linear(P.butter) }, { name: 'Sky blue accents', color: linear(P.sky) },
      { name: 'Blush flowers', color: linear(P.blush) },
    ],
    textures: [
      await plasterTexture(P.cream, { seed: 910031, size: 256 }),
      await concreteTexture(mix(P.sand, P.ivory, 0.40), { joint: 0.55, seed: 121031, size: 128 }),
      await roofTexture(C.roof, { rows: 9, seed: 101031, size: 128 }),
      await glassTexture({ tint: mix(P.sky, P.teal, 0.14), curtain: P.ivory, seed: 111031, size: 128 }),
      await shopAtlas(),
      await woodTexture('oak', { seed: 3021, marks: false, size: 128 }),
    ],
    bake: { rays: 48, far: 1.2, strength: 0.36 },
  };
}
