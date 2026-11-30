import { shop } from './_cct.mjs';
import { PALETTE as P } from '../../style.mjs';
import { col } from './_mine.mjs';
const donut = (x, y, c, s) => `<circle cx="${x}" cy="${y}" r="13" fill="#e2b27a"/><circle cx="${x}" cy="${y - 1}" r="11" fill="${c}"/><circle cx="${x}" cy="${y - 1}" r="4" fill="#fbf0e0"/>` + (s ? [[-6, -6], [5, -5], [-5, 5], [6, 4]].map(([dx, dy], i) => `<rect x="${x + dx}" y="${y + dy}" width="3" height="1.6" fill="${['#fff', '#f2d27a', '#b6d3a4', '#c9b6e0'][i]}"/>`).join('') : '');
const L = `<rect x="8" y="84" width="112" height="6" fill="#e8d6b8"/>` + [24, 56, 88].map((x, i) => donut(x, 76, ['#f2b4c4', '#f4e0a0', '#a8764e'][i], i !== 2)).join('') + [24, 56, 88].map((x, i) => donut(x + 8, 48, ['#f6c8d4', '#c9b6e0', '#f2b4c4'][i], true)).join('') + `<rect x="8" y="58" width="112" height="5" fill="#e8d6b8"/>`;
const R = `<rect x="8" y="84" width="112" height="6" fill="#e8d6b8"/>` + [20, 52, 84].map((x, i) => donut(x, 76, ['#b6d3a4', '#f2b4c4', '#f0dc9a'][i], true)).join('') + `<rect x="92" y="30" width="26" height="40" rx="3" fill="#fffaf0" stroke="#d9a0a8" stroke-width="3"/><text x="105" y="50" font-family="WenQuanYi Zen Hei" font-size="12" fill="#c0615b" text-anchor="middle">갓 구운</text><text x="105" y="64" font-family="WenQuanYi Zen Hei" font-size="12" fill="#c0615b" text-anchor="middle">도넛</text>`;
export default (row) => shop(row, {
  name: '도넛가게', sub: 'DONUT · 커피 · 음료', seed: 99, wall: [250, 226, 218], roof: [190, 152, 156], door: P.peach, signBg: [236, 156, 176], awning: [[244, 176, 194], P.ivory], stall: P.blush, shutter: P.butter, trim: P.ivory, curtain: P.blush,
  icon: '<circle cx="34" cy="46" r="30" fill="#fff3e4"/><circle cx="34" cy="46" r="12" fill="#ec9cb0"/>', plate: '5-6', board: ['오늘의 도넛', '3개 5,000원'], hours: '08:00~21:00', note: '연중무휴', goodsL: L, goodsR: R, posterText: '신메뉴',
  extra: (c) => {
    const { M, box, cylinder } = c;
    // chimney on the roof (to the top of the catalog height)
    const cx = -c.W * 0.3, cz = -c.zf * 0.4, y0 = c.wh + 0.2; box(col(c, 'brick', [188, 128, 108]), cx, (y0 + c.h) / 2 - 0.02, cz, 0.34, c.h - y0, 0.34); box(M.trim, cx, c.h - 0.03, cz, 0.42, 0.06, 0.42);
    // bistro table and two stools on the right of the step
    const tx = c.ex + 1.05, tz = c.zf + 0.2;
    cylinder(M.white, tx, 0.62, tz, 0.17, 0.03, { seg: 12, res: 5 }); cylinder(M.metal, tx, 0.32, tz, 0.02, 0.6, { seg: 6, res: 5 }); cylinder(M.metal, tx, 0.02, tz, 0.12, 0.03, { seg: 10, res: 5 });
    const pk = col(c, 'pinkd', [242, 170, 190]); cylinder(pk, tx, 0.7, tz, 0.05, 0.03, { seg: 8, res: 5 });
    for (const s of [-1, 1]) { cylinder(pk, tx + s * 0.34, 0.34, tz, 0.11, 0.04, { seg: 10, res: 5 }); cylinder(M.metal, tx + s * 0.34, 0.17, tz, 0.015, 0.34, { seg: 6, res: 5 }); }
    // giant donut blade sign on the left corner above the awning
    const bx = -c.hx + 0.1, bz = c.zf + 0.14;
    box(M.metal, bx, 2.55, c.zf + 0.06, 0.03, 0.03, 0.16); cylinder(col(c, 'bladeP', [240, 158, 180]), bx, 2.5, bz, 0.2, 0.06, { axis: 'x', seg: 12, res: 5 }); cylinder(col(c, 'bladeH', [252, 240, 228]), bx, 2.5, bz, 0.07, 0.07, { axis: 'x', seg: 8, res: 5 });
  } });
