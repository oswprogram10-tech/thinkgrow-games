import { PALETTE as P, WOODS, drawing, roofTexture, woodTexture, brickTexture } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
const css = (c) => `rgb(${c.join(',')})`;
const rect = (x, y, w, h, c, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${css(c)}"/>`;
const text = (x, y, value, size, c = P.navy, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei,Noto Sans CJK KR,sans-serif" font-size="${size}" fill="${css(c)}" ${extra}>${value}</text>`;
const svg = (body, w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`;

export const CELLS = {
  hall: [0, 0, 128, 96], care: [128, 0, 128, 96],
  library: [0, 96, 128, 64], lounge: [128, 96, 128, 64],
  hallHours: [0, 160, 64, 64], careHours: [64, 160, 64, 64],
  fan: [128, 160, 80, 64], numberA: [208, 160, 48, 32], numberB: [208, 192, 48, 32],
  staff: [0, 224, 64, 32], recycle: [64, 224, 64, 32],
  welcome: [128, 224, 64, 32], programs: [192, 224, 64, 32],
};

async function signs() {
  const entries = [
    ['마을회관', '우리 동네 사랑방 · 함께 모여요', P.teal],
    ['마을회관', '주민 모임 · 문화 교실', P.clay],
    ['종합사회복지관', '따뜻한 돌봄 · 함께하는 이웃', P.navy],
    ['종합사회복지관', '상담 · 배움 · 나눔', mix(P.teal, P.navy, 0.3)],
  ];
  let body = '';
  entries.forEach(([name, sub, c], i) => {
    const y = i * 64;
    body += rect(0, y, 512, 64, c, 3);
    body += `<rect x="4" y="${y + 4}" width="504" height="56" rx="3" fill="none" stroke="${css(P.ivory)}" stroke-width="1.5"/>`;
    body += text(302, y + 37, name, name.length > 4 ? 33 : 39, P.ivory, 'font-weight="bold"');
    body += text(302, y + 54, sub, 13, P.butter);
  });
  return drawing(svg(body, 512, 256), 512, 256);
}

async function details() {
  // These are quiet furnishings behind flat glass: no streaks, noise or reflections.
  const glass = [159, 207, 197], behind = (c) => mix(c, glass, 0.52);
  const oak = behind(WOODS.oak.base), cream = behind(P.ivory), dark = behind(P.navy);
  let b = rect(0, 0, 256, 256, P.ivory) + rect(0, 0, 256, 160, glass);
  // Village hall: meeting table, chairs, tea, noticeboard and community books.
  b += rect(12, 18, 46, 32, oak) + rect(15, 21, 40, 26, cream);
  for (let i = 0; i < 3; i++) b += rect(20 + i * 10, 27, 7, 13 + (i % 2) * 4, behind([P.peach, P.sky, P.butter][i]));
  b += rect(78, 22, 35, 28, oak) + rect(81, 25, 29, 22, dark);
  for (let i = 0; i < 5; i++) b += rect(84 + i * 5, 29, 3, 15, behind([P.butter, P.blush, P.sky][i % 3]));
  for (const x of [26, 88]) {
    b += rect(x, 57, 17, 24, behind(P.peach), 3) + rect(x + 4, 78, 3, 15, dark) + rect(x + 12, 78, 3, 15, dark);
  }
  b += rect(16, 71, 96, 7, oak, 2) + rect(25, 78, 4, 17, dark) + rect(101, 78, 4, 17, dark);
  b += rect(52, 66, 8, 5, cream) + rect(64, 64, 8, 7, behind(P.butter), 1);
  // Welfare reception: an accessible counter, monitor, forms and indoor plant.
  b += rect(145, 20, 31, 35, cream) + rect(184, 20, 53, 27, behind(P.sky));
  for (let i = 0; i < 4; i++) b += rect(151, 27 + i * 6, 19, 2, dark);
  b += rect(139, 77, 109, 18, cream) + rect(136, 71, 115, 7, oak, 2);
  b += rect(185, 52, 26, 17, dark, 1) + rect(188, 55, 20, 11, behind(P.sky));
  b += rect(195, 68, 4, 4, dark) + rect(151, 65, 20, 6, behind(P.peach));
  b += rect(227, 60, 10, 11, behind(P.clay));
  b += `<path d="M232 60V38M232 50Q215 37 220 52M232 44Q248 30 241 49" fill="none" stroke="${css(behind(P.teal))}" stroke-width="5"/>`;
  // Book nook and waiting chairs are reused on the side and rear panes.
  b += rect(11, 105, 106, 47, oak) + rect(15, 109, 98, 39, dark);
  for (let i = 0; i < 13; i++) b += rect(19 + i * 7, 115 + (i % 3) * 3, 5, 25 - (i % 3) * 3, behind([P.peach, P.butter, P.sky, P.blush][i % 4]));
  b += rect(14, 141, 100, 3, oak);
  for (let i = 0; i < 3; i++) {
    const x = 143 + i * 34;
    b += rect(x, 118, 25, 23, behind(i % 2 ? P.sky : P.peach), 3) + rect(x, 139, 25, 6, oak);
    b += rect(x + 4, 145, 3, 13, dark) + rect(x + 18, 145, 3, 13, dark);
  }
  b += rect(169, 102, 65, 8, cream);
  for (const [x, title, sub] of [[0, '마을 소식', '문화 교실'], [64, '이용 안내', '복지 상담']]) {
    b += rect(x + 1, 161, 62, 62, P.ivory, 3);
    b += text(x + 32, 176, title, 11) + text(x + 32, 191, '09:00~18:00', 8);
    b += text(x + 32, 205, sub, 10, P.teal) + text(x + 32, 218, '어서오세요', 8);
  }
  b += rect(128, 160, 80, 64, P.ivory);
  b += `<circle cx="154" cy="192" r="23" fill="${css(P.steel)}"/><circle cx="154" cy="192" r="20" fill="${css(P.charcoal)}"/>`;
  for (let i = 0; i < 5; i++) b += `<ellipse cx="154" cy="182" rx="4.5" ry="11" transform="rotate(${i * 72} 154 192)" fill="${css(P.warmGrey)}"/>`;
  for (const r of [9, 15, 21]) b += `<circle cx="154" cy="192" r="${r}" fill="none" stroke="${css(P.steel)}" stroke-width="1.1"/>`;
  for (let i = 0; i < 7; i++) b += rect(184, 172 + i * 6, 20, 2, P.warmGrey);
  for (const [y, num] of [[160, '24-3'], [192, '24-4']]) b += rect(208, y, 48, 32, P.navy, 2) + text(232, y + 22, num, 17, P.ivory);
  for (const [x, val, c] of [[0, '직원 출입', P.navy], [64, '재활용', P.teal], [128, '어서오세요', P.teal], [192, '모임 안내', P.clay]]) {
    b += rect(x, 224, 64, 32, c, 2) + text(x + 32, 246, val, val.length > 3 ? 12 : 15, P.ivory);
  }
  return drawing(svg(b, 256, 256), 256, 256);
}

let shared;
export function bundleTextures() {
  shared ??= Promise.all([
    roofTexture(P.white, { rows: 6, size: 256, seed: 1451 }),
    woodTexture('oak', { size: 128, marks: false, seed: 1452 }),
    brickTexture(P.clay, { rows: 6, mortar: P.cream, size: 256, seed: 1453 }),
    signs(), details(),
  ]);
  return shared;
}
