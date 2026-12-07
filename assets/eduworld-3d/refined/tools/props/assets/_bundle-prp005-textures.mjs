// One identical six-texture set for all six healthcare room sections.
import { PALETTE, paintTexture, woodTexture, fabricTexture, metalTexture, drawing } from '../../style.mjs';

const hex = (key) => '#' + PALETTE[key].map((v) => v.toString(16).padStart(2, '0')).join('');
const c = Object.fromEntries(Object.keys(PALETTE).map((key) => [key, hex(key)]));
const rect = (x, y, w, h, fill, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const text = (s, x, y, size = 11, fill = c.navy, anchor = 'middle') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${s}</text>`;
const path = (d, stroke, width = 2) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const circle = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;

export const TILE = {
  GAIT: 0, DELIVERY: 1, MIND: 2, POSTPARTUM: 3, EATING: 4, ICU: 5,
  VITALS: 6, MOTHER: 7, CHART: 8, CLEAN: 9, MILK: 10, WATER: 11,
  MEAL: 12, REST: 13, GAIT_GRAPH: 14, HANDS: 15, CONTROLS: 16,
  FOOT: 17, START: 18, TEA: 19, JOURNAL: 20, BOOK: 21, SERVICE: 22,
  FLOWERS: 23, BREATH: 24, BOTTLE: 25, TOWELS: 26, CALL: 27,
};

async function atlasTexture() {
  const tiles = [];
  function tile(i, body, bg = c.ivory) {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 64;
    tiles.push(`<g transform="translate(${x},${y})">${rect(0, 0, 128, 64, bg)}${body}</g>`);
  }
  const names = [
    ['보행 분석실', '천천히 한 걸음', 'mint'], ['분만센터', '산모와 아기를 위한 돌봄', 'peach'],
    ['산모 정신건강', '입원실 · 편안한 쉼', 'lilac'], ['산후조리원', '수유 · 회복 · 휴식', 'blush'],
    ['섭식장애 치료실', '함께하는 건강한 식사', 'mint'], ['성인 중환자실', '세심하고 따뜻한 돌봄', 'sky'],
  ];
  names.forEach(([title, subtitle, color], i) => {
    tile(i, rect(3, 3, 122, 58, c[color], 7) + rect(7, 7, 114, 50, c.ivory, 5) +
      text(title, 64, 30, title.length > 7 ? 13 : 16) + text(subtitle, 64, 48, 9) +
      rect(48, 9, 32, 3, c.teal, 1));
  });
  tile(TILE.VITALS, path('M5 16H88M5 32H88M5 48H88M20 8V57M42 8V57M64 8V57M86 8V57', c.teal, .4) +
    path('M6 28H20L24 23L28 36L33 13L38 28H53L57 24L62 30H86', c.mint, 2) +
    path('M6 48Q16 36 27 47T49 47T71 47H86', c.sky, 1.6) +
    text('72', 108, 27, 19, c.mint) + text('98', 107, 49, 16, c.butter) + text('돌봄', 23, 10, 6, c.white), c.navy);
  tile(TILE.MOTHER, rect(4, 5, 120, 54, c.mint, 4) + text('산모 · 아기', 64, 18, 11) +
    path('M10 39H27L33 28L40 45L48 24L56 39H78', c.teal, 2.5) +
    path('M96 29C88 20 78 31 96 47C114 31 104 20 96 29', c.clay, 2) + text('편안하게 쉬어요', 48, 55, 7));
  tile(TILE.CHART, rect(5, 4, 118, 56, c.white, 3) + rect(5, 4, 118, 14, c.sky, 3) + text('돌봄 기록', 64, 15, 9) +
    [29, 40, 51].map((y) => rect(12, y - 5, 6, 6, c.mint, 1) + path(`M25 ${y}H108`, c.warmGrey, 1)).join(''));
  tile(TILE.CLEAN, text('위생', 64, 24, 16) + text('깨끗한 돌봄', 64, 44, 10) + rect(52, 50, 24, 3, c.teal, 1), c.mint);
  tile(TILE.MILK, text('모유', 64, 25, 16) + text('120 mL', 64, 45, 12) + path('M10 17H22M10 29H18M10 41H22M10 53H18', c.teal, 2), c.butter);
  tile(TILE.WATER, text('물', 64, 26, 18) + text('천천히 마셔요', 64, 46, 9) + path('M106 15L98 30Q98 44 113 39Q121 33 106 15Z', c.teal, 2), c.sky);
  tile(TILE.MEAL, circle(31, 34, 23, c.ivory) + circle(31, 34, 19, c.mint) +
    path('M31 15V53M31 34H50', c.ivory, 2) + circle(22, 29, 7, c.sage) + circle(40, 24, 6, c.peach) +
    circle(39, 43, 6, c.butter) + text('건강한 식사', 88, 25, 11) + text('조금씩, 천천히', 88, 43, 8), c.cream);
  tile(TILE.REST, circle(21, 23, 13, c.butter) + path('M9 51Q30 27 51 51T94 51T134 51', c.sage, 12) +
    text('오늘도 편안히', 78, 25, 10) + text('쉬어 가도 괜찮아요', 80, 41, 7), c.sky);
  tile(TILE.GAIT_GRAPH, path('M10 11H118M10 24H118M10 37H118M10 50H118M10 11V53M32 11V53M54 11V53M76 11V53M98 11V53M118 11V53', c.mint, .8) +
    path('M12 46L25 43L39 32L53 35L66 19L80 29L94 18L115 14', c.teal, 2.5) +
    [25, 53, 80, 115].map((x, i) => circle(x, [43, 35, 29, 14][i], 2.8, c.navy)).join('') + text('걸음 측정', 64, 62, 7), c.ivory);
  tile(TILE.HANDS, path('M35 44V25Q35 18 40 25V14Q43 8 47 14V26V10Q51 4 54 11V27V15Q59 9 61 16V30Q70 20 73 27L63 47Q50 58 39 49Z', c.teal, 2.6) +
    text('손을 깨끗이', 95, 27, 9) + text('함께 지켜요', 95, 43, 8), c.mint);
  tile(TILE.CONTROLS, [18, 46, 74].map((x, i) => circle(x, 32, 9, [c.mint, c.butter, c.peach][i]) + circle(x, 32, 3, c.ivory)).join('') + text('전원', 106, 36, 9), c.navy);
  tile(TILE.FOOT, `<ellipse cx="42" cy="31" rx="11" ry="22" fill="${c.teal}"/><ellipse cx="87" cy="36" rx="10" ry="20" fill="${c.teal}"/>` +
    circle(40, 10, 5, c.teal) + circle(86, 16, 4, c.teal), c.ivory);
  tile(TILE.START, text('출발', 46, 40, 20) + path('M78 32H113M101 21L113 32L101 43', c.teal, 4), c.butter);
  tile(TILE.TEA, text('따뜻한 차', 64, 24, 15) + text('마음을 쉬어요', 64, 45, 9), c.mint);
  tile(TILE.JOURNAL, text('마음 일기', 64, 26, 15) + path('M28 43H100M28 50H83', c.teal, 1.3), c.lilac);
  tile(TILE.BOOK, text('돌봄 안내', 64, 26, 15) + text('함께 읽어요', 64, 46, 10), c.peach);
  tile(TILE.SERVICE, text('점검 완료', 64, 23, 12) + text('01 · 청결하게 관리해요', 64, 43, 8) + path('M12 45L18 50L29 35', c.teal, 2.5), c.ivory);
  tile(TILE.FLOWERS, path('M27 57V25M23 44Q9 28 20 31M29 39Q47 23 39 39', c.teal, 2) +
    [0, 1, 2, 3, 4].map((i) => circle(27 + Math.cos(i * Math.PI * 2 / 5) * 10, 21 + Math.sin(i * Math.PI * 2 / 5) * 10, 7, c.blush)).join('') +
    circle(27, 21, 6, c.butter) + text('작은 쉼', 87, 28, 13) + text('나를 돌보는 시간', 87, 45, 8), c.ivory);
  tile(TILE.BREATH, circle(30, 31, 20, c.mint) + circle(30, 31, 14, c.ivory) + path('M18 32Q30 18 42 32', c.teal, 2) +
    text('천천히 숨 쉬어요', 88, 29, 9) + text('하나 · 둘 · 셋', 88, 46, 8), c.lilac);
  tile(TILE.BOTTLE, text('돌봄', 64, 24, 16) + text('100 mL', 64, 44, 11) + path('M10 12H22M10 24H18M10 36H22M10 48H18', c.teal, 2), c.ivory);
  tile(TILE.TOWELS, text('깨끗한 수건', 64, 36, 15), c.mint);
  tile(TILE.CALL, circle(24, 32, 14, c.peach) + text('도움이 필요해요', 84, 35, 10), c.ivory);
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${rect(0, 0, 512, 512, c.ivory)}${tiles.join('')}</svg>`, 512, 512);
}

export async function healthcareTextures() {
  return [
    await paintTexture(PALETTE.ivory, { size: 128, seed: 501, chips: .998, under: PALETTE.cream }),
    await woodTexture('oak', { size: 128, seed: 503, marks: false }),
    await paintTexture(PALETTE.teal, { size: 128, seed: 505, chips: .996, under: PALETTE.mint }),
    await fabricTexture(PALETTE.white, { size: 128, seed: 507 }),
    await metalTexture(PALETTE.steel, { size: 128, seed: 509 }),
    await atlasTexture(),
  ];
}
