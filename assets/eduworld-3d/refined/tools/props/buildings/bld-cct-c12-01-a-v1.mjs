import { shop } from './_cct.mjs';
import { PALETTE as P } from '../../style.mjs';
import { roofTank, bucket, col } from './_mine.mjs';
const vase = (x, c, f) => `<path d="M${x} 100 L${x + 4} 74 H${x + 20} L${x + 24} 100Z" fill="#f4efe4" stroke="#d8cdb6" stroke-width="2"/><circle cx="${x + 12}" cy="${f}" r="10" fill="${c}"/><circle cx="${x + 4}" cy="${f + 10}" r="8" fill="${c}" opacity=".85"/><circle cx="${x + 20}" cy="${f + 9}" r="8" fill="${c}" opacity=".85"/><path d="M${x + 12} 74 V${f + 10}" stroke="#6fa56a" stroke-width="3"/>`;
const L = [vase(8, '#e8a0b4', 40), vase(40, '#f2d27a', 36), vase(72, '#c9b0e6', 44), `<rect x="100" y="60" width="22" height="40" rx="3" fill="#a8cf9a"/><circle cx="111" cy="52" r="10" fill="#f6b8c8"/>`].join('');
const R = `<rect x="10" y="70" width="108" height="6" fill="#d9b98a"/>` + [14, 36, 58, 80, 100].map((x, i) => `<path d="M${x} 70 L${x + 4} 46 H${x + 14} L${x + 18} 70Z" fill="${['#f6b8c8', '#fff3c4', '#e0cfef', '#f6b8c8', '#fff3c4'][i]}"/><path d="M${x + 9} 46 V28" stroke="#6fa56a" stroke-width="3"/><circle cx="${x + 9}" cy="26" r="9" fill="${['#e07890', '#f2c85a', '#a888d8', '#e07890', '#f2c85a'][i]}"/>`).join('');
export default (row) => shop(row, {
  name: '꽃집', sub: 'FLOWER · 꽃다발 · 화분', seed: 93, wall: [236, 226, 222], roof: [196, 154, 138], door: [204, 192, 226], signBg: [214, 150, 176], awning: [[240, 170, 186], P.ivory], stall: P.sage, shutter: P.sage, trim: P.ivory, curtain: P.blush,
  icon: '<circle cx="28" cy="46" r="10" fill="#fff4c4"/>' + [0, 1, 2, 3, 4].map((i) => `<ellipse cx="${28 + Math.cos(i * 1.256) * 16}" cy="${46 + Math.sin(i * 1.256) * 16}" rx="9" ry="9" fill="#fffaf0"/>`).join(''), plate: '12-1', board: ['오늘의 꽃', '장미 3,000원'], hours: '09:00~20:00', note: '꽃배달 가능', goodsL: L, goodsR: R, posterText: '꽃다발',
  extra: (c) => {
    roofTank(c, c.W * 0.25, -c.zf * 0.78);
    const pk = col(c, 'pink', [238, 150, 172]), yl = col(c, 'yellow', [246, 214, 110]), vi = col(c, 'violet', [190, 160, 224]), wh = col(c, 'whiteflower', [250, 246, 236]);
    bucket(c, c.ex - 0.72, c.zf + 0.2, [pk, yl, pk, wh, yl]); bucket(c, c.ex - 0.95, c.zf + 0.22, [vi, wh, vi, pk]); bucket(c, c.ex + 0.95, c.zf + 0.2, [yl, wh, yl, pk]);
    // hanging flower baskets from the awning's front edge
    for (const s of [-1, 1]) { const x = s * (c.W / 2 - 0.55); c.box(c.M.metal, x, 2.12, c.zf + 0.2, 0.015, 0.2, 0.015); c.cylinder(c.M.pot, x, 1.95, c.zf + 0.2, 0.12, 0.08, { seg: 8, res: 5 }); c.box(c.M.leaf2, x, 2.02, c.zf + 0.2, 0.2, 0.06, 0.2); c.box(pk, x + 0.04, 2.07, c.zf + 0.2, 0.07, 0.06, 0.07); c.box(yl, x - 0.05, 2.06, c.zf + 0.22, 0.06, 0.05, 0.06); }
    // ivy on a little trellis at the left corner of the front
    c.box(c.M.wood, -c.hx + 0.05, 1.0, c.zf + 0.02, 0.4, 1.7, 0.03, {}); c.box(c.M.leaf2, -c.hx + 0.05, 1.0, c.zf + 0.045, 0.34, 1.4, 0.03);
  } });
