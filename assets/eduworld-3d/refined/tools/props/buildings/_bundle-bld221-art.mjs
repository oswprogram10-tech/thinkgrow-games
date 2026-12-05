import { PALETTE as P, drawing, roofTexture, woodTexture } from '../../style.mjs';

const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const ink = hex(P.ivory), gold = hex(P.brass), green = '#316356', blue = '#304e63';

export const REGIONS = {
  signA: [0, 0, 512, 128], signB: [0, 128, 512, 128],
  open: [0, 0, 128, 48], numberA: [128, 0, 64, 48], numberB: [192, 0, 64, 48],
  delivery: [0, 48, 128, 48], recycle: [128, 48, 64, 48], food: [192, 48, 64, 48],
  menuA: [0, 96, 128, 160], menuB: [128, 96, 128, 160],
};

function mainSign(y, B) {
  const bg = B ? blue : green;
  return `<g transform="translate(0 ${y})">
    <rect width="512" height="128" fill="${bg}"/>
    <rect x="5" y="5" width="502" height="118" rx="8" fill="none" stroke="${gold}" stroke-width="3"/>
    <path d="M26 56H78V89Q52 103 26 89ZM78 61H85Q99 75 78 82" fill="${ink}"/>
    <path d="M35 44V30M50 44V24M65 44V30" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>
    <g transform="translate(296 0) scale(1.58 1)">
      <text x="0" y="46" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="42" fill="${ink}">해산물</text>
      <text x="0" y="93" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="42" fill="${ink}">레스토랑</text>
    </g>
    <path d="M111 101H480" stroke="${gold}" stroke-width="1.5"/>
    <text x="292" y="119" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="${hex(P.butter)}">${B ? '바다의 식탁 · 2층 식사 공간' : '오늘의 생선 · 따뜻한 한 끼'}</text>
    <path d="M33 112Q48 99 64 112Q48 124 33 112L24 105V119Z" fill="${gold}"/>
  </g>`;
}

function menu(x, B) {
  return `<g transform="translate(${x} 96)">
    <rect x="1" y="1" width="126" height="158" rx="3" fill="${B ? blue : green}"/>
    <rect x="5" y="5" width="118" height="150" rx="2" fill="none" stroke="${gold}" stroke-width="2"/>
    <text x="64" y="28" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="18" fill="${ink}">오늘의 메뉴</text>
    <path d="M23 51Q45 31 73 51Q45 70 23 51L14 44V58ZM73 51L85 42V60Z" fill="${hex(P.sky)}"/>
    <text x="64" y="84" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${ink}">${B ? '해물 전골' : '생선 구이'}</text>
    <text x="64" y="111" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="${ink}">${B ? '조개 찜' : '바지락 칼국수'}</text>
    <path d="M15 124H113" stroke="${gold}" stroke-width="1.5"/>
    <text x="64" y="145" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="${hex(P.butter)}">11:00 – 21:00</text>
  </g>`;
}

let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${mainSign(0, false)}${mainSign(128, true)}</svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="${ink}"/>
      <rect x="2" y="2" width="124" height="44" rx="5" fill="${green}"/>
      <text x="64" y="33" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="${ink}">영업중</text>
      ${['12-1', '12-2'].map((t, i) => `<rect x="${130 + i * 64}" y="2" width="60" height="44" rx="4" fill="${blue}"/><text x="${160 + i * 64}" y="32" text-anchor="middle" font-family="sans-serif" font-size="22" fill="${ink}">${t}</text>`).join('')}
      <text x="64" y="78" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="${green}">주방 출입구</text>
      <text x="160" y="69" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="${green}">분리</text>
      <text x="160" y="88" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="${green}">수거</text>
      <text x="224" y="69" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="${blue}">음식물</text>
      <text x="224" y="88" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="${blue}">전용</text>
      ${menu(0, false)}${menu(128, true)}
    </svg>`, 256, 256),
    roofTexture(P.white, { size: 256, rows: 6, seed: 221 }),
    woodTexture('oak', { size: 128, marks: false, seed: 221 }),
  ]);
}
