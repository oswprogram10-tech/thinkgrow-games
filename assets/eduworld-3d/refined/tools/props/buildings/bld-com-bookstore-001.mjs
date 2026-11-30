// Traditional Korean used-book shop and book cafe. The boxy two-level mass and
// stepped rooftop ornament preserve the silhouette of the original pavilion.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, concreteTexture, roofTexture,
  glassTexture, woodTexture, drawing,
} from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, k) => a.map((v) => v * k);
const linear = (a) => [...a.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const rgb = (a) => `rgb(${a.map(Math.round).join(',')})`;
const C = {
  timber: mix(WOODS.walnut.base, P.clay, 0.12),
  darkTimber: shade(mix(WOODS.walnut.base, P.charcoal, 0.22), 0.88),
  green: mix(P.teal, P.sage, 0.28),
  leaf: mix(P.sage, P.mint, 0.24),
  soil: shade(WOODS.walnut.base, 0.62),
  bookRed: mix(P.clay, P.blush, 0.28),
  bookBlue: mix(P.navy, P.sky, 0.38),
};
const M = {
  wall: 0, stone: 1, wood: 2, glass: 3, print: 4, roof: 5,
  ivory: 6, timber: 7, dark: 8, green: 9, teal: 10, brass: 11,
  steel: 12, gold: 13, leaf: 14, clay: 15, soil: 16, light: 17,
  red: 18, blue: 19, cream: 20,
};

// One compact atlas keeps the Korean fascia and the two shop interiors crisp at street distance.
async function shopAtlas() {
  const cream = rgb(P.ivory), ink = rgb(P.charcoal), wood = rgb(C.timber), green = rgb(C.green);
  const sky = rgb(mix(P.sky, P.teal, 0.2)), page = rgb(P.cream), white = rgb(P.white);
  const bookRows = (y, entries) => entries.map(([x, w, color, h]) =>
    `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" rx="2" fill="${color}"/><path d="M${x + 4} ${y - h + 4}v${h - 8}" stroke="${cream}" stroke-width="2" opacity=".82"/><path d="M${x + 7} ${y - h + 7}h${Math.max(4, w - 12)}" stroke="${wood}" stroke-width="2" opacity=".7"/>`).join('');
  const sign = `<g><rect width="512" height="132" rx="10" fill="${green}"/><rect x="7" y="7" width="498" height="118" rx="7" fill="none" stroke="${rgb(P.butter)}" stroke-width="4"/>
    <path d="M34 92V43q22-12 45 0v49q-23-12-45 0zm45-49q23-12 45 0v49q-23-12-45 0z" fill="${cream}" stroke="${wood}" stroke-width="3"/><path d="M79 44v50" stroke="${wood}" stroke-width="3"/>
    <text x="292" y="64" font-family="WenQuanYi Zen Hei" font-size="48" font-weight="bold" text-anchor="middle" fill="${cream}">달빛 헌책방</text>
    <text x="294" y="101" font-family="WenQuanYi Zen Hei" font-size="21" text-anchor="middle" fill="${rgb(P.butter)}">책과 커피, 오래된 이야기</text></g>`;
  const shelves = `<g><rect width="252" height="190" fill="${sky}"/><rect x="8" y="8" width="236" height="174" rx="5" fill="${page}"/>
    <rect x="17" y="20" width="218" height="138" fill="${rgb(P.sand)}"/><path d="M20 65h212M20 110h212M20 155h212" stroke="${wood}" stroke-width="7"/>
    ${bookRows(62, [[25,16,'#bc7774',34],[44,14,'#8598ae',39],[62,18,'#d5ad61',31],[83,15,'#7e9b7d',38],[101,17,'#b88f74',35],[121,14,'#8899b2',37],[138,18,'#c98275',32],[159,15,'#8aa18a',39],[177,17,'#d3b364',34],[197,19,'#a77e99',38],[25,13,'#8ba5af',38],[45,16,'#d59875',31]])}
    ${bookRows(107, [[24,20,'#d3aa68',35],[47,13,'#8b9eaa',38],[63,18,'#b57e70',31],[84,15,'#789b82',39],[102,19,'#d2b56f',35],[124,16,'#9b83a2',37],[143,13,'#c07c70',32],[159,21,'#7e98a8',38],[183,16,'#d1a16d',34],[202,18,'#8b9e80',39]])}
    <path d="M22 17L173 17l-86 142H22z" fill="${white}" opacity=".16"/></g>`;
  const cafe = `<g><rect width="252" height="190" fill="${sky}"/><rect x="8" y="8" width="236" height="174" rx="5" fill="${rgb(P.ivory)}"/>
    <rect x="18" y="18" width="216" height="91" fill="${rgb(P.cream)}"/><path d="M25 31h200M25 35h200" stroke="${rgb(P.sand)}" stroke-width="3"/>
    <rect x="20" y="117" width="212" height="47" rx="3" fill="${wood}"/><rect x="12" y="108" width="228" height="12" rx="3" fill="${rgb(P.brass)}"/>
    <path d="M60 108v-34h65v34" fill="${rgb(P.peach)}"/><rect x="69" y="82" width="48" height="25" rx="5" fill="${rgb(P.ivory)}"/>
    <path d="M91 83v-10q0-13 12-13t12 13" fill="none" stroke="${wood}" stroke-width="5"/><path d="M172 100q5-15 22-9 8 7 1 16h-18z" fill="${rgb(P.clay)}"/>
    <path d="M27 132h194M27 151h194" stroke="${rgb(P.brass)}" stroke-width="3"/><path d="M12 12L165 12 72 107H12z" fill="${white}" opacity=".18"/></g>`;
  const open = `<g><rect width="126" height="70" rx="8" fill="${rgb(P.butter)}"/><rect x="4" y="4" width="118" height="62" rx="6" fill="none" stroke="${green}" stroke-width="3"/><text x="63" y="47" font-family="WenQuanYi Zen Hei" font-size="28" font-weight="bold" text-anchor="middle" fill="${green}">영업중</text></g>`;
  const returnBox = `<g><rect width="148" height="70" rx="5" fill="${rgb(P.blush)}"/><rect x="4" y="4" width="140" height="62" rx="4" fill="none" stroke="${wood}" stroke-width="3"/><text x="74" y="31" font-family="WenQuanYi Zen Hei" font-size="22" text-anchor="middle" fill="${ink}">책 반납함</text><text x="74" y="53" font-size="12" text-anchor="middle" fill="${ink}">BOOK RETURN</text></g>`;
  const number = `<g><rect width="92" height="70" rx="5" fill="${green}"/><rect x="3" y="3" width="86" height="64" rx="4" fill="none" stroke="${rgb(P.butter)}" stroke-width="2"/><text x="46" y="48" font-family="WenQuanYi Zen Hei" font-size="28" text-anchor="middle" fill="${cream}">12-3</text></g>`;
  const hours = `<g><rect width="126" height="70" rx="5" fill="${rgb(P.cream)}"/><rect x="4" y="4" width="118" height="62" rx="4" fill="none" stroke="${rgb(P.clay)}" stroke-width="3"/><text x="63" y="28" font-family="WenQuanYi Zen Hei" font-size="17" text-anchor="middle" fill="${ink}">북카페</text><text x="63" y="51" font-family="WenQuanYi Zen Hei" font-size="15" text-anchor="middle" fill="${ink}">10:00 - 20:00</text></g>`;
  const menu = `<g><rect width="142" height="170" fill="${rgb(P.navy)}"/><rect x="5" y="5" width="132" height="160" fill="none" stroke="${rgb(P.butter)}" stroke-width="3"/><text x="71" y="32" font-family="WenQuanYi Zen Hei" font-size="21" text-anchor="middle" fill="${cream}">오늘의 메뉴</text><path d="M18 42h106" stroke="${rgb(P.butter)}" stroke-width="2"/><text x="17" y="69" font-family="WenQuanYi Zen Hei" font-size="15" fill="${cream}">아메리카노</text><text x="120" y="69" font-size="14" text-anchor="end" fill="${cream}">3,500</text><text x="17" y="95" font-family="WenQuanYi Zen Hei" font-size="15" fill="${cream}">오늘의 차</text><text x="120" y="95" font-size="14" text-anchor="end" fill="${cream}">4,000</text><text x="17" y="121" font-family="WenQuanYi Zen Hei" font-size="15" fill="${cream}">헌책 한 권</text><text x="120" y="121" font-size="14" text-anchor="end" fill="${cream}">2,000~</text><path d="M20 143q21-15 40 0t40 0" fill="none" stroke="${rgb(P.blush)}" stroke-width="3"/></g>`;
  const back = `<g><rect width="184" height="86" rx="7" fill="${rgb(P.cream)}"/><rect x="4" y="4" width="176" height="78" rx="5" fill="none" stroke="${green}" stroke-width="3"/><text x="92" y="39" font-family="WenQuanYi Zen Hei" font-size="23" text-anchor="middle" fill="${wood}">동네 책 쉼터</text><text x="92" y="64" font-family="WenQuanYi Zen Hei" font-size="14" text-anchor="middle" fill="${green}">헌책 · 차 · 이야기</text></g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" font-family="WenQuanYi Zen Hei"><rect width="512" height="512" fill="${cream}"/>
    ${sign}
    <g transform="translate(0 138)">${shelves}</g><g transform="translate(260 138)">${cafe}</g>
    <g transform="translate(0 338)">${open}</g><g transform="translate(132 338)">${returnBox}</g><g transform="translate(284 338)">${number}</g><g transform="translate(382 338)">${hours}</g>
    <g transform="translate(0 420)">${menu}</g><g transform="translate(190 420)">${back}</g></svg>`;
  return drawing(svg, 512, 512);
}

const CELLS = {
  sign: [0, 0, 512, 132], shelf: [0, 138, 252, 190], cafe: [260, 138, 252, 190],
  open: [0, 338, 126, 70], return: [132, 338, 148, 70], number: [284, 338, 92, 70],
  hours: [382, 338, 126, 70], menu: [0, 420, 142, 86], back: [190, 420, 184, 86],
};
function label(name, x, y, z, w, h, facing = '+z') {
  const [u0, v0, cw, ch] = CELLS[name], p = decal(M.print, x, y, z, w, h, facing);
  p.uvs = p.uvs.map((v, i) => i % 2 === 0 ? u0 / 512 + v * cw / 512 : v0 / 512 + v * ch / 512);
  return p;
}

function makePlant(x, z, flowers = false) {
  box(M.stone, x, 0.20, z, 0.46, 0.10, 0.46);
  cylinder(M.clay, x, 0.36, z, 0.20, 0.26, { seg: 8, res: 3 });
  cylinder(M.cream, x, 0.50, z, 0.19, 0.035, { seg: 8, res: 3 });
  cylinder(M.soil, x, 0.522, z, 0.15, 0.012, { seg: 8, res: 3 });
  cylinder(M.timber, x, 0.84, z, 0.027, 0.62, { seg: 6, res: 3 });
  for (const [dx, dz, y, w, h] of [[0, 0, 1.00, 0.38, 0.32], [-0.13, 0.02, 0.82, 0.30, 0.27], [0.13, -0.025, 0.84, 0.31, 0.28]]) {
    roundedBox(M.leaf, x + dx, y, z + dz, w, h, w * 0.84, 0.09, { seg: 1, res: 3 });
  }
  if (flowers) for (const dx of [-0.09, 0.08]) {
    cylinder(M.red, x + dx, 1.08, z, 0.065, 0.035, { seg: 6, res: 3 });
    cylinder(M.gold, x + dx, 1.105, z, 0.021, 0.018, { seg: 6, res: 3 });
  }
}

function makeWindow(x, y, w, h, cell, frontZ = 2.20) {
  // Layered timber reveals, a story-panel window, divided panes, sill and lintel.
  box(M.dark, x, y, frontZ - 0.018, w + 0.12, h + 0.13, 0.11);
  box(M.timber, x, y, frontZ + 0.04, w + 0.07, h + 0.08, 0.08);
  label(cell, x, y, frontZ + 0.086, w - 0.08, h - 0.08);
  box(M.cream, x - w / 2 - 0.012, y, frontZ + 0.14, 0.065, h + 0.06, 0.055);
  box(M.cream, x + w / 2 + 0.012, y, frontZ + 0.14, 0.065, h + 0.06, 0.055);
  box(M.cream, x, y + h / 2 + 0.025, frontZ + 0.14, w + 0.11, 0.065, 0.055);
  box(M.timber, x, y - h / 2 - 0.055, frontZ + 0.16, w + 0.20, 0.13, 0.22);
  box(M.cream, x, y - h / 2 - 0.12, frontZ + 0.16, w + 0.23, 0.035, 0.23);
  box(M.timber, x, y, frontZ + 0.17, 0.035, h - 0.06, 0.045);
  box(M.timber, x, y - 0.04, frontZ + 0.17, w - 0.06, 0.035, 0.045);
}

function makeFrontAwning(cx, y) {
  const width = 1.48, z = 2.29;
  for (let i = 0; i < 8; i++) {
    const x = cx - width / 2 + (i + 0.5) * width / 8;
    const p = box(i % 2 ? M.cream : M.red, x, y, z, width / 8 + 0.006, 0.075, 0.31);
    transform(p, { rotX: -9, about: [x, y, z] });
    box(i % 2 ? M.cream : M.red, x, y - 0.06, 2.425, width / 8 + 0.006, 0.12, 0.035);
  }
  for (const x of [cx - width * 0.42, cx + width * 0.42]) {
    box(M.timber, x, y - 0.16, 2.25, 0.045, 0.30, 0.045);
  }
}

function makeSideWindow(side, z, y, w, h, withBooks = false) {
  const x = side * 2.468;
  box(M.dark, x, y, z, 0.10, h + 0.12, w + 0.12);
  box(M.timber, x + side * 0.035, y, z, 0.07, h + 0.06, w + 0.06);
  if (withBooks) {
    box(M.glass, x + side * 0.075, y, z, 0.025, h - 0.08, w - 0.08);
    // A small ledge and a visible interior shelf behind the opaque reflected pane.
    box(M.wood, x + side * 0.095, y - 0.14, z, 0.02, 0.035, w - 0.15);
  } else {
    box(M.glass, x + side * 0.075, y, z, 0.025, h - 0.08, w - 0.08);
  }
  box(M.cream, x + side * 0.09, y, z - w / 2 - 0.015, 0.045, h + 0.03, 0.055);
  box(M.cream, x + side * 0.09, y, z + w / 2 + 0.015, 0.045, h + 0.03, 0.055);
  box(M.timber, x + side * 0.11, y - h / 2 - 0.05, z, 0.10, 0.12, w + 0.18);
  box(M.cream, x + side * 0.11, y + h / 2 + 0.025, z, 0.09, 0.06, w + 0.12);
  box(M.timber, x + side * 0.11, y, z, 0.16, 0.035, w - 0.08);
}

function makePipe(x, z, wallX = false, top = 4.16) {
  if (wallX) {
    cylinder(M.green, x, (top + 0.20) / 2, z, 0.035, top - 0.20, { seg: 8, res: 4 });
    for (const y of [0.58, 1.75, top - 0.22]) box(M.brass, x + (x < 0 ? 0.04 : -0.04), y, z, 0.10, 0.035, 0.06);
    box(M.green, x, 0.23, z + (z < 0 ? 0.10 : -0.10), 0.07, 0.07, 0.22);
  } else {
    cylinder(M.green, x, (top + 0.20) / 2, z, 0.035, top - 0.20, { seg: 8, res: 4 });
    for (const y of [0.58, 1.75, top - 0.22]) box(M.brass, x, y, z + (z < 0 ? 0.04 : -0.04), 0.06, 0.035, 0.10);
    box(M.green, x + (x < 0 ? 0.10 : -0.10), 0.23, z, 0.22, 0.07, 0.07);
  }
}

export default async function make(row) {
  const wall = mix(P.cream, P.ivory, 0.38), roofTone = mix(P.navy, C.green, 0.47);

  // The low square plinth and compact block keep the original pavilion footprint and mass.
  box(M.stone, 0, 0.07, 0, row.w, 0.14, row.d, { uv: 1.25, res: 1.25 });
  box(M.cream, 0, 0.19, 0, 5.08, 0.10, 4.70);
  box(M.stone, 0, 0.34, 0, 4.95, 0.22, 4.48, { uv: 1.2 });
  box(M.wall, 0, 2.12, -0.01, 4.92, 3.38, 4.34, { uv: 1.4, res: 1.0 });

  // The dark belt, raised baseboards and timber corner posts reproduce the original two-tier face.
  box(M.timber, 0, 0.59, 0, 5.00, 0.14, 4.40);
  box(M.cream, 0, 0.70, 0, 4.94, 0.035, 4.36);
  box(M.timber, 0, 2.78, 0, 4.99, 0.18, 4.40);
  box(M.cream, 0, 2.88, 0, 4.95, 0.035, 4.36);
  for (const x of [-2.37, 2.37]) for (const z of [-2.09, 2.09]) {
    box(M.timber, x, 2.13, z, 0.12, 3.26, 0.12);
    for (const y of [0.80, 2.72]) box(M.brass, x, y, z, 0.18, 0.055, 0.18);
  }

  // Broad overhanging roof and the familiar tiered book-pavilion crown.
  box(M.dark, 0, 3.91, 0, 5.26, 0.28, 4.86, { uv: 1.2, res: 0.9 });
  roundedBox(M.roof, 0, 4.08, 0, 5.30, 0.12, 4.90, 0.045, { seg: 1, res: 2.5, uv: 1.0 });
  box(M.cream, 0, 4.155, 0, 5.16, 0.04, 4.76);
  box(M.green, 0, 4.235, 0, 2.40, 0.14, 2.00);
  box(M.red, 0, 4.355, 0, 2.23, 0.12, 1.84);
  box(M.cream, 0, 4.425, 0, 2.10, 0.045, 1.72);
  box(M.timber, 0, 4.535, 0, 1.96, 0.20, 1.60);
  box(M.red, 0, 4.65, 0, 2.06, 0.06, 1.70);
  box(M.green, 0, 4.765, 0, 1.68, 0.17, 1.34);
  box(M.cream, 0, 4.87, 0, 1.78, 0.05, 1.44);
  box(M.timber, 0, 4.965, 0, 1.45, 0.14, 1.14);
  box(M.red, 0, 5.055, 0, 1.53, 0.05, 1.22);
  box(M.green, 0, 5.155, 0, 1.20, 0.15, 0.94);
  box(M.cream, 0, 5.25, 0, 1.30, 0.04, 1.02);
  box(M.timber, 0, 5.36, 0, 0.88, 0.18, 0.70);
  box(M.brass, 0, 5.48, 0, 0.96, 0.055, 0.78);
  cylinder(M.teal, 0, 5.655, 0, 0.32, 0.30, { seg: 8, res: 3 });
  cylinder(M.gold, 0, 5.765, 0, 0.18, 0.12, { seg: 8, res: 3 });
  cylinder(M.gold, 0, 5.8425, 0, 0.08, 0.035, { seg: 8, res: 3 });

  // Front entrance porch, door centered on the catalog entrance and steps down to the edge.
  box(M.stone, 0, 0.18, 2.25, 1.62, 0.12, 0.36);
  box(M.stone, 0, 0.105, 2.39, 1.76, 0.10, 0.12);
  box(M.stone, 0, 0.295, 2.17, 1.27, 0.19, 0.26);
  box(M.dark, 0, 1.25, 2.205, 1.16, 2.10, 0.15);
  box(M.timber, 0, 1.26, 2.28, 1.05, 2.02, 0.10);
  box(M.green, 0, 1.24, 2.355, 0.90, 1.94, 0.055);
  box(M.dark, 0, 1.61, 2.391, 0.62, 1.03, 0.025);
  box(M.glass, 0, 1.61, 2.41, 0.54, 0.92, 0.01);
  box(M.green, 0, 1.61, 2.42, 0.035, 0.94, 0.025);
  box(M.green, 0, 1.15, 2.42, 0.60, 0.045, 0.025);
  box(M.timber, 0.34, 0.77, 2.414, 0.04, 0.43, 0.045);
  cylinder(M.brass, 0.34, 0.78, 2.42, 0.055, 0.045, { axis: 'z', seg: 8, res: 3 });
  box(M.timber, 0, 2.30, 2.28, 1.28, 0.12, 0.30);
  box(M.cream, 0, 2.38, 2.27, 1.14, 0.045, 0.25);
  box(M.light, 0, 2.46, 2.35, 0.18, 0.06, 0.12);
  for (const x of [-0.66, 0.66]) {
    box(M.timber, x, 1.34, 2.20, 0.11, 2.35, 0.12);
    box(M.cream, x, 2.53, 2.20, 0.18, 0.12, 0.17);
  }

  // Paired shop windows with framed sills and warm illustrated book / cafe rooms.
  makeWindow(-1.52, 1.43, 1.34, 1.34, 'shelf', 2.15);
  makeWindow(1.52, 1.43, 1.34, 1.34, 'cafe', 2.15);
  makeFrontAwning(-1.52, 2.27);
  makeFrontAwning(1.52, 2.27);
  for (const x of [-1.52, 1.52]) {
    box(M.timber, x, 2.09, 2.26, 1.58, 0.045, 0.12);
    box(M.cream, x, 0.67, 2.30, 1.38, 0.055, 0.12);
  }

  // Distinctive old-book display strip above the entry, like the original coloured volumes.
  box(M.timber, 0, 2.94, 2.24, 3.76, 0.14, 0.22);
  box(M.cream, 0, 3.025, 2.24, 3.82, 0.045, 0.24);
  const spines = [
    [-1.68, 0.18, 0.42, M.red], [-1.41, 0.16, 0.52, M.blue], [-1.15, 0.18, 0.46, M.gold],
    [-0.84, 0.17, 0.58, M.green], [-0.56, 0.18, 0.50, M.clay], [-0.25, 0.16, 0.60, M.blue],
    [0.03, 0.18, 0.48, M.red], [0.34, 0.16, 0.58, M.green], [0.62, 0.18, 0.46, M.gold],
    [0.94, 0.17, 0.56, M.blue], [1.23, 0.18, 0.50, M.red], [1.53, 0.16, 0.59, M.green],
  ];
  for (const [x, w, h, mat] of spines) {
    box(mat, x, 3.07 + h / 2, 2.255, w, h, 0.095);
    box(M.cream, x, 3.12 + h / 2, 2.31, w * 0.46, 0.025, 0.012);
  }
  // Main signboard and small open-hours / number plates.
  box(M.green, 0, 3.57, 2.235, 3.70, 0.66, 0.16);
  box(M.timber, 0, 3.57, 2.326, 3.78, 0.72, 0.055);
  label('sign', 0, 3.57, 2.356, 3.62, 0.62);
  box(M.timber, 2.13, 2.50, 2.245, 0.46, 0.36, 0.16);
  label('number', 2.13, 2.50, 2.337, 0.42, 0.31);
  box(M.timber, -2.10, 2.50, 2.245, 0.50, 0.32, 0.16);
  label('open', -2.10, 2.50, 2.338, 0.46, 0.28);
  // Warm sconces, with small projecting hoods and amber lenses.
  for (const x of [-0.92, 0.92]) {
    box(M.timber, x, 2.42, 2.25, 0.14, 0.28, 0.15);
    box(M.gold, x, 2.42, 2.34, 0.10, 0.16, 0.06);
    box(M.light, x, 2.42, 2.375, 0.055, 0.11, 0.025);
  }

  // Front-facing book-return box and freestanding cafe menu tucked beside the door.
  box(M.timber, 0.79, 0.63, 2.18, 0.40, 0.66, 0.34);
  box(M.green, 0.79, 1.00, 2.18, 0.44, 0.10, 0.36);
  box(M.dark, 0.79, 0.86, 2.365, 0.23, 0.035, 0.018);
  label('return', 0.79, 0.52, 2.384, 0.35, 0.17);
  // Menu chalkboard with two stable feet; everything sits inside the forecourt.
  box(M.timber, -2.04, 0.66, 2.20, 0.42, 0.92, 0.10);
  box(M.dark, -2.04, 0.67, 2.26, 0.34, 0.70, 0.035);
  label('menu', -2.04, 0.67, 2.282, 0.31, 0.66);
  for (const x of [-2.20, -1.88]) box(M.timber, x, 0.20, 2.22, 0.045, 0.40, 0.07);
  box(M.timber, -2.04, 0.11, 2.22, 0.46, 0.06, 0.23);

  // Side and rear glazing keeps the simple block useful and lived-in from every view.
  makeSideWindow(-1, -1.15, 1.57, 0.86, 1.24, true);
  makeSideWindow(-1, 0.30, 1.57, 0.86, 1.24, true);
  makeSideWindow(1, -1.10, 1.57, 0.82, 1.20, false);
  makeSideWindow(1, 0.32, 1.57, 0.82, 1.20, false);
  // Rear wall: broad paired windows, a service door, return sign and a bench.
  box(M.timber, 0, 2.82, -2.205, 4.66, 0.16, 0.12);
  box(M.cream, 0, 2.90, -2.207, 4.64, 0.04, 0.14);
  for (const x of [-1.45, 1.45]) {
    box(M.dark, x, 1.61, -2.205, 1.35, 1.30, 0.11);
    box(M.glass, x, 1.61, -2.273, 1.20, 1.16, 0.012);
    box(M.cream, x - 0.67, 1.61, -2.275, 0.06, 1.28, 0.055);
    box(M.cream, x + 0.67, 1.61, -2.275, 0.06, 1.28, 0.055);
    box(M.timber, x, 0.91, -2.30, 1.48, 0.12, 0.22);
    box(M.timber, x, 1.61, -2.305, 0.035, 1.15, 0.05);
    box(M.timber, x, 1.61, -2.305, 1.16, 0.035, 0.05);
  }
  box(M.dark, 0, 1.22, -2.205, 0.98, 1.94, 0.12);
  box(M.timber, 0, 1.22, -2.275, 0.87, 1.84, 0.08);
  box(M.green, 0, 1.22, -2.322, 0.73, 1.70, 0.035);
  box(M.glass, 0, 1.62, -2.344, 0.52, 0.76, 0.012);
  box(M.timber, 0.28, 1.02, -2.35, 0.035, 0.31, 0.035);
  label('back', 0, 2.50, -2.285, 1.50, 0.52, '-z');
  // Rear stone ledge, a modest bench and book-return plaque, anchored to the paving.
  box(M.stone, 0, 0.16, -2.28, 1.34, 0.12, 0.30);
  box(M.timber, -1.80, 0.52, -2.27, 1.20, 0.08, 0.36);
  for (const x of [-2.25, -1.35]) {
    box(M.dark, x, 0.31, -2.28, 0.06, 0.39, 0.07);
    box(M.dark, x, 0.70, -2.39, 0.06, 0.72, 0.06);
  }
  box(M.timber, -1.80, 0.81, -2.39, 1.18, 0.12, 0.06);

  // Wall-mounted air conditioner on the right flank, with grille and visible brackets.
  for (const z of [-0.82, -0.15]) box(M.steel, 2.48, 2.20, z, 0.19, 0.06, 0.20);
  box(M.cream, 2.49, 2.54, -0.48, 0.24, 0.58, 0.90);
  box(M.steel, 2.615, 2.54, -0.48, 0.035, 0.46, 0.75);
  cylinder(M.dark, 2.635, 2.54, -0.48, 0.18, 0.025, { axis: 'x', seg: 10, res: 3 });
  cylinder(M.steel, 2.64, 2.54, -0.48, 0.13, 0.015, { axis: 'x', seg: 10, res: 3 });
  for (const z of [-0.73, -0.60, -0.36, -0.23]) box(M.dark, 2.63, 2.54, z, 0.025, 0.39, 0.025);
  box(M.green, 2.48, 2.18, -0.98, 0.05, 0.95, 0.06);

  // Rain chains, fascia gutters and downpipes at the corners.
  box(M.timber, 0, 4.055, 2.385, 5.16, 0.055, 0.11);
  box(M.timber, 0, 4.055, -2.385, 5.16, 0.055, 0.11);
  for (const [x, z] of [[-2.46, 2.17], [2.46, 2.17], [-2.46, -2.17], [2.46, -2.17]]) makePipe(x, z, false, 4.07);

  // Roof-service details: compact water tank, louvered vent, and capped flue behind the crown.
  box(M.stone, 1.78, 4.25, -1.60, 0.78, 0.12, 0.72);
  cylinder(M.steel, 1.78, 4.56, -1.60, 0.30, 0.50, { seg: 10, res: 3 });
  cylinder(M.cream, 1.78, 4.315, -1.60, 0.31, 0.045, { seg: 10, res: 3 });
  cylinder(M.cream, 1.78, 4.805, -1.60, 0.31, 0.045, { seg: 10, res: 3 });
  box(M.green, 1.78, 4.56, -1.905, 0.18, 0.22, 0.018);
  box(M.stone, -1.79, 4.25, -1.58, 0.66, 0.12, 0.62);
  cylinder(M.timber, -1.79, 4.54, -1.58, 0.18, 0.48, { seg: 8, res: 3 });
  cylinder(M.steel, -1.79, 4.80, -1.58, 0.25, 0.07, { seg: 8, res: 3 });
  for (const y of [4.49, 4.56, 4.63]) box(M.dark, -1.79, y, -1.765, 0.26, 0.025, 0.018);

  // A pair of planted pots and a tidy recycling bin soften the narrow front apron.
  makePlant(-2.20, 1.78, true);
  makePlant(2.20, 1.78, false);
  box(M.stone, 2.10, 0.22, 0.94, 0.48, 0.08, 0.42);
  box(M.green, 2.10, 0.60, 0.94, 0.40, 0.68, 0.34);
  box(M.dark, 2.10, 0.96, 0.94, 0.44, 0.06, 0.37);
  box(M.cream, 2.10, 0.60, 1.12, 0.27, 0.31, 0.015);
  // Small ceramic book-shaped street marker beside the menu.
  box(M.stone, -2.05, 0.13, 1.45, 0.55, 0.08, 0.40);
  box(M.blue, -2.05, 0.39, 1.45, 0.38, 0.43, 0.18);
  box(M.cream, -2.05, 0.39, 1.55, 0.24, 0.31, 0.018);
  box(M.red, -2.13, 0.39, 1.565, 0.012, 0.29, 0.012);

  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Bookstore exceeds town budget: ${points} points`);
  return {
    materials: [
      { name: 'Soft cream limewash', texture: 0 }, { name: 'Warm stone and paving', texture: 1 },
      { name: 'Oak shelves and joinery', texture: 2 }, { name: 'Opaque reflected glass', texture: 3 },
      { name: 'Korean sign, books and cafe interiors', texture: 4 }, { name: 'Muted glazed roof tile', texture: 5 },
      { name: 'Ivory trim', color: linear(P.ivory) }, { name: 'Walnut timber bands', color: linear(C.darkTimber) },
      { name: 'Charcoal reveals', color: linear(P.charcoal) }, { name: 'Jade green finish', color: linear(C.green) },
      { name: 'Deep teal door and tank', color: linear(P.teal) }, { name: 'Brass fittings', color: linear(P.brass) },
      { name: 'Matte steel hardware', color: linear(P.steel) }, { name: 'Golden finial', color: linear(P.butter) },
      { name: 'Soft foliage', color: linear(C.leaf) }, { name: 'Terracotta pots', color: linear(P.clay) },
      { name: 'Potting soil', color: linear(C.soil) }, { name: 'Amber sconce glow', color: linear(P.butter) },
      { name: 'Book-cloth coral', color: linear(C.bookRed) }, { name: 'Book-cloth blue', color: linear(C.bookBlue) },
      { name: 'Warm ivory paint', color: linear(P.cream) },
    ],
    textures: [
      await plasterTexture(wall, { seed: 19031, size: 256 }),
      await concreteTexture(mix(P.sand, P.ivory, 0.46), { joint: 0.6, seed: 19032, size: 128 }),
      await woodTexture('oak', { seed: 19033, size: 128, marks: false }),
      await glassTexture({ tint: mix(P.sky, P.teal, 0.18), curtain: P.ivory, seed: 19034, size: 128 }),
      await shopAtlas(),
      await roofTexture(roofTone, { rows: 9, seed: 19035, size: 128 }),
    ],
    bake: { rays: 48, far: 1.2, strength: 0.38 },
  };
}
