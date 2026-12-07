import { PALETTE, woodTexture, roofTexture, tileTexture, drawing } from '../../style.mjs';

export const RECTS = {
  dairy: [0, 0, 256, 80], tofu: [0, 80, 256, 80],
  number0: [0, 160, 64, 24], number1: [64, 160, 64, 24],
  number2: [128, 160, 64, 24], number3: [192, 160, 64, 24],
  open: [0, 184, 128, 24], delivery: [128, 184, 128, 24],
  dairyMenu: [0, 208, 128, 48], tofuMenu: [128, 208, 128, 48],
};

// Every model embeds these same four small textures, including a single atlas
// for all Korean lettering. Window glass and broad walls remain flat colours.
export async function sharedTextures() {
  const text = (x, y, size, value, fill = '#f8f4e8') =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${size}" fill="${fill}">${value}</text>`;
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f8f4e8"/>';
  svg += '<rect x="1" y="1" width="254" height="78" rx="5" fill="#507e7b"/><rect x="5" y="5" width="246" height="70" rx="3" fill="none" stroke="#f0dea0" stroke-width="2"/>';
  svg += '<path d="M21 29h15v8l6 8v22H15V45l6-8z" fill="#f8f4e8"/><rect x="21" y="25" width="15" height="7" rx="2" fill="#b2decd"/><path d="M17 51h23v8H17z" fill="#b0d0e0"/>';
  svg += text(146, 22, 11, '매일 신선한 동네 우유') + text(146, 50, 30, '유제품 전문점') + text(146, 67, 11, '우유 · 치즈 · 요구르트');
  svg += '<rect x="1" y="81" width="254" height="78" rx="5" fill="#788e60"/><rect x="5" y="85" width="246" height="70" rx="3" fill="none" stroke="#f0dea0" stroke-width="2"/>';
  svg += '<path d="M14 126l16-9 17 9-17 9z" fill="#fffaf0"/><path d="M14 126v14l16 9v-14z" fill="#f0dea0"/><path d="M30 135v14l17-9v-14z" fill="#f8f4e8"/><path d="M22 110q-8-8 1-12M32 109q-8-8 1-12M41 110q-8-8 1-12" fill="none" stroke="#f8f4e8" stroke-width="2"/>';
  svg += text(147, 102, 11, '고소한 아침을 만드는') + text(147, 131, 31, '두부 전문점') + text(147, 147, 11, '손두부 · 순두부 · 콩물');
  ['18-1', '18-2', '20-1', '20-2'].forEach((n, i) => {
    svg += `<rect x="${i * 64 + 1}" y="161" width="62" height="22" rx="3" fill="#5c708c"/>` + text(i * 64 + 32, 178, 17, n);
  });
  svg += '<rect x="1" y="185" width="126" height="22" rx="3" fill="#507e7b"/>' + text(64, 201, 15, '영업중 · 어서오세요');
  svg += '<rect x="129" y="185" width="126" height="22" rx="3" fill="#5c708c"/>' + text(192, 201, 13, '직원 출입 · 배송');
  svg += '<rect x="1" y="209" width="126" height="46" rx="3" fill="#507e7b"/>' + text(64, 225, 14, '오늘의 유제품') + text(64, 240, 11, '신선한 우유 · 수제 치즈') + text(64, 251, 9, '우유병은 다시 가져오세요');
  svg += '<rect x="129" y="209" width="126" height="46" rx="3" fill="#788e60"/>' + text(192, 225, 14, '오늘 만든 두부') + text(192, 240, 11, '국산 콩 · 따뜻한 순두부') + text(192, 251, 9, '아침마다 정성 가득') + '</svg>';
  return [await woodTexture('oak', { size: 128, seed: 930, marks: false }),
    await roofTexture(PALETTE.navy, { size: 128, rows: 5, seed: 931 }),
    await tileTexture(PALETTE.ivory, { size: 128, count: 4, grout: PALETTE.sand, seed: 932 }),
    await drawing(svg, 256, 256)];
}
