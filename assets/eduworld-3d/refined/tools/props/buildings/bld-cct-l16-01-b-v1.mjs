// A tall bowling hall with its original, left-offset flat-roofed entrance wing.
// The entrance is fixed at (-1.34794, +2.5855); roof and street details stay in
// the catalog envelope. All glazing is opaque, including the drawn interiors.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, brickTexture, roofTexture,
  glassTexture, drawing,
} from '../../style.mjs';

const hex = (c) => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const rgb = (c) => [...c.map(v => v / 255), 1];
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const soft = { seg: 1, res: 10 };

// One atlas contains all the shop's lettering and a reusable bowling emblem.
async function signs() {
  const pin = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-6 19 C-15 17-17 9-13 0 L-7-13 C-4-21-10-24-9-31 C-8-42 8-42 9-31 C10-24 4-21 7-13 L13 0 C17 9 15 17 6 19Z" fill="${C.ivory}"/>
    <path d="M-6-18 H6 M-7-13 H7" stroke="${C.clay}" stroke-width="4"/>
  </g>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${C.ivory}"/>
    <rect x="2" y="2" width="508" height="96" rx="12" fill="${C.teal}"/>
    <rect x="7" y="7" width="498" height="86" rx="9" fill="none" stroke="${C.mint}" stroke-width="2"/>
    ${pin(39, 60, .95)}${pin(69, 55, 1.08)}
    <circle cx="92" cy="67" r="19" fill="${C.navy}"/>
    <g fill="${C.cream}"><circle cx="86" cy="61" r="2.4"/><circle cx="94" cy="59" r="2.4"/><circle cx="91" cy="67" r="2.4"/></g>
    <text x="305" y="65" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="51" font-weight="bold" fill="${C.ivory}">동네 볼링장</text>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="0" y="104" width="192" height="64" rx="6" fill="${C.navy}"/>
      <text x="96" y="130" font-size="20" fill="${C.ivory}">오늘도 스트라이크!</text>
      <text x="96" y="155" font-size="16" fill="${C.butter}">BOWLING · 01—04</text>
      <rect x="196" y="104" width="124" height="64" rx="5" fill="${C.ivory}"/>
      <text x="258" y="130" font-size="24" fill="${C.teal}">영업중</text>
      <text x="258" y="154" font-size="16" fill="${C.navy}">10:00–23:00</text>
      <rect x="324" y="104" width="76" height="64" rx="6" fill="${C.navy}"/>
      <text x="362" y="145" font-size="30" fill="${C.ivory}">16-1</text>
      <rect x="404" y="104" width="108" height="64" fill="${C.mint}"/>
      <text x="458" y="131" font-size="19" fill="${C.navy}">볼링화 대여</text>
      <text x="458" y="155" font-size="15" fill="${C.navy}">함께 즐겨요</text>
      <rect x="0" y="174" width="160" height="82" fill="${C.ivory}"/>
      <text x="80" y="204" font-size="23" fill="${C.teal}">동네 볼링장</text>
      <text x="80" y="230" font-size="17" fill="${C.navy}">직원 전용 · 후문</text>
      <text x="80" y="249" font-size="12" fill="${C.charcoal}">통로를 비워 주세요</text>
    </g>
    <rect x="168" y="174" width="176" height="82" rx="8" fill="${C.teal}"/>
    ${pin(212, 233, .87)}${pin(239, 226, .95)}
    <circle cx="280" cy="228" r="23" fill="${C.navy}"/>
    <g fill="${C.ivory}"><circle cx="272" cy="219" r="3"/><circle cx="282" cy="218" r="3"/><circle cx="278" cy="228" r="3"/></g>
    <rect x="352" y="174" width="160" height="82" fill="${C.navy}"/>
    <path d="M371 190 H493 M371 207 H493 M371 224 H493 M371 241 H493" stroke="${C.warmGrey}" stroke-width="4"/>
  </svg>`, 512, 256);
}

// Two storefront vignettes: rental shoes/balls, and a perspective bowling lane.
// Reflection ribbons are painted into this opaque picture, never alpha glass.
async function rooms() {
  const ball = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>
    <g fill="${C.ivory}"><circle cx="${x - 3}" cy="${y - 4}" r="1.6"/><circle cx="${x + 2}" cy="${y - 5}" r="1.6"/><circle cx="${x}" cy="${y}" r="1.6"/></g>`;
  const shoe = (x, y, col) => `<g transform="translate(${x} ${y})"><path d="M0 0 H12 L19 9 L31 11 L34 20 H0Z" fill="${col}"/><path d="M0 20 H34 M14 7 L21 7 M17 11 H24" stroke="${C.ivory}" stroke-width="3"/></g>`;
  let pins = '';
  for (const [x, y] of [[185, 48], [177, 43], [193, 43], [169, 38], [185, 38], [201, 38]]) {
    pins += `<path d="M${x-2} ${y} q-3-3 0-8 v-3 q-2-5 1-5 q3 0 1 5 v3 q3 5 0 8Z" fill="${C.ivory}"/>`;
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="128" height="256" fill="${C.sky}"/>
    <rect x="8" y="13" width="112" height="230" fill="${C.navy}"/>
    <rect x="8" y="174" width="112" height="68" fill="${C.sand}"/>
    <rect x="18" y="66" width="92" height="108" fill="${C.charcoal}"/>
    <path d="M18 111 H110 M18 158 H110" stroke="${C.cream}" stroke-width="7"/>
    ${ball(37, 96, 13, C.teal)}${ball(66, 96, 13, C.clay)}${ball(95, 96, 13, C.lilac)}
    ${shoe(25, 130, C.peach)}${shoe(68, 130, C.mint)}
    <rect x="20" y="25" width="88" height="27" rx="3" fill="${C.teal}"/>
    <text x="64" y="44" text-anchor="middle" fill="${C.ivory}" font-size="15" font-family="WenQuanYi Zen Hei">볼링화 대여</text>
    <rect x="19" y="185" width="90" height="15" fill="${C.clay}"/>
    <path d="M25 200 V228 M104 200 V228" stroke="${C.charcoal}" stroke-width="5"/>
    <rect x="128" width="128" height="256" fill="${C.navy}"/>
    <rect x="140" y="12" width="104" height="48" fill="${C.charcoal}"/>
    <rect x="145" y="18" width="43" height="22" rx="2" fill="${C.teal}"/>
    <rect x="195" y="18" width="43" height="22" rx="2" fill="${C.teal}"/>
    <g fill="${C.butter}" font-size="13" font-family="sans-serif" text-anchor="middle"><text x="166" y="34">01  X</text><text x="216" y="34">02  /</text></g>
    <path d="M167 62 H215 L256 256 H128Z" fill="${C.sand}"/>
    <path d="M174 62 L151 256 M188 62 L184 256 M202 62 L224 256 M166 62 L128 226 M215 62 L256 218" stroke="${C.brass}" stroke-width="2"/>
    <path d="M166 62 L128 256 M216 62 L256 256" stroke="${C.charcoal}" stroke-width="9"/>
    <rect x="164" y="44" width="54" height="20" fill="${C.charcoal}"/>
    ${pins}
    <g fill="${C.navy}"><path d="M179 158 l-3 9 h6Z"/><path d="M198 158 l-3 9 h6Z"/></g>
    ${ball(218, 218, 18, C.teal)}
    <path d="M0 0 H17 L109 256 H92Z M131 0 H141 L234 256 H224Z" fill="${C.ivory}" opacity=".15"/>
    <path d="M118 0 H128 V256 H118Z M128 0 H135 V256 H128Z" fill="${C.mint}"/>
  </svg>`, 256, 256);
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h;
  const EX = row.entrance.x, EZ = row.entrance.z;
  const MAT = {
    wall: 0, brick: 1, roof: 2, glass: 3, sign: 4, room: 5,
    ivory: 6, teal: 7, mint: 8, dark: 9, steel: 10, stone: 11,
    oak: 12, clay: 13, leaf: 14, butter: 15, navy: 16, brass: 17,
  };
  const B = (m, x, y, z, w, h, d, opt) => box(MAT[m], x, y, z, w, h, d, opt);
  const R = (m, x, y, z, w, h, d, r = .025) => roundedBox(MAT[m], x, y, z, w, h, d, r, soft);
  const CY = (m, x, y, z, r, h, opt = {}) => cylinder(MAT[m], x, y, z, r, h, { seg: 8, res: 5, ...opt });
  const patch = (m, x, y, z, w, h, facing, [sx, sy, sw, sh], tw = 512, th = 256) => {
    const q = decal(MAT[m], x, y, z, w, h, facing);
    q.uvs = q.uvs.map((v, i) => i % 2 ? (sy + v * sh) / th : (sx + v * sw) / tw);
    return q;
  };
  const label = (x, y, z, w, h, face, crop) => patch('sign', x, y, z, w, h, face, crop);

  // Preserve the measured original hall, asymmetric foundation and ridge line.
  B('stone', -.06, .09, -.7525, 8.1996, .18, 4.326);
  B('wall', -.06, 2.08, -.7525, 8.0496, 3.8, 4.176, { res: 1.1, uv: 2 });
  B('brick', -.06, .44, -.7525, 8.0656, .52, 4.192, { uv: 1.4 });
  B('ivory', -.06, .72, -.7525, 8.09, .07, 4.216);
  prism(MAT.roof, MAT.wall, -.06, 3.94, -.7525, 8.1496, 4.476, .89,
    { ridge: 'x', slab: .08, res: 1.2, uv: 2.7 });
  R('navy', -.06, H - .04, -.7525, 8.1496, .08, .14, .018);
  for (const z of [-D / 2 + .045, 1.4855]) {
    B('navy', -.06, 3.93, z, 8.1496, .12, .09);
  }

  // The lower entrance wing remains in its original place and has a flat roof.
  B('stone', EX, .09, 1.668, 4.9797, .18, 1.715);
  B('wall', EX, 1.23, 1.6755, 4.8297, 2.1, 1.58, { res: 1, uv: 2 });
  B('brick', EX, .36, 1.68, 4.85, .36, 1.60, { uv: 1.4 });
  B('navy', EX, 2.345, 1.6355, 5.2297, .13, 1.9);
  for (const x of [-3.9628, 1.2669]) B('ivory', x, 2.47, 1.6355, .1, .28, 2);
  B('ivory', EX, 2.47, .6855, 5.2297, .28, .1);
  B('ivory', EX, 2.47, 2.5855, 5.2297, .28, .1);

  // Two shallow steps lead to a full child/adult-scale glazed door.
  B('stone', EX, .045, 2.8005, 1.3, .09, .45);
  B('ivory', EX, .13, 2.6505, 1.16, .1, .35);
  B('dark', EX, 1.18, 2.493, 1.17, 2.04, .07);
  B('teal', EX, 1.18, 2.5375, 1.07, 2.02, .096);
  decal(MAT.glass, EX, 1.3, EZ + .001, .85, 1.54, '+z');
  for (const x of [EX - .49, EX + .49]) B('ivory', x, 1.18, EZ + .015, .055, 2.06, .055);
  B('ivory', EX, 2.19, EZ + .015, 1.1, .06, .055);
  B('teal', EX, .41, EZ + .022, .91, .37, .045);
  B('ivory', EX, 1.05, EZ + .048, .85, .045, .04);
  B('brass', EX, 1.04, EZ + .075, .47, .035, .035);
  label(EX, 1.61, EZ + .008, .59, .305, '+z', [196, 104, 124, 64]);
  B('navy', EX, .189, 2.71, .79, .018, .22);

  function frontWindow(x, crop) {
    B('teal', x, 1.3, 2.4905, 1.29, 1.55, .08);
    decal(MAT.glass, x, 1.3, 2.534, 1.15, 1.4, '+z');
    patch('room', x, 1.3, 2.538, 1.07, 1.33, '+z', crop, 256, 256);
    for (const xx of [x - .635, x + .635]) B('ivory', xx, 1.3, 2.554, .065, 1.61, .08);
    for (const yy of [.52, 2.08]) B('ivory', x, yy, 2.554, 1.33, .065, .08);
    B('ivory', x, 1.27, 2.558, 1.22, .04, .07);
    B('ivory', x, .495, 2.5355, 1.43, .085, .23);
    B('navy', x, 2.145, 2.5055, 1.43, .11, .16);
  }
  frontWindow(-2.7969, [0, 0, 128, 256]);
  frontWindow(.101, [128, 0, 128, 256]);

  // A gently sloped striped awning, its valance establishing the front extent.
  const awningWidth = 5.0797, pieces = 14;
  for (let i = 0; i < pieces; i++) {
    const x = EX - awningWidth / 2 + (i + .5) * awningWidth / pieces;
    transform(B(i % 2 ? 'ivory' : 'mint', x, 2.30, 2.72, awningWidth / pieces, .055, .62),
      { rotX: 12, about: [x, 2.30, 2.72] });
    B(i % 2 ? 'ivory' : 'mint', x, 2.20, D / 2 - .035, awningWidth / pieces, .16, .07);
  }
  for (const x of [-3.70, 1.0]) {
    B('teal', x, 2.19, 2.60, .045, .06, .36);
    B('teal', x, 2.12, 2.47, .045, .23, .045);
  }

  // Sign is visibly bolted to the annex roof, not suspended over the canopy.
  for (const x of [EX - 1.46, EX + 1.46]) B('navy', x, 2.60, 2.39, .08, .48, .09);
  R('ivory', EX, 3.01, 2.39, 4.32, .78, .17, .055);
  label(EX, 3.01, 2.479, 4.17, .68, '+z', [0, 0, 512, 100]);
  B('navy', EX + .76, 2.035, 2.579, .40, .24, .035);
  label(EX + .76, 2.035, 2.60, .37, .21, '+z', [324, 104, 76, 64]);
  B('navy', EX - .70, 2.025, 2.62, .10, .10, .13);
  R('butter', EX - .70, 2.025, 2.71, .15, .11, .08, .018);

  // Preserve the original three-window row on the right gable wall.
  for (const z of [-2.0053, -.7525, .5003]) {
    B('teal', 4.001, 2.39, z, .08, .88, .94);
    decal(MAT.glass, 4.046, 2.39, z, .80, .74, '+x');
    for (const zz of [z - .44, z + .44]) B('ivory', 4.067, 2.39, zz, .065, .90, .055);
    for (const y of [1.965, 2.815]) B('ivory', 4.067, y, z, .065, .06, .94);
    B('ivory', 4.078, 2.39, z, .06, .80, .035);
    B('ivory', W / 2 - .095, 1.93, z, .19, .08, 1.04);
  }
  // Small louvred gable vents make the tall hall's ventilation legible.
  for (const [plane, normal] of [[4.0148, 1], [-4.1348, -1]]) {
    const relief = normal < 0 ? .4 : 1;
    B('ivory', plane + normal * .008 * relief, 4.23, -.7525, .035 * relief, .43, 1.02);
    B('navy', plane + normal * .030 * relief, 4.23, -.7525, .025 * relief, .33, .88);
    for (let i = 0; i < 4; i++) {
      B('steel', plane + normal * .048 * relief, 4.12 + i * .074, -.7525, .018 * relief, .024, .80);
    }
  }

  // Small wall mural recalls the original round bowling badge, with no brand.
  R('ivory', 2.56, 2.87, 1.39, 1.85, .99, .12, .06);
  label(2.56, 2.87, 1.455, 1.70, .80, '+z', [168, 174, 176, 82]);
  R('ivory', 2.56, 1.82, 1.385, 1.85, .65, .10, .025);
  label(2.56, 1.82, 1.440, 1.74, .58, '+z', [0, 104, 192, 64]);

  // Practical roof ventilation; flashing and bases meet the sloping roof.
  transform(B('navy', -2.65, 4.454, -1.79, 1.01, .045, .73),
    { rotX: -Math.atan2(.89, 2.238) * 180 / Math.PI, about: [-2.65, 4.454, -1.79] });
  B('ivory', -2.65, 4.56, -1.79, .83, .57, .52);
  for (let i = 0; i < 4; i++) B('navy', -2.65, 4.36 + i * .105, -1.517, .68, .034, .035);
  B('steel', -2.65, 4.845, -1.79, .92, .06, .62);
  CY('navy', 2.6, 4.455, .35, .23, .10);
  CY('steel', 2.6, 4.65, .35, .14, .36);
  CY('navy', 2.6, 4.845, .35, .24, .06);

  // Rainwater drains on both gable ends, carried by little wall brackets.
  for (const [x, z, gutter] of [[-4.11, -2.8755, -2.9905], [3.99, 1.3755, 1.4855]]) {
    const outward = z < 0 ? -1 : 1;
    CY('teal', x, 1.96, z, .035, 3.82);
    CY('teal', x, 3.855, (z + gutter) / 2, .035, .20, { axis: 'z' });
    for (const y of [.65, 2.35, 3.65]) B('steel', x, y, z, .09, .04, .11);
    CY('teal', x, .13, z + outward * .05, .037, .16, { axis: 'z' });
  }
  CY('teal', 1.12, 1.24, 2.27, .033, 2.22);
  for (const y of [.6, 1.8]) B('steel', 1.09, y, 2.27, .12, .035, .07);
  CY('teal', 1.19, .15, 2.27, .034, .16, { axis: 'x' });

  // Rear service door, outdoor AC condenser, and a tidy utility run.
  B('navy', .83, 1.18, -2.863, 1.08, 2.0, .06);
  B('teal', .83, 1.18, -2.904, .93, 1.87, .035);
  B('ivory', .83, .09, -2.92, 1.17, .18, .21);
  B('steel', .51, 1.17, -2.932, .045, .27, .04);
  label(.83, 1.68, -2.926, .67, .34, '-z', [0, 174, 160, 82]);
  B('navy', .83, 2.29, -2.90, .35, .13, .10);
  R('butter', .83, 2.29, -2.959, .28, .08, .035, .01);
  label(1.56, 1.93, -2.856, .33, .21, '-z', [324, 104, 76, 64]);

  // One shallow clerestory lights the back of the same single-volume hall.
  B('teal', .83, 2.97, -2.858, 2.37, .68, .06);
  decal(MAT.glass, .83, 2.97, -2.892, 2.20, .53, '-z');
  for (const x of [-.325, .83, 1.985]) B('ivory', x, 2.97, -2.91, .055, .68, .06);
  for (const y of [2.65, 3.29]) B('ivory', .83, y, -2.91, 2.41, .06, .06);
  B('ivory', .83, 2.61, -2.925, 2.49, .08, .20);

  for (const x of [-2.84, -2.10]) {
    B('steel', x, 1.07, -2.899, .045, .40, .07);
    B('steel', x, .91, -2.924, .045, .06, .17);
  }
  R('ivory', -2.47, 1.24, -2.902, 1.15, .64, .22, .035);
  CY('navy', -2.67, 1.24, -3.019, .225, .018, { axis: 'z', seg: 12 });
  CY('steel', -2.67, 1.24, -3.031, .07, .008, { axis: 'z', seg: 8 });
  for (const dx of [-.14, -.07, 0, .07, .14]) {
    B('steel', -2.67 + dx, 1.24, -3.032, .009,
      2 * Math.sqrt(.215 ** 2 - dx ** 2), .004);
  }
  for (const dy of [-.12, 0, .12]) {
    B('steel', -2.67, 1.24 + dy, -3.032,
      2 * Math.sqrt(.215 ** 2 - dy ** 2), .009, .004);
  }
  for (let i = 0; i < 6; i++) B('steel', -2.11, 1.03 + i * .08, -3.019, .26, .018, .015);
  B('ivory', -1.82, .63, -2.891, .065, 1.10, .06);
  B('ivory', -1.97, 1.16, -2.891, .34, .065, .06);

  // A small street bench beside the hall and the original mint-coloured bin.
  for (const x of [1.82, 3.06]) {
    B('navy', x, .235, 1.76, .09, .47, .35);
    B('navy', x, .64, 1.60, .07, .62, .07);
  }
  for (const z of [1.65, 1.79, 1.93]) B('oak', 2.44, .49, z, 1.55, .065, .11);
  for (const y of [.69, .85]) B('oak', 2.44, y, 1.60, 1.55, .12, .065);
  for (const x of [1.76, 3.12]) {
    R('navy', x, .70, 1.80, .06, .05, .45, .014);
    B('navy', x, .58, 1.97, .045, .23, .045);
  }
  CY('teal', 3.52, .40, 1.79, .19, .80);
  CY('navy', 3.52, .81, 1.79, .20, .06);
  B('dark', 3.52, .68, 1.963, .19, .08, .025);

  function planter(x, z, scale = 1) {
    CY('clay', x, .17 * scale, z, .19 * scale, .34 * scale);
    CY('ivory', x, .32 * scale, z, .205 * scale, .07 * scale);
    CY('dark', x, .352 * scale, z, .17 * scale, .02);
    for (const [dx, dy, dz] of [[-.09, .52, 0], [.10, .62, -.03], [0, .72, .07]]) {
      B('oak', x + dx * scale, (dy + .34) * scale / 2, z + dz * scale,
        .023 * scale, (dy - .32) * scale, .023 * scale);
      CY('leaf', x + dx * scale, dy * scale, z + dz * scale,
        .13 * scale, .36 * scale, { bevel: .10 * scale });
    }
  }
  planter(-3.55, 2.72, .85);
  planter(.82, 2.72, .80);

  return {
    materials: [
      { name: 'Ivory lime render', texture: 0 },
      { name: 'Clay brick plinth', texture: 1 },
      { name: 'Muted slate gable roof', texture: 2 },
      { name: 'Opaque reflected glazing', texture: 3 },
      { name: 'Korean neighbourhood bowling signs', texture: 4 },
      { name: 'Bowling lanes and rental counter behind glass', texture: 5 },
      { name: 'Warm ivory trim', color: rgb(P.ivory) },
      { name: 'Soft teal metalwork', color: rgb(P.teal) },
      { name: 'Mint awning canvas', color: rgb(P.mint) },
      { name: 'Shadowed recesses', color: rgb(P.charcoal) },
      { name: 'Satin steel', color: rgb(P.steel) },
      { name: 'Warm concrete', color: rgb(P.warmGrey) },
      { name: 'Oak bench slats', color: rgb(WOODS.oak.base) },
      { name: 'Terracotta planters', color: rgb(P.clay) },
      { name: 'Sage foliage', color: rgb(P.sage) },
      { name: 'Warm porch light', color: rgb(P.butter) },
      { name: 'Navy roof and hardware', color: rgb(P.navy) },
      { name: 'Brass push bar', color: rgb(P.brass) },
    ],
    textures: [
      await plasterTexture(P.cream, { size: 128, seed: 1601 }),
      await brickTexture(P.clay, { size: 128, rows: 9, mortar: P.cream, seed: 1602 }),
      await roofTexture(P.navy, { size: 128, rows: 7, seed: 1603 }),
      await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 1604 }),
      await signs(), await rooms(),
    ],
    bake: { rays: 48, far: 1.2, strength: .46 },
  };
}
