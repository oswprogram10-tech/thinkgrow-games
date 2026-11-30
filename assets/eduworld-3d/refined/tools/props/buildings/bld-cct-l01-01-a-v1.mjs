// 공공도서관: hip roof, cream render, sage trim; book-shaped sign, book-return box, banners, reading bench, book cart.
import { run, hex, txt } from './_cct-lib.mjs';
import { PALETTE as P } from '../../style.mjs';

export default async function make(row) {
  return run(row, {
    wall: P.cream, roof: [172, 138, 122], accent: P.sage, accent2: P.blush, door: P.teal, awning: [P.sage, P.white],
    sign: { lines: [{ text: '공공도서관', size: 62, color: '#4f7a68' }], border: '#9bc0ac' },
    atlas: [null, `<g transform="translate(128,0)">${txt(0, 62, '도서관 이용안내', 28, '#fff')}</g>` + `<rect x="30" y="80" width="196" height="5" fill="#b2decd"/>` + txt(128, 128, '평일 09:00~21:00', 26, '#e8e2d4') + txt(128, 172, '주말 09:00~18:00', 26, '#e8e2d4') + txt(128, 220, '월요일 휴관', 24, '#f0b0b0'),
      `${txt(128, 90, '독서의 달', 42, '#4a6a8a')}<path d="M70 130h116v70H70z" fill="#fff" stroke="#4a6a8a" stroke-width="5"/><path d="M128 130v70" stroke="#4a6a8a" stroke-width="5"/>`,
      `${txt(128, 92, '책 읽는', 40, '#a05a5a')}${txt(128, 150, '우리 동네', 40, '#a05a5a')}<path d="M90 190l38 24 38-24" fill="none" stroke="#a05a5a" stroke-width="6"/>`],
    async extras(L) {
      const { M, bx, rng, cyl, wb, zf, xr, ex, hex, wallH } = L, col = L.col;
      // book-return box (a mailbox-like drop) beside the door
      const bxX = ex + 1.1;
      wb('+z', M.ACC, bxX + 1.2, 1.0, 0.18, 0.5, 0.8, 0.3); wb('+z', M.DARK, bxX + 1.2, 1.2, 0.34, 0.3, 0.05, 0.02); wb('+z', M.WHITE, bxX + 1.2, 0.8, 0.34, 0.34, 0.14, 0.02);
      rng(bxX + 0.98, bxX + 1.42, 0.0, 0.3, zf + 0.0, zf + 0.34, M.CONC);
      // book emblem on the wall above the windows (two open pages)
      for (const s of [-1, 1]) { const p = bx(M.WHITE, 0, 0, 0, 0.55, 0.42, 0.04); L.transform(p, { rotZ: s * 8 }); L.transform(p, { move: [ex + s * 0.29, wallH - 0.28, zf + 0.04] }); }
      bx(M.ACC, ex, wallH - 0.28, zf + 0.045, 0.05, 0.46, 0.04);
      // book cart: a trolley with colourful book spines
      const cx = -xr + 0.9, cz = zf + 0.25;
      rng(cx - 0.55, cx + 0.55, 0.28, 0.33, cz - 0.2, cz + 0.2, M.WOODL);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cyl(M.CHAR, cx + sx * 0.5, 0.08, cz + sz * 0.17, 0.08, 0.04, 'x', 8); rng(cx + sx * 0.5 - 0.015, cx + sx * 0.5 + 0.015, 0.1, 0.9, cz + sz * 0.19, cz + sz * 0.2, M.METAL); }
      rng(cx - 0.55, cx + 0.55, 0.6, 0.64, cz - 0.2, cz + 0.2, M.WOODL);
      const cols = [M.RED, M.SKY, M.ACC, M.FLOWER2, M.ACC2, M.GREEN2];
      for (let i = 0; i < 12; i++) { const x = cx - 0.5 + i * 0.09, h = 0.18 + (i * 7 % 4) * 0.03; rng(x, x + 0.07, 0.33, 0.33 + h, cz - 0.14, cz + 0.1, cols[i % 6]); }
      for (let i = 0; i < 8; i++) { const x = cx - 0.45 + i * 0.12, h = 0.2 + (i * 5 % 3) * 0.04; rng(x, x + 0.09, 0.64, 0.64 + h, cz - 0.14, cz + 0.1, cols[(i + 2) % 6]); }
      // bench with a reading lamp post
      cyl(M.CHAR, xr - 1.6, 1.1, zf + 0.3, 0.025, 2.2, 'y', 6); bx(M.WHITE, xr - 1.6, 2.2, zf + 0.3, 0.3, 0.16, 0.3); bx(col('Lamp2', P.butter, 1.05), xr - 1.6, 2.1, zf + 0.3, 0.2, 0.04, 0.2);
      // little free-library bookshelf on the east wall
      wb('+x', M.WOODL, -1.9, 0.8, 0.12, 0.6, 1.0, 0.22); for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) wb('+x', cols[(i + k) % 6], -1.9 - 0.2 + i * 0.12, 0.45 + k * 0.28, 0.22, 0.08, 0.2, 0.06);
      L.win; // (windows already)
    },
  });
}
