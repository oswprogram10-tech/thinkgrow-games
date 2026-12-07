// One identical six-texture set for all six healthcare cutaways.
import { PALETTE as P, paintTexture, woodTexture, fabricTexture, metalTexture, drawing } from '../../style.mjs';

export const M = Object.freeze({
  cream: 0, ivory: 1, teal: 2, mint: 3, navy: 4, peach: 5, butter: 6,
  sage: 7, wood: 8, linen: 9, mintLinen: 10, skyLinen: 11, peachLinen: 12,
  rubber: 13, steel: 14, floor: 15, atlas: 16, lilacLinen: 17,
});
export const CELL = Object.freeze({ recovery: 0, calm: 1, birth: 2, group: 3, beam: 4, hearing: 5,
  monitor: 6, audiogram: 7, chart: 8, breathe: 9, glass: 10, vent: 11, acoustic: 12,
  keyboard: 13, care: 14, numbers: 15 });

const css = c => `rgb(${c.join(',')})`;
const col = Object.fromEntries(Object.entries(P).map(([key, value]) => [key, css(value)]));
// The loader treats factors as linear light, whereas the palette and texture pixels are sRGB.
const factor = (color, base = P.ivory) => color.map((v, k) => Math.min(1, (v / base[k]) ** 2.2)).concat(1);
const t = (text, x, y, size = 15, fill = col.navy, extra = '') =>
  `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei, sans-serif" font-size="${size}" fill="${fill}" ${extra}>${text}</text>`;
const rect = (x, y, w, h, fill, radius = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}"/>`;
const line = (x1, y1, x2, y2, stroke, width = 2) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${stroke}" stroke-width="${width}" fill="none"/>`;

async function atlas() {
  const cells = [];
  const signs = [
    ['회복과 일상', '함께 한 걸음', 'mint'], ['마음 쉼터', '편안히 쉬어요', 'sky'],
    ['아기와 함께', '산모 · 신생아', 'peach'], ['함께 회복해요', '이야기 나눔', 'sage'],
    ['중입자 치료', '치료 준비', 'mint'], ['청력 검사', '조용히 해요', 'sky'],
  ];
  for (const [title, subtitle, accent] of signs) {
    cells.push(rect(0, 0, 128, 128, col.ivory) + rect(5, 5, 118, 118, col[accent], 10) +
      rect(10, 10, 108, 108, col.ivory, 7) + rect(50, 20, 28, 7, col.teal, 3) +
      t(title, 64, 62, title.length > 6 ? 17 : 20, col.navy, 'text-anchor="middle"') +
      t(subtitle, 64, 90, 13, col.navy, 'text-anchor="middle"') +
      '<circle cx="18" cy="17" r="2" fill="' + col.steel + '"/><circle cx="110" cy="111" r="2" fill="' + col.steel + '"/>');
  }
  let monitor = rect(0, 0, 128, 128, col.navy, 7);
  for (let i = 0; i < 8; i++) monitor += line(0, i * 16, 128, i * 16, col.teal, .7) + line(i * 16, 0, i * 16, 128, col.teal, .7);
  cells.push(monitor + t('안정', 10, 21, 14, col.ivory) + t('72', 87, 25, 23, col.mint) +
    '<path d="M4 66 H25 L31 61 L37 71 L44 42 L50 91 L56 64 H75 L82 57 L88 70 H124" fill="none" stroke="' + col.mint + '" stroke-width="3"/>' +
    t('준비 완료', 10, 110, 13, col.ivory));
  let audiogram = rect(0, 0, 128, 128, col.ivory);
  for (let i = 0; i < 6; i++) audiogram += line(18, 28 + i * 15, 118, 28 + i * 15, col.sky, 1) + line(18 + i * 20, 28, 18 + i * 20, 110, col.sky, 1);
  cells.push(audiogram + t('청력 검사', 10, 17, 13) +
    '<path d="M18 49 L38 45 L58 52 L78 48 L98 57 L118 51" fill="none" stroke="' + col.clay + '" stroke-width="2.5"/>' +
    '<path d="M18 65 L38 58 L58 64 L78 60 L98 68 L118 64" fill="none" stroke="' + col.navy + '" stroke-width="2.5"/>' +
    [18, 38, 58, 78, 98, 118].map((x, i) => `<circle cx="${x}" cy="${[49, 45, 52, 48, 57, 51][i]}" r="3" fill="${col.ivory}" stroke="${col.clay}"/>`).join(''));
  let chart = rect(0, 0, 128, 128, col.ivory) + rect(5, 5, 118, 24, col.mint, 3) + t('돌봄 기록', 64, 23, 16, col.navy, 'text-anchor="middle"');
  for (let i = 0; i < 5; i++) chart += rect(12, 40 + i * 16, 7, 7, col.sky, 1) + line(27, 44 + i * 16, 112, 44 + i * 16, col.warmGrey, 1);
  cells.push(chart + t('오늘도 건강하게', 64, 125, 10, col.teal, 'text-anchor="middle"'));
  cells.push(rect(0, 0, 128, 128, col.ivory) + t('천천히 숨 쉬어요', 64, 23, 14, col.navy, 'text-anchor="middle"') +
    '<path d="M24 90 Q64 12 104 90" stroke="' + col.mint + '" stroke-width="9" fill="none"/>' +
    '<path d="M35 91 Q64 36 93 91" stroke="' + col.teal + '" stroke-width="6" fill="none"/>' +
    t('하나 · 둘 · 셋', 64, 116, 14, col.navy, 'text-anchor="middle"'));
  cells.push(rect(0, 0, 128, 128, col.sky) +
    '<path d="M-12 93 L93 -12 H117 L12 117 Z M48 140 L140 48 V62 L62 140 Z" fill="' + col.ivory + '"/>' +
    rect(5, 5, 118, 3, col.teal) + rect(5, 5, 3, 118, col.teal));
  let vent = rect(0, 0, 128, 128, col.steel, 7) + rect(7, 7, 114, 114, col.ivory, 5);
  for (let i = 0; i < 7; i++) vent += rect(18, 20 + i * 14, 92, 5, col.navy, 2);
  for (const x of [12, 116]) for (const y of [12, 116]) vent += `<circle cx="${x}" cy="${y}" r="3" fill="${col.warmGrey}"/>` + line(x - 2, y, x + 2, y, col.charcoal, 1);
  cells.push(vent);
  let acoustic = rect(0, 0, 128, 128, col.teal);
  for (let y = 10; y < 128; y += 12) for (let x = 9; x < 128; x += 12) acoustic += `<circle cx="${x}" cy="${y}" r="1.5" fill="${col.navy}"/>`;
  cells.push(acoustic);
  let keyboard = rect(0, 0, 128, 128, col.ivory, 5);
  for (let y = 12; y < 99; y += 21) for (let x = 7; x < 120; x += 17) keyboard += rect(x, y, 12, 15, col.steel, 2);
  cells.push(keyboard + rect(35, 106, 60, 13, col.teal, 2));
  cells.push(rect(0, 0, 128, 128, col.peach) + t('아기 돌봄', 64, 23, 16, col.navy, 'text-anchor="middle"') +
    '<path d="M24 84 Q24 50 64 50 Q104 50 104 84 Q104 112 64 112 Q24 112 24 84 Z" fill="' + col.ivory + '"/>' +
    '<circle cx="64" cy="59" r="16" fill="' + col.butter + '"/>' +
    '<path d="M48 79 L81 102 M80 79 L47 102" stroke="' + col.mint + '" stroke-width="5"/>' +
    '<path d="M58 63 Q64 68 70 63" stroke="' + col.navy + '" stroke-width="2" fill="none"/>');
  let numbers = rect(0, 0, 128, 128, col.ivory);
  for (let i = 0; i < 5; i++) numbers += t('0' + (i + 1), 64, i * 25 + 21, 22, col.navy, 'text-anchor="middle"');
  cells.push(numbers);
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${cells.map((cell, i) => `<g transform="translate(${(i % 4) * 128},${Math.floor(i / 4) * 128})">${cell}</g>`).join('')}</svg>`, 512, 512);
}

export async function surfaces() {
  const materials = [
    { name: 'Warm butter wall paint', texture: 0, color: factor(P.butter) },
    { name: 'Ivory enamel', texture: 0 },
    { name: 'Clear teal powder coat', texture: 1, color: factor(P.sky) },
    { name: 'Mint trim', texture: 0, color: factor(P.mint) },
    { name: 'Navy controls', texture: 0, color: factor(P.navy) },
    { name: 'Peach trim', texture: 0, color: factor(P.peach) },
    { name: 'Butter trim', texture: 0, color: factor(P.butter) },
    { name: 'Sage trim', texture: 0, color: factor(P.sage) },
    { name: 'Birch joinery', texture: 2 },
    { name: 'Clean woven linen', texture: 3 },
    { name: 'Mint woven upholstery', texture: 3, color: factor(P.mint) },
    { name: 'Sky woven upholstery', texture: 3, color: factor(P.sky) },
    { name: 'Peach woven upholstery', texture: 3, color: factor(P.peach) },
    { name: 'Charcoal rubber', color: P.charcoal.map(v => v / 255).concat(1) },
    { name: 'Brushed steel hardware', texture: 4 },
    { name: 'Sand safety vinyl', texture: 0, color: factor(P.sand) },
    { name: 'Korean healthcare print atlas', texture: 5 },
    { name: 'Lilac woven upholstery', texture: 3, color: factor(P.lilac) },
  ];
  const textures = [
    await paintTexture(P.ivory, { size: 128, seed: 1101, chips: .9995, under: P.cream }),
    await paintTexture(P.teal, { size: 128, seed: 1102, chips: .998, under: P.mint }),
    await woodTexture('birch', { size: 128, seed: 1103, marks: false }),
    await fabricTexture(P.ivory, { size: 128, seed: 1104 }),
    await metalTexture(P.steel, { size: 128, seed: 1105 }),
    await atlas(),
  ];
  return { materials, textures };
}
