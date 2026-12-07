import { drawing, PALETTE } from '../../style.mjs';

export const hex = rgb => '#' + rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const text = (x, y, value, size = 20, fill = '#665642', anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${fill}">${value}</text>`;
const rect = (x, y, w, h, fill, r = 0, stroke = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="2"` : ''}/>`;
const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${body}</svg>`;

// Shared by all six models: merchandise art, Korean shelf tickets and care plates.
export async function printAtlas() {
  let body = rect(0, 0, 512, 512, hex(PALETTE.ivory));
  body += rect(5, 5, 246, 54, hex(PALETTE.cream), 9, hex(PALETTE.brass));
  body += text(128, 39, '문구 소품', 31);
  body += rect(261, 5, 246, 54, hex(PALETTE.cream), 9, hex(PALETTE.brass));
  body += text(384, 40, '작은 문구점', 30);
  const names = ['연필', '색연필', '지우개', '메모'];
  const colours = [PALETTE.butter, PALETTE.blush, PALETTE.sky, PALETTE.sage];
  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    body += rect(x + 3, 67, 122, 186, hex(colours[i]), 9, '#b9ac92');
    body += rect(x + 42, 74, 44, 8, '#756d5e', 4);
    body += rect(x + 8, 91, 112, 36, '#f7efdd', 4);
    body += text(x + 64, 116, names[i], 24);
    if (i < 2) {
      const pencils = i === 0 ? ['#c2915b', '#c2915b', '#c2915b'] : ['#bf837e', '#9aaa83', '#829fab'];
      for (let n = 0; n < 3; n++) {
        const px = x + 28 + n * 27;
        body += rect(px, 145, 16, 75, pencils[n], 3) + rect(px + 4, 147, 3, 67, '#f2dfb9', 1);
        body += `<path d="M ${px} 220 L ${px + 8} 238 L ${px + 16} 220 Z" fill="#e8cfaa"/><path d="M ${px + 5} 231 L ${px + 8} 238 L ${px + 11} 231 Z" fill="#655d55"/>`;
      }
    } else if (i === 2) {
      for (let n = 0; n < 2; n++) body += rect(x + 22, 145 + n * 48, 84, 35, '#f5e9d5', 5, '#b8aa93') + rect(x + 43, 145 + n * 48, 42, 35, '#8eacbb', 2) + text(x + 64, 169 + n * 48, 'E', 23, '#faf1dc');
    } else {
      body += rect(x + 24, 141, 82, 96, '#f7f0dd', 7, '#a49c85');
      for (let k = 0; k < 5; k++) body += `<path d="M${x + 39} ${162 + k * 13}h52" stroke="#bdc7b0" stroke-width="2"/>`;
      for (let k = 0; k < 5; k++) body += rect(x + 19, 151 + k * 16, 12, 4, '#918b79', 2);
    }
  }
  ['연필 500원', '지우개 500원', '메모 1,000원', '색연필 2,000원'].forEach((v, i) => {
    body += rect(i * 128 + 3, 261, 122, 53, '#f8f1df', 5, '#c5b698') + text(i * 128 + 64, 294, v, 17);
  });
  body += rect(5, 325, 246, 54, '#eee5d2', 5, '#a79b81') + text(128, 348, '안전 확인', 20) + text(128, 369, '설치 나사를 확인해요', 15);
  body += rect(261, 325, 246, 54, '#eee5d2', 5, '#a79b81') + text(384, 348, '진열대 관리', 20) + text(384, 369, '부드러운 천으로 닦아요', 15);
  body += rect(4, 389, 248, 55, '#f8f0dc', 5, '#bcb096') + text(128, 425, '상품을 소중히 다뤄요', 21);
  body += rect(260, 389, 248, 55, '#f8f0dc', 5, '#bcb096') + text(384, 425, '필요하면 불러 주세요', 21);
  for (let i = 0; i < 4; i++) body += rect(i * 128 + 4, 452, 120, 53, '#e8e2d3', 4, '#9b9e92') + text(i * 128 + 64, 486, `0${i + 1}`, 27);
  return drawing(svg(body), 512, 512);
}

export const CUTS = {
  slatTitle: [0, 0, 256, 64], shopTitle: [256, 0, 256, 64],
  product: i => [i % 4 * 128, 64, 128, 192],
  price: i => [i % 4 * 128, 256, 128, 64],
  safety: [0, 320, 256, 64], care: [256, 320, 256, 64],
  gentle: [0, 384, 256, 64], help: [256, 384, 256, 64],
  number: i => [i % 4 * 128, 448, 128, 64],
};

// Opaque glass: painted inventory silhouettes are baked into the glazing, as required by the room loader.
// The original shelf line and the wood partitions are retained as actual geometry in front of this pane.
export async function displayGlass(colour, columns) {
  const glass = hex(colour), ink = '#758c8b';
  let body = rect(0, 0, 512, 512, glass);
  body += `<path d="M0 0H512V26H0Z" fill="#a7bcbc" opacity=".22"/>`;
  for (let col = 0; col < columns; col++) {
    const left = 512 * col / columns, width = 512 / columns;
    body += rect(left + 5, 15, width - 10, 312, hex(colour.map(v => v * .99)), 4);
    body += `<path d="M${left + 8} 322H${left + width - 8}" stroke="#9fae9e" stroke-width="7"/>`;
    // Two stacks of little notebooks, with a cream belly band and visible page edges.
    for (let n = 0; n < 3; n++) {
      const x = left + width * .13, y = 295 - n * 28;
      body += rect(x, y, width * .32, 24, ['#b0c3a3', '#d4b7b8', '#a7bdcc'][n], 4, '#a3aa98');
      body += rect(x + 5, y + 15, width * .32 - 10, 5, '#eee6d4', 1);
    }
    body += rect(left + width * .24, 229, width * .11, 91, '#e9dfc8', 2);
    body += text(left + width * .295, 282, '공책', Math.max(12, 26 / Math.sqrt(columns)), '#786e59');
    // Pencil carton with the sticks individually drawn, rather than a generic blank box.
    const px = left + width * .57, pw = width * .27;
    for (let p = 0; p < 5; p++) {
      const x = px + pw * (.09 + p * .18), top = 111 + p % 3 * 15;
      body += rect(x, top, Math.max(3, pw * .115), 155, ['#c68e7b', '#9aaf89', '#d3b66c', '#8da9b8', '#b9959e'][p], 2);
      body += `<path d="M${x} ${top}l${pw * .057} -16l${pw * .057} 16Z" fill="#e3c49b"/>`;
    }
    body += rect(px, 242, pw, 78, '#e8d8b8', 7, '#aaa68c');
    body += text(px + pw / 2, 287, '연필', Math.max(13, 27 / Math.sqrt(columns)), '#827159');
    body += rect(left + width * .12, 340, width * .75, 26, '#f1ead9', 3);
    body += text(left + width / 2, 359, ['문구 · 500원부터', '공책 · 1,000원', '새 학기 준비'][col % 3], Math.max(11, 21 / Math.sqrt(columns)), '#6a735f');
    body += rect(left + 5, 381, width - 10, 128, hex(colour.map(v => v * .94)), 3);
    for (let p = 0; p < 3; p++) body += rect(left + width * (.13 + p * .25), 445 - p % 2 * 30, width * .19, 95, ['#d5bd9c', '#b0c2ce', '#c9b1b1'][p], 5, '#a8b3a3');
    body += `<path d="M${left + width * .04} 175L${left + width * .44} 32h${width * .15}L${left + width * .19} 175Z" fill="#f2f5e8" opacity=".25"/>`;
  }
  body += `<path d="M2 2H510V510H2Z" fill="none" stroke="${ink}" stroke-width="3"/>`;
  return drawing(svg(body), 512, 512);
}
