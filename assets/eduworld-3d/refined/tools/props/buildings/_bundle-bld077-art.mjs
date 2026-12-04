import { PALETTE as P, drawing, woodTexture, roofTexture, brickTexture } from '../../style.mjs';

const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const text = (x, y, value, size, color = P.navy) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="bold" fill="${hex(color)}">${value}</text>`;
const diamond = (x, y, scale, color) => `<g transform="translate(${x},${y}) scale(${scale})" fill="none" stroke="${hex(color)}" stroke-width="2.5" stroke-linejoin="round"><path d="M-21-6-12-17H12L21-6 0 18Z M-21-6H21 M-12-17 0 18 12-17 M-12-17-6-6 0-17 6-6 12-17"/></g>`;

// Identical embedded images in A and B. Large walls and all glass are untextured.
export default async function sharedTextures() {
  const main = [P.teal, P.navy].map((c, i) => `<g transform="translate(${i * 256},0)"><rect width="256" height="128" fill="${hex(c)}"/><rect x="4" y="4" width="248" height="120" rx="5" fill="none" stroke="${hex(P.brass)}" stroke-width="3"/>${diamond(128, 29, .85, P.ivory)}${text(128, 79, '보석·귀금속점', 31, P.ivory)}${text(128, 105, i ? '맞춤 제작 · 보석 공방' : '반지 · 목걸이 · 소중한 선물', 12, P.butter)}</g>`).join('');
  const labels = [
    ['12-3', '보석길', P.navy], ['영업중', '10:00–19:00', P.teal],
    ['보석 상담', '맞춤 · 수선', P.ivory], ['2F 보석 공방', '예약 상담', P.ivory],
    ['분리수거', '깨끗한 우리 동네', P.ivory], ['귀금속', '수선 · 세척', P.ivory],
    ['오늘의 보석', '당신을 위한 선물', P.ivory], ['12-5', '보석길', P.navy],
  ].map(([a, b, bg], i) => {
    const ink = i === 0 || i === 1 || i === 7 ? P.ivory : P.navy;
    return `<g transform="translate(${(i % 2) * 128},${Math.floor(i / 2) * 64})"><rect width="128" height="64" rx="4" fill="${hex(bg)}"/><rect x="3" y="3" width="122" height="58" rx="3" fill="none" stroke="${hex(P.brass)}" stroke-width="2"/>${text(64, 29, a, a.length > 6 ? 17 : 22, ink)}${text(64, 50, b, 11, ink)}</g>`;
  }).join('');
  return [
    await woodTexture('oak', { size: 128, seed: 77, marks: false }),
    await roofTexture(P.navy, { size: 128, rows: 7, seed: 77 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128"><g font-family="WenQuanYi Zen Hei">${main}</g></svg>`, 512, 128),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><g font-family="WenQuanYi Zen Hei">${labels}</g></svg>`, 256, 256),
    await brickTexture(P.clay, { size: 128, rows: 5, mortar: P.sand, seed: 77 }),
  ];
}
