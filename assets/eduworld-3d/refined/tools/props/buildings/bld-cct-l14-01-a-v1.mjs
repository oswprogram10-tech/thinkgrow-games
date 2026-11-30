// 실내수영장: barrel-vault roof in sky blue, blue tile band, wave sign, lifebuoy, tall windows, shower, palm planters, towel rail.
import { run, txt } from './_cct-lib.mjs';
import { PALETTE as P } from '../../style.mjs';
export default async function make(row) {
  return run(row, {
    body: 'barrel', signW: 4.6, wallH: 2.95, wall: [242, 238, 226], trim: P.ivory, roof: [150, 196, 218], accent: P.sky, accent2: P.mint, door: P.navy, awning: [[120, 170, 208], P.white], glass: [170, 214, 226], winH: 1.3, winW: 1.7,
    sign: { lines: [{ text: '실내수영장', size: 62, color: '#4a7aa8' }], border: '#9ec4e0' },
    atlas: [null, txt(128, 70, '수영장 이용', 34, '#fff') + `<rect x="30" y="90" width="196" height="5" fill="#a8d0ea"/>` + txt(128, 140, '수영모 필수', 28, '#eee') + txt(128, 186, '샤워 후 입장', 28, '#eee'),
      `${txt(128, 80, '어린이', 42, '#3f7aa8')}${txt(128, 130, '수영 강습', 38, '#3f7aa8')}<path d="M40 190q22-24 44 0t44 0 44 0 44 0" fill="none" stroke="#6aa8d8" stroke-width="9"/>`,
      `${txt(128, 92, '자유수영', 42, '#3a8a8a')}${txt(128, 152, '13:00~', 38, '#3a8a8a')}<path d="M40 200q22-24 44 0t44 0 44 0 44 0" fill="none" stroke="#7acaca" stroke-width="9"/>`],
    async extras(L) {
      const { M, bx, rng, cyl, wb, wd, zf, xr, ex, wallH, W, H, cfg } = L, col = L.col, arch = cfg.archY;
      // wave emblem high on the front: three stacked blue waves (boxes) and a sun disc
      cyl(col('Sun', P.butter, 1.05), ex, 3.75, zf + 0.06, 0.3, 0.05, 'z', 12);
      for (const [i, c] of [[0, [140, 190, 224]], [1, [110, 168, 210]], [2, [150, 204, 226]]]) { for (let k = -3; k <= 3; k++) { const p = bx(col('Wave' + i, c, 1), 0, 0, 0, 0.3, 0.12, 0.03); L.transform(p, { rotZ: k % 2 ? 18 : -18 }); L.transform(p, { move: [ex + k * 0.26, 3.2 - i * 0.2, zf + 0.04] }); } }
      // blue tile band along the base
      const T = col('BlueTile', [140, 190, 214], 1); wb('+z', T, 0, 0.5, 0.01, 2 * xr, 0.36, 0.015); for (const f of ['+x', '-x']) wb(f, T, 0, 0.5, 0.01, 2 * L.zf, 0.36, 0.015);
      // lifebuoy ring on the front wall right of the door: red/white segments
      const lx = ex + 1.3; cyl(M.RED, lx, 1.55, zf + 0.06, 0.3, 0.06, 'z', 14); cyl(M.WHITE, lx, 1.55, zf + 0.09, 0.2, 0.03, 'z', 14); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; bx(M.WHITE, lx + Math.cos(a) * 0.25, 1.55 + Math.sin(a) * 0.25, zf + 0.095, 0.1, 0.1, 0.03); } cyl(M.CONC, lx, 1.55, zf + 0.04, 0.1, 0.03, 'z', 8);
      // tall side windows (pool hall) both long walls, with blue trim
      for (const f of ['+x', '-x']) for (let i = 0; i < 4; i++) { const u = -3.3 + i * 2.2; wb(f, M.TRIM, u, 2.0, 0.03, 1.2, 1.0, 0.05); wd(f, M.GLASS, u, 2.0, 0.06, 1.1, 0.9); wb(f, M.TRIM, u, 2.0, 0.085, 0.04, 0.9, 0.03); }
      // outdoor shower on the east wall + towel rail with towels
      wb('+x', M.METAL, -1.2, 1.2, 0.1, 0.04, 2.2, 0.04); wb('+x', M.METAL, -1.2, 2.25, 0.24, 0.04, 0.04, 0.3); cyl(M.METAL, xr + 0.35, 2.2, -1.2, 0.07, 0.04, 'y', 8); rng(xr, xr + 0.5, 0.0, 0.03, -1.7, -0.7, M.SKY);
      wb('+z', M.METAL, -xr + 1.4, 1.35, 0.2, 1.2, 0.03, 0.03); for (const [i, c] of [[0, M.ACC], [1, M.ACC2], [2, M.FLOWER2]]) wb('+z', c, -xr + 0.95 + i * 0.4, 1.0, 0.2, 0.32, 0.7, 0.04);
      // palm-like planters
      for (const s of [-1, 1]) { const px = ex + s * 1.0 + (s > 0 ? 0.9 : -0.9), pz = zf + 0.3; cyl(M.POT, px, 0.22, pz, 0.2, 0.4, 'y', 10); cyl(M.GREEN, px, 0.8, pz, 0.04, 0.8, 'y', 6); for (let k = 0; k < 4; k++) { const p = bx(M.GREEN, 0, 0, 0, 0.5, 0.03, 0.12); L.transform(p, { rotY: k * 45, rotZ: -15 }); L.transform(p, { move: [px, 1.22, pz] }); } }
      // roof vents on the vault top
      for (const x of [-2.5, 0, 2.5]) bx(M.TRIM, x, arch(x) - 0.08, 0, 0.9, 0.2, 0.5);
      cyl(M.WHITE, 3.5, arch(3.5) + 0.05, -1.5, 0.12, 0.5, 'y', 8);
    },
  });
}
