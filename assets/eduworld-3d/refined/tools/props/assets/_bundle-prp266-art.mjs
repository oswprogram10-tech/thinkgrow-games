import { drawing, PALETTE, WOODS, woodTexture, paintTexture } from '../../style.mjs';

export const BOOK_COLORS = ['sky', 'blush', 'butter', 'sage', 'peach', 'mint', 'lilac', 'navy'].map(k => PALETTE[k]);
export const hex = color => '#' + color.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const ink = hex(PALETTE.navy), paper = hex(PALETTE.ivory), cream = hex(PALETTE.cream), brass = hex(PALETTE.brass);
const text = (x, y, value, size = 16, fill = ink, extra = '') => `<text x="${x}" y="${y}" fill="${fill}" font-family="WenQuanYi Zen Hei" font-size="${size}" ${extra}>${value}</text>`;
const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;

export const BOOK_TILES = Array.from({ length: 8 }, (_, i) => [i * 64, 0, 64, 256]);
export const COVER_TILES = Array.from({ length: 4 }, (_, i) => [i * 128, 256, 128, 160]);
export const PAGE_TILE = [0, 416, 128, 96];
export const FLAT_TILE = [128, 416, 256, 96];
export const HANDLE_TILE = [384, 416, 128, 96];
export const LABEL_TILES = Array.from({ length: 8 }, (_, i) => [(i % 4) * 128, Math.floor(i / 4) * 48, 128, 48]);
export const BASKET_TILE = [0, 96, 256, 160];
export const SCREW_TILE = [256, 96, 64, 64];
export const PIN_TILE = [320, 96, 64, 64];
export const CARD_TILE = [384, 96, 128, 96];
export const INVENTORY_TILE = [256, 192, 256, 64];

let cached;
export function sharedTextures() {
  return cached ??= createTextures();
}

async function createTextures() {
  const titles = ['우리이야기', '작은도서관', '별과우주', '숲속친구', '마음그림책', '자연관찰', '오늘의동화', '생각모음'];
  let books = rect(0, 0, 512, 512, paper);
  for (let i = 0; i < 8; i++) {
    const x = i * 64, color = hex(BOOK_COLORS[i]);
    books += rect(x, 0, 64, 256, color) + rect(x + 5, 0, 2, 256, cream) + rect(x + 56, 0, 2, 256, color);
    books += rect(x + 10, 15, 44, 3, cream) + rect(x + 10, 22, 44, 1, cream);
    for (let j = 0; j < titles[i].length; j++) books += text(x + 32, 51 + j * 23, titles[i][j], 18, i === 7 ? paper : ink, 'text-anchor="middle"');
    books += rect(x + 10, 184, 44, 46, paper, 'rx="3"') + text(x + 32, 202, 100 + i * 100, 13, ink, 'text-anchor="middle"');
    books += text(x + 32, 219, `가 ${i + 1}`, 12, ink, 'text-anchor="middle"') + rect(x + 10, 239, 44, 3, cream);
  }
  const coverNames = ['숲속 산책', '별을 찾아', '우리 동네', '상상 여행'];
  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    books += rect(x, 256, 128, 160, hex(BOOK_COLORS[i + 1]), 'rx="6"');
    books += rect(x + 8, 263, 112, 144, 'none', `rx="5" stroke="${paper}" stroke-width="2"`);
    books += text(x + 64, 287, coverNames[i], 19, ink, 'text-anchor="middle"');
    if (i === 0) {
      books += `<path d="M${x + 65} 365v-43" stroke="${hex(WOODS.oak.base)}" stroke-width="7"/>`;
      for (const [dx, dy] of [[0, 0], [-19, 8], [17, 12]]) books += `<ellipse cx="${x + 65 + dx}" cy="${320 + dy}" rx="21" ry="25" fill="${hex(PALETTE.sage)}"/>`;
      books += `<path d="M${x + 20} 378q44-19 88 0" stroke="${paper}" fill="none" stroke-width="9"/>`;
    } else if (i === 1) {
      books += `<circle cx="${x + 74}" cy="337" r="27" fill="${paper}"/><circle cx="${x + 85}" cy="327" r="23" fill="${hex(BOOK_COLORS[i + 1])}"/>`;
      for (const [dx, dy] of [[25, 316], [101, 355], [36, 371]]) books += `<path d="M${x + dx} ${dy - 8}v16m-8-8h16" stroke="${cream}" stroke-width="3"/>`;
    } else if (i === 2) {
      for (let j = 0; j < 3; j++) books += rect(x + 19 + j * 32, 335 - (j % 2) * 15, 27, 40 + (j % 2) * 15, hex(BOOK_COLORS[j])) + rect(x + 27 + j * 32, 345, 7, 10, paper);
      books += `<path d="M${x + 17} 334l15-16 15 16m3-15 15-16 15 16m3 15 15-16 15 16" fill="none" stroke="${ink}" stroke-width="4"/>`;
    } else {
      books += `<path d="M${x + 17} 370l31-54 25 38 17-26 23 42z" fill="${hex(PALETTE.sage)}"/><circle cx="${x + 89}" cy="314" r="12" fill="${paper}"/>`;
    }
    books += text(x + 64, 396, '함께 읽어요', 12, ink, 'text-anchor="middle"');
  }
  books += rect(0, 416, 128, 96, paper);
  for (let y = 420; y < 512; y += 5) books += rect(0, y, 128, 1, hex(PALETTE.sand));
  books += rect(128, 416, 256, 96, hex(PALETTE.peach)) + rect(139, 427, 234, 73, 'none', `rx="5" stroke="${paper}" stroke-width="3"`);
  books += text(256, 465, '작은 이야기', 23, ink, 'text-anchor="middle"') + text(256, 488, '함께 읽는 즐거움', 14, ink, 'text-anchor="middle"');
  books += rect(384, 416, 128, 96, cream);
  books += rect(388, 422, 120, 84, hex(PALETTE.steel), `rx="20" stroke="${ink}" stroke-width="2"`);
  books += rect(406, 444, 84, 27, ink, 'rx="12"') + rect(411, 460, 74, 12, paper, 'rx="5"');
  for (const x of [399, 497]) books += `<circle cx="${x}" cy="435" r="5" fill="${paper}"/><path d="M${x - 3} 435h6" stroke="${ink}" stroke-width="2"/>`;
  books += text(448, 490, '이동 손잡이', 11, ink, 'text-anchor="middle"');

  let details = rect(0, 0, 512, 256, paper);
  const labels = ['그림책', '우리 이야기', '자연 · 과학', '추천 도서', '함께 읽어요', '새로 온 책', '대출 · 반납', '차곡차곡'];
  for (let i = 0; i < 8; i++) {
    const [x, y] = LABEL_TILES[i];
    details += rect(x + 2, y + 3, 124, 42, cream, `rx="6" stroke="${brass}" stroke-width="2"`);
    details += rect(x + 8, y + 10, 5, 28, hex(BOOK_COLORS[i]));
    details += text(x + 70, y + 31, labels[i], 17, ink, 'text-anchor="middle"');
  }
  details += rect(0, 96, 256, 160, hex(PALETTE.sand));
  for (let y = 100; y < 256; y += 9) details += rect(0, y, 256, 3, hex(WOODS.oak.base));
  for (let x = 0; x < 256; x += 15) details += rect(x, 96, 3, 160, cream);
  details += rect(64, 139, 128, 57, cream, `rx="7" stroke="${brass}" stroke-width="3"`) + text(128, 174, '정리함', 24, ink, 'text-anchor="middle"');
  details += rect(103, 113, 50, 12, hex(WOODS.walnut.base), 'rx="6"');
  details += rect(256, 96, 64, 64, brass, 'rx="10"') + `<circle cx="288" cy="128" r="19" fill="${hex(PALETTE.steel)}" stroke="${ink}" stroke-width="3"/><path d="M277 128h22m-11-11v22" stroke="${ink}" stroke-width="3"/>`;
  details += rect(320, 96, 64, 64, cream) + `<circle cx="352" cy="128" r="15" fill="${hex(WOODS.oak.base)}"/><circle cx="352" cy="128" r="6" fill="${hex(WOODS.walnut.base)}"/>`;
  details += rect(384, 96, 128, 96, paper, `rx="5" stroke="${hex(PALETTE.sage)}" stroke-width="4"`);
  details += text(448, 130, '이달의 책', 21, ink, 'text-anchor="middle"') + text(448, 154, '하루 한 권', 16, ink, 'text-anchor="middle"') + text(448, 177, '함께 읽어요', 14, ink, 'text-anchor="middle"');
  details += rect(256, 192, 256, 64, cream) + text(270, 216, '우리 학교 도서관', 17) + text(270, 241, '비품 003 · 소중히 써요', 14);
  for (let i = 0; i < 29; i++) details += rect(452 + i * 1.6, 201, i % 3 === 0 ? 1.2 : 0.6, 41, ink);
  return [
    // Neutral material maps preserve the original GLB's linear vertex colours when sampled as sRGB textures.
    await woodTexture({ base: [255, 255, 255], grain: WOODS.oak.grain * 0.55 }, { seed: 266, size: 256, marks: true }),
    await paintTexture([255, 255, 255], { seed: 266, size: 128, chips: 1 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${books}</svg>`, 512, 512),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${details}</svg>`, 512, 256),
  ];
}
