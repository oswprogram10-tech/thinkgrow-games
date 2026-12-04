// Six small, byte-identical textures shared by all four neighborhood workshops.
import { PALETTE, drawing, woodTexture, brickTexture, roofTexture } from '../../style.mjs';

export const hex = (name) => '#' + PALETTE[name].map((v) => v.toString(16).padStart(2, '0')).join('');
const c = hex;
const text = (x, y, size, value, color = 'navy') => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" fill="${c(color)}">${value}</text>`;
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><g font-family="WenQuanYi Zen Hei">${body}</g></svg>`;
const key = (x, y, scale = 1, color = 'brass') => `<g transform="translate(${x} ${y}) scale(${scale})" stroke="${c(color)}" stroke-width="6" fill="none"><circle cy="-10" r="9"/><path d="M0 0v28m0-4h10m-10-10h8"/></g>`;
const blade = (x, y, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M-23-8h32v18H-20q-8-2-3-18" fill="${c('steel')}"/><rect x="9" y="-6" width="24" height="12" rx="3" fill="${c('clay')}"/><path d="M-22 8H8" stroke="${c('ivory')}" stroke-width="2"/></g>`;

export async function makeTextures() {
  const signs = [
    ['열쇠·도장집', '열쇠 복사 · 도장 제작', 'teal'],
    ['열쇠·도장집', '정밀 열쇠 · 맞춤 도장', 'navy'],
    ['칼갈이 작업점', '주방칼 · 가위 · 연마', 'teal'],
    ['칼갈이 작업점', '정밀 연마 · 수리 접수', 'navy'],
  ].map(([name, sub, color], i) => `<g transform="translate(0 ${i * 64})"><rect width="256" height="64" fill="${c(color)}"/>
    <rect x="3" y="3" width="250" height="58" rx="5" fill="none" stroke="${c('butter')}" stroke-width="2"/>
    ${i < 2 ? key(26, 24, .64, 'butter') : blade(27, 30, .58)}
    ${text(145, 34, 26, name, 'ivory')}${text(145, 53, 10, sub, 'butter')}</g>`).join('');
  const info = [
    ['13-8', '열쇠·도장', 'teal'], ['13-8길', '정밀 작업실', 'navy'],
    ['13-9', '칼갈이', 'teal'], ['13-9길', '연마 작업실', 'navy'],
    ['영업중', '09:00–18:00', 'ivory'], ['분리수거', '깨끗한 동네', 'sage'],
    ['열쇠 복사', '도장 제작', 'butter'], ['칼 · 가위', '정밀 연마', 'peach'],
    ['작업 안내', '수리 접수', 'ivory'], ['새 도장', '맞춤 제작', 'butter'],
    ['안전 작업', '보호 안경', 'mint'], ['물 주기', '우리 화단', 'ivory'],
    ['택배함', '물품 보관', 'sand'], ['출입문', '당기세요', 'ivory'],
    ['정밀 수리', '동네 작업실', 'peach'], ['잠시 쉬어요', '동네 쉼터', 'mint'],
  ].map(([a, b, color], i) => `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})"><rect width="64" height="64" fill="${c(color)}"/>
    <rect x="2" y="2" width="60" height="60" rx="4" stroke="${c('ivory')}" stroke-width="2" fill="none"/>
    ${text(32, 29, i < 4 ? 18 : 13, a, i < 4 ? 'ivory' : 'navy')}${text(32, 48, 9, b, i < 4 ? 'butter' : 'navy')}</g>`).join('');
  const pictures = [
    `<rect x="11" y="9" width="106" height="96" rx="4" fill="${c('sand')}"/>
      ${[29, 64, 99].map((x, i) => key(x, 35, .58, i % 2 ? 'ivory' : 'brass')).join('')}
      ${[29, 64, 99].map((x, i) => key(x, 77, .58, i % 2 ? 'brass' : 'ivory')).join('')}${text(64, 120, 12, '우리 집 열쇠')}`,
    `<path d="M17 86h94v9H17" fill="${c('clay')}"/>
      ${[30, 64, 98].map((x, i) => `<rect x="${x - 11}" y="53" width="22" height="33" rx="3" fill="${c(['clay', 'navy', 'teal'][i])}"/><circle cx="${x}" cy="43" r="11" fill="${c('brass')}"/><rect x="${x - 5}" y="45" width="10" height="14" fill="${c('brass')}"/>`).join('')}
      ${text(64, 28, 16, '맞춤 도장')}${text(64, 118, 12, '한 글자 한 글자')}`,
    `${[30, 64, 98].map((y) => blade(59, y, 1.15)).join('')}${text(64, 124, 11, '주방칼 · 가위')}`,
    `<circle cx="57" cy="59" r="36" fill="${c('navy')}"/><circle cx="57" cy="59" r="28" fill="${c('steel')}"/><circle cx="57" cy="59" r="7" fill="${c('ivory')}"/>
      <path d="M17 94h86v12H17M38 85v10m40-10v10" fill="none" stroke="${c('teal')}" stroke-width="7"/>${blade(83, 31, .75)}${text(64, 122, 12, '정밀 연마 작업실')}`,
  ].map((picture, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 128})"><rect width="128" height="128" fill="${c('ivory')}"/>
    <rect x="3" y="3" width="122" height="122" rx="5" stroke="${c('teal')}" stroke-width="3" fill="none"/>${picture}</g>`).join('');
  return [
    await woodTexture('oak', { size: 128, marks: false }),
    await brickTexture(PALETTE.clay, { rows: 8, mortar: PALETTE.cream, size: 128 }),
    await roofTexture(PALETTE.navy, { rows: 7, size: 128 }),
    await drawing(svg(signs), 256, 256),
    await drawing(svg(info), 256, 256),
    await drawing(svg(pictures), 256, 256),
  ];
}
