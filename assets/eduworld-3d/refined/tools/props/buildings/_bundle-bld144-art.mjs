// Shared postal/civic signage, quiet interiors seen through the original teal
// glass, and street labels. Every model reuses the same five texture recipes.
import { PALETTE as P, WOODS, drawing, roofTexture, woodTexture, brickTexture } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, k) => Math.round(v * (1 - t) + b[k] * t));
const css = (c) => `rgb(${c.join(',')})`;
const text = (x, y, value, size, color = P.navy, extra = '') =>
  `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei,Noto Sans CJK KR,sans-serif" font-size="${size}" fill="${css(color)}" text-anchor="middle" ${extra}>${value}</text>`;
const rect = (x, y, w, h, c, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${css(c)}"/>`;
const svg = (body, w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`;

export const CELLS = {
  postal: [0, 0, 128, 96], reception: [128, 0, 128, 96],
  parcels: [0, 96, 128, 64], waiting: [128, 96, 128, 64],
  postHours: [0, 160, 64, 64], civicHours: [64, 160, 64, 64],
  fan: [128, 160, 80, 64], numberA: [208, 160, 48, 32], numberB: [208, 192, 48, 32],
  mail: [0, 224, 64, 32], staff: [64, 224, 64, 32],
  recycle: [128, 224, 64, 32], welcome: [192, 224, 64, 32],
};

async function signTexture() {
  let body = '';
  const entries = [
    ['우체국 영업소', '우편 · 택배 · 마음을 전해요', P.teal],
    ['행정복지센터', '민원 안내 · 함께하는 우리 동네', P.navy],
    ['행정복지센터', '주민 사랑방 · 따뜻한 복지 상담', P.clay],
  ];
  entries.forEach(([name, sub, c], i) => {
    const y = i * 80;
    body += rect(0, y, 512, 80, c, 5);
    body += `<rect x="5" y="${y + 5}" width="502" height="70" rx="4" fill="none" stroke="${css(P.ivory)}" stroke-width="2"/>`;
    if (i === 0) {
      body += `<rect x="22" y="${y + 23}" width="55" height="35" rx="3" fill="none" stroke="${css(P.ivory)}" stroke-width="4"/><path d="M23 ${y + 25}L49.5 ${y + 43}L76 ${y + 25}" fill="none" stroke="${css(P.ivory)}" stroke-width="3"/>`;
    } else {
      body += rect(42, y + 17, 14, 42, P.ivory, 1) + rect(28, y + 31, 42, 14, P.ivory, 1);
    }
    body += text(298, y + 46, name, 40, P.ivory, 'font-weight="bold"');
    body += text(298, y + 66, sub, 14, P.butter);
  });
  return drawing(svg(body, 512, 240), 512, 240);
}

async function detailTexture() {
  // The glass backdrop matches the source's flat teal vertex colour, converted
  // to sRGB for the texture. Furnishings have restrained silhouettes behind it.
  const glass = [159, 207, 197], behind = (c) => mix(c, glass, 0.47);
  const oak = behind(WOODS.oak.base), dark = behind(P.navy), cream = behind(P.cream);
  let b = rect(0, 0, 256, 256, P.ivory);
  b += rect(0, 0, 256, 160, glass);
  // Postal sorting shelves, parcels, counter, computer and weighing scale.
  b += rect(13, 17, 101, 47, oak) + rect(17, 21, 93, 39, dark);
  for (let i = 0; i < 5; i++) {
    const x = 20 + i * 18;
    b += rect(x, 27 + (i % 2) * 10, 14, 27 - (i % 2) * 10, behind([P.peach, P.sand, P.butter][i % 3]));
    b += rect(x + 6, 27 + (i % 2) * 10, 2, 27 - (i % 2) * 10, cream);
  }
  b += rect(14, 41, 99, 3, oak) + rect(9, 78, 111, 17, cream) + rect(7, 74, 115, 6, oak);
  b += rect(72, 55, 24, 16, dark, 2) + rect(75, 58, 18, 10, behind(P.sky));
  b += rect(81, 71, 5, 4, dark) + rect(31, 68, 19, 5, cream);
  // Civic reception: low desk, forms, a monitor and a modest indoor plant.
  b += rect(145, 22, 28, 37, cream) + rect(180, 22, 54, 30, behind(P.sage));
  for (let i = 0; i < 4; i++) b += rect(150, 29 + i * 6, 18, 2, dark);
  b += rect(139, 77, 108, 18, cream) + rect(136, 72, 114, 6, oak);
  b += rect(183, 53, 25, 17, dark, 2) + rect(186, 56, 19, 11, behind(P.sky)) + rect(193, 70, 5, 3, dark);
  b += rect(155, 66, 17, 6, behind(P.peach)) + rect(224, 61, 10, 11, behind(P.clay));
  b += `<path d="M229 62V38M228 50Q212 36 217 53M230 44Q245 31 239 49" fill="none" stroke="${css(behind(P.teal))}" stroke-width="5"/>`;
  // Secondary panes use the same flat glass, without reflections or noise.
  b += rect(11, 107, 106, 44, oak) + rect(15, 111, 98, 36, dark);
  for (let i = 0; i < 4; i++) {
    const x = 20 + i * 23;
    b += rect(x, 118 + (i % 2) * 9, 18, 24 - (i % 2) * 9, behind([P.sand, P.peach, P.butter, P.cream][i]));
    b += rect(x + 7, 118 + (i % 2) * 9, 3, 24 - (i % 2) * 9, cream);
  }
  b += rect(139, 138, 105, 8, oak);
  for (let i = 0; i < 3; i++) {
    const x = 147 + i * 31;
    b += rect(x, 119, 23, 19, behind(i % 2 ? P.sky : P.peach), 3);
    b += rect(x + 3, 146, 3, 11, dark) + rect(x + 17, 146, 3, 11, dark);
  }
  b += rect(177, 103, 53, 9, cream);
  // Hours plaques, address plates, AC fan, and small Korean street labels.
  for (const [x, title, line] of [[0, '우편 업무', '09:00~18:00'], [64, '민원 안내', '09:00~18:00']]) {
    b += rect(x + 1, 161, 62, 62, P.ivory, 3);
    b += text(x + 32, 177, title, 11) + text(x + 32, 192, line, 8);
    b += text(x + 32, 205, '평일 운영', 9, P.teal) + text(x + 32, 217, '어서오세요', 8);
  }
  b += rect(128, 160, 80, 64, P.ivory);
  b += `<circle cx="154" cy="192" r="23" fill="${css(P.steel)}"/><circle cx="154" cy="192" r="20" fill="${css(P.charcoal)}"/>`;
  for (let i = 0; i < 5; i++) b += `<ellipse cx="154" cy="182" rx="4.5" ry="11" transform="rotate(${i * 72} 154 192)" fill="${css(P.warmGrey)}"/>`;
  for (const r of [9, 15, 21]) b += `<circle cx="154" cy="192" r="${r}" fill="none" stroke="${css(P.steel)}" stroke-width="1.2"/>`;
  for (let i = 0; i < 7; i++) b += rect(184, 172 + i * 6, 20, 2, P.warmGrey);
  for (const [y, num] of [[160, '24-2'], [192, '24-3']]) b += rect(208, y, 48, 32, P.navy, 2) + text(232, y + 22, num, 17, P.ivory);
  for (const [x, val, c] of [[0, '우편', P.clay], [64, '직원 출입', P.navy], [128, '재활용', P.teal], [192, '업무중', P.navy]]) {
    b += rect(x, 224, 64, 32, c, 2) + text(x + 32, 246, val, val.length > 3 ? 12 : 16, P.ivory);
  }
  return drawing(svg(b, 256, 256), 256, 256);
}

let shared;
export async function bundleTextures() {
  shared ??= Promise.all([
    roofTexture(P.white, { rows: 7, seed: 1441, size: 256 }),
    woodTexture('oak', { marks: false, seed: 1442, size: 128 }),
    brickTexture(P.clay, { rows: 7, mortar: P.cream, seed: 1443, size: 256 }),
    signTexture(), detailTexture(),
  ]);
  return shared;
}
