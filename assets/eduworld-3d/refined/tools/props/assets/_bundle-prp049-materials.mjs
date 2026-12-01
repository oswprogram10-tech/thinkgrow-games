import { PALETTE as P, drawing, woodTexture, paintTexture, metalTexture } from '../../style.mjs';

export const M = {
  oak: 0, birch: 1, frame: 2, accent: 3, rubber: 4, metal: 5,
  paper: 6, print: 7, ink: 8, brass: 9, books: 10,
};
export const BOOK_COLORS = ['teal', 'clay', 'navy', 'butter', 'lilac', 'sage', 'sky', 'blush'];
const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const rgba = (c) => [...c.map((v) => v / 255), 1];

export const REGIONS = {
  leftPage: [0, 0, 128, 184], rightPage: [128, 0, 128, 184],
  desk: [256, 0, 256, 56], truck: [256, 56, 256, 64], back: [256, 120, 256, 64],
  cover: [0, 448, 80, 64], star: [80, 448, 80, 64], record: [160, 448, 160, 64], service: [320, 448, 192, 64],
  screw: [384, 224, 32, 32], angle: [416, 224, 96, 32],
};
for (let i = 0; i < 4; i++) REGIONS['category' + i] = [i * 128, 184, 128, 40];
for (let i = 0; i < 3; i++) REGIONS['tag' + i] = [i * 128, 224, 128, 32];
for (let i = 0; i < 8; i++) REGIONS['spine' + i] = [i * 64, 256, 64, 192];

function atlasSvg() {
  const text = (x, y, s, t, color = C.navy, anchor = 'middle') =>
    `<text x="${x}" y="${y}" font-size="${s}" fill="${color}" text-anchor="${anchor}" font-family="WenQuanYi Zen Hei, sans-serif">${t}</text>`;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${C.ivory}"/>`;
  s += `<rect x="4" y="4" width="248" height="176" rx="5" fill="${C.white}"/><path d="M127 9 Q120 90 127 176 M130 9 Q137 90 130 176" stroke="${C.sand}" stroke-width="2" fill="none"/>`;
  s += text(64, 26, 15, '작은 숲의 하루');
  s += `<path d="M63 108 Q66 82 60 57 M63 83 Q42 80 44 66 Q60 65 63 83 M63 93 Q86 87 83 73 Q65 74 63 93" fill="${C.sage}" stroke="${C.teal}" stroke-width="2"/><path d="M31 112 Q62 101 98 112" fill="none" stroke="${C.sand}" stroke-width="2"/><circle cx="93" cy="52" r="10" fill="${C.butter}"/><path d="M22 48 q5 -7 10 0 q5 -7 10 0" fill="none" stroke="${C.teal}" stroke-width="2"/>`;
  s += text(65, 135, 11, '나무 아래에서');
  s += text(65, 153, 11, '친구를 만났어요.');
  s += text(192, 27, 15, '함께 읽어요');
  for (let i = 0; i < 8; i++) s += `<path d="M145 ${44 + i * 11}h${i === 3 || i === 7 ? 63 : 91}" stroke="${C.sand}" stroke-width="2"/>`;
  s += `<rect x="151" y="141" width="80" height="23" rx="6" fill="${C.mint}"/>` + text(191, 157, 11, '오늘도 한 쪽!');
  s += `<rect x="259" y="3" width="250" height="50" rx="10" fill="${C.mint}"/>` + text(384, 36, 25, '책과 함께');
  s += `<rect x="259" y="59" width="250" height="58" rx="10" fill="${C.butter}"/><path d="M277 80v21l15 -5l15 5V80l-15 -5z M292 75v21" fill="${C.ivory}" stroke="${C.teal}" stroke-width="2"/>` + text(400, 97, 25, '책 나들이');
  s += `<rect x="259" y="123" width="250" height="58" rx="8" fill="${C.cream}"/>` + text(384, 149, 19, '우리 도서관') + text(384, 172, 13, '책을 소중히 · 천천히 이동');
  const categories = ['그림책', '이야기', '자연·과학', '돌려줄 책'];
  for (let i = 0; i < categories.length; i++) {
    s += `<rect x="${i * 128 + 3}" y="187" width="122" height="34" rx="6" fill="${[C.peach, C.sky, C.mint, C.butter][i]}"/>`;
    s += text(i * 128 + 64, 210, 18, categories[i]);
  }
  for (let i = 0; i < 3; i++) {
    s += `<rect x="${i * 128 + 3}" y="227" width="122" height="26" rx="5" fill="${C.ivory}" stroke="${C.teal}"/>`;
    s += text(i * 128 + 64, 246, 17, '열람 0' + (i + 1));
  }
  s += `<rect x="384" y="224" width="32" height="32" fill="${C.steel}"/><circle cx="400" cy="240" r="11" fill="${C.steel}" stroke="${C.warmGrey}"/><path d="M393 240h14" stroke="${C.charcoal}" stroke-width="2"/>`;
  s += `<rect x="416" y="224" width="96" height="32" rx="5" fill="${C.cream}"/>` + text(464, 246, 17, '25° 30° 35°');
  const titles = ['숲과 나', '작은 별', '푸른 바다', '꿈 동화', '식물 친구', '우주 여행', '우리 동네', '좋은 친구'];
  for (let i = 0; i < 8; i++) {
    const x = i * 64, dark = i < 3, ink = dark ? C.ivory : C.navy;
    s += `<rect x="${x}" y="256" width="64" height="192" fill="${C[BOOK_COLORS[i]]}"/><path d="M${x + 7} 265h50 M${x + 7} 275h50 M${x + 7} 413h50" stroke="${ink}" opacity=".6" stroke-width="2"/>`;
    const chars = [...titles[i].replaceAll(' ', '')];
    chars.forEach((t, k) => { s += text(x + 32, 302 + k * 23, 20, t, ink); });
    s += `<rect x="${x + 8}" y="422" width="48" height="19" rx="2" fill="${C.ivory}"/>` + text(x + 32, 436, 11, `8${i}3`);
    s += `<circle cx="${x + 32}" cy="397" r="5" fill="${ink}" opacity=".75"/>`;
  }
  s += `<rect x="2" y="450" width="76" height="60" rx="5" fill="${C.teal}"/>` + text(40, 467, 12, '숲의 하루', C.ivory) + `<path d="M12 499l15 -26l15 26z M32 499l20 -31l19 31z" fill="${C.sage}"/><path d="M27 493v11 M52 491v13" stroke="${C.sand}" stroke-width="2"/>`;
  s += `<rect x="82" y="450" width="76" height="60" rx="5" fill="${C.navy}"/>` + text(120, 467, 12, '별 여행', C.ivory) + `<circle cx="121" cy="490" r="12" fill="${C.butter}"/><ellipse cx="121" cy="490" rx="26" ry="5" fill="none" stroke="${C.peach}" stroke-width="3"/><path d="M94 476h6 M97 473v6 M145 502h6 M148 499v6" stroke="${C.ivory}" stroke-width="2"/>`;
  s += `<rect x="163" y="451" width="154" height="58" rx="5" fill="${C.cream}"/>` + text(240, 470, 15, '독서 기록');
  for (let i = 0; i < 3; i++) s += `<rect x="175" y="${478 + i * 9}" width="5" height="5" fill="none" stroke="${C.teal}"/><path d="M187 ${481 + i * 9}h109" stroke="${C.sand}"/>`;
  s += `<rect x="323" y="451" width="186" height="58" rx="6" fill="${C.ivory}" stroke="${C.teal}"/>` + text(416, 474, 17, '도서 정리') + text(416, 494, 12, '점검 완료 · 2026');
  return s + '</svg>';
}

let commonTextures;
export async function materialsFor(variant) {
  const looks = [
    { frame: 'teal', accent: 'mint' },
    { frame: 'navy', accent: 'sky' },
    { frame: 'sage', accent: 'clay' },
  ];
  const look = looks[variant];
  commonTextures ??= Promise.all([
    woodTexture('oak', { size: 256, seed: 49 }),
    woodTexture('birch', { size: 256, seed: 50 }),
    paintTexture(P.white, { size: 128, seed: 49, chips: 0.985, under: P.cream }),
    metalTexture(P.white, { size: 128, seed: 49 }),
    drawing(atlasSvg(), 512, 512),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${C.ivory}"/>${Array.from({ length: 32 }, (_, i) => `<path d="M0 ${i * 4 + 2}h128" stroke="${C.sand}" stroke-width=".7" opacity=".5"/>`).join('')}</svg>`, 128, 128),
  ]);
  return {
    textures: await commonTextures,
    materials: [
      { name: 'Warm oak · fine grain', texture: 0 },
      { name: 'Birch laminate · eased edge', texture: 1 },
      { name: look.frame + ' powder coat', texture: 2, color: rgba(P[look.frame]) },
      { name: look.accent + ' protective trim', texture: 2, color: rgba(P[look.accent]) },
      { name: 'Quiet charcoal rubber', color: rgba(P.charcoal) },
      { name: 'Brushed steel hardware', texture: 3, color: rgba(P.steel) },
      { name: 'Paper edges', texture: 5 },
      { name: 'Shared Korean library print atlas', texture: 4 },
      { name: 'Navy inset and graphite', color: rgba(P.navy) },
      { name: 'Brass pins', texture: 3, color: rgba(P.brass) },
      ...BOOK_COLORS.map((key) => ({ name: key + ' cloth-bound book', texture: 2, color: rgba(P[key]) })),
    ],
  };
}
