import { PALETTE, drawing, woodTexture, roofTexture } from '../../style.mjs';

// One deterministic set of four images is reused by all three shops. The large
// image is a signboard atlas; the other images are at most 256 px.
const rgb = (c) => `rgb(${c.map(Math.round).join(',')})`;
const ink = rgb(PALETTE.charcoal), paper = rgb(PALETTE.cream);
const font = 'font-family="WenQuanYi Zen Hei" text-anchor="middle"';
const svg = (body, w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`;

export const REGIONS = {
  bookA: [0, 0, 256, 96], bookB: [256, 0, 256, 96],
  stationery: [0, 96, 256, 96], open: [256, 96, 128, 48],
  addressA: [384, 96, 128, 48], addressB: [384, 144, 128, 48],
  bookReturn: [256, 144, 128, 48], hours: [0, 192, 128, 64],
  bookCart: [128, 192, 128, 64], stationeryCart: [256, 192, 128, 64],
  delivery: [384, 192, 128, 64],
};

function shopPanel(x, y, title, sub, background, icon) {
  const book = `<path d="M${x + 19} ${y + 31}q12 -5 24 2v33q-12 -7 -24 -2zm24 2q12 -7 24 -2v33q-12 -2 -24 2z" fill="${paper}"/><path d="M${x + 43} ${y + 33}v33" stroke="${background}" stroke-width="2"/>`;
  const pencils = [0, 1, 2].map((i) => `<path d="M${x + 20 + i * 15} ${y + 61}v-30l5 -9 5 9v30z" fill="${rgb([PALETTE.butter, PALETTE.peach, PALETTE.mint][i])}"/><path d="M${x + 20 + i * 15} ${y + 33}h10" stroke="${paper}" stroke-width="3"/>`).join('');
  return `<rect x="${x}" y="${y}" width="256" height="96" fill="${background}"/><rect x="${x + 5}" y="${y + 5}" width="246" height="86" rx="3" stroke="${paper}" stroke-width="2" fill="none"/>` +
    (icon === 'pencil' ? pencils : book) +
    `<text x="${x + 160}" y="${y + 49}" ${font} font-size="${title.length > 3 ? 31 : 39}" fill="${paper}">${title}</text><text x="${x + 160}" y="${y + 73}" ${font} font-size="11" fill="${paper}">${sub}</text>`;
}

function smallPanel(key, lines, background = paper, color = ink) {
  const [x, y, w, h] = REGIONS[key];
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${background}"/><rect x="${x + 3}" y="${y + 3}" width="${w - 6}" height="${h - 6}" fill="none" stroke="${color}" stroke-width="1.5"/>` +
    lines.map((line, i) => `<text x="${x + w / 2}" y="${y + (i + 1) * h / (lines.length + 1) + 5}" ${font} font-size="${lines.length === 1 ? 24 : 15}" fill="${color}">${line}</text>`).join('');
}

export async function bundleTextures() {
  const signs = shopPanel(0, 0, '헌책방', '책이 쉬어가는 곳', '#315e4e', 'book') +
    shopPanel(256, 0, '헌책방', '오래된 책 · 새로운 이야기', '#354c70', 'book') +
    shopPanel(0, 96, '동네 문구점', '문구 · 미술 · 학용품', '#406e70', 'pencil') +
    smallPanel('open', ['영업중'], '#e4c98e', '#314f45') +
    smallPanel('addressA', ['12-3'], '#355e58', paper) +
    smallPanel('addressB', ['12-5'], '#354c70', paper) +
    smallPanel('bookReturn', ['책 반납함'], '#e8d5aa') +
    smallPanel('hours', ['오늘도 열려요', '10:00 — 19:00']) +
    smallPanel('bookCart', ['골목의 헌책', '한 권의 발견'], '#e6d39d') +
    smallPanel('stationeryCart', ['새 학기 준비', '연필 · 공책'], '#b2decd') +
    smallPanel('delivery', ['배달 · 입고', '문을 닫아 주세요']);

  // Original opaque jade glass, with goods drawn behind its lower third. The
  // clear upper panes are separate, flat untextured glass in that exact colour.
  const glass = '#9fcfc5';
  const colours = [PALETTE.peach, PALETTE.butter, PALETTE.mint, PALETTE.sky, PALETTE.lilac, PALETTE.clay];
  let displays = `<rect width="256" height="128" fill="${glass}"/>`;
  for (let half = 0; half < 2; half++) {
    const x0 = half * 128;
    displays += `<rect x="${x0 + 3}" y="98" width="122" height="6" fill="${rgb(PALETTE.sand)}"/>`;
    for (let i = 0; i < 10; i++) {
      const x = x0 + 8 + i * 11, h = 23 + (i * 7) % 18, y = 98 - h;
      displays += `<rect x="${x}" y="${y}" width="8" height="${h}" rx="1" fill="${rgb(colours[(i + half) % colours.length])}"/><path d="M${x + 2} ${y + 5}h4m-4 4h4" stroke="${paper}" stroke-width="1"/>`;
    }
    displays += `<path d="M${x0 + 8} 17h30l7 20h-30z" fill="${paper}" opacity=".24"/>`;
    if (half === 1) {
      displays += `<rect x="${x0 + 12}" y="34" width="34" height="22" fill="${rgb(PALETTE.butter)}"/><path d="M${x0 + 16} 40h26m-26 5h26m-26 5h19" stroke="${rgb(PALETTE.teal)}" stroke-width="2"/>`;
      displays += `<rect x="${x0 + 75}" y="37" width="24" height="19" fill="${rgb(PALETTE.peach)}"/><path d="M${x0 + 80} 37v-19m6 19v-23m6 23v-16" stroke="${rgb(PALETTE.navy)}" stroke-width="4"/>`;
    }
  }
  const slate = PALETTE.charcoal.map((v, i) => v * 0.64 + PALETTE.teal[i] * 0.36);
  return [await drawing(svg(signs, 512, 256), 512, 256),
    await woodTexture('oak', { size: 128, marks: false, seed: 199 }),
    await roofTexture(slate, { size: 128, rows: 7, seed: 199 }),
    await drawing(svg(displays, 256, 128), 256, 128)];
}
