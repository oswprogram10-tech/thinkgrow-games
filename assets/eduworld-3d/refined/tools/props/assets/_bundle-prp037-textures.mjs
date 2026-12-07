import { PALETTE, drawing, metalTexture, paintTexture, woodTexture } from '../../style.mjs';

const css = (color) => `rgb(${color.join(',')})`;
const P = Object.fromEntries(Object.entries(PALETTE).map(([name, color]) => [name, css(color)]));

// The same four texture payloads are used by every locker in this bundle.
export const REGIONS = {
  personal: [0, 0, 256, 64],
  tidy: [256, 0, 256, 64],
  number: Array.from({ length: 6 }, (_, i) => [(i % 3) * 168, 72 + Math.floor(i / 3) * 72, 160, 64]),
  screw: [0, 224, 48, 48],
  key: [56, 224, 48, 48],
  vent: [112, 224, 160, 16],
  star: [288, 224, 56, 56],
  leaf: [352, 224, 56, 56],
  book: [416, 224, 56, 56],
  service: [0, 304, 224, 96],
  caution: [240, 304, 256, 96],
  hinge: [0, 416, 32, 64],
  scratch: [48, 416, 96, 24],
};

function atlasSvg() {
  const numberCards = REGIONS.number.map(([x, y, w, h], i) => `<g transform="translate(${x},${y})">
    <rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="8" fill="${P.ivory}" stroke="${P.sand}" stroke-width="3"/>
    <rect x="8" y="8" width="46" height="48" rx="6" fill="${[P.teal, P.blush, P.sage, P.butter, P.lilac, P.sky][i]}"/>
    <text x="31" y="42" font-size="30" font-weight="bold" text-anchor="middle" fill="${P.navy}">${String(i + 1).padStart(2, '0')}</text>
    <text x="63" y="29" font-size="19" fill="${P.navy}">이름</text>
    <path d="M64 46 H147" stroke="${P.warmGrey}" stroke-width="2"/>
  </g>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${P.ivory}"/>
    <g font-family="WenQuanYi Zen Hei, sans-serif">
      <rect x="3" y="3" width="250" height="58" rx="10" fill="${P.cream}" stroke="${P.brass}" stroke-width="4"/>
      <text x="128" y="43" font-size="35" font-weight="bold" text-anchor="middle" fill="${P.navy}">내 사물함</text>
      <rect x="259" y="3" width="250" height="58" rx="10" fill="${P.cream}" stroke="${P.teal}" stroke-width="4"/>
      <text x="384" y="41" font-size="28" text-anchor="middle" fill="${P.navy}">내 물건 제자리에</text>
      ${numberCards}
      <g transform="translate(0,224)"><rect width="48" height="48" fill="${P.steel}"/><circle cx="24" cy="24" r="20" fill="${P.steel}" stroke="${P.warmGrey}" stroke-width="3"/><path d="M13 24 H35 M24 13 V35" stroke="${P.navy}" stroke-width="4"/></g>
      <g transform="translate(56,224)"><rect width="48" height="48" fill="${P.steel}"/><circle cx="24" cy="24" r="19" fill="${P.steel}" stroke="${P.navy}" stroke-width="2"/><circle cx="24" cy="20" r="6" fill="${P.charcoal}"/><path d="M21 23 L19 34 H29 L27 23Z" fill="${P.charcoal}"/></g>
      <rect x="112" y="224" width="160" height="16" fill="${P.navy}"/><path d="M112 226 H272" stroke="${P.charcoal}" stroke-width="4"/><path d="M112 238 H272" stroke="${P.steel}" stroke-width="2"/>
      <g transform="translate(288,224)"><rect width="56" height="56" rx="8" fill="${P.ivory}"/><path d="M28 6 L34 20 50 21 38 32 42 49 28 40 14 49 18 32 6 21 22 20Z" fill="${P.butter}" stroke="${P.brass}" stroke-width="2"/></g>
      <g transform="translate(352,224)"><rect width="56" height="56" rx="8" fill="${P.ivory}"/><path d="M13 43 Q5 8 45 9 Q50 43 13 43Z" fill="${P.sage}"/><path d="M12 46 L38 18 M22 35 L21 22 M29 28 L39 29" fill="none" stroke="${P.teal}" stroke-width="3"/></g>
      <g transform="translate(416,224)"><rect width="56" height="56" rx="8" fill="${P.ivory}"/><path d="M7 13 Q17 9 28 15 Q39 9 49 13 V43 Q39 38 28 44 Q17 38 7 43Z" fill="${P.sky}" stroke="${P.navy}" stroke-width="2"/><path d="M28 15 V43 M12 21 L22 22 M34 22 L44 21 M12 28 L22 29 M34 29 L44 28" stroke="${P.ivory}" stroke-width="2"/></g>
      <g transform="translate(0,304)"><rect x="2" y="2" width="220" height="92" rx="7" fill="${P.cream}" stroke="${P.sand}" stroke-width="3"/><text x="112" y="34" text-anchor="middle" font-size="23" fill="${P.navy}">안전 고정 확인</text><text x="112" y="64" text-anchor="middle" font-size="18" fill="${P.navy}">문을 살살 닫아요</text><path d="M17 78 H207" stroke="${P.teal}" stroke-width="3"/></g>
      <g transform="translate(240,304)"><rect x="2" y="2" width="252" height="92" rx="8" fill="${P.cream}" stroke="${P.sand}" stroke-width="3"/><text x="128" y="38" text-anchor="middle" font-size="23" fill="${P.navy}">모두의 사물함</text><text x="128" y="70" text-anchor="middle" font-size="21" fill="${P.navy}">깨끗이 함께 써요</text></g>
      <rect x="0" y="416" width="32" height="64" fill="${P.steel}"/><path d="M0 428 H32 M0 468 H32" stroke="${P.warmGrey}" stroke-width="3"/>
      <rect x="48" y="416" width="96" height="24" fill="${P.sand}"/><path d="M55 422 L82 421 M104 430 L130 428" stroke="${P.cream}" stroke-width="2"/>
    </g>
  </svg>`;
}

let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    woodTexture('oak', { size: 128, seed: 3701, marks: true }),
    paintTexture(PALETTE.white, { size: 128, seed: 3702, chips: 0.998, under: PALETTE.cream }),
    metalTexture(PALETTE.steel, { size: 64, seed: 3703 }),
    drawing(atlasSvg(), 512, 512),
  ]);
  return cached;
}
