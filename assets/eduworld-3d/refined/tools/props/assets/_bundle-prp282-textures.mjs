import { PALETTE, WOODS, paintTexture, woodTexture, metalTexture, drawing } from '../../style.mjs';

const C = { paper: '#fff8df', ivory: '#f4efdf', green: '#80b798', teal: '#71cccf', blue: '#549fd0', ink: '#344b63', gold: '#f3c95d' };
const text = (x, y, value, size = 18, color = C.ink, anchor = 'middle') =>
  `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${color}" text-anchor="${anchor}">${value}</text>`;
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;

function mapArt(landscape) {
  const w = landscape ? 768 : 512, h = landscape ? 448 : 768;
  const paths = landscape
    ? 'M70 112H700 M68 341H695 M105 92V368 M655 92V368 M335 100V354 M80 176H680 M80 286H680'
    : 'M50 105H461 M55 654H460 M65 110V655 M456 110V654 M260 98V660 M58 252H457 M58 508H457';
  let body = `<rect width="${w}" height="${h}" rx="8" fill="${C.paper}"/><rect x="10" y="10" width="${w - 20}" height="${h - 20}" rx="8" fill="none" stroke="#e7dcbf" stroke-width="2"/>`;
  body += text(w / 2, landscape ? 39 : 42, '우리 동네 안내', landscape ? 26 : 29);
  body += `<path d="${paths}" fill="none" stroke="#e6ddc5" stroke-width="5" stroke-linecap="round"/>`;
  body += `<path d="${paths}" fill="none" stroke="#fffdf1" stroke-width="2" stroke-linecap="round"/>`;
  if (landscape) {
    body += text(105, 124, '도서관', 22) + text(587, 103, '놀이터', 22) + text(578, 343, '쉼터', 22);
    body += text(386, 310, '현위치', 20, '#b84a3e') + text(379, 412, '천천히 함께 걸어요', 19);
    body += `<path d="M693 102V64m-8 12 8-12 8 12" fill="none" stroke="${C.ink}" stroke-width="3"/>` + text(693, 57, 'N', 16);
  } else {
    body += text(88, 188, '도서관', 22) + text(394, 157, '놀이터', 22) + text(391, 602, '쉼터', 22);
    body += text(288, 522, '현위치', 19, '#b84a3e') + text(257, 722, '가까운 길을 찾아요', 21);
    body += `<path d="M454 104V67m-8 12 8-12 8 12" fill="none" stroke="${C.ink}" stroke-width="3"/>` + text(454, 60, 'N', 16);
  }
  return drawing(svg(w, h, body), landscape ? 384 : 256, landscape ? 224 : 384);
}

export const ATLAS = {
  header: [0, 0, 512, 64], service: [0, 64, 256, 80], number: [256, 64, 128, 64],
  rear: [384, 64, 128, 64], book: [0, 144, 64, 64], tree: [64, 144, 64, 64],
  play: [128, 144, 64, 64], info: [192, 144, 64, 64], sound: [256, 144, 64, 64],
  access: [320, 144, 64, 64], timber: [384, 144, 128, 64], legend: [0, 208, 512, 48],
};

function atlas() {
  let body = `<rect width="512" height="256" fill="${C.ivory}"/>`;
  body += text(256, 44, '우리 동네 안내', 39);
  body += `<rect x="0" y="64" width="256" height="80" fill="${C.blue}"/>`;
  body += text(128, 97, '안내 시설 · 02', 20, C.paper) + text(128, 124, '점검구', 18, C.paper);
  body += text(320, 104, '안내 01', 23);
  body += `<rect x="384" y="64" width="128" height="64" fill="${C.teal}"/>` + text(448, 101, '시설 01', 21);
  body += `<rect x="0" y="144" width="192" height="64" fill="${C.green}"/>`;
  body += `<g fill="none" stroke="${C.paper}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M10 159Q20 154 32 163Q44 154 54 159V192Q42 187 32 195Q20 187 10 192ZM32 163V195"/>
    <path d="M95 190V201M95 154Q70 175 82 185Q95 191 108 185Q120 175 95 154Z"/>
    <path d="M140 197 151 156H174L185 197M146 170H180M163 171V189M155 191H171"/>
  </g>`;
  body += `<rect x="192" y="144" width="192" height="64" fill="${C.gold}"/>`;
  body += text(224, 194, 'i', 52);
  body += `<g fill="none" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M268 170H278L289 159V195L278 184H268ZM299 165Q314 176 299 188"/>
    <circle cx="346" cy="160" r="5" fill="${C.ink}"/><path d="M346 170V183H360L369 198M347 175H361M340 181A12 12 0 1 0 355 198"/>
  </g>`;
  body += text(448, 184, '안내 03', 23);
  body += text(256, 240, '현위치  ·  천천히 함께 걸어요', 26);
  return drawing(svg(512, 256, body), 512, 256);
}

export default async function textures() {
  // Neutral recipes let each original's own linear material colour remain the tint.
  const white = PALETTE.white.map(v => v / v * 255);
  return [
    await paintTexture(white, { size: 128, seed: 282, chips: 1 }),
    await woodTexture({ base: white, grain: WOODS.oak.grain }, { size: 128, seed: 282, marks: false }),
    await metalTexture(white, { size: 128, seed: 282 }),
    await mapArt(false), await mapArt(true), await atlas(),
  ];
}
