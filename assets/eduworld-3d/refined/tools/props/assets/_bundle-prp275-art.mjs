import { drawing, paintTexture, metalTexture, woodTexture } from '../../style.mjs';

// Read separately from COLOR_0 in each original GLB (the PBR factors are all white).
// Keep these linear colours on the original parts; textures supply only surface detail.
export const ORIGINAL = {
  '001': {
    blue: [0.017642, 0.1384316, 0.3915725], green: [0.0193824, 0.2345506, 0.0595112],
    red: [0.6724432, 0.0544803, 0.0193824], pole: [0.021219, 0.0295568, 0.0368894],
    white: [1, 1, 1], gold: [0.7605245, 0.4341536, 0.0395462],
  },
  '003': {
    timber: [0.5775805, 0.223228, 0.0544803], green: [0.0193824, 0.2345506, 0.0595112],
    white: [1, 1, 1], tan: [0.7083758, 0.3049873, 0.0886556], teal: [0.0109601, 0.1441285, 0.1878208],
    red: [0.6724432, 0.0544803, 0.0193824], cap: [0.2704978, 0.0761854, 0.017642],
    roof: [0.012983, 0.0368894, 0.0262412], stone: [0.2622507, 0.3049873, 0.3515326],
  },
  '002': {
    body: [0.9046612, 0.9215819, 0.9386857], header: [0.017642, 0.1384316, 0.3915725],
    blue: [0.0202886, 0.1878208, 0.4793202], green: [0.0193824, 0.2345506, 0.0595112],
    red: [0.6724432, 0.0544803, 0.0193824], foot: [0.021219, 0.0295568, 0.0368894],
    yellow: [0.9130986, 0.5583404, 0.0193824], white: [1, 1, 1],
    map: [0.4793202, 0.5394795, 0.6038274], cap: [0.6866853, 0.7454042, 0.7912979],
    pin: [1, 0.021219, 0.021219],
  },
  '004': {
    iron: [0.012983, 0.0368894, 0.0262412], dial: [0.9046612, 0.9215819, 0.9386857],
    gold: [0.7605245, 0.4341536, 0.0395462], hand: [0.012983, 0.017642, 0.0231534],
  },
};

const srgb = c => c.map(v => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
const rgb = c => `rgb(${srgb(c).join(',')})`;
const font = 'font-family="WenQuanYi Zen Hei, sans-serif"';
const text = (s, x, y, size, fill, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${font} ${extra}>${s}</text>`;

export const SIGN = {
  streetBlue: 0, streetGreen: 1, streetRed: 2,
  trailGreen: 3, trailTan: 4, trailTeal: 5, trailRed: 6,
  totemHeader: 7, totemBlue: 8, totemGreen: 9, totemRed: 10,
  clockEast: 11, clockWest: 12, clockSouth: 13, clockNorth: 14, serial: 15,
};

export const ART = {
  clock: [0, 0, 256, 256], map: [256, 0, 256, 384],
  book: [0, 256, 64, 64], leaf: [64, 256, 64, 64], school: [128, 256, 64, 64],
  water: [192, 256, 64, 64], bench: [0, 320, 64, 64], arrowRight: [64, 320, 64, 64],
  arrowLeft: [128, 320, 64, 64], screw: [192, 320, 64, 64],
  trailTag: [0, 384, 256, 64], service: [0, 448, 256, 64],
};

function signAtlas() {
  const a = ORIGINAL['001'], b = ORIGINAL['003'], c = ORIGINAL['002'], d = ORIGINAL['004'];
  const rows = [
    ['도서관', '200 m', a.blue], ['공원', '150 m', a.green], ['학교', '300 m', a.red],
    ['식물원', '120 m', b.green], ['산책길', '80 m', b.tan], ['연못', '60 m', b.teal], ['쉼터', '90 m', b.red],
    ['우리 동네', 'TOWN GUIDE', c.yellow], ['도서관', '200 m  →', c.blue], ['공원', '←  150 m', c.green], ['학교', '300 m  →', c.red],
    ['광장', '100 m', d.iron], ['도서관', '200 m', d.iron], ['공원', '150 m', d.iron], ['시장', '250 m', d.iron],
    ['마을 안내', 'TG  0275', a.white],
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${rows.map(([label, distance, color], i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 64, dark = i === 7 || i === 15, ink = dark ? '#27362f' : '#fffaf0';
    return `<g transform="translate(${x},${y})"><rect width="256" height="64" fill="${rgb(color)}"/>` +
      `<path d="M13 7 H243 M13 57 H243" stroke="${ink}" stroke-width="1" opacity=".36"/>` +
      text(label, 128, 32, 30, ink, `text-anchor="middle" font-weight="600" textLength="${Math.min(216, label.replace(/\s/g, '').length * 62)}" lengthAdjust="spacingAndGlyphs"`) +
      text(distance, 128, 52, 17, ink, 'text-anchor="middle"') + '</g>';
  }).join('')}</svg>`;
}

function detailAtlas() {
  const dial = rgb(ORIGINAL['004'].dial), map = rgb(ORIGINAL['002'].map);
  let ticks = '';
  for (let i = 0; i < 60; i++) {
    const a = i * Math.PI / 30, major = i % 5 === 0, r = major ? 92 : 101;
    ticks += `<path d="M${128 + Math.sin(a) * r} ${128 - Math.cos(a) * r} L${128 + Math.sin(a) * 109} ${128 - Math.cos(a) * 109}" stroke="#27352f" stroke-width="${major ? 3.5 : 1.3}"/>`;
  }
  const icon = (name, body) => { const [x, y] = ART[name]; return `<g transform="translate(${x},${y})"><rect width="64" height="64" fill="#ffffff"/><g fill="none" stroke="#354b40" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${body}</g></g>`; };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#ffffff"/>
    <rect width="256" height="256" fill="${dial}"/><circle cx="128" cy="128" r="117" stroke="#b48d36" stroke-width="2" fill="none"/>${ticks}
    ${text('12', 128, 64, 27, '#27352f', 'text-anchor="middle"')}${text('3', 201, 138, 27, '#27352f', 'text-anchor="middle"')}
    ${text('6', 128, 216, 27, '#27352f', 'text-anchor="middle"')}${text('9', 55, 138, 27, '#27352f', 'text-anchor="middle"')}
    ${text('마을시계', 128, 174, 13, '#667269', 'text-anchor="middle"')}
    <g transform="translate(256,0)"><rect width="256" height="384" fill="${map}"/>
      ${text('동네 지도', 18, 34, 25, '#304452')}
      <g fill="#adb8c3" stroke="#a7b4bf" stroke-width="1"><rect x="20" y="70" width="61" height="65" rx="7"/><rect x="117" y="81" width="49" height="61" rx="6"/><rect x="26" y="171" width="55" height="86" rx="6"/><rect x="153" y="173" width="71" height="62" rx="5"/><rect x="38" y="295" width="58" height="55" rx="5"/><rect x="152" y="281" width="65" height="60" rx="6"/></g>
      <path d="M101 57 V354 M16 151 H229 M17 271 H235 M185 58 V151" stroke="#e9e9e0" stroke-width="9" fill="none" stroke-linejoin="round"/>
      <path d="M24 106 H82 M152 203 H224" stroke="#c7d7bf" stroke-width="12"/>
      <path d="M103 242 V153 H185 V112" stroke="#d74c34" stroke-width="3" stroke-dasharray="5 5" fill="none"/>
      ${text('공원', 40, 108, 17, '#3b624b')}${text('도서관', 155, 206, 15, '#40596b')}
      ${text('현 위치', 124, 265, 18, '#8c3c34')}${text('N', 224, 64, 16, '#354a52', 'text-anchor="middle"')}
      <path d="M224 72 V101 M217 82 L224 72 L231 82" fill="none" stroke="#354a52" stroke-width="2"/>
      ${text('함께 걸어요', 128, 374, 16, '#405465', 'text-anchor="middle"')}
    </g>
    ${icon('book', '<path d="M12 15 Q23 10 32 17 Q42 10 53 15 V48 Q42 43 32 49 Q22 43 12 48 Z M32 17 V49 M18 23 L26 22 M39 22 L47 23 M18 30 L26 29 M39 29 L47 30"/>')}
    ${icon('leaf', '<path d="M15 48 C8 20 28 10 51 11 C53 35 39 51 15 48 Z M16 47 L43 21 M23 39 L22 26 M31 31 L43 33"/>')}
    ${icon('school', '<path d="M12 28 L32 12 L52 28 M17 25 V51 H47 V25 M28 51 V39 H36 V51 M24 30 H25 M39 30 H40 M32 11 V5 H45 V14 H33"/>')}
    ${icon('water', '<path d="M33 9 C28 20 16 29 17 39 A16 16 0 0 0 49 39 C49 29 38 18 33 9 Z M14 56 Q23 50 32 56 T51 56"/>')}
    ${icon('bench', '<path d="M12 22 H52 V34 H12 Z M9 41 H55 M16 41 V53 M48 41 V53 M19 34 V41 M45 34 V41 M25 22 V34 M39 22 V34"/>')}
    ${icon('arrowRight', '<path d="M13 32 H50 M36 18 L50 32 L36 46"/>')}
    ${icon('arrowLeft', '<path d="M51 32 H14 M28 18 L14 32 L28 46"/>')}
    <g transform="translate(192,320)"><rect width="64" height="64" fill="#bfc7ca"/><circle cx="32" cy="32" r="24" fill="#e0e4e4" stroke="#7c8a8c" stroke-width="3"/><path d="M19 32 H45 M32 19 V45" stroke="#627478" stroke-width="4"/></g>
    <g transform="translate(0,384)"><rect width="256" height="64" fill="${rgb(ORIGINAL['003'].timber)}"/><rect x="5" y="5" width="246" height="54" rx="5" fill="none" stroke="#f2e3c4" stroke-width="2"/>${text('숲길  01', 128, 32, 26, '#fff4d9', 'text-anchor="middle"')}${text('천천히 걸어요', 128, 52, 15, '#fff4d9', 'text-anchor="middle"')}</g>
    <g transform="translate(0,448)"><rect width="256" height="64" fill="${rgb(ORIGINAL['002'].body)}"/>${text('마을 안내', 128, 26, 23, '#596e78', 'text-anchor="middle"')}${text('관리번호  TG-0275', 128, 50, 16, '#596e78', 'text-anchor="middle"')}</g>
  </svg>`;
}

let shared;
export function sharedTextures() {
  // Neutral texture data preserves the measured base colours, and is identical in all four GLBs.
  return shared ??= Promise.all([
    paintTexture([255, 255, 255], { size: 128, seed: 275, chips: 1 }),
    metalTexture([255, 255, 255], { size: 64, seed: 275 }),
    drawing(signAtlas(), 512, 512), drawing(detailAtlas(), 512, 512),
  ]);
}

export function trailWood() {
  return woodTexture({ base: srgb(ORIGINAL['003'].timber), grain: 0.048 }, { size: 128, seed: 275, marks: false });
}
