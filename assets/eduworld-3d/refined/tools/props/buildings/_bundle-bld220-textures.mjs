import { drawing, roofTexture, woodTexture, WOODS } from '../../style.mjs';

export const REGIONS = {
  mediterraneanA: [0, 0, 256, 112], mediterraneanB: [256, 0, 256, 112],
  vegetarianA: [0, 112, 256, 112], vegetarianB: [256, 112, 256, 112],
  menuM: [0, 320, 160, 160], menuV: [160, 320, 160, 160],
  addressA: [320, 320, 96, 48], addressB: [416, 320, 96, 48],
  open: [320, 368, 192, 48], delivery: [320, 416, 192, 48],
  recycling: [320, 464, 192, 48],
};

function atlas() {
  const signs = [
    ['#345f4d', '지중해요리점', '올리브 · 파스타', '#ecd18b', false],
    ['#744735', '지중해요리점', '수제 파스타 · 예약 환영', '#f3cd93', false],
    ['#437043', '채식 전문식당', '오늘도 싱싱하게', '#d2e5a3', true],
    ['#28563e', '채식 전문식당', '텃밭에서 식탁까지', '#bddc8b', true],
  ].map(([bg, title, sub, accent, veg], i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 112;
    const icon = veg
      ? `<path d="M34 67C9 56 15 27 44 24C53 44 50 60 34 67ZM37 64C35 43 51 32 63 36C67 52 53 66 37 64Z" fill="${accent}"/><path d="M30 64l17-30" stroke="#557247" stroke-width="2"/>`
      : `<circle cx="36" cy="45" r="23" fill="none" stroke="${accent}" stroke-width="2"/><path d="M19 53Q34 29 54 35M29 40l-8-8m20 6 7-9m-12 18 11 4" fill="none" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>`;
    return `<g transform="translate(${x} ${y})"><rect x="3" y="3" width="250" height="106" rx="7" fill="${bg}"/><rect x="8" y="8" width="240" height="96" rx="4" fill="none" stroke="${accent}" stroke-width="2"/>${icon}<text x="158" y="52" text-anchor="middle" font-size="23" font-weight="bold" fill="#fff5d9">${title}</text><path d="M78 64h151" stroke="${accent}" stroke-width="1"/><text x="130" y="88" text-anchor="middle" font-size="15" fill="${accent}">${sub}</text></g>`;
  }).join('');
  const menus = [
    ['오늘의 메뉴', '올리브 파스타', '토마토 수프', '직접 구운 빵', '#744735'],
    ['오늘의 채소', '제철 샐러드', '버섯 덮밥', '따뜻한 채소 수프', '#356344'],
  ].map(([title, a, b, c, color], i) => {
    const x = i * 160;
    return `<rect x="${x + 4}" y="324" width="152" height="152" rx="5" fill="#f8ecd2" stroke="${color}" stroke-width="4"/><text x="${x + 80}" y="350" text-anchor="middle" font-size="19" font-weight="bold" fill="${color}">${title}</text><path d="M${x + 20} 359h120" stroke="${color}" stroke-width="2"/><g text-anchor="middle" font-size="16" fill="${color}"><text x="${x + 80}" y="385">${a}</text><text x="${x + 80}" y="413">${b}</text><text x="${x + 80}" y="441">${c}</text></g><text x="${x + 80}" y="464" text-anchor="middle" font-size="12" fill="${color}">정성으로 준비합니다</text>`;
  }).join('');
  const labels = [
    [320, 320, 96, 48, '24-1', '#345f4d', '#fff0cc'],
    [416, 320, 96, 48, '24-2', '#744735', '#fff0cc'],
    [320, 368, 192, 48, '영업중  11:00–21:00', '#f8ecd2', '#355e47'],
    [320, 416, 192, 48, '식자재 반입구', '#f8ecd2', '#355e47'],
    [320, 464, 192, 48, '분리수거', '#f8ecd2', '#355e47'],
  ].map(([x, y, w, h, text, bg, ink]) => `<rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${h - 4}" rx="5" fill="${bg}"/><text x="${x + w / 2}" y="${y + 32}" text-anchor="middle" font-size="${w === 96 ? 27 : 18}" font-weight="bold" fill="${ink}">${text}</text>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#f8ecd2"/><g font-family="WenQuanYi Zen Hei">${signs}${menus}${labels}</g></svg>`, 512, 512);
}

function displays() {
  // Flat jade panes, with a quiet food display at the bottom and no reflection streaks.
  const cells = [false, true].map((veg, i) => {
    const x = i * 128;
    const goods = veg
      ? `<path d="M${x + 27} 107l5-24 6 24" fill="#e4a359"/><path d="M${x + 31} 84l-5-12m6 11 3-15m-2 15 9-12" stroke="#51723c" stroke-width="3"/><ellipse cx="${x + 76}" cy="102" rx="18" ry="7" fill="#eee0b5"/><path d="M${x + 62} 98q-5-16 7-12 0-13 9-4 10-9 9 7 10 4-2 10" fill="#5f833d"/>`
      : `<rect x="${x + 28}" y="85" width="10" height="22" rx="3" fill="#617447"/><rect x="${x + 31}" y="78" width="4" height="9" fill="#e9d49e"/><rect x="${x + 29}" y="94" width="8" height="6" fill="#e9d49e"/><ellipse cx="${x + 77}" cy="104" rx="22" ry="5" fill="#ead8ad"/><path d="M${x + 58} 102q3-23 18-15 17-6 21 15" fill="#cba064"/><path d="M${x + 70} 88l-3 9m14-9-2 10" stroke="#f2dfaa" stroke-width="2"/>`;
    return `<rect x="${x}" width="128" height="128" fill="#9fcfc5"/><path d="M${x + 4} 0v76m120-76v76" stroke="#e6dfbd" stroke-width="5"/>${goods}<rect x="${x + 12}" y="109" width="104" height="4" fill="#9b7852"/>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">${cells}</svg>`, 256, 128);
}

let cached;
export function bundleTextures() {
  return cached ??= Promise.all([
    atlas(),
    woodTexture(WOODS.oak, { size: 128, marks: false }),
    displays(),
    roofTexture([116, 139, 145], { size: 256, rows: 8 }),
  ]);
}
