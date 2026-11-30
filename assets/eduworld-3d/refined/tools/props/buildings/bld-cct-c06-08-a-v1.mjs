import { shop } from './_cct.mjs';
import { PALETTE as P } from '../../style.mjs';
const bowl = (x, c) => `<ellipse cx="${x}" cy="84" rx="22" ry="5" fill="#d8c7a8"/><path d="M${x - 22} 74 q22 30 44 0Z" fill="${c}"/><path d="M${x - 16} 72 q4 -14 16 -12 q12 -2 16 12Z" fill="#f4eee0"/><path d="M${x - 6} 60 q-4 -10 2 -16 M${x + 6} 60 q-4 -10 2 -16" fill="none" stroke="#fff" stroke-width="3" opacity="0.8"/>`;
export default (row) => shop(row, {
  annex: 1.4, name: '구내식당', sub: '점심 11:30~13:30', seed: 97, wall: [244, 228, 196], roof: [196, 144, 124], door: P.peach, signBg: [196, 128, 108], awning: [P.butter, P.ivory], stall: P.butter, shutter: P.sage, curtain: P.butter,
  icon: '<path d="M6 76 q28 24 56 0Z" fill="#fffaf0"/><path d="M12 62 q22 -16 44 0" fill="none" stroke="#fffaf0" stroke-width="6"/>', plate: '6-8', board: ['오늘의', '백반 5,000원'], hours: '11:30~13:30', note: '식권 구매 후 입장',
  goodsL: bowl(40, '#cf7f6f') + bowl(92, '#7fb09a'), goodsR: `<rect x="14" y="20" width="100" height="70" rx="6" fill="#f4e3c3"/><rect x="24" y="30" width="80" height="8" rx="3" fill="#cf8f7f"/>${[0, 1, 2].map((i) => `<rect x="24" y="${46 + i * 12}" width="${70 - i * 12}" height="6" rx="3" fill="#b8a98f"/>`).join('')}`,
  extra({ M, box, cylinder, F, fr, hx, wh, zf, ex, side, W }) {
    // a brick chimney with a cap on the roof, a meal-ticket machine and a stack of trays by the door
    box(M.pot, -W * 0.28, wh + 0.5, -0.3, 0.3, 0.48, 0.3); box(M.trim, -W * 0.28, wh + 0.76, -0.3, 0.38, 0.05, 0.38);
    const x = ex - side * 0.78; box(M.white, x, 0.9, zf + 0.1, 0.3, 0.55, 0.14); box(M.dark, x, 1.05, zf + 0.175, 0.18, 0.1, 0.01); box(M.red, x, 0.85, zf + 0.175, 0.1, 0.06, 0.01);
  },
});
