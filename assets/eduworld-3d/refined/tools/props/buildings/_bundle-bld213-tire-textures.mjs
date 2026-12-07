import { drawing, woodTexture } from '../../style.mjs';

// One common atlas for every variant; all glazing and large walls stay flat colour.
export const REGIONS = {
  inspectA: [0, 0, 512, 64], inspectB: [0, 64, 512, 64],
  washA: [0, 128, 512, 64], washB: [0, 192, 512, 64],
  reception: [0, 256, 128, 64], waiting: [128, 256, 128, 64],
  washPrice: [256, 256, 128, 64], staff: [384, 256, 128, 64],
  inspectPoster: [0, 320, 128, 64], washPoster: [128, 320, 128, 64],
  screen: [256, 320, 128, 64], controls: [384, 320, 128, 64],
  bay1: [0, 384, 64, 64], bay2: [64, 384, 64, 64], bay3: [128, 384, 64, 64],
  number6: [192, 384, 64, 64], number7: [256, 384, 64, 64],
  open: [320, 384, 128, 64], recycle: [448, 384, 64, 64],
  arrow: [0, 448, 64, 64], safety: [64, 448, 128, 64],
  tools: [192, 448, 128, 64], timetable: [320, 448, 192, 64],
};

export async function bundleTextures() {
  const t = (x, y, text, size = 22, fill = '#fff1cd') =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${fill}">${text}</text>`;
  const rect = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">';
  const signs = [
    ['타이어 전문정비점', '타이어 교체 · 휠 정렬', '#215d50'],
    ['타이어 전문정비점', '휠 밸런스 · 접수 안내', '#284966'],
    ['자동차 세차장', '손세차 · 실내 청소', '#176b69'],
    ['자동차 세차장', '프리미엄 세차 · 광택', '#254d72'],
  ];
  signs.forEach(([name, sub, col], i) => {
    const y = i * 64;
    svg += rect(0, y, 512, 64, col) + `<rect x="4" y="${y + 4}" width="504" height="56" rx="3" fill="none" stroke="#d3b16f" stroke-width="2"/>`;
    svg += `<path d="M23 ${y + 35}v-13h9l7-8h29l9 8h9v13z" fill="none" stroke="#fff1cd" stroke-width="3"/><circle cx="37" cy="${y + 36}" r="5" fill="#fff1cd"/><circle cx="72" cy="${y + 36}" r="5" fill="#fff1cd"/>`;
    svg += t(293, y + 33, name, 35) + t(294, y + 52, sub, 12);
  });
  const cards = [
    ['접수·안내', '어서 오세요', '#215d50'], ['정비 대기', '의자에서 쉬세요', '#284966'],
    ['세차 요금', '실내 · 외부 세차', '#176b69'], ['직원 전용', '관계자 출입', '#284966'],
  ];
  cards.forEach(([a, b, c], i) => { svg += rect(i * 128, 256, 128, 64, c) + t(i * 128 + 64, 283, a, 21) + t(i * 128 + 64, 306, b, 12); });
  svg += rect(0, 320, 128, 64, '#f1d396') + t(64, 341, '안전 점검', 17, '#244b4a') + t(64, 359, '타이어 · 제동', 12, '#244b4a') + t(64, 376, '등화 · 배출가스', 12, '#244b4a');
  svg += rect(128, 320, 128, 64, '#e2ecd0') + t(192, 341, '깨끗한 하루', 17, '#215d50') + t(192, 360, '물 절약 · 정성 세차', 11, '#215d50') + t(192, 377, '고압수 주의', 12, '#215d50');
  svg += rect(256, 320, 128, 64, '#173f4b') + t(320, 337, '진단 결과', 12, '#91d9bb');
  for (let i = 0; i < 4; i++) svg += rect(267, 345 + i * 8, 17, 3, '#98caa6') + rect(291, 345 + i * 8, 75 - i * 9, 3, '#75bfc1');
  svg += rect(384, 320, 128, 64, '#284c61') + t(448, 338, '세차 제어', 13);
  for (let i = 0; i < 3; i++) svg += `<circle cx="${410 + i * 36}" cy="360" r="7" fill="${['#9fcead', '#e2b55a', '#d17c66'][i]}"/>`;
  ['01', '02', '03', '12-6', '12-7'].forEach((n, i) => { svg += rect(i * 64, 384, 64, 64, '#254b55') + t(i * 64 + 32, 425, n, i < 3 ? 36 : 22); });
  svg += rect(320, 384, 128, 64, '#e9cc89') + t(384, 424, '영업중', 27, '#205b4d');
  svg += rect(448, 384, 64, 64, '#356b55') + t(480, 423, '분리', 19);
  svg += rect(0, 448, 64, 64, '#d9b255') + '<path d="M26 501v-24H14l18-21 18 21H38v24z" fill="#365051"/>';
  svg += rect(64, 448, 128, 64, '#2a3e45');
  for (let i = -2; i < 8; i++) svg += `<path d="M${64 + i * 22} 512l35-64h13l-35 64z" fill="#dbb65d"/>`;
  svg += rect(192, 448, 128, 64, '#305d5d');
  for (let i = 0; i < 6; i++) svg += `<path d="M${205 + i * 20} 463v31m-4-28h8m-8 24h8" stroke="#d6c49b" stroke-width="3"/>`;
  svg += rect(320, 448, 192, 64, '#efdaa4') + t(416, 471, '평일 09:00 - 18:00', 16, '#244c53') + t(416, 495, '토요일 예약 운영', 15, '#244c53') + '</svg>';
  return [await drawing(svg, 512, 512), await woodTexture('oak', { size: 128, marks: false })];
}
