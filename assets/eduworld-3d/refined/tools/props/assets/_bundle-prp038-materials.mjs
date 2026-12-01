import { PALETTE, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

const hex = c => `#${c.map(n => n.toString(16).padStart(2, '0')).join('')}`;
const C = Object.fromEntries(Object.entries(PALETTE).map(([name, c]) => [name, hex(c)]));
export const M = { wood: 0, paint: 1, metal: 2, ink: 3, edge: 4, rubber: 5, atlas: 6, accent: 7 };
export const LOOKS = {
  '001': { paint: 'sky', wood: 'oak', accent: 'teal', doors: 1, cols: 2, rows: 2 },
  '002': { paint: 'sage', wood: 'pine', accent: 'teal', doors: 2, cols: 3, rows: 3 },
  '003': { paint: 'blush', wood: 'birch', accent: 'clay', doors: 3, cols: 4, rows: 4 },
};

async function labels() {
  const text = (s, x, y, size = 22, color = C.navy) => `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-family="Noto Sans CJK KR, WenQuanYi Zen Hei, sans-serif" text-anchor="middle" font-weight="600">${s}</text>`;
  const cells = [];
  function cell(i, content, paper = C.ivory, border = C.sand) {
    cells.push(`<g transform="translate(${(i % 4) * 128},${Math.floor(i / 4) * 64})"><rect width="128" height="64" fill="${paper}"/><rect x="3" y="3" width="122" height="58" rx="7" fill="none" stroke="${border}" stroke-width="2"/>${content}</g>`);
  }
  const hanger = `<path d="M23 20c0-10 16-10 16 0 0 5-8 4-8 10l20 13H11l20-13" fill="none" stroke="${C.teal}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
  ['옷 보관', '겉옷', '체육복', '준비물'].forEach((s, i) => cell(i, hanger + text(s, 85, 38, 21)));
  for (let i = 0; i < 4; i++) cell(4 + i, text(`0${i + 1}`, 64, 44, 38), C.cream, C.brass);
  ['양말', '수건', '모자', '소품'].forEach((s, i) => cell(8 + i, text(s, 64, 41, 27)));
  cell(12, [19, 31, 43].map(y => `<rect x="22" y="${y}" width="84" height="5" rx="2.5" fill="${C.navy}"/><path d="M25 ${y + 6}h78" stroke="${C.white}"/>`).join('') +
    [[10, 12], [118, 12], [10, 52], [118, 52]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="${C.steel}"/>`).join(''), C.cream, C.sand);
  cell(13, `<circle cx="64" cy="32" r="26" fill="${C.steel}"/><circle cx="64" cy="32" r="21" fill="none" stroke="${C.warmGrey}" stroke-width="2"/><path d="M52 32h24m-12-12v24" stroke="${C.navy}" stroke-width="4"/>`, C.steel, C.steel);
  cell(14, `<circle cx="64" cy="27" r="10" fill="${C.navy}"/><path d="M59 30h10l4 18H55z" fill="${C.navy}"/>`, C.brass, C.brass);
  cell(15, text('함께 정리해요', 64, 28, 17) + text('CLOTHES  /  01', 64, 47, 10), C.cream, C.sand);
  cell(16, `<circle cx="12" cy="32" r="4" fill="${C.brass}"/>` + text('내 옷', 73, 41, 28), C.mint, C.teal);
  cell(17, `<path d="M24 21l18-8 18 8-8 13-7-4v22H29V30l-7 4z" fill="none" stroke="${C.teal}" stroke-width="2"/>` + text('차곡차곡', 91, 38, 13));
  cell(18, text('안전하게 사용해요', 64, 26, 16) + text('문은 살살 · 물건은 제자리에', 64, 46, 9));
  cell(19, text('의류 보관함', 64, 28, 19) + text('관리  01  /  2026', 64, 47, 11));
  for (let i = 0; i < 12; i++) cell(20 + i, text(`${i + 1}`.padStart(2, '0'), 30, 41, 28) + text(['양말', '수건', '모자', '소품'][i % 4], 85, 39, 19));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${cells.join('')}</svg>`, 512, 512);
}

export async function materialsFor(look) {
  const textures = [
    await woodTexture(look.wood, { size: 256, seed: 38, marks: true }),
    await paintTexture(PALETTE[look.paint], { size: 128, seed: 38, chips: 0.999, under: PALETTE.sand }),
    await metalTexture(PALETTE.brass, { size: 128, seed: 38 }),
    await labels(),
  ];
  const solid = (name, c) => ({ name, color: [...PALETTE[c].map(v => v / 255), 1] });
  return {
    materials: [
      { name: `${look.wood} wood grain`, texture: 0 },
      { name: `${look.paint} satin paint`, texture: 1 },
      { name: 'Brushed brass pulls', texture: 2 },
      solid('Deep seam and key slot', 'navy'),
      solid('Ivory edge banding', 'cream'),
      solid('Soft rubber and seals', 'charcoal'),
      { name: 'Shared Korean labels and hardware atlas', texture: 3 },
      solid('Coloured inset trim', look.accent),
    ],
    textures,
  };
}
