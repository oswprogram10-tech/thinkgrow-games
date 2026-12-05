import { drawing, woodTexture } from '../../style.mjs';

export const TEXTS = [
  ['고층 주상복합', '상업 포디움', '동네 커피', '작은 서점', '생활 상점', '주거 입구', '꽃과 나무'],
  ['고층 주상복합', '주거 타워', '아침 빵집', '마을 문구', '우리 가게', '주거 타워', '꽃과 나무'],
  ['고층 주상복합', '입체 공용층', '동네 공방', '마을 책방', '이웃 쉼터', '주거 입구', '공용 라운지'],
];
const svg = (body, width = 512, height = 512) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><g font-family="WenQuanYi Zen Hei, sans-serif">${body}</g></svg>`;
const text = (value, x, y, size, color = '#fff5db') => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" fill="${color}">${value}</text>`;
let cached;

// Every model embeds the same three small atlases and the same oak recipe.
export async function bundleTextures() {
  if (!cached) cached = Promise.all([
    drawing(svg(TEXTS.map((a, i) => {
      const y = i * 40, bg = ['#214b58', '#7c3925', '#245947'][i];
      return `<rect x="0" y="${y}" width="512" height="32" rx="3" fill="${bg}"/>
        <rect x="3" y="${y + 2}" width="506" height="28" rx="2" fill="none" stroke="#d5b879" stroke-width="1"/>
        ${text(`${a[0]} · ${a[1]}`, 256, y + 24, 24)}`;
    }).join(''), 512, 128), 512, 128),
    drawing(svg(TEXTS.map((a, i) => a.slice(2).map((value, j) => {
      const x = j % 2 * 256, y = (i * 3 + Math.floor(j / 2)) * 56;
      return `<rect x="${x}" y="${y}" width="256" height="54" fill="#234958"/>
        <path d="M${x + 7} ${y + 46}h242" stroke="#d5b879" stroke-width="2"/>
        ${text(value, x + 128, y + 37, 32)}`;
    }).join('')).join('')), 256, 256),
    drawing(svg(`<rect width="512" height="512" fill="#f2ead6"/>
      ${[0, 1, 2].map(i => `<rect x="${i * 128}" y="0" width="124" height="92" rx="9" fill="#234958"/>${text(`25-${i + 1}`, i * 128 + 62, 65, 43)}`).join('')}
      <rect x="0" y="96" width="256" height="78" fill="#245947"/>${text('영업중', 128, 150, 47)}
      <rect x="256" y="96" width="256" height="78" fill="#234958"/>${text('출입구', 384, 150, 47)}
      <rect x="0" y="180" width="256" height="78" fill="#234958"/>${text('분리수거', 128, 234, 42)}
      <rect x="256" y="180" width="256" height="78" fill="#245947"/>${text('관리실', 384, 234, 47)}
      <rect x="0" y="264" width="256" height="240" fill="#c7ccc6"/>
      <circle cx="128" cy="384" r="91" fill="#536166" stroke="#e9e9d8" stroke-width="9"/>
      ${Array.from({ length: 10 }, (_, i) => `<path d="M128 300v168" transform="rotate(${i * 18} 128 384)" stroke="#abb7b5" stroke-width="3"/>`).join('')}
      <circle cx="128" cy="384" r="21" fill="#c7ccc6"/>
      <rect x="256" y="264" width="256" height="240" fill="#c7ccc6"/>
      ${Array.from({ length: 10 }, (_, i) => `<path d="M279 ${283 + i * 20}h212" stroke="#6e7c7c" stroke-width="6"/>`).join('')}`), 256, 256),
    woodTexture('oak', { size: 128, marks: false }),
  ]);
  return cached;
}
