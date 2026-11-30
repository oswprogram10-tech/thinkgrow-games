import { shop } from './_cct.mjs';
import { PALETTE as P } from '../../style.mjs';
import { roofTank, col } from './_mine.mjs';
const head = (x, c) => `<path d="M${x} 100 L${x + 6} 88 H${x + 22} L${x + 28} 100Z" fill="#d9c7a8"/><rect x="${x + 11}" y="76" width="6" height="14" fill="#f2d7c4"/><ellipse cx="${x + 14}" cy="62" rx="13" ry="16" fill="#f4dccb"/><path d="M${x + 1} 64 Q${x - 2} 40 ${x + 14} 42 Q${x + 30} 40 ${x + 27} 64 Q${x + 24} 52 ${x + 14} 52 Q${x + 4} 52 ${x + 1} 64Z" fill="${c}"/>`;
const L = head(10, '#7a5b4b') + head(44, '#d9a86a') + `<rect x="82" y="58" width="12" height="42" rx="4" fill="#c9b6e0"/><rect x="98" y="66" width="12" height="34" rx="4" fill="#f2b4c4"/><rect x="84" y="50" width="8" height="9" fill="#e8dcc4"/>` + `<text x="64" y="30" font-family="WenQuanYi Zen Hei" font-size="16" fill="#8b6fb0" text-anchor="middle">펌 · 염색 · 커트</text>`;
const R = `<rect x="12" y="38" width="48" height="62" rx="4" fill="#f4eee0" stroke="#d8cdb6" stroke-width="3"/><circle cx="36" cy="64" r="14" fill="#c9b6e0"/><rect x="30" y="76" width="12" height="18" fill="#e8dcc4"/>` + `<path d="M76 90 L106 40" stroke="#c0a0d8" stroke-width="6"/><path d="M84 90 L112 44" stroke="#f2b4c4" stroke-width="6"/><text x="92" y="30" font-family="WenQuanYi Zen Hei" font-size="15" fill="#8b6fb0" text-anchor="middle">헤어</text>`;
export default (row) => shop(row, {
  name: '미용실', sub: 'HAIR · 커트 · 펌 · 염색', seed: 103, wall: [240, 230, 242], roof: [158, 160, 188], door: [204, 192, 226], signBg: [176, 148, 208], awning: [[200, 180, 224], P.ivory], stall: P.lilac, shutter: P.lilac, trim: P.ivory, curtain: P.lilac,
  icon: '<circle cx="14" cy="76" r="12" fill="none" stroke="#fffaf0" stroke-width="6"/><circle cx="46" cy="76" r="12" fill="none" stroke="#fffaf0" stroke-width="6"/><path d="M18 66 L52 12 M42 66 L8 12" stroke="#fffaf0" stroke-width="6"/>', plate: '8-1', board: ['오늘의', '커트 12,000원'], hours: '09:30~19:30', note: '화요일 휴무', goodsL: L, goodsR: R, posterText: '펌 이벤트',
  extra: (c) => {
    const { M, box, cylinder } = c;
    roofTank(c, c.W * 0.25, -c.zf * 0.78);
    // barber pole by the door (left), banded, in a glass case with caps
    const px = c.ex - 0.75, pz = c.zf + 0.1, red = col(c, 'poleR', [226, 110, 110]), blue = col(c, 'poleB', [110, 150, 214]);
    box(M.metal, px, 0.2, pz - 0.0, 0.14, 0.04, 0.14); for (let i = 0; i < 6; i++) cylinder([M.white, red, M.white, blue, M.white, red][i], px, 0.32 + i * 0.1, pz, 0.055, 0.1, { seg: 8, res: 5 });
    cylinder(M.metal, px, 0.95, pz, 0.065, 0.04, { seg: 8, res: 5 }); box(M.metal, px, 0.1, pz - 0.0, 0.03, 0.2, 0.03);
    // wall bracket hanging scissors-and-comb plate
    box(M.metal, c.hx - 0.1, 2.45, c.zf + 0.07, 0.03, 0.03, 0.16); box(col(c, 'plate2', [190, 168, 218]), c.hx - 0.1, 2.3, c.zf + 0.14, 0.04, 0.3, 0.3);
    // plants and a bench for waiting
    box(M.wood, c.ex + 1.0, 0.24, c.zf + 0.18, 0.7, 0.05, 0.2); for (const s of [-1, 1]) box(M.dark, c.ex + 1.0 + s * 0.28, 0.12, c.zf + 0.18, 0.04, 0.24, 0.16);
  } });
