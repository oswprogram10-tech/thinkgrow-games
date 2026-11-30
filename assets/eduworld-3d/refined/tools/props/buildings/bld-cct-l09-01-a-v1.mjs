// 생활문화센터: hip roof, brick-toned render, hanging banners, mural panel, notice board, flag, bench.
import { run, txt } from './_cct-lib.mjs';
import { PALETTE as P } from '../../style.mjs';
export default async function make(row) {
  return run(row, {
    wall: [236, 214, 192], wallKind: 'plaster', trim: P.ivory, roof: [160, 150, 170], accent: P.lilac, accent2: P.peach, door: P.navy, awning: [P.lilac, P.white],
    sign: { lines: [{ text: '생활문화센터', size: 58, color: '#6a5a92' }], border: '#b8a8d8' },
    atlas: [null, txt(128, 70, '문화센터 강좌', 32, '#fff') + `<rect x="30" y="90" width="196" height="5" fill="#cfc0e6"/>` + txt(128, 140, '캘리그라피', 26, '#eee') + txt(128, 186, '기타 · 요가 · 합창', 26, '#eee'),
      `${txt(128, 90, '동네 전시', 44, '#5a4a8a')}<rect x="60" y="120" width="136" height="90" fill="#fff" stroke="#5a4a8a" stroke-width="5"/><circle cx="100" cy="150" r="14" fill="#f2c4aa"/><path d="M68 205l40-40 30 28 24-20 28 32z" fill="#b2decd"/>`,
      `${txt(128, 92, '수강생', 44, '#a05a5a')}${txt(128, 152, '모집중', 44, '#a05a5a')}`],
    async extras(L) {
      const { M, bx, rng, cyl, wb, zf, xr, ex, wallH } = L;
      // two hanging banners with poles on the front wall edges
      for (const s of [-1, 1]) { const x = s * (xr - 0.25); wb('+z', M.METAL, x, 2.7, 0.14, 0.03, 0.03, 0.16); bx(s > 0 ? M.ACC : M.ACC2, x, 2.05, zf + 0.12, 0.3, 1.1, 0.02); bx(M.WHITE, x, 2.05, zf + 0.135, 0.18, 0.5, 0.01); }
      // flag pole with a flag at the front-left, notice board on a stand at right
      const fx = -xr + 0.3; cyl(M.METAL, fx, 1.6, zf + 0.35, 0.025, 3.2, 'y', 6); bx(M.RED, fx + 0.3, 2.85, zf + 0.35, 0.55, 0.36, 0.015); bx(M.WHITE, fx + 0.3, 2.85, zf + 0.35, 0.2, 0.2, 0.017);
      // mural panel on the east wall (painted shapes)
      for (const [u, y, c, w, h] of [[-0.6, 1.5, M.ACC2, 1.2, 1.0], [0.3, 1.7, M.SKY, 0.9, 1.3], [1.1, 1.4, M.FLOWER2, 0.8, 0.9], [-0.1, 2.2, M.GREEN2, 0.6, 0.5]]) wb('+x', c, u, y, 0.02, w, h, 0.02);
      wb('+x', M.WHITE, 0.3, 2.2, 0.05, 0.3, 0.3, 0.01);
      // bench + planters + bicycle rack
      for (let i = 0; i < 3; i++) { const x = ex + 1.0 + i * 0.25; cyl(M.METAL, x, 0.3, zf + 0.3, 0.015, 0.6, 'y', 6); } rng(ex + 0.9, ex + 1.7, 0.6, 0.63, zf + 0.29, zf + 0.31, M.METAL);
      rng(-xr + 1.3, -xr + 2.3, 0.0, 0.5, zf + 0.15, zf + 0.45, M.POT); bx(M.GREEN, -xr + 1.8, 0.72, zf + 0.3, 0.9, 0.35, 0.26); for (let i = 0; i < 4; i++) bx(i % 2 ? M.FLOWER : M.FLOWER2, -xr + 1.45 + i * 0.25, 0.95, zf + 0.3, 0.12, 0.12, 0.12);
      // paper lanterns hung in the windows? skip. Music-note emblem
      cyl(M.ACC, ex, wallH - 0.15, zf + 0.04, 0.0, 0.0, 'z', 3);
    },
  });
}
