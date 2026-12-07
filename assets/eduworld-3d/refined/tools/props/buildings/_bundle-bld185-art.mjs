import { PALETTE, drawing, roofTexture, woodTexture } from '../../style.mjs';

const text = (x, y, size, value, fill = '#fff0cc') =>
  `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="middle" fill="${fill}">${value}</text>`;

let shared;
export function bundleTextures() {
  shared ??= makeTextures();
  return shared;
}

async function makeTextures() {
  const cup = '<path d="M18 43h48l-5 37H24Z" fill="#fff0cc"/><path d="M65 48h10v20H63" fill="none" stroke="#fff0cc" stroke-width="5"/><path d="M29 32V19m17 13V16" stroke="#fff0cc" stroke-width="4" stroke-linecap="round"/>';
  const sign = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128"><rect width="256" height="128" fill="#356951"/><rect x="5" y="5" width="246" height="118" rx="3" fill="none" stroke="#e4c78d" stroke-width="2"/>${cup}<path d="M86 18v78" stroke="#d7bf89" stroke-width="1.5"/><g font-weight="bold">${text(168, 46, 36, '리필')}${text(168, 81, 29, '식료품점')}</g>${text(128, 112, 12, '용기를 가져오세요', '#efd9a7')}</svg>`, 256, 128);

  const atlas = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f8e9c5"/><rect x="3" y="3" width="122" height="58" rx="5" fill="#356951"/>${text(64, 39, 25, '영업중')}${text(160, 24, 12, '동네길', '#356951')}${text(160, 49, 23, '12-1', '#356951')}${text(224, 24, 12, '동네길', '#356951')}${text(224, 49, 23, '12-2', '#356951')}<rect x="4" y="69" width="120" height="54" rx="3" fill="#ddc28c"/>${text(64, 91, 15, '깨끗한 용기', '#485d42')}${text(64, 114, 19, '반납 · 리필', '#356951')}<rect x="130" y="66" width="60" height="27" rx="2" fill="#c1d2ab"/>${text(160, 86, 18, '0.000', '#354a3f')}${text(160, 116, 19, '잡곡', '#67523a')}<path d="M209 81l11-8 12 8m-2-4 3 12-12-3M238 97l-1 13-14 5m5-1-8-8 12-1M211 113l-10-8 3-14m0 5 11-4-3 12" fill="none" stroke="#356951" stroke-width="3"/>${text(224, 124, 10, '분리배출', '#356951')}<rect x="3" y="131" width="122" height="122" rx="3" fill="#356951"/>${text(64, 157, 19, '필요한 만큼')}${text(64, 184, 16, '쌀 · 귀리')}${text(64, 208, 16, '콩 · 견과')}${text(64, 237, 11, '빈 용기로 가볍게')}<rect x="131" y="131" width="122" height="122" rx="3" fill="#964f39"/>${text(192, 157, 20, '오늘의 리필')}${text(192, 184, 16, '잡곡 · 차')}${text(192, 208, 16, '견과 · 향신료')}${text(192, 237, 11, '담고 · 쓰고 · 다시')}</svg>`, 256, 256);

  // Flat mint glazing with the shelf goods illustrated behind it: no noise or cracked-glass streaks.
  const jar = (x, y, color, height = 49) => `<rect x="${x}" y="${y}" width="31" height="${height}" rx="4" fill="${color}"/><rect x="${x - 1}" y="${y - 5}" width="33" height="8" rx="2" fill="#526e62"/><rect x="${x + 5}" y="${y + 14}" width="21" height="14" rx="2" fill="#f9e6b7"/><path d="M${x + 9} ${y + 20}h13" stroke="#9a8c63" stroke-width="2"/>`;
  const shop = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#9fcfc5"/><rect x="9" y="9" width="238" height="83" fill="#9fcfc5"/><path d="M35 30h43m-43 8h27" stroke="#d1e5d3" stroke-width="3" opacity=".65"/><path d="M13 18h14v65H13m216-65h14v65h-14" fill="#e4e0bc"/>${jar(17, 113, '#ccaf72')}${jar(65, 108, '#e7d49b', 54)}${jar(160, 112, '#b19d78')}${jar(208, 108, '#cbbf88', 54)}<rect x="9" y="165" width="238" height="6" fill="#a98656"/>${jar(17, 192, '#dbbd82', 43)}${jar(65, 188, '#b9ae77', 47)}${jar(160, 189, '#e5d6a5', 46)}${jar(208, 192, '#aa9970', 43)}<rect x="9" y="237" width="238" height="8" fill="#a98656"/></svg>`, 256, 256);
  const curtains = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#9fcfc5"/><path d="M0 0h19l-4 118H0m128-118h-19l4 118h15" fill="#ebe5c9"/><path d="M8 8v100m112-100v100" stroke="#d7d1b6" stroke-width="3"/><path d="M34 25h27m-27 7h16" stroke="#c8e3d3" stroke-width="2"/></svg>`, 128, 128);
  return Promise.all([
    sign,
    atlas,
    woodTexture('oak', { size: 128, marks: false }),
    roofTexture(PALETTE.navy.map((v, i) => v * [1.0652, 1.0446, 0.8857][i]), { size: 128, rows: 5, seed: 185 }),
    shop,
    curtains,
  ]);
}
