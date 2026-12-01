import { PALETTE as P, drawing } from '../../style.mjs';

// One opaque 512 px atlas is shared byte for byte by all six room cutaways.
export const PRINT = {
  DRIVE: 0, MAMMO: 1, SURGERY: 2, CHILD: 3, WASTE: 4, WORKSHOP: 5,
  READY: 6, EXAM: 7, STERILE: 8, CAUTION: 9, LINEN: 10, TOOLS: 11,
  CARE: 12, WASH: 13, REST: 14, SEALED: 15, ROAD: 16, ECG: 17,
  CHART: 18, RULER: 19, PLAN: 20, BIO: 21, BIN1: 22, BIN2: 23,
  BIN3: 24, FILTER: 25, GAUZE: 26, BRACE: 27, FOOT: 28, CHECK: 29,
  CLEAN: 30, SIZE: 31,
};

export async function printAtlas() {
  const C = Object.fromEntries(Object.entries(P).map(([k, v]) =>
    [k, '#' + v.map(n => n.toString(16).padStart(2, '0')).join('')]));
  const text = (s, x, y, size = 15, color = C.navy) =>
    `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${size}" fill="${color}" text-anchor="middle">${s}</text>`;
  const path = (d, color = C.teal, width = 3) =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const plus = `<circle cx="19" cy="26" r="12" fill="${C.teal}"/>${path('M19 19v14M12 26h14', C.ivory, 3)}`;
  const star = `<path d="M19 12l4 8 9 2-7 6 2 9-8-4-8 4 2-9-7-6 9-2z" fill="${C.brass}"/>`;
  const warning = `<path d="M19 11L5 36h28z" fill="${C.butter}" stroke="${C.navy}" stroke-width="2"/>${path('M19 20v7m0 5v1', C.navy, 2)}`;
  const check = `<circle cx="19" cy="26" r="13" fill="${C.mint}"/>${path('M12 26l5 5 10-12', C.teal, 3)}`;
  const labels = [
    ['운전 평가', '안전하게 천천히', plus], ['유방 촬영', '검사 안내', plus],
    ['응급 수술', '멸균 준비', plus], ['어린이 쉼터', '편안히 쉬어요', star],
    ['의료폐기물', '밀폐 · 분리 보관', warning], ['의지 · 보조기', '제작실', plus],
    ['준비 완료', 'READY', check], ['검사 안내', '천천히 따라 해요', plus],
    ['멸균', 'STERILE', plus], ['주의', '보호구 착용', warning],
    ['담요', '깨끗한 린넨', star], ['공구', '사용 후 제자리', check],
    ['돌봄', 'CARE 01', plus], ['손 씻기', '깨끗하게', plus],
    ['조용히', '편안히 쉬어요', star], ['밀폐 확인', '봉인 완료', check],
  ];
  const cells = labels.map(([title, sub, icon]) =>
    `<rect width="128" height="64" rx="6" fill="${C.ivory}"/><rect x="2" y="2" width="124" height="60" rx="6" fill="none" stroke="${C.teal}" stroke-width="2"/>${icon}` +
    text(title, 79, 27, title.length > 6 ? 12 : 15) + text(sub, 79, 46, 9));
  cells[PRINT.ROAD] = `<rect width="128" height="64" fill="${C.sky}"/><path d="M0 26L21 13l22 16 29-19 30 16 26-7v45H0z" fill="${C.mint}"/><path d="M48 24h30l31 40H16z" fill="${C.navy}"/>${path('M64 31v7m0 7v8m0 6v5', C.ivory, 2)}<rect x="5" y="5" width="48" height="12" rx="3" fill="${C.ivory}"/>${text('운전 연습', 29, 14, 8)}<circle cx="113" cy="13" r="6" fill="${C.butter}"/>`;
  let grid = '';
  for (let x = 0; x < 128; x += 12) grid += path(`M${x} 0v64`, C.teal, 0.5);
  for (let y = 0; y < 64; y += 10) grid += path(`M0 ${y}h128`, C.teal, 0.5);
  cells[PRINT.ECG] = `<rect width="128" height="64" fill="${C.navy}"/>${grid}${path('M4 28h12l5-4 5 6 6-20 6 36 7-18h26', C.mint, 2)}${path('M4 51h14l8-4 8 7 10-5h27', C.sky, 2)}${text('72', 103, 32, 24, C.ivory)}${text('98', 102, 53, 13, C.butter)}${text('돌봄', 105, 12, 8, C.mint)}`;
  cells[PRINT.CHART] = `<rect width="128" height="64" rx="2" fill="${C.ivory}"/><rect x="8" y="6" width="112" height="13" fill="${C.mint}"/>${text('돌봄 기록', 64, 16, 10)}${path('M11 28h105M11 39h105M11 50h105M38 24v34M83 24v34', C.steel, 1)}${path('M48 28l4 4 7-9M91 41l4 4 7-9', C.teal, 2)}`;
  let ticks = '';
  for (let x = 4; x < 128; x += 4) ticks += path(`M${x} 51v-${x % 20 === 4 ? 22 : 10}`, C.navy, 1);
  cells[PRINT.RULER] = `<rect width="128" height="64" fill="${C.butter}"/>${ticks}${text('0   5   10   15', 63, 22, 12)}${path('M3 52h122', C.navy, 1)}`;
  cells[PRINT.PLAN] = `<rect width="128" height="64" fill="${C.sky}"/>${path('M25 8h19v22l12 10v13H26V31zM75 8h14l3 22 13 13v11H73V32z', C.ivory, 3)}${path('M12 8v47m-4-43h8m-8 39h8M64 7v48', C.navy, 1)}${text('제작 도면', 64, 62, 7)}`;
  const bio = `<circle cx="64" cy="31" r="5" fill="${C.navy}"/>${path('M59 30C31 27 43 2 57 11M69 30C97 27 85 2 71 11M64 36C82 57 49 64 45 47M56 12c7 10 10 10 17 0M47 45c12-1 14-4 15-13M79 45c-12-1-14-4-15-13', C.navy, 3)}`;
  cells[PRINT.BIO] = `<rect width="128" height="64" fill="${C.butter}"/>${bio}${text('의료폐기물', 105, 56, 7)}`;
  for (const [index, number, title, color] of [
    [PRINT.BIN1, '01', '일반 의료', C.butter], [PRINT.BIN2, '02', '손상성', C.peach],
    [PRINT.BIN3, '03', '분리 보관', C.mint],
  ]) cells[index] = `<rect width="128" height="64" rx="4" fill="${color}"/>${text(number, 24, 43, 28)}${text(title, 86, 28, 12)}${text('밀폐 확인', 86, 46, 9)}${path('M47 12v40', C.navy, 1)}`;
  for (const [index, title, sub] of [
    [PRINT.FILTER, '필터', '점검 완료'], [PRINT.GAUZE, '거즈', '멸균 포장'],
    [PRINT.BRACE, '보조기', '맞춤 제작'], [PRINT.FOOT, '발 조절', '천천히'],
    [PRINT.CHECK, '점검 완료', '사용 전 확인'], [PRINT.CLEAN, '청결 구역', '깨끗하게'],
    [PRINT.SIZE, '치수 확인', 'cm'],
  ]) cells[index] = `<rect width="128" height="64" rx="5" fill="${C.ivory}"/>${check}${text(title, 80, 27, 13)}${text(sub, 80, 45, 10)}${path('M43 53h75', C.mint, 3)}`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${cells.map((s, i) =>
    `<g transform="translate(${(i % 4) * 128} ${Math.floor(i / 4) * 64})">${s}</g>`).join('')}</svg>`, 512, 512);
}
