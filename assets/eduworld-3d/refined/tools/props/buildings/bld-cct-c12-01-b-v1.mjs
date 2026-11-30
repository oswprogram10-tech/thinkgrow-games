import { shopB } from './_mineB.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bucket, col } from './_mine.mjs';
const vase = (x, c, f) => `<path d="M${x} 100 L${x + 4} 74 H${x + 20} L${x + 24} 100Z" fill="#f4efe4" stroke="#d8cdb6" stroke-width="2"/><circle cx="${x + 12}" cy="${f}" r="10" fill="${c}"/><circle cx="${x + 4}" cy="${f + 10}" r="8" fill="${c}" opacity=".85"/><circle cx="${x + 20}" cy="${f + 9}" r="8" fill="${c}" opacity=".85"/><path d="M${x + 12} 74 V${f + 10}" stroke="#6fa56a" stroke-width="3"/>`;
const L = [vase(8, '#f6b8c8', 40), vase(40, '#fff3c4', 36), vase(72, '#e0cfef', 44), `<circle cx="112" cy="70" r="12" fill="#a8cf9a"/>`].join('');
const R = `<rect x="10" y="70" width="108" height="6" fill="#d9b98a"/>` + [14, 36, 58, 80, 100].map((x, i) => `<path d="M${x} 70 L${x + 4} 46 H${x + 14} L${x + 18} 70Z" fill="#f4efe4"/><path d="M${x + 9} 46 V28" stroke="#6fa56a" stroke-width="3"/><circle cx="${x + 9}" cy="26" r="9" fill="${['#e07890', '#f2c85a', '#a888d8', '#e07890', '#f2c85a'][i]}"/>`).join('');
export default (row) => shopB(row, {
  name: '꽃집', sub: 'FLOWER · 꽃다발 · 화분 · 꽃배달', seed: 94, wall: [240, 230, 222], roof: [176, 160, 160], door: [200, 224, 200], signBg: [214, 150, 176], canopy: [214, 134, 120], trim: P.ivory, stall: P.sage, shutter: P.sage, curtain: P.blush,
  icon: '<circle cx="28" cy="46" r="10" fill="#fff4c4"/>' + [0, 1, 2, 3, 4].map((i) => `<ellipse cx="${28 + Math.cos(i * 1.256) * 16}" cy="${46 + Math.sin(i * 1.256) * 16}" rx="9" ry="9" fill="#fffaf0"/>`).join(''), plate: '12-1', board: ['오늘의 꽃', '꽃다발 만원'], hours: '09:00~20:00', note: '꽃배달 가능', goodsL: L, goodsR: R,
  extra: (c) => {
    const { box, cylinder, M } = c, pk = col(c, 'pink', [238, 150, 172]), yl = col(c, 'yellow', [246, 214, 110]), vi = col(c, 'violet', [190, 160, 224]), wh = col(c, 'whiteflower', [250, 246, 236]);
    const z = c.zf + 0.3; bucket(c, c.ex - 0.8, z, [pk, yl, pk, wh, yl]); bucket(c, c.ex - 1.05, z + 0.05, [vi, wh, vi, pk]); bucket(c, c.ex + 0.95, z, [yl, wh, yl, pk]); bucket(c, c.ex + 1.2, z + 0.04, [pk, vi, wh]);
    // tiered wooden flower stand against the left window
    box(M.wood, c.ex - 2.0, 0.2, z, 0.7, 0.04, 0.4); box(M.wood, c.ex - 2.0, 0.5, z - 0.06, 0.7, 0.04, 0.26); box(M.wood, c.ex - 2.0, 0.8, z - 0.12, 0.7, 0.04, 0.14);
    for (const [y, zz] of [[0.28, z], [0.58, z - 0.06], [0.88, z - 0.12]]) for (let i = 0; i < 4; i++) { box(M.pot, c.ex - 2.2 + i * 0.14, y + 0.03, zz, 0.1, 0.08, 0.1); box([pk, yl, vi, wh][i], c.ex - 2.2 + i * 0.14, y + 0.11, zz, 0.1, 0.08, 0.1); }
    for (const s of [-1, 1]) { box(M.wood, c.ex - 2.0 + s * 0.32, 0.4, z - 0.06, 0.04, 0.8, 0.04); }
    // hanging baskets from the canopy edge
    for (const x of [-c.W / 2 + 0.7, -1.2, 1.4, c.W / 2 - 0.7]) { box(M.metal, x, 2.45, c.D / 2 - 0.12, 0.015, 0.3, 0.015); cylinder(M.pot, x, 2.25, c.D / 2 - 0.12, 0.13, 0.09, { seg: 8, res: 5 }); box(M.leaf2, x, 2.33, c.D / 2 - 0.12, 0.22, 0.06, 0.22); box(x > 0 ? pk : yl, x, 2.38, c.D / 2 - 0.12, 0.08, 0.06, 0.08); }
  } });
