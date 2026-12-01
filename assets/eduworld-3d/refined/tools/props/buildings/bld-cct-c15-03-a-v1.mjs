import { shop } from './_cct.mjs';
import { PALETTE as P } from '../../style.mjs';
const balloons = [['#e8a0a0', 24, 44], ['#f0dc9a', 52, 34], ['#a9cbd6', 80, 46], ['#b6d3a4', 106, 36]].map(([c, x, y]) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="17" fill="${c}"/><path d="M${x} ${y + 17} q-4 20 2 40" fill="none" stroke="#9a9" stroke-width="2"/>`).join('');
const bear = `<circle cx="64" cy="58" r="26" fill="#d9b48a"/><circle cx="44" cy="36" r="10" fill="#d9b48a"/><circle cx="84" cy="36" r="10" fill="#d9b48a"/><circle cx="54" cy="54" r="3" fill="#5d4a3a"/><circle cx="74" cy="54" r="3" fill="#5d4a3a"/><ellipse cx="64" cy="66" rx="9" ry="7" fill="#f2dcc0"/><circle cx="64" cy="64" r="3" fill="#5d4a3a"/>`;
export default (row) => shop(row, {
  name: '소아청소년과 의원', sub: '예방접종 · 영유아검진', seed: 94, wall: [250, 232, 214], roof: [236, 176, 160], door: P.butter, signBg: [232, 150, 150], awning: [P.peach, P.ivory], stall: P.butter, shutter: P.mint, curtain: P.blush,
  icon: '<rect x="9" y="16" width="14" height="46" rx="3" fill="#fffaf0"/><rect x="-5" y="32" width="46" height="14" rx="3" fill="#fffaf0"/>', plate: '15-3', board: ['독감', '예방접종'], hours: '09:00~18:00', note: '토요일 오전',
  goodsL: balloons, goodsR: bear,
  extra({ M, box, cylinder, fr, hx, zf, ex, side }) {
    // a stroller parked by the wall and a tiny kids' bench; stickers are in the window pictures
    const x = -side * (hx - 1.3);
    box(M.red, x, 0.42, zf + 0.12, 0.3, 0.22, 0.2); box(M.metal, x, 0.62, zf + 0.12 - 0.08, 0.3, 0.03, 0.03);
    for (const s of [-1, 1]) cylinder(M.dark, x + s * 0.12, 0.08, zf + 0.12 + 0.0, 0.07, 0.03, { axis: 'z', seg: 8, res: 5 });
    fr.cel(ex + 0.62, 1.2, 0.015, 0.12, 0.12, 7);
  },
});
