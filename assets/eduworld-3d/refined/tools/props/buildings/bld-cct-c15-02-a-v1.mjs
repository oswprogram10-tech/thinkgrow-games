import { shop } from './_cct.mjs';
import { PALETTE as P } from '../../style.mjs';
const body = `<rect x="14" y="14" width="100" height="84" rx="6" fill="#fffaf0" opacity="0.85"/><path d="M64 26 c-14 -4 -24 8 -22 20 c2 14 14 18 22 32 c8 -14 20 -18 22 -32 c2 -12 -8 -24 -22 -20Z" fill="#e8a0a0"/><path d="M34 54 h20 l6 -12 l8 24 l6 -12 h20" fill="none" stroke="#fffaf0" stroke-width="4"/>`;
export default (row) => shop(row, {
  flat: true, roofSign: true, name: '내과 의원', sub: '내과 · 건강검진', seed: 95, wall: [236, 238, 240], roof: [158, 168, 184], door: P.sky, signBg: [100, 140, 176], awning: [P.sky, P.ivory], stall: P.sky, shutter: P.mint, curtain: P.sky,
  icon: '<rect x="9" y="16" width="14" height="46" rx="3" fill="#fffaf0"/><rect x="-5" y="32" width="46" height="14" rx="3" fill="#fffaf0"/>', plate: '15-2', board: ['건강검진', '접수'], hours: '09:00~18:00', note: '점심 13~14시',
  goodsL: body, goodsR: `<rect x="14" y="14" width="100" height="84" rx="6" fill="#fffaf0" opacity="0.85"/><circle cx="46" cy="56" r="18" fill="none" stroke="#7f9db5" stroke-width="6"/><path d="M46 38 v-14 M64 56 h30" stroke="#7f9db5" stroke-width="6"/><circle cx="98" cy="56" r="8" fill="#9ec3d4"/>`,
  extra({ M, box, cylinder, fr, hx, zf, ex, side }) {
    // a small ramp slope up to the step, a hand rail, and a brochure rack
    box(M.step, ex, 0.03, zf + 0.2, 1.3, 0.06, 0.06);
    box(M.metal, ex + side * 0.75, 0.55, zf + 0.15, 0.03, 0.03, 0.2); cylinder(M.metal, ex + side * 0.75, 0.3, zf + 0.22, 0.012, 0.6, { seg: 8, res: 5 });
    fr.cel(ex + 0.62, 1.2, 0.015, 0.12, 0.12, 7);
  },
});
