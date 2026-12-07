import { PALETTE, paintTexture, metalTexture, fabricTexture, tileTexture, drawing } from '../../style.mjs';

const hex = name => '#' + PALETTE[name].map(v => v.toString(16).padStart(2, '0')).join('');
const c = name => PALETTE[name].map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }).concat(1);
export const M = { shell: 0, teal: 1, metal: 2, fabric: 3, floor: 4, ink: 5, mint: 6, sky: 7, peach: 8, lilac: 9, butter: 10, navy: 11, rubber: 12, cream: 13, white: 14 };
export const TILES = {
  ct: [0, 0, 320, 36], mri: [0, 36, 320, 36], pet: [0, 72, 320, 36],
  gamma: [0, 108, 320, 36], tube: [0, 144, 320, 36], tms: [0, 180, 320, 36],
  screen: [320, 0, 192, 128], keyboard: [320, 128, 192, 64], vent: [320, 192, 192, 64],
  controls: [0, 224, 128, 96], chart: [128, 224, 128, 160], screw: [256, 224, 32, 32],
  light: [288, 224, 32, 32], glass: [256, 264, 128, 104], ready: [384, 264, 128, 40],
  port1: [384, 312, 128, 48], port2: [384, 360, 128, 48], port3: [384, 408, 128, 48],
  comfort: [0, 328, 128, 96], service: [0, 432, 128, 64], serial: [256, 384, 128, 40],
  ruler: [136, 400, 240, 24], touch: [136, 432, 112, 64], safety: [256, 432, 112, 64],
};

function atlasSvg() {
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${hex('ivory')}"/>`];
  const rect = (x, y, w, h, fill, r = 0, stroke) => out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${hex(fill)}"${stroke ? ` stroke="${hex(stroke)}" stroke-width="2"` : ''}/>`);
  const text = (x, y, s, size = 18, fill = 'navy', anchor = 'middle') => out.push(`<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" font-weight="600" text-anchor="${anchor}" fill="${hex(fill)}">${s}</text>`);
  const line = (x1, y1, x2, y2, color = 'teal', width = 2) => out.push(`<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="${hex(color)}" stroke-width="${width}" stroke-linecap="round"/>`);
  const circle = (x, y, r, fill, stroke) => out.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${hex(fill)}"${stroke ? ` stroke="${hex(stroke)}" stroke-width="2"` : ''}/>`);
  const titles = [['CT 검사부', 'sky'], ['MRI 검사부', 'mint'], ['PET 검사부', 'peach'], ['감마나이프 치료실', 'lilac'], ['검체 기송관 터미널', 'mint'], ['경두개자기자극 치료실', 'sky']];
  titles.forEach(([title, fill], i) => {
    rect(1, i * 36 + 1, 318, 34, fill, 5); rect(8, i * 36 + 8, 20, 20, 'ivory', 3);
    line(12, i * 36 + 18, 24, i * 36 + 18, 'teal', 4); line(18, i * 36 + 12, 18, i * 36 + 24, 'teal', 4);
    text(173, i * 36 + 25, title, title.length > 12 ? 19 : 22);
  });
  rect(320, 0, 192, 128, 'navy', 5); text(330, 20, 'SCAN / READY', 13, 'white', 'start');
  rect(329, 29, 78, 88, 'charcoal', 4); circle(368, 73, 31, 'sky'); circle(368, 73, 25, 'cream');
  out.push(`<path d="M366 49C346 44 341 67 353 72C340 87 353 102 366 96M371 49C391 44 396 67 384 72C397 87 384 102 371 96" stroke="${hex('navy')}" fill="none" stroke-width="4"/>`);
  line(368, 46, 368, 101, 'teal', 2); line(341, 73, 395, 73, 'teal', 1);
  text(458, 48, '준비 완료', 16, 'mint'); text(458, 69, '01 : 24', 15, 'white');
  out.push(`<path d="M418 99L429 99L435 89L441 107L448 80L455 100L468 100L476 93L484 99L502 99" stroke="${hex('mint')}" fill="none" stroke-width="2"/>`);
  rect(320, 128, 192, 64, 'steel', 5);
  for (let y = 0; y < 3; y++) for (let x = 0; x < 12; x++) rect(328 + x * 14.6, 134 + y * 13, 11, 9, 'white', 2);
  rect(362, 175, 91, 9, 'ivory', 2); rect(474, 175, 23, 9, 'mint', 2);
  rect(320, 192, 192, 64, 'cream', 4);
  for (let y = 0; y < 5; y++) rect(337, 201 + y * 8, 158, 3, 'navy', 1);
  for (const x of [326, 505]) for (const y of [198, 249]) { circle(x, y, 2.5, 'steel'); line(x - 1, y, x + 1, y, 'navy', 1); }
  rect(0, 224, 128, 96, 'ivory', 7, 'teal'); text(64, 246, '위치 조절', 17);
  for (const [x, label, fill] of [[27, '↑', 'mint'], [64, '↓', 'sky'], [101, '●', 'peach']]) { circle(x, 278, 16, fill, 'teal'); text(x, 284, label, 20); }
  text(64, 309, '준비 · 확인', 13);
  rect(128, 224, 128, 160, 'white', 5, 'steel'); rect(157, 224, 70, 14, 'steel', 3); text(192, 260, '안전 확인', 19);
  for (let i = 0; i < 4; i++) { rect(141, 274 + i * 22, 13, 13, 'mint', 2); line(144, 281 + i * 22, 147, 285 + i * 22, 'teal'); line(147, 285 + i * 22, 152, 277 + i * 22, 'teal'); line(163, 280 + i * 22, 239 - i * 7, 280 + i * 22, 'steel', 3); }
  text(192, 378, '소독 완료', 14, 'teal');
  rect(256, 224, 32, 32, 'ivory'); circle(272, 240, 10, 'steel', 'warmGrey'); line(267, 240, 277, 240, 'navy', 2);
  rect(288, 224, 32, 32, 'ivory'); circle(304, 240, 9, 'mint', 'teal'); circle(302, 238, 3, 'white');
  rect(256, 264, 128, 104, 'sky', 3); out.push(`<path d="M262 340L321 269L342 269L268 359ZM301 363L378 271L378 288L315 363Z" fill="${hex('white')}" opacity=".45"/>`);
  rect(384, 264, 128, 40, 'mint', 4); text(448, 291, '준비 완료', 22);
  ['01 발송', '02 도착', '03 대기'].forEach((s, i) => { rect(384, 312 + i * 48, 128, 46, ['mint', 'peach', 'lilac'][i], 5); text(448, 343 + i * 48, s, 23); });
  rect(0, 328, 128, 96, 'butter', 6); text(64, 355, '편안하게', 20); text(64, 381, '누워요', 23);
  out.push(`<path d="M23 405Q64 421 105 405" stroke="${hex('teal')}" stroke-width="4" fill="none"/>`);
  rect(0, 432, 128, 64, 'ivory', 4, 'teal'); text(64, 456, '장비 점검', 19); text(64, 482, '확인 완료', 20, 'teal');
  rect(256, 384, 128, 40, 'cream', 3); text(320, 401, 'EDU · CARE', 12); text(320, 418, '장비 001', 14);
  rect(136, 400, 240, 24, 'white');
  for (let i = 0; i < 41; i++) line(141 + i * 5.6, 401, 141 + i * 5.6, 402 + (i % 5 === 0 ? 13 : 7), 'navy', 1);
  for (let i = 0; i < 5; i++) text(141 + i * 56, 423, `${i * 10}`, 8);
  rect(136, 432, 112, 64, 'navy', 4); text(192, 454, '치료 준비', 15, 'mint');
  out.push(`<path d="M146 478L161 478L168 466L174 488L181 464L189 478L203 478L210 472L217 478L239 478" stroke="${hex('mint')}" fill="none" stroke-width="2"/>`);
  rect(256, 432, 112, 64, 'butter', 5); text(312, 454, '금속 확인', 18); text(312, 482, '안전 먼저', 17);
  out.push('</svg>'); return out.join('');
}

let shared;
export async function surfaceSet() {
  shared ??= Promise.all([
    paintTexture(PALETTE.ivory, { seed: 1001, size: 128, chips: 0.998, under: PALETTE.cream }),
    paintTexture(PALETTE.teal, { seed: 1002, size: 128, chips: 0.997, under: PALETTE.mint }),
    metalTexture(PALETTE.steel, { seed: 1003, size: 64 }),
    fabricTexture(PALETTE.ivory, { seed: 1004, size: 128 }),
    tileTexture(PALETTE.cream, { seed: 1005, count: 3, size: 128, grout: PALETTE.sand }),
    drawing(atlasSvg(), 512, 512),
  ]);
  return {
    materials: [
      { name: 'Washable ivory shell', texture: 0 }, { name: 'Teal enamel', texture: 1, color: c('sky') },
      { name: 'Brushed fittings', texture: 2 }, { name: 'Woven clean linen', texture: 3 },
      { name: 'Warm clinical floor tile', texture: 4 }, { name: 'Shared Korean care graphics', texture: 5 },
      ...['mint', 'sky', 'peach', 'lilac', 'butter'].map(name => ({ name: `${name} enamel`, texture: 0, color: c(name) })),
      { name: 'Navy control trim', texture: 0, color: c('navy') }, { name: 'Rubber feet', color: c('charcoal') },
      { name: 'Cream wall paint', texture: 0, color: c('cream') }, { name: 'White soft trim', texture: 0, color: c('white') },
    ],
    textures: await shared,
  };
}
