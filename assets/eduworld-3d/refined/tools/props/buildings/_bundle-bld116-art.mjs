import { PALETTE, WOODS, drawing, woodTexture, brickTexture } from '../../style.mjs';

const rgb = (c) => `rgb(${c.map(Math.round).join(',')})`;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const font = 'font-family="WenQuanYi Zen Hei, sans-serif"';
const text = (x, y, size, value, fill = '#f8f4e8', extra = '') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${font} ${extra}>${value}</text>`;
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`;

function bowl(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="26" ry="7" fill="#f8f4e8"/><path d="M-26 0 Q-22 30 0 30 Q22 30 26 0" fill="#f2deac"/><ellipse cx="0" cy="0" rx="22" ry="4" fill="#c69678"/><path d="M-18 0 Q-8 -7 2 0 T19 0 M-14 3 Q-4 -4 8 3" fill="none" stroke="#f8f4e8" stroke-width="2"/><path d="M-11 -13 Q-18 -21 -10 -29 M1 -13 Q-6 -21 2 -29 M13 -13 Q6 -21 14 -29" fill="none" stroke="#f8f4e8" stroke-width="3" stroke-linecap="round"/></g>`;
}

function grill(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="7" rx="29" ry="18" fill="#f8f4e8"/><ellipse cx="0" cy="5" rx="25" ry="14" fill="#796b61"/><path d="M-22 0 L22 0 M-24 6 L24 6 M-19 12 L19 12" stroke="#c6b6a0" stroke-width="2"/><path d="M-15 -9 Q-24 -2 -10 3 Q0 6 5 -3 Q3 -13 -6 -11Z M7 0 Q1 9 14 12 Q27 10 22 2Z" fill="#eebaa6" stroke="#c68c6b" stroke-width="2"/><path d="M-11 -21 Q-17 -28 -10 -34 M6 -19 Q0 -27 7 -34" fill="none" stroke="#f8f4e8" stroke-width="3" stroke-linecap="round"/></g>`;
}

async function signs() {
  const panel = (x, meat) => `<g transform="translate(${x} 0)"><rect width="256" height="128" fill="${meat ? '#995c46' : '#527d70'}"/><rect x="5" y="5" width="246" height="118" rx="7" fill="none" stroke="#eedead" stroke-width="3"/>${meat ? grill(42, 57, .85) : bowl(43, 57, .85)}${text(158, 68, meat ? 43 : 37, meat ? '고깃집' : '칼국수집', '#f8f4e8', 'text-anchor="middle" font-weight="bold"')}${text(128, 104, 13, meat ? '숯불구이 · 정성 가득 한 상' : '손으로 빚은 면 · 따뜻한 한 그릇', '#f2deac', 'text-anchor="middle"')}</g>`;
  return drawing(svg(512, 128, panel(0, false) + panel(256, true)), 512, 128);
}

async function labels() {
  const menu = (x, meat) => `<g transform="translate(${x} 0)"><rect width="128" height="192" fill="${meat ? '#995c46' : '#527d70'}"/><rect x="5" y="5" width="118" height="182" rx="5" fill="none" stroke="#eedeb8" stroke-width="2"/>${text(64, 29, 17, meat ? '오늘의 고기' : '오늘의 한 그릇', '#f8f4e8', 'text-anchor="middle"')}${meat ? grill(64, 70, .82) : bowl(64, 67, .82)}${text(64, 122, 15, meat ? '삼겹살 · 목살' : '칼국수 · 수제비', '#f8f4e8', 'text-anchor="middle"')}${text(64, 148, 13, meat ? '숯불에 구워요' : '매일 뽑는 생면', '#f2deac', 'text-anchor="middle"')}${text(64, 174, 12, '포장 가능', '#f8f4e8', 'text-anchor="middle"')}</g>`;
  const label = (x, y, value, dark = false) => `<g transform="translate(${x} ${y})"><rect width="64" height="32" fill="${dark ? '#527d70' : '#f8f4e8'}"/>${text(32, 22, value.length > 3 ? 12 : 17, value, dark ? '#f8f4e8' : '#665748', 'text-anchor="middle" font-weight="bold"')}</g>`;
  return drawing(svg(256, 256, menu(0, false) + menu(128, true) +
    label(0, 192, '영업중', true) + label(64, 192, '포장') + label(128, 192, '6-1', true) + label(192, 192, '7-1', true) +
    label(0, 224, '6-2', true) + label(64, 224, '7-2', true) + label(128, 224, '직원전용') + label(192, 224, '분리수거')), 256, 256);
}

async function displays() {
  // The glazing background is uniform and matches the original opaque jade glass.
  // Furnishings are drawn behind that flat pane; there are no reflection streaks.
  const srgb = (v) => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055));
  const glass = rgb([.347, .624, .558].map(srgb));
  const window = (y, meat) => `<g transform="translate(0 ${y})"><rect width="256" height="128" fill="${glass}"/><path d="M10 10 V84 M246 10 V84" stroke="#f2ead6" stroke-width="9"/><rect x="20" y="100" width="216" height="8" rx="2" fill="${rgb(WOODS.oak.base)}"/><path d="M42 108 V128 M214 108 V128" stroke="#92745e" stroke-width="6"/>${meat ? grill(128, 85, .65) : bowl(128, 78, .65)}<rect x="48" y="78" width="12" height="21" rx="3" fill="#f8f4e8"/><path d="M51 78 V63 M57 78 V61" stroke="#c6a170" stroke-width="2"/><rect x="196" y="82" width="12" height="17" rx="2" fill="#f2deac"/><path d="M202 82 V65 M202 73 Q185 60 189 76 M202 73 Q218 59 214 76" fill="#73976a" stroke="#73976a" stroke-width="4"/></g>`;
  return drawing(svg(256, 256, window(0, false) + window(128, true)), 256, 256);
}

async function roofTiles() {
  const slate = mix(PALETTE.navy, PALETTE.teal, .35).map((v, k) => v * [1.03, .98, .925][k]);
  let joints = '';
  for (let row = 0; row < 16; row++) {
    joints += `<path d="M0 ${row * 8}H128"/>`;
    for (let x = row % 2 ? -8 : 0; x < 128; x += 16) joints += `<path d="M${x} ${row * 8}v8"/>`;
  }
  // A restrained slate finish follows the source roof planes without painted bevels.
  return drawing(svg(128, 128, `<rect width="128" height="128" fill="${rgb(slate)}"/><g fill="none" stroke="${rgb(slate.map((v) => v * .9))}" stroke-width=".55">${joints}</g>`), 128, 128);
}

let textures;
export async function restaurantTextures() {
  textures ??= Promise.all([
    signs(), labels(), displays(),
    woodTexture('oak', { size: 128, marks: false }),
    roofTiles(),
    brickTexture(PALETTE.clay, { rows: 6, size: 128, seed: 116, mortar: PALETTE.sand }),
  ]);
  return textures;
}
