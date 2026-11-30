import { shop } from './_cct.mjs';
import { PALETTE as P } from '../../style.mjs';
const hangers = [28, 50, 72, 94].map((x, i) => `<path d="M${x} 30 l-9 12 h18Z" fill="none" stroke="#9aa" stroke-width="2"/><path d="M${x - 8} 42 h16 l3 50 h-22Z" fill="${['#a9cbd6', '#f0dc9a', '#e8a0a0', '#b6d3a4'][i]}"/>`).join('');
const machine = `<rect x="18" y="26" width="92" height="74" rx="8" fill="#eef0f0"/><circle cx="64" cy="66" r="26" fill="#9ec3d4" stroke="#c9d2d6" stroke-width="6"/><circle cx="64" cy="66" r="14" fill="#cfe5ec"/><rect x="26" y="32" width="14" height="6" rx="3" fill="#b8c4c8"/>`;
export default (row) => shop(row, {
  name: '세탁소', sub: '드라이클리닝 · 수선', seed: 92, wall: [236, 238, 232], roof: [160, 156, 184], door: P.lilac, signBg: [110, 150, 176], awning: [P.sky, P.ivory], stall: P.sky, shutter: P.lilac,
  icon: '<path d="M10 80 L28 30 L46 80Z" fill="none" stroke="#fffaf0" stroke-width="6" stroke-linejoin="round"/><path d="M28 30 v-10 q0 -8 8 -8" fill="none" stroke="#fffaf0" stroke-width="5"/>', plate: '13-1', board: ['와이셔츠', '1,000원'], note: '일요일 휴무',
  goodsL: hangers, goodsR: machine,
  extra({ M, box, cylinder, F, fr, hx, zf, ex, side, wh }) {
    // a laundry rail with hung shirts at the right front corner, bag of laundry and a collection basket by the door
    const x = -side * (hx - 1.15);
    cylinder(M.metal, x, 1.0, zf + 0.13, 0.012, 0.8, { axis: 'x', seg: 8, res: 5 });
    for (const s of [-1, 1]) cylinder(M.metal, x + s * 0.4, 0.5, zf + 0.13, 0.012, 1.0, { seg: 8, res: 5 });
    for (let i = 0; i < 4; i++) box([M.lamp, M.shutter, M.red, M.step][i], x - 0.27 + i * 0.18, 0.78, zf + 0.13, 0.14, 0.4, 0.03);
    box(M.step, ex + side * -0.78, 0.3, zf + 0.12, 0.26, 0.28, 0.2);
  },
});
