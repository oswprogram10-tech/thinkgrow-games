import { PALETTE, woodTexture, tileTexture, drawing } from '../../style.mjs';

export const REGIONS = {
  fish: [0, 0, 256, 80], seafood: [0, 80, 256, 80],
  number0: [0, 160, 64, 32], number1: [64, 160, 64, 32],
  number2: [128, 160, 64, 32], number3: [192, 160, 64, 32],
  open: [0, 192, 128, 24], service: [128, 192, 128, 24],
  fishMenu: [0, 216, 64, 40], seafoodMenu: [64, 216, 64, 40],
  fresh: [128, 216, 64, 40], delivery: [192, 216, 64, 40],
};

// Identical texture bytes across all four models: oak, tile and one sign atlas.
export async function sharedTextures() {
  const text = (x, y, size, value, fill = '#f8f4e8') =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" font-weight="bold" fill="${fill}">${value}</text>`;
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f8f4e8"/>';
  svg += '<rect x="1" y="1" width="254" height="78" rx="5" fill="#4f8583"/><rect x="5" y="5" width="246" height="70" rx="3" fill="none" stroke="#f0dea0" stroke-width="2"/>';
  svg += text(128, 20, 12, '바다에서 우리 동네로') + text(128, 55, 38, '생선가게') + text(128, 71, 10, '싱싱한 생선 · 오늘의 바다');
  svg += '<rect x="1" y="81" width="254" height="78" rx="5" fill="#5c708c"/><rect x="5" y="85" width="246" height="70" rx="3" fill="none" stroke="#f0dea0" stroke-width="2"/>';
  svg += text(128, 100, 12, '매일 만나는 신선함') + text(128, 132, 31, '해산물 전문점') + text(128, 151, 10, '조개 · 새우 · 제철 해산물');
  ['16-1', '16-2', '18-1', '18-2'].forEach((value, i) => {
    svg += `<rect x="${i * 64 + 1}" y="161" width="62" height="30" rx="3" fill="#5c708c"/>` + text(i * 64 + 32, 183, 19, value);
  });
  svg += '<rect x="1" y="193" width="126" height="22" rx="3" fill="#4f8583"/>' + text(64, 209, 15, '영업중 · 어서오세요');
  svg += '<rect x="129" y="193" width="126" height="22" rx="3" fill="#5c708c"/>' + text(192, 209, 13, '직원 출입 · 배송');
  for (let i = 0; i < 4; i++) svg += `<rect x="${i * 64 + 1}" y="217" width="62" height="38" rx="2" fill="${i % 2 ? '#5c708c' : '#4f8583'}"/>`;
  svg += text(32, 232, 11, '오늘의 생선') + text(32, 248, 12, '고등어 · 갈치');
  svg += text(96, 232, 11, '오늘의 해산물') + text(96, 248, 12, '조개 · 새우');
  svg += text(160, 232, 11, '산지 직송') + text(160, 248, 12, '매일 신선하게');
  svg += text(224, 232, 11, '동네 배달') + text(224, 248, 12, '정성껏 담아요') + '</svg>';
  return [await woodTexture('oak', { size: 128, seed: 910, marks: false }),
    await tileTexture(PALETTE.ivory, { size: 128, count: 4, grout: PALETTE.sand, seed: 911 }),
    await drawing(svg, 256, 256)];
}
