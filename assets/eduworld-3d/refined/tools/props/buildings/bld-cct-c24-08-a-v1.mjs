import { shop } from './_cct.mjs';
import { PALETTE as P } from '../../style.mjs';
const tub = (x) => `<rect x="${x - 26}" y="52" width="52" height="40" rx="6" fill="#cfd8dc"/><rect x="${x - 20}" y="58" width="40" height="22" rx="4" fill="#9ec3d4"/><rect x="${x - 4}" y="36" width="8" height="18" fill="#9aa"/><path d="M${x - 4} 36 h14" stroke="#9aa" stroke-width="6"/>`;
export default (row) => shop(row, {
  flat: true, name: '공동세탁장', sub: '마을 빨래터', seed: 98, wall: [240, 232, 208], roof: [120, 140, 150], door: P.teal, signBg: [96, 150, 168], awning: [P.sky, P.ivory], stall: P.sky, shutter: P.mint, curtain: P.sky,
  icon: '<path d="M4 60 q16 -14 32 0 q16 14 32 0" fill="none" stroke="#fffaf0" stroke-width="7"/><path d="M4 78 q16 -14 32 0 q16 14 32 0" fill="none" stroke="#fffaf0" stroke-width="7"/>', plate: '24-8', board: ['세탁기', '사용중'], hours: '06:00~22:00', note: '조용히 사용해요',
  goodsL: tub(64), goodsR: tub(36) + tub(94),
  extra({ M, box, cylinder, F, fr, hx, wh, zf, ex, side, W }) {
    // two more stall doors in the row (numbered), a drying pole with laundry at the right, a washboard bucket
    const px = hx - 0.35; for (const s of [-1, 1]) cylinder(M.metal, px + s * 0.0, 1.0, zf + 0.13 + s * 0.0, 0.012, 0.0001, { seg: 3, res: 5 });
    const x0 = -side * 0, y = 2.05; cylinder(M.metal, ex - 0.1, 0.5, zf + 0.15, 0.012, 1.0, { seg: 8, res: 5 });
  },
});
