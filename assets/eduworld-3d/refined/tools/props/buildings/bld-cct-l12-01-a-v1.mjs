// 다목적 실내체육관: barrel-vault roof, cream render with a green band, big sign, ball emblem, clerestory windows, hoop, banners, bike racks.
import { run, txt } from './_cct-lib.mjs';
import { PALETTE as P } from '../../style.mjs';
export default async function make(row) {
  return run(row, {
    body: 'barrel', signW: 4.6, wallH: 2.95, wall: [240, 230, 206], trim: P.ivory, roof: [156, 192, 180], accent: P.teal, accent2: P.peach, door: P.teal, awning: [P.teal, P.white], winH: 1.2, winW: 1.7,
    sign: { lines: [{ text: '다목적 실내체육관', size: 54, color: '#3f7a76' }], border: '#8cc0b8' },
    atlas: [null, txt(128, 70, '체육관 이용', 34, '#fff') + `<rect x="30" y="90" width="196" height="5" fill="#9bd0c6"/>` + txt(128, 140, '배드민턴 · 농구', 28, '#eee') + txt(128, 186, '평일 06:00~22:00', 26, '#eee'),
      `${txt(128, 90, '배드민턴', 42, '#3f6a8a')}${txt(128, 150, '회원 모집', 38, '#3f6a8a')}<circle cx="128" cy="200" r="16" fill="#fff" stroke="#3f6a8a" stroke-width="4"/>`,
      `${txt(128, 92, '농구 교실', 42, '#a05a5a')}${txt(128, 152, '초등 2시', 36, '#a05a5a')}`],
    async extras(L) {
      const { M, bx, rng, cyl, wb, wd, zf, xr, ex, wallH, W, H, cfg } = L, col = L.col, arch = cfg.archY;
      // ball emblem high on the front: a basketball (disc with seams) between two pennants
      cyl(col('Ball', P.peach, 0.98), ex, 3.55, zf + 0.08, 0.5, 0.1, 'z', 14); bx(M.DARK, ex, 3.55, zf + 0.14, 0.04, 1.0, 0.02); bx(M.DARK, ex, 3.55, zf + 0.14, 1.0, 0.04, 0.02);
      cyl(M.DARK, ex - 0.3, 3.55, zf + 0.14, 0.01, 0.9, 'y', 4);
      // clerestory windows on both long walls near the eave
      for (const f of ['+x', '-x']) for (let i = 0; i < 5; i++) { const u = -3.2 + i * 1.6; wb(f, M.TRIM, u, 2.55, 0.03, 1.1, 0.5, 0.05); wd(f, M.GLASS, u, 2.55, 0.06, 1.0, 0.4); }
      for (let i = 0; i < 3; i++) { const x = -2.6 + i * 2.6 + ex; if (Math.abs(x - ex) > 0.1) {} }
      // green band around the base of the walls (front and sides)
      wb('+z', M.ACC, 0, 0.5, 0.01, 2 * xr, 0.32, 0.015); for (const f of ['+x', '-x']) wb(f, M.ACC, 0, 0.5, 0.01, 2 * L.zf, 0.32, 0.015);
      // hoop on the east wall: pole, backboard, rim, net
      const hx = xr + 0.1;
      wb('+x', M.WHITE, 3.0, 2.2, 0.2, 0.9, 0.6, 0.04); wb('+x', M.RED, 3.0, 2.0, 0.23, 0.3, 0.2, 0.01); wb('+x', M.METAL, 3.0, 1.9, 0.3, 0.3, 0.03, 0.2); wb('+x', M.WHITE, 3.0, 1.75, 0.3, 0.2, 0.2, 0.2);
      wb('+x', M.METAL, 3.0, 2.0, 0.1, 0.06, 0.06, 0.2);
      // banners on poles by the door and notice board, flagpole
      for (const s of [-1, 1]) { const x = ex + s * 2.4; wb('+z', M.METAL, x, 1.7, 0.1, 0.03, 2.2, 0.05); wb('+z', s > 0 ? M.ACC : M.ACC2, x + s * 0.0, 1.5, 0.15, 0.4, 1.2, 0.02); }
      // bike rack and a scoreboard-like info sign on a stand
      for (let i = 0; i < 4; i++) { const x = -xr + 0.7 + i * 0.3; cyl(M.METAL, x, 0.3, zf + 0.3, 0.015, 0.6, 'y', 6); } rng(-xr + 0.6, -xr + 1.5, 0.6, 0.63, zf + 0.29, zf + 0.31, M.METAL);
      // roof vents / skylights along the vault
      for (const x of [-2.5, 0, 2.5]) bx(M.TRIM, x, arch(x) - 0.08, 0, 0.9, 0.2, 0.5);
    },
  });
}
