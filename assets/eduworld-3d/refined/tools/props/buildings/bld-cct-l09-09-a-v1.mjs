// 노인문화센터: hip roof, soft sage and cream, wheelchair ramp with handrail, benches, big-print sign, hanging flower baskets, notice board.
import { run, txt } from './_cct-lib.mjs';
import { PALETTE as P } from '../../style.mjs';
export default async function make(row) {
  return run(row, {
    wall: [244, 230, 204], trim: P.ivory, roof: [168, 150, 124], accent: P.sage, accent2: P.butter, door: P.sage, awning: [P.butter, P.white], glass: [186, 210, 214],
    sign: { lines: [{ text: '노인문화센터', size: 60, color: '#6a7a4a' }], paper: '#fffbe8', border: '#b8c890' },
    atlas: [null, txt(128, 70, '어르신 프로그램', 30, '#fff') + `<rect x="30" y="90" width="196" height="5" fill="#cfe0b0"/>` + txt(128, 140, '건강체조 10:00', 28, '#f2ecd8') + txt(128, 186, '노래교실 14:00', 28, '#f2ecd8'),
      `${txt(128, 90, '건강 체조', 44, '#6a7a4a')}${txt(128, 150, '매주 월 수', 36, '#6a7a4a')}<circle cx="128" cy="200" r="22" fill="#e8b890"/>`,
      `${txt(128, 92, '어르신', 44, '#a07a4a')}${txt(128, 152, '쉼터', 44, '#a07a4a')}`],
    async extras(L) {
      const { M, bx, rng, cyl, wb, zf, xr, ex, wallH } = L;
      // ramp on the right of the steps with a handrail (low slope), kept within z+0.45
      const rxs = ex + 1.2, rxe = ex + 3.0; { const p = bx(M.CONC, 0, 0, 0, rxe - rxs, 0.08, 0.42); L.transform(p, { rotZ: -3 }); L.transform(p, { move: [(rxs + rxe) / 2, 0.15, zf + 0.22] }); }
      rng(rxs, rxe, 0.0, 0.1, zf + 0.0, zf + 0.43, M.CONC);
      for (let i = 0; i < 5; i++) { const x = rxs + 0.1 + i * 0.4; cyl(M.METAL, x, 0.55, zf + 0.42, 0.02, 0.8, 'y', 6); }
      rng(rxs, rxe, 0.92, 0.95, zf + 0.405, zf + 0.435, M.METAL);
      // grab rails by the door
      for (const s of [-1, 1]) wb('+z', M.METAL, ex + s * 0.85, 1.0, 0.09, 0.03, 0.9, 0.03);
      // hanging flower baskets under the eave
      for (const s of [-1, 1]) { const x = s * 1.5; cyl(M.METAL, x, 2.3, zf + 0.35, 0.01, 0.5, 'y', 6); cyl(M.POT, x, 2.0, zf + 0.35, 0.14, 0.16, 'y', 10); bx(M.GREEN, x, 2.12, zf + 0.35, 0.26, 0.12, 0.26); bx(M.FLOWER, x + 0.05, 2.2, zf + 0.35, 0.1, 0.1, 0.1); bx(M.FLOWER2, x - 0.07, 2.2, zf + 0.38, 0.09, 0.09, 0.09); }
      // two benches with armrests
      for (const bxp of [-xr + 0.9, -xr + 2.1]) { rng(bxp - 0.45, bxp + 0.45, 0.42, 0.47, zf + 0.15, zf + 0.45, M.WOODL); rng(bxp - 0.45, bxp + 0.45, 0.5, 0.85, zf + 0.12, zf + 0.15, M.WOODL); for (const s of [-1, 1]) { rng(bxp + s * 0.43 - 0.02, bxp + s * 0.43 + 0.02, 0.0, 0.62, zf + 0.15, zf + 0.45, M.METAL); } }
      // walking cane stand and a potted plant
      cyl(M.POT, xr - 0.3, 0.25, zf + 0.35, 0.2, 0.5, 'y', 10); bx(M.GREEN, xr - 0.3, 0.75, zf + 0.35, 0.4, 0.5, 0.4); bx(M.GREEN2, xr - 0.3, 1.1, zf + 0.35, 0.26, 0.3, 0.26);
      // heart emblem
      for (const s of [-1, 1]) { const p = bx(M.RED, 0, 0, 0, 0.26, 0.26, 0.03); L.transform(p, { rotZ: 45 }); L.transform(p, { move: [-xr + 0.55, wallH - 0.5, zf + 0.03] }); } cyl(M.RED, -xr + 0.5, wallH - 0.35, zf + 0.04, 0.09, 0.02, 'z', 8); cyl(M.RED, -xr + 0.62, wallH - 0.35, zf + 0.04, 0.09, 0.02, 'z', 8);
    },
  });
}
