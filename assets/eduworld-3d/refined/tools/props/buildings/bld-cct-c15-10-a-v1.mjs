import { shop } from './_cct.mjs';
import { PALETTE as P } from '../../style.mjs';
import { roofTank, col } from './_mine.mjs';
const box = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" stroke="#fff" stroke-width="2"/><rect x="${x}" y="${y + h * 0.35}" width="${w}" height="${h * 0.22}" fill="#6fb59a"/>`;
const L = [box(8, 76, 24, 24, '#f4f0e6'), box(34, 70, 22, 30, '#e8f0f4'), box(58, 78, 22, 22, '#f4f0e6'), box(84, 66, 20, 34, '#e8f0f4')].join('') + `<rect x="10" y="36" width="100" height="5" fill="#d9c7a8"/>` + [14, 34, 54, 74].map((x, i) => `<rect x="${x}" y="22" width="14" height="14" rx="3" fill="${['#e8a0a0', '#a9cbd6', '#f0dc9a', '#b6d3a4'][i]}"/>`).join('');
const R = [`<rect x="12" y="52" width="14" height="48" rx="5" fill="#a9cbd6"/><rect x="14" y="44" width="10" height="9" fill="#fff"/>`, `<rect x="34" y="60" width="18" height="40" rx="5" fill="#b6d3a4"/>`, `<rect x="60" y="50" width="16" height="50" rx="5" fill="#f0dc9a"/>`, `<rect x="84" y="62" width="30" height="38" rx="4" fill="#fff" stroke="#6fb59a" stroke-width="3"/><path d="M99 70 v22 M88 81 h22" stroke="#6fb59a" stroke-width="6"/>`].join('');
export default (row) => shop(row, {
  name: '약국', sub: '처방조제 · 일반의약품', seed: 97, wall: [236, 244, 244], roof: [156, 176, 190], door: P.mint, signBg: [104, 176, 150], awning: [[120, 186, 160], P.ivory], stall: P.mint, shutter: P.mint,
  icon: '<rect x="20" y="8" width="16" height="76" rx="4" fill="#fffaf0"/><rect x="-10" y="38" width="76" height="16" rx="4" fill="#fffaf0"/>'.replace(/x="-10"/, 'x="-10"'), plate: '15-10', board: ['처방전', '접수 · 조제'], hours: '09:00~19:00', note: '토 ~13:00', goodsL: L, goodsR: R, posterText: '건강상담',
  extra: (c) => {
    roofTank(c, -c.W * 0.25, -c.zf * 0.78);
    const gr = col(c, 'cross', [96, 184, 150]), wt = col(c, 'crossw', [250, 252, 248]);
    // projecting green cross sign on the right of the signboard
    const x = c.hx - 0.2, y = 2.5, z = c.zf + 0.12;
    c.box(c.M.metal, x, y + 0.34, z - 0.06, 0.03, 0.03, 0.2); c.box(gr, x, y, z, 0.34, 0.1, 0.07); c.box(gr, x, y, z, 0.1, 0.34, 0.07); c.box(wt, x, y, z + 0.04, 0.2, 0.04, 0.012); c.box(wt, x, y, z + 0.04, 0.04, 0.2, 0.012);
    // accessible ramp rail beside the step and a small medicine-info stand
    for (const s of [-1, 1]) c.box(c.M.metal, c.ex + s * 0.72, 0.45, c.zf + 0.18, 0.025, 0.9, 0.025);
    c.box(c.M.metal, c.ex - 0.72, 0.9, c.zf + 0.18, 0.025, 0.025, 0.04); c.box(c.M.metal, c.ex + 0.72, 0.9, c.zf + 0.18, 0.025, 0.025, 0.04);
    c.box(c.M.white, c.ex - 1.45, 0.45, c.zf + 0.15, 0.4, 0.9, 0.24); c.box(gr, c.ex - 1.45, 0.78, c.zf + 0.275, 0.3, 0.2, 0.012); c.box(c.M.dark, c.ex - 1.45, 0.3, c.zf + 0.275, 0.3, 0.3, 0.012);
  } });
