import { PALETTE as P, drawing, woodTexture, roofTexture, brickTexture } from '../../style.mjs';

const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const text = (x, y, value, size, fill = C.ivory, extra = '') =>
  `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${fill}" ${extra}>${value}</text>`;
const svg = content => `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${content}</svg>`;

function signs() {
  const panel = (y, bedding) => `<g transform="translate(0 ${y})">
    <rect width="256" height="128" fill="${bedding ? '#4e4c69' : '#305e56'}"/>
    <rect x="5" y="5" width="246" height="118" rx="4" stroke="${C.brass}" stroke-width="3" fill="none"/>
    ${bedding ? `<rect x="17" y="45" width="40" height="28" rx="6" fill="${C.blush}"/>
      <path d="M22 64h30M24 50h10M40 50h10" stroke="${C.ivory}" stroke-width="3"/>
      <path d="M17 76h40M23 76v7M51 76v7" stroke="${C.brass}" stroke-width="3"/>`
      : `<path d="M36 21v19M23 41h26l12 28H11z" fill="${C.butter}"/>
      <path d="M25 73h22M36 73v9" stroke="${C.brass}" stroke-width="4"/>
      <circle cx="36" cy="69" r="5" fill="${C.ivory}"/>`}
    ${text(65, 66, bedding ? '침구가게' : '조명가게', 42)}
    ${text(128, 104, bedding ? '이불 · 베개 · 포근한 밤' : '전등 · 스탠드 · 따뜻한 빛', 16, C.butter, 'text-anchor="middle"')}
  </g>`;
  return drawing(svg(panel(0, false) + panel(128, true)), 256, 256);
}

function displays() {
  // The pane remains the original flat, opaque mint. Goods sit visually behind
  // its mullions, without noisy reflections or a second coplanar glass layer.
  const pane = (x, y, content) => `<g transform="translate(${x} ${y})">
    <rect width="128" height="128" fill="#9fcfc5"/>
    <path d="M0 113h128v15H0z" fill="${C.sand}"/>${content}
  </g>`;
  const lamp = (x, y, shade) => `<g transform="translate(${x} ${y})">
    <path d="M0 0h24l10 27H-10z" fill="${shade}" stroke="${C.brass}" stroke-width="1.5"/>
    <path d="M12 27v33M1 61h22" stroke="${C.charcoal}" stroke-width="3"/>
    <ellipse cx="12" cy="62" rx="16" ry="3" fill="${C.brass}"/>
  </g>`;
  const lightingL = `<path d="M23 0v21M87 0v30" stroke="${C.charcoal}" stroke-width="2"/>
    <path d="M8 41l8-21h17l8 21z" fill="${C.butter}"/>
    <path d="M70 52l9-23h17l10 23z" fill="${C.peach}"/>
    <circle cx="24" cy="42" r="4" fill="${C.ivory}"/>
    <circle cx="88" cy="53" r="4" fill="${C.ivory}"/>
    ${lamp(18, 53, C.ivory)}${lamp(78, 64, C.sage)}
    <rect x="4" y="116" width="120" height="4" fill="${C.brass}"/>`;
  const lightingR = `<path d="M0 55h128M0 103h128" stroke="${C.sand}" stroke-width="6"/>
    ${lamp(18, 0, C.blush)}${lamp(77, 9, C.butter)}
    <rect x="14" y="73" width="30" height="22" rx="3" fill="${C.ivory}"/>
    <rect x="19" y="78" width="20" height="9" fill="${C.brass}"/>
    <rect x="75" y="75" width="39" height="20" rx="4" fill="${C.navy}"/>
    <circle cx="94" cy="85" r="8" fill="${C.butter}"/>
    <path d="M4 123h120" stroke="${C.brass}" stroke-width="4"/>`;
  const beddingL = `<rect x="11" y="20" width="106" height="30" rx="8" fill="${C.clay}"/>
    <rect x="17" y="31" width="94" height="64" rx="8" fill="${C.ivory}"/>
    <rect x="23" y="34" width="37" height="19" rx="7" fill="${C.butter}"/>
    <rect x="66" y="34" width="37" height="19" rx="7" fill="${C.blush}"/>
    <path d="M17 58h94v39H17z" fill="${C.lilac}"/>
    <path d="M24 62l18 30M44 62l18 30M64 62l18 30M84 62l18 30" stroke="${C.ivory}" stroke-width="3"/>
    <path d="M17 97h94M26 99v13M102 99v13" stroke="${C.clay}" stroke-width="5"/>`;
  const beddingR = `<path d="M0 53h128M0 105h128" stroke="${C.sand}" stroke-width="6"/>
    <rect x="12" y="16" width="45" height="29" rx="8" fill="${C.blush}"/>
    <rect x="69" y="16" width="45" height="29" rx="8" fill="${C.ivory}"/>
    <path d="M18 29h32M76 29h31" stroke="${C.brass}" stroke-width="2"/>
    <rect x="12" y="63" width="47" height="11" rx="3" fill="${C.sky}"/>
    <rect x="12" y="76" width="47" height="11" rx="3" fill="${C.lilac}"/>
    <rect x="12" y="89" width="47" height="11" rx="3" fill="${C.blush}"/>
    <rect x="73" y="65" width="40" height="34" rx="6" fill="${C.butter}"/>
    <path d="M79 70v24M86 70v24M93 70v24M100 70v24M107 70v24" stroke="${C.ivory}" stroke-width="2"/>`;
  return drawing(svg(pane(0, 0, lightingL) + pane(128, 0, lightingR)
    + pane(0, 128, beddingL) + pane(128, 128, beddingR)), 256, 256);
}

function notices() {
  const cell = (x, y, bg, content) => `<g transform="translate(${x} ${y})"><rect width="128" height="64" fill="${bg}"/>${content}</g>`;
  return drawing(svg(
    cell(0, 0, '#305e56', text(64, 41, '영업중', 32, C.ivory, 'text-anchor="middle"'))
    + cell(128, 0, C.ivory, text(64, 26, '10:00–20:00', 19, '#305e56', 'text-anchor="middle"')
      + text(64, 49, '월요일 휴무', 16, '#305e56', 'text-anchor="middle"'))
    + cell(0, 64, '#305e56', text(64, 42, '9-12', 38, C.ivory, 'text-anchor="middle"'))
    + cell(128, 64, '#4e4c69', text(64, 42, '9-13', 38, C.ivory, 'text-anchor="middle"'))
    + cell(0, 128, '#305e56', text(64, 27, '빛을 고르세요', 17, C.ivory, 'text-anchor="middle"')
      + text(64, 50, '전등 · LED', 20, C.butter, 'text-anchor="middle"'))
    + cell(128, 128, '#4e4c69', text(64, 27, '포근한 새 이불', 17, C.ivory, 'text-anchor="middle"')
      + text(64, 50, '봄 침구 입고', 20, C.butter, 'text-anchor="middle"'))
    + cell(0, 192, C.ivory, text(64, 39, '분리배출', 26, '#305e56', 'text-anchor="middle"'))
    + cell(128, 192, C.ivory, text(64, 39, '직원 출입', 26, '#305e56', 'text-anchor="middle"'))
  ), 256, 256);
}

let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    signs(), displays(), notices(),
    roofTexture(P.steel, { size: 128, rows: 7, seed: 192 }),
    woodTexture('oak', { size: 128, marks: false, seed: 192 }),
    brickTexture(P.clay, { size: 128, rows: 5, seed: 192, mortar: P.sand }),
  ]);
  return cached;
}

export function atlas(part, x, y, w, h) {
  part.uvs = part.uvs.map((v, i) => (i % 2 ? y + v * h : x + v * w) / 256);
  return part;
}
