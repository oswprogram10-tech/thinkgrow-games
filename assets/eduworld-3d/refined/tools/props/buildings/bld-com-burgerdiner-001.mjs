// The original flat-roof diner, right-side canopy, rooftop burger and fries,
// and freestanding milkshake, dressed for a small Korean neighbourhood.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, tileTexture, glassTexture, metalTexture, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, k) => a.map((v) => v * k);
const linear = (a) => [...a.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const rgb = (a) => `rgb(${a.map(Math.round).join(',')})`;
const C = {
  teal: shade(mix(P.teal, P.navy, 0.25), 0.81),
  clay: mix(P.clay, P.blush, 0.16),
  leaf: shade(mix(P.sage, P.teal, 0.18), 0.90),
  bun: mix(P.clay, P.butter, 0.55),
  patty: shade(WOODS.walnut.base, 0.72),
  soil: shade(WOODS.walnut.base, 0.55),
};
const M = {
  plaster: 0, tile: 1, glass: 2, metal: 3, sign: 4, art: 5,
  ivory: 6, mint: 7, teal: 8, clay: 9, dark: 10, brass: 11,
  bun: 12, patty: 13, leaf: 14, butter: 15, blush: 16,
  wood: 17, soil: 18, paving: 19, navy: 20, light: 21,
};
const CELL = {
  booth: [0, 0, 128, 100], counter: [128, 0, 128, 100],
  menu: [0, 100, 88, 116], open: [88, 100, 88, 36], number: [176, 100, 80, 36],
  kitchen: [88, 138, 88, 36], shake: [176, 138, 80, 36],
  recycle: [88, 176, 80, 40], poster: [176, 176, 80, 80],
};

function burgerDrawing(x, y, w) {
  const cream = rgb(P.ivory), bun = rgb(C.bun), clay = rgb(C.clay), leaf = rgb(C.leaf), patty = rgb(C.patty);
  return `<g transform="translate(${x} ${y}) scale(${w / 80})">
    <path d="M4 30 Q7 1 40 1 Q73 1 76 30Z" fill="${bun}"/>
    <path d="M6 35 H74 V44 H6Z" fill="${patty}"/><path d="M4 47 L18 43 L29 48 L42 44 L54 49 L75 44 V53 H4Z" fill="${leaf}"/>
    <path d="M7 54 H73 V61 H7Z" fill="${clay}"/><path d="M7 64 H73 V73 Q40 81 7 73Z" fill="${bun}"/>
    <path d="M22 14 l6 -3 M39 10 l6 2 M55 18 l6 -2" stroke="${cream}" stroke-width="3" stroke-linecap="round"/>
  </g>`;
}

function signTexture() {
  const cream = rgb(P.ivory), teal = rgb(C.teal), gold = rgb(P.brass);
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128" font-family="WenQuanYi Zen Hei" font-weight="bold">
    <rect width="512" height="128" rx="12" fill="${teal}"/>
    <rect x="6" y="6" width="500" height="116" rx="10" fill="none" stroke="${gold}" stroke-width="3"/>
    ${burgerDrawing(22, 26, 70)}
    <text x="296" y="58" text-anchor="middle" font-size="42" fill="${cream}">버거 하우스 &amp;</text>
    <path d="M122 70 H478" stroke="${gold}" stroke-width="2"/>
    <text x="298" y="103" text-anchor="middle" font-size="28" fill="${cream}">아메리칸 다이너</text>
  </svg>`, 512, 128);
}

function detailTexture() {
  const ivory = rgb(P.ivory), cream = rgb(P.cream), teal = rgb(C.teal), clay = rgb(C.clay);
  const sky = rgb(P.sky), wood = rgb(WOODS.oak.base), dark = rgb(P.charcoal), butter = rgb(P.butter), steel = rgb(P.steel);
  const text = (x, y, size, str, color = ivory, anchor = 'middle') => `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${str}</text>`;
  const floor = Array.from({ length: 8 }, (_, i) => `<rect x="${i * 16}" y="86" width="16" height="14" fill="${i % 2 ? cream : steel}"/>`).join('');
  const glass = `<path d="M3 65 L63 3 H78 L3 80Z M87 97 L125 57 V74 L104 97Z" fill="${ivory}" opacity=".22"/>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" font-family="WenQuanYi Zen Hei" font-weight="bold">
    <rect width="256" height="256" fill="${cream}"/>
    <g><rect width="128" height="100" fill="${sky}"/><rect x="4" y="3" width="120" height="94" fill="${cream}"/>
      <path d="M9 29 H119 M9 53 H119" stroke="${wood}" stroke-width="2"/>
      <rect x="17" y="15" width="28" height="20" fill="${teal}"/><rect x="83" y="15" width="28" height="20" fill="${clay}"/>
      <path d="M31 3 V21 M97 3 V21" stroke="${dark}" stroke-width="2"/><path d="M20 25 Q31 11 42 25Z M86 25 Q97 11 108 25Z" fill="${butter}"/>
      <rect x="9" y="53" width="37" height="29" rx="6" fill="${clay}"/><rect x="84" y="53" width="35" height="29" rx="6" fill="${clay}"/>
      <path d="M15 58 H39 M15 64 H39 M90 58 H112 M90 64 H112" stroke="${ivory}" stroke-width="2"/>
      <rect x="31" y="66" width="67" height="6" rx="3" fill="${wood}"/><path d="M63 72 V86 M49 86 H77" stroke="${dark}" stroke-width="4"/>
      <ellipse cx="57" cy="65" rx="15" ry="3" fill="${ivory}"/>${burgerDrawing(46, 44, 22)}
      <path d="M80 51 H89 L87 64 H82Z" fill="${sky}"/><path d="M85 51 V43 L89 40" fill="none" stroke="${clay}" stroke-width="2"/>
      ${floor}${glass}
    </g>
    <g transform="translate(128 0)"><rect width="128" height="100" fill="${sky}"/><rect x="4" y="3" width="120" height="94" fill="${cream}"/>
      <path d="M10 17 H118 V36 H10Z" fill="${teal}"/>${text(64, 30, 10, '오늘도 따뜻하게', ivory)}
      <path d="M10 49 H118" stroke="${wood}" stroke-width="4"/>
      <path d="M17 43 V32 H23 V43 M31 43 V32 H37 V43 M45 43 V32 H51 V43" fill="${clay}"/>
      <rect x="82" y="39" width="26" height="20" rx="3" fill="${steel}"/><rect x="86" y="43" width="18" height="7" fill="${dark}"/>
      <path d="M8 61 H120 V93 H8Z" fill="${clay}"/><path d="M8 59 H120 V65 H8Z" fill="${wood}"/>
      ${burgerDrawing(18, 40, 21)}${burgerDrawing(47, 40, 21)}<path d="M76 50 H83 V59 H76Z M87 50 H94 V59 H87Z" fill="${ivory}"/>
      <path d="M16 71 H112 M16 80 H112 M28 66 V90 M54 66 V90 M80 66 V90 M106 66 V90" stroke="${cream}" stroke-width="1"/>
      ${glass}
    </g>
    <g transform="translate(0 100)"><rect width="88" height="116" rx="3" fill="${teal}" stroke="${wood}" stroke-width="4"/>
      ${text(44, 18, 12, '오늘의 메뉴', butter)}<path d="M9 25 H79" stroke="${ivory}"/>
      ${burgerDrawing(24, 30, 40)}${text(44, 84, 9, '수제 버거  6,500')}${text(44, 98, 9, '감자튀김  3,000')}${text(44, 111, 9, '밀크셰이크  4,500')}
    </g>
    <g transform="translate(88 100)"><rect width="88" height="36" rx="4" fill="${ivory}" stroke="${teal}" stroke-width="3"/>${text(44, 26, 21, '영업중', teal)}</g>
    <g transform="translate(176 100)"><rect width="80" height="36" rx="4" fill="${teal}" stroke="${butter}" stroke-width="3"/>${text(40, 26, 22, '24-8')}</g>
    <g transform="translate(88 138)"><rect width="88" height="36" fill="${teal}"/>${text(44, 24, 14, '주방 · 환기')}</g>
    <g transform="translate(176 138)"><rect width="80" height="36" rx="4" fill="${clay}" stroke="${ivory}" stroke-width="3"/>${text(40, 24, 12, '밀크셰이크')}</g>
    <g transform="translate(88 176)"><rect width="80" height="40" fill="${teal}"/>${text(40, 17, 15, '♻', ivory)}${text(40, 33, 11, '분리배출')}</g>
    <g transform="translate(176 176)"><rect width="80" height="80" fill="${butter}" stroke="${clay}" stroke-width="4"/>
      ${text(40, 19, 11, '동네 버거 세트', teal)}${burgerDrawing(15, 23, 50)}${text(40, 75, 10, '매일 정성껏', teal)}
    </g>
  </svg>`, 256, 256);
}

function label(cell, x, y, z, w, h, facing = '+z') {
  const p = decal(M.art, x, y, z, w, h, facing), [u, v, a, b] = CELL[cell];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + 0.75 + n * (b - 1.5) : u + 0.75 + n * (a - 1.5)) / 256);
  return p;
}
function face(facing, plane) {
  const isX = facing.endsWith('x'), s = facing.startsWith('-') ? -1 : 1;
  const at = (u, y, o = 0) => isX ? [plane + s * o, y, -s * u] : [s * u, y, plane + s * o];
  return {
    box(m, u, y, o, w, h, d) { return box(m, ...at(u, y, o), ...(isX ? [d, h, w] : [w, h, d])); },
    glass(u, y, o, w, h) { return decal(M.glass, ...at(u, y, o), w, h, facing); },
    label(cell, u, y, o, w, h) { return label(cell, ...at(u, y, o), w, h, facing); },
  };
}
function windowAt(f, u, y, w, h, scene = null) {
  f.box(M.teal, u, y, 0.04, w + 0.12, h + 0.12, 0.08);
  f.box(M.ivory, u, y, 0.09, w + 0.04, h + 0.04, 0.04);
  f.glass(u, y, 0.115, w - 0.04, h - 0.04);
  if (scene) f.label(scene, u, y - h * 0.105, 0.119, w - 0.07, h * 0.72);
  f.box(M.teal, u, y + h * 0.30, 0.13, w, 0.035, 0.025);
  if (w > .70) f.box(M.teal, u + w * .29, y, 0.13, .035, h, .025);
  f.box(M.ivory, u, y - h / 2 - 0.07, 0.09, w + 0.18, 0.085, 0.20);
  f.box(M.metal, u, y + h / 2 + 0.065, 0.06, w + 0.16, 0.045, 0.15);
}

// Low-segment lathe for the original food sculptures; normals follow the profile.
function lathe(material, cx, cz, profile, seg = 16, wave = 0) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const [r, y] = profile[j], a = profile[Math.max(0, j - 1)], b = profile[Math.min(profile.length - 1, j + 1)];
    const dr = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dr, dy) || 1;
    for (let s = 0; s <= seg; s++) {
      const angle = s / seg * Math.PI * 2, c = Math.cos(angle), sn = Math.sin(angle);
      const rr = r * (1 + wave * Math.sin(angle * 5));
      positions.push(cx + rr * c, y, cz + rr * sn);
      normals.push(dy / len * c, -dr / len, dy / len * sn);
      uvs.push(s / seg, j / (profile.length - 1));
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let s = 0; s < seg; s++) {
    const k = j * (seg + 1) + s;
    indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
  }
  allParts().push({ material, positions, normals, uvs, indices, box: {
    min: [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k))),
  } });
}
const round = (m, x, y, z, w, h, d, r = 0.025) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10 });
const cyl = (m, x, y, z, r, h, opts = {}) => cylinder(m, x, y, z, r, h, { seg: 10, res: 10, ...opts });

function roofFood(top) {
  const x = -0.85, z = -0.12;
  cyl(M.metal, x, 3.745, z, 0.88, 0.13, { seg: 16 });
  cyl(M.ivory, x, 3.83, z, 0.86, 0.07, { seg: 16 });
  lathe(M.bun, x, z, [[0, 3.85], [.55, 3.85], [.72, 3.90], [.77, 4.08], [.76, 4.18], [.69, 4.23], [0, 4.23]]);
  lathe(M.patty, x, z, [[0, 4.21], [.73, 4.21], [.80, 4.27], [.79, 4.41], [.72, 4.45], [0, 4.45]]);
  const cheese = box(M.butter, x, 4.465, z, 1.66, 0.055, 1.52);
  transform(cheese, { rotY: -9, about: [x, 4.465, z] });
  lathe(M.leaf, x, z, [[0, 4.49], [.74, 4.49], [.85, 4.53], [.78, 4.59], [0, 4.59]], 20, 0.055);
  cyl(M.clay, x, 4.63, z, .77, .10, { seg: 16 });
  lathe(M.patty, x, z, [[0, 4.67], [.73, 4.67], [.79, 4.72], [.77, 4.87], [.72, 4.90], [0, 4.90]]);
  const bunTop = top - .20;
  const crown = [[.13, bunTop], [.40, 5.58], [.62, 5.47], [.77, 5.26], [.82, 5.08]];
  const dome = [[0, 4.87], [.73, 4.87], [.81, 4.97], [.82, 5.08], [.77, 5.26], [.62, 5.47], [.40, 5.58], [.13, bunTop], [0, bunTop]];
  lathe(M.bun, x, z, dome, 20);
  for (const [r, a] of [[.24, .3], [.26, 2.8], [.26, 4.5], [.49, .5], [.49, 1.7], [.49, 2.9], [.49, 4.0], [.49, 5.2], [.66, .2], [.66, 1.4], [.66, 2.7], [.66, 3.9], [.66, 5.2]]) {
    const i = crown.findIndex((p, j) => j < crown.length - 1 && r >= p[0] && r <= crown[j + 1][0]);
    const lo = crown[i], hi = crown[i + 1], slope = (hi[1] - lo[1]) / (hi[0] - lo[0]);
    const y = lo[1] + (r - lo[0]) * slope;
    const center = [x + Math.cos(a) * r, y + .004, z + Math.sin(a) * r];
    const tilt = Math.atan(slope) * 180 / Math.PI;
    const seed = box(M.ivory, ...center, .075, .018, .032);
    transform(seed, { rotZ: tilt, about: center });
    transform(seed, { rotY: -a * 180 / Math.PI, about: center });
  }
  // The original little burger flag sets the height datum, with its pole in the sculpture.
  const poleBottom = 3.68, poleTop = top - .012;
  cyl(M.brass, x, (poleBottom + poleTop) / 2, z - .51, .018, poleTop - poleBottom, { seg: 6 });
  round(M.clay, x + .155, top - .09, z - .51, .31, .18, .025, .008);
  box(M.ivory, x + .155, top - .09, z - .494, .18, .025, .006);
  // Fries remain beside the burger, rooted in their soft-clay carton.
  round(M.clay, .72, 4.13, .30, .86, .82, .69, .055);
  box(M.butter, .72, 4.07, .653, .87, .10, .025);
  round(M.ivory, .72, 4.21, .66, .36, .26, .025, .04);
  label('poster', .72, 4.21, .675, .29, .23);
  for (const [dx, dz, h, tilt] of [[-.29, -.12, 1.00, -7], [-.10, -.14, 1.26, -3], [.09, -.12, 1.14, 4], [.27, -.10, .94, 7], [-.20, .12, .89, -4], [0, .12, 1.10, 1], [.21, .13, .99, 5]]) {
    const fry = box(M.butter, .72 + dx, 4.42 + h / 2, .30 + dz, .12, h, .14);
    const highlight = box(M.brass, .72 + dx + .027, 4.43 + h / 2, .375 + dz, .027, h * .92, .008);
    for (const part of [fry, highlight]) transform(part, { rotZ: tilt, about: [.72 + dx, 4.42, .30 + dz] });
  }
}

function milkshake() {
  const x = 1.85, z = 1.75;
  cyl(M.ivory, x, .19, z, .36, .10);
  lathe(M.blush, x, z, [[0, .24], [.22, .24], [.24, .35], [.34, 1.22], [.32, 1.28], [0, 1.28]], 12);
  for (let i = 0; i < 6; i++) {
    const a = (i + .5) * Math.PI / 3;
    const center = [x + Math.cos(a) * .290, .78, z + Math.sin(a) * .290];
    const p = box(M.ivory, ...center, .045, .84, .009);
    transform(p, { rotX: 6.56, about: center });
    transform(p, { rotY: 90 - a * 180 / Math.PI, about: center });
  }
  cyl(M.ivory, x, 1.275, z, .37, .075, { seg: 12 });
  lathe(M.ivory, x, z, [[0, 1.30], [.32, 1.30], [.28, 1.42], [.20, 1.49], [.16, 1.58], [.06, 1.66], [0, 1.66]], 12);
  const straw = cyl(M.clay, x + .085, 1.70, z, .038, .55, { seg: 6 });
  transform(straw, { rotZ: -11, about: [x + .085, 1.425, z] });
  label('shake', x, .90, z + .327, .39, .17);
}

function plant(x, z, h = .78) {
  cyl(M.clay, x, .31, z, .17, .32, { seg: 8 });
  cyl(M.ivory, x, .47, z, .185, .055, { seg: 8 });
  cyl(M.soil, x, .502, z, .15, .018, { seg: 8 });
  for (const [dx, dz, rise] of [[-.09, 0, -.06], [.08, .02, 0], [0, -.06, .09]]) {
    const stem = h + rise - .56;
    box(M.wood, x + dx, .50 + stem / 2, z + dz, .025, stem, .025);
    round(M.leaf, x + dx, h + rise, z + dz, .23, .29, .24, .08);
  }
}

export default async function make(row) {
  // The full paving slab fixes the centred, catalog-sized footprint at y=0.
  box(M.paving, 0, .07, 0, row.w, .14, row.d, { uv: 1, res: .8 });
  box(M.ivory, 0, .146, 0, row.w - .10, .025, row.d - .10);
  const cx = -.47, cz = -.06, w = 3.58, d = 3.52;
  box(M.tile, cx, .54, cz, w, .76, d, { uv: .84 });
  box(M.ivory, cx, .95, cz, w + .035, .08, d + .035);
  box(M.plaster, cx, 2.19, cz, w, 2.40, d, { uv: 1.2, res: .8 });
  box(M.ivory, cx, 2.60, cz, w + .04, .07, d + .04);
  box(M.clay, cx, 3.405, cz, w + .13, .13, d + .13);
  round(M.ivory, cx, 3.495, cz, w + .24, .085, d + .24);
  round(M.mint, cx, 3.565, cz, w + .28, .075, d + .28);
  box(M.navy, cx, 3.64, cz, w + .15, .08, d + .15, { uv: 1, res: .9 });
  const front = face('+z', 1.70), back = face('-z', -1.82), right = face('+x', 1.32), left = face('-x', -2.26);

  // Big, warm shop windows with painted booths, plated burgers, drinks and counter.
  windowAt(front, -1.38, 1.69, 1.25, 1.30, 'booth');
  windowAt(front, .90, 1.69, .49, 1.30, 'counter');
  windowAt(left, -.57, 1.68, 1.23, 1.20, 'booth');
  windowAt(left, .91, 1.68, .78, 1.20, 'counter');
  windowAt(right, .37, 1.65, 1.62, 1.20, 'booth');
  windowAt(back, 1.37, 1.66, 1.12, 1.20, 'counter');
  windowAt(back, -.43, 1.66, 1.03, 1.20);
  round(M.ivory, cx, 3.03, 1.77, 3.30, .70, .12, .045);
  decal(M.sign, cx, 3.03, 1.835, 3.20, .62, '+z');
  for (const x of [-1.92, .98]) {
    box(M.teal, x, 3.42, 1.79, .05, .10, .22);
    box(M.brass, x, 3.40, 1.89, .19, .055, .12);
  }
  // A second modest sign identifies the diner from the lane behind the shop.
  round(M.ivory, -.95, 3.07, -1.87, 1.80, .43, .09);
  decal(M.sign, -.95, 3.07, -1.920, 1.72, .35, '-z');

  // A real vestibule connects the building face to the +z catalog entrance.
  const ex = row.entrance.x, ez = row.entrance.z;
  for (const s of [-1, 1]) {
    box(M.ivory, ex + s * .565, 1.28, 2.025, .13, 2.12, .65);
    box(M.teal, ex + s * .635, 1.34, 2.025, .025, 1.86, .53);
    decal(M.glass, ex + s * .65, 1.42, 2.025, .44, 1.57, s > 0 ? '+x' : '-x');
  }
  box(M.tile, ex, .20, 2.15, 1.24, .10, .50);
  box(M.ivory, ex, .257, 2.18, 1.25, .025, .44);
  for (const s of [-1, 1]) box(M.ivory, ex + s * .515, 1.30, ez - .06, .09, 2.08, .12);
  for (const y of [.295, 2.305]) box(M.ivory, ex, y, ez - .06, 1.10, .07, .12);
  box(M.teal, ex, 1.30, ez - .07, .94, 1.94, .035);
  decal(M.glass, ex, 1.48, ez - .05, .78, 1.41, '+z');
  box(M.teal, ex, .72, ez - .04, .86, .065, .025);
  for (const x of [ex + .045, ex + .355]) box(M.brass, x, 1.20, ez - .036, .035, .06, .035);
  box(M.brass, ex + .20, 1.20, ez - .017, .37, .038, .025);
  label('open', ex, 1.94, ez - .047, .51, .21);
  round(M.teal, ex, 2.40, 2.035, 1.39, .11, .72);
  for (let i = 0; i < 8; i++) {
    const x = ex - .595 + i * .17, mat = i % 2 ? M.ivory : M.clay;
    box(mat, x, 2.467, 2.035, .17, .028, .70);
    box(mat, x, 2.38, 2.378, .17, .12, .028);
  }
  box(M.teal, -.74, 2.17, 1.88, .19, .25, .08);
  round(M.light, -.74, 2.17, 1.93, .13, .17, .035);
  label('number', .86, 2.47, 1.857, .36, .16);

  // Retain the original low right-side canopy and its two planted columns.
  round(M.teal, 1.875, 2.67, -.14, 1.20, .13, 2.35);
  for (let i = 0; i < 10; i++) {
    const z = -1.185 + i * .23, mat = i % 2 ? M.ivory : M.mint;
    box(mat, 1.875, 2.746, z, 1.18, .026, .23);
    box(mat, 2.466, 2.64, z, .026, .15, .23);
  }
  for (const z of [-1.17, .89]) {
    box(M.ivory, 2.31, 1.40, z, .10, 2.51, .10);
    box(M.teal, 2.31, .22, z, .18, .15, .18);
    box(M.brass, 2.31, 2.57, z, .14, .10, .14);
  }
  // Covered slatted waiting bench along the wall, and a small cafe table.
  for (const z of [-.98, .15]) for (const x of [1.53, 1.83]) box(M.teal, x, .36, z, .05, .41, .05);
  for (const x of [1.52, 1.66, 1.80]) box(M.wood, x, .59, -.415, .105, .065, 1.33);
  for (const y of [.79, .96]) box(M.wood, 1.47, y, -.415, .055, .115, 1.33);
  for (const z of [-1.00, .17]) box(M.teal, 1.46, .76, z, .045, .45, .045);
  cyl(M.teal, 2.12, .20, .44, .21, .06);
  cyl(M.metal, 2.12, .55, .44, .035, .67, { seg: 8 });
  cyl(M.ivory, 2.12, .90, .44, .26, .055, { seg: 12 });
  cyl(M.clay, 2.12, .985, .44, .055, .11, { seg: 8 });

  roofFood(row.h);
  milkshake();

  // Low rooftop kitchen exhaust, gutter, clipped rainwater pipes and rear AC.
  box(M.metal, .77, 3.74, -1.23, .59, .12, .58);
  cyl(M.metal, .77, 4.005, -1.23, .18, .47);
  cyl(M.dark, .77, 4.24, -1.23, .19, .035);
  cyl(M.ivory, .77, 4.30, -1.23, .26, .09);
  box(M.teal, cx, 3.48, -1.98, 3.75, .09, .075);
  for (const [x, z] of [[-2.33, 1.44], [1.36, -1.75]]) {
    cyl(M.teal, x, 1.85, z, .036, 3.36, { seg: 8 });
    for (const y of [.48, 1.48, 2.46, 3.42]) box(M.metal, x, y, z, .19, .035, .085);
  }
  // Two steel brackets genuinely support the wall-mounted condenser.
  for (const x of [-.11, .52]) {
    box(M.metal, x, 2.52, -1.98, .065, .045, .36);
    box(M.metal, x, 2.63, -1.86, .065, .24, .045);
  }
  round(M.ivory, .205, 2.80, -2.02, .92, .51, .36);
  cyl(M.dark, .02, 2.80, -2.222, .18, .045, { axis: 'z', seg: 12 });
  cyl(M.metal, .02, 2.80, -2.25, .045, .025, { axis: 'z', seg: 8 });
  for (const y of [2.68, 2.76, 2.84, 2.92]) box(M.metal, .02, y, -2.245, .36, .015, .018);
  for (const y of [2.65, 2.72, 2.79, 2.86, 2.93]) box(M.teal, .46, y, -2.215, .20, .022, .022);
  box(M.ivory, .80, 2.47, -1.88, .04, .69, .04);
  back.label('kitchen', -.24, 3.20, .055, .67, .24);

  // Street furniture stays clear of the centre entrance.
  round(M.wood, -1.35, .81, 2.05, .57, .89, .075);
  label('menu', -1.35, .81, 2.092, .49, .79);
  for (const x of [-1.57, -1.13]) for (const [z, angle] of [[1.93, -10], [2.15, 10]]) {
    const leg = box(M.wood, x, .56, z, .045, .82, .045);
    transform(leg, { rotX: angle, about: [x, .56, z] });
  }
  box(M.brass, -1.35, 1.28, 2.05, .59, .035, .09);
  plant(-2.03, 2.00, .74);
  plant(2.12, -1.83, .79);
  round(M.teal, -1.69, .47, -2.09, .41, .62, .40);
  round(M.ivory, -1.69, .80, -2.09, .45, .065, .44);
  box(M.dark, -1.69, .79, -2.315, .23, .045, .015);
  label('recycle', -1.69, .49, -2.297, .31, .16, '-z');
  left.label('poster', 1.48, 2.97, .06, .43, .43);

  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`Diner exceeds the town budget: ${points} points`);
  return {
    materials: [
      { name: 'Warm cream plaster', texture: 0 }, { name: 'Clay ceramic diner wainscot', texture: 1 },
      { name: 'Opaque reflected sky glass', texture: 2 }, { name: 'Matte brushed metal', texture: 3 },
      { name: 'Korean burger house signboard', texture: 4 }, { name: 'Diner rooms, menu and neighbourhood labels', texture: 5 },
      ...[
        ['Ivory trim', P.ivory], ['Mint canopy', P.mint], ['Deep teal frames', C.teal], ['Clay paint and tomato', C.clay],
        ['Charcoal grilles', P.charcoal], ['Brass fittings', P.brass], ['Golden bun', C.bun], ['Burger patty', C.patty],
        ['Herbs and lettuce', C.leaf], ['Fries and cheese', P.butter], ['Strawberry milkshake', P.blush],
        ['Oak slats', WOODS.oak.base], ['Potting soil', C.soil], ['Warm stone paving', mix(P.sand, P.ivory, .38)],
        ['Slate blue flat roof', P.navy], ['Warm door lamp', P.butter],
      ].map(([name, color]) => ({ name, color: linear(color) })),
    ],
    textures: [
      await plasterTexture(P.cream, { size: 128, seed: 91031 }),
      await tileTexture(C.clay, { count: 4, grout: P.cream, size: 128, seed: 71031 }),
      await glassTexture({ tint: mix(P.sky, P.teal, .12), curtain: P.ivory, size: 128, seed: 111031 }),
      await metalTexture(P.steel, { size: 128, seed: 61031 }),
      await signTexture(),
      await detailTexture(),
    ],
    bake: { rays: 48, far: 1.2, strength: .32 },
  };
}
