import { shop } from './_cct.mjs';
import { PALETTE as P } from '../../style.mjs';
import { roofTank, vending, crates, col } from './_mine.mjs';
const T = (x, y, s, f, t) => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${s}" fill="${f}" text-anchor="middle">${t}</text>`;
const cans = [['#e8a0a0', 10], ['#9ec3d4', 28], ['#f0dc9a', 46], ['#b6d3a4', 64]].map(([c, x]) => `<rect x="${x}" y="78" width="14" height="22" rx="3" fill="${c}"/><rect x="${x}" y="86" width="14" height="5" fill="#fff9"/>`).join('')
  + [['#d98a82', 90], ['#8fb8d0', 104]].map(([c, x]) => `<rect x="${x}" y="58" width="11" height="42" rx="4" fill="${c}"/><rect x="${x + 3}" y="50" width="5" height="10" fill="${c}"/>`).join('') + `<rect x="8" y="52" width="76" height="4" fill="#d9c7a8"/>` + [10, 30, 50, 66].map((x, i) => `<rect x="${x}" y="30" width="16" height="22" fill="${['#f0dc9a', '#e8a0a0', '#b6d3a4', '#c9b6e0'][i]}"/>`).join('');
const produce = `<rect x="6" y="80" width="54" height="20" fill="#d9b98a"/>` + [14, 28, 42].map((x) => `<circle cx="${x + 4}" cy="76" r="9" fill="#f0a96a"/>`).join('') + `<rect x="64" y="80" width="58" height="20" fill="#d9b98a"/>` + [72, 86, 100, 112].map((x) => `<circle cx="${x}" cy="76" r="8" fill="#e08a86"/>`).join('') + `<ellipse cx="40" cy="48" rx="22" ry="16" fill="#8fbf7a"/><path d="M20 48 Q40 30 60 48" fill="none" stroke="#5f9a5a" stroke-width="3"/>` + T(96, 44, 17, '#fff', '오늘의 특가') + `<rect x="74" y="52" width="46" height="16" fill="#f4e08a"/>` + T(97, 65, 13, '#c0615b', '1,500원');
export default async (row) => { const r = await shop(row, {
  name: '동네슈퍼', sub: '신선식품 · 생활용품 · 아이스크림', seed: 91, wall: [246, 236, 204], roof: [150, 168, 156], door: P.mint, signBg: [110, 168, 128], awning: [[142, 190, 142], P.ivory], stall: P.sage, shutter: P.mint,
  icon: '<path d="M4 34 H52 L44 82 H12Z" fill="#fffaf0"/><path d="M14 34 Q28 4 42 34" fill="none" stroke="#fffaf0" stroke-width="6"/>', plate: '2-1', board: ['오늘의', '특가 세일'], hours: '07:00~23:00', note: '연중무휴',
  goodsL: cans, goodsR: produce, posterText: '1+1 행사',
  extra: (c) => {
    roofTank(c, -c.W * 0.25, -c.zf * 0.78);
    vending(c, '+x', -(c.zf - 0.6), [140, 190, 214], 0.3);
    const o = col(c, 'orange', [240, 160, 90]), a = col(c, 'apple', [226, 110, 104]), g = col(c, 'melon', [150, 196, 120]);
    crates(c, -c.hx + 0.35, c.zf + 0.2, [o, o, a, a, g, g, o, a]);
    // stacked shopping baskets by the door
    const bk = col(c, 'basket', [232, 112, 108]); for (let i = 0; i < 3; i++) c.box(bk, c.ex + 0.78, 0.12 + i * 0.09, c.zf + 0.2, 0.34, 0.1, 0.26);
  } });
  return r; };
