import { PALETTE, drawing, woodTexture, roofTexture, tileTexture } from '../../style.mjs';

const text = (x, y, size, value, fill = '#f8ecd0') =>
  `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="middle" fill="${fill}">${value}</text>`;

let shared;
export function bundleTextures() {
  shared ??= makeTextures();
  return shared;
}

async function makeTextures() {
  // Both signs share one large atlas; the original triangle-and-sun emblem remains.
  const signRow = (y, name, subtitle, size) => `<g transform="translate(0 ${y})">
    <rect width="512" height="224" fill="#537f6d"/>
    <rect x="6" y="6" width="500" height="212" rx="5" fill="none" stroke="#d7b778" stroke-width="3"/>
    <path d="M24 147L62 62L102 147Z" fill="#f2ead6"/>
    <circle cx="91" cy="76" r="16" fill="#ceb070"/>
    <path d="M122 37V186" stroke="#d7b778" stroke-width="2"/>
    <g font-weight="bold">${text(313, 114, size, name)}</g>
    <path d="M147 139H481" stroke="#d7b778" stroke-width="2"/>
    ${text(313, 176, 25, subtitle, '#f0dea0')}</g>`;
  const signs = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="448">
    ${signRow(0, '수납용품점', '정리함 · 바구니 · 생활수납', 65)}
    ${signRow(224, '벽지·바닥재점', '벽지 · 마루 · 타일 · 맞춤상담', 54)}</svg>`, 512, 448);

  const labels = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f2ead6"/>
    <rect x="3" y="3" width="122" height="58" rx="5" fill="#386e65"/>
    ${text(64, 42, 28, '영업중')}
    ${text(160, 23, 12, '동네길', '#386e65')}${text(160, 49, 23, '12-3', '#386e65')}
    ${text(224, 23, 12, '동네길', '#386e65')}${text(224, 49, 23, '12-4', '#386e65')}
    <rect x="3" y="67" width="122" height="58" rx="3" fill="#dfc68f"/>
    ${text(64, 91, 18, '차곡차곡', '#3e5b55')}${text(64, 115, 16, '생활 수납', '#3e5b55')}
    <rect x="131" y="67" width="122" height="58" rx="3" fill="#dfc68f"/>
    ${text(192, 91, 18, '샘플 전시', '#3e5b55')}${text(192, 115, 16, '벽지 · 마루', '#3e5b55')}
    <rect x="3" y="131" width="122" height="90" rx="3" fill="#386e65"/>
    ${text(64, 159, 21, '오늘의 정리')}${text(64, 185, 17, '바구니 · 상자')}
    ${text(64, 210, 17, '작은 집의 여유')}
    <rect x="131" y="131" width="122" height="90" rx="3" fill="#87523d"/>
    ${text(192, 159, 21, '우리 집 꾸미기')}${text(192, 185, 17, '벽지 · 타일')}
    ${text(192, 210, 17, '마루 샘플 상담')}
    <rect x="2" y="226" width="60" height="28" rx="3" fill="#e8deba"/>
    <rect x="66" y="226" width="60" height="28" rx="3" fill="#e8deba"/>
    <rect x="130" y="226" width="60" height="28" rx="3" fill="#e8deba"/>
    <rect x="194" y="226" width="60" height="28" rx="3" fill="#386e65"/>
    ${text(32, 247, 21, '종이', '#386e65')}${text(96, 247, 21, '플라', '#386e65')}
    ${text(160, 247, 21, '전기', '#386e65')}${text(224, 246, 16, '직원용')}
    </svg>`, 256, 256);

  // Original opaque mint glass: flat colour, no streaks, noise, or reflection lines.
  // The goods are illustrated on the same single pane, as in the game's opaque windows.
  const mint = '#9fcfc5';
  const bin = (x, y, w, h, color) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${color}"/>
    <rect x="${x - 1}" y="${y - 3}" width="${w + 2}" height="5" rx="2" fill="#f2ead6"/>
    <rect x="${x + w * .28}" y="${y + h * .35}" width="${w * .44}" height="5" rx="2" fill="#f2ead6"/>`;
  const roll = (x, color, h) => `<rect x="${x}" y="${107 - h}" width="17" height="${h}" rx="4" fill="${color}"/>
    <ellipse cx="${x + 8.5}" cy="${107 - h}" rx="8.5" ry="4" fill="#f2ead6"/>
    <ellipse cx="${x + 8.5}" cy="${107 - h}" rx="3" ry="1.5" fill="#bca380"/>`;
  const glass = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${mint}"/>
    <g>${bin(8, 41, 28, 22, '#f2c4aa')}${bin(46, 34, 30, 29, '#baccaa')}${bin(89, 39, 29, 24, '#ccc0e2')}
    <path d="M4 66H124M4 115H124" stroke="#c6a575" stroke-width="5"/>
    ${bin(10, 87, 30, 24, '#b0d0e0')}${bin(49, 82, 27, 29, '#f0dea0')}${bin(89, 87, 29, 24, '#f2c4aa')}</g>
    <g transform="translate(128 0)">
    <rect x="9" y="29" width="24" height="29" fill="#f2c4aa"/>
    <rect x="44" y="29" width="29" height="29" fill="#baccc0"/>
    <path d="M48 33H68M48 39H68M48 45H68M48 51H68" stroke="#e9e2ca" stroke-width="2"/>
    <rect x="84" y="29" width="31" height="29" fill="#ccb995"/>
    <path d="M94 29V58M105 29V58" stroke="#ac8f6c" stroke-width="2"/>
    <path d="M5 63H123M5 113H123" stroke="#c6a575" stroke-width="5"/>
    ${roll(9, '#f2c4aa', 30)}${roll(40, '#baccaa', 35)}${roll(76, '#ccc0e2', 31)}${roll(104, '#f0dea0', 37)}</g>
    <g transform="translate(0 128)">
    <path d="M0 0H22L17 117H0M128 0H106L111 117H128" fill="#f2ead6"/>
    <path d="M7 5L8 106M15 5L13 107M113 5L116 106M121 5L122 107" stroke="#ded0ad" stroke-width="2"/>
    <path d="M4 118H124" stroke="#c6a575" stroke-width="4"/></g>
    <g transform="translate(128 128)">
    <path d="M0 0H20L16 117H0M128 0H108L112 117H128" fill="#baccaa"/>
    <path d="M7 5L8 106M14 5L13 107M115 5L116 106M122 5L122 107" stroke="#9db48c" stroke-width="2"/>
    <path d="M4 118H124" stroke="#c6a575" stroke-width="4"/></g></svg>`, 256, 256);

  return Promise.all([
    signs, labels,
    woodTexture('oak', { size: 128, marks: false }),
    roofTexture([98, 117, 124], { size: 128, rows: 5, seed: 196 }),
    glass,
    tileTexture(PALETTE.cream, { size: 128, count: 4, grout: PALETTE.sand }),
  ]);
}
