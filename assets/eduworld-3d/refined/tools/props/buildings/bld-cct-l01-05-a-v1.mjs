// 그림책도서관: hip roof in warm peach/butter, round colourful windows feel; storybook sign, bunting, rabbit statue, picture-book display.
import { run, txt } from './_cct-lib.mjs';
import { PALETTE as P } from '../../style.mjs';
export default async function make(row) {
  return run(row, {
    wall: P.butter, trim: P.ivory, roof: [150, 190, 180], accent: P.mint, accent2: P.peach, door: P.blush, awning: [P.peach, P.white], glass: [190, 214, 226],
    sign: { lines: [{ text: '그림책도서관', size: 58, color: '#c07a6a' }], paper: '#fff6e0', border: '#f0b8a0' },
    atlas: [null, txt(128, 70, '오늘의 그림책', 32, '#fff') + `<rect x="30" y="90" width="196" height="5" fill="#f2c4aa"/>` + txt(128, 140, '구연동화 11:00', 28, '#f4eadc') + txt(128, 190, '아기 책놀이 15:00', 28, '#f4eadc'),
      `${txt(128, 90, '그림책', 48, '#c0605a')}<circle cx="128" cy="170" r="42" fill="#fff" stroke="#c0605a" stroke-width="6"/><circle cx="114" cy="160" r="6" fill="#c0605a"/><circle cx="142" cy="160" r="6" fill="#c0605a"/><path d="M110 184q18 16 36 0" fill="none" stroke="#c0605a" stroke-width="5"/>`,
      `${txt(128, 90, '어린이', 44, '#4a7a9a')}${txt(128, 150, '책 잔치', 44, '#4a7a9a')}<path d="M80 190h96" stroke="#4a7a9a" stroke-width="6"/>`],
    async extras(L) {
      const { M, bx, rng, cyl, wb, zf, xr, ex, wallH, W } = L;
      // pennant bunting along the eave line over the front
      const cols = [M.ACC, M.ACC2, M.FLOWER2, M.SKY, M.FLOWER, M.GREEN2];
      for (let i = 0; i < 14; i++) { const x = -xr + 0.35 + i * ((2 * xr - 0.7) / 13), sag = 0.1 * Math.sin((i / 13) * Math.PI); const p = bx(cols[i % 6], 0, 0, 0, 0.2, 0.26, 0.02); L.transform(p, { rotZ: 45 }); L.transform(p, { move: [x, wallH + 0.0 - sag, zf + 0.07] }); }
      bx(M.METAL, 0, wallH + 0.05, zf + 0.06, 2 * xr, 0.015, 0.015);
      // rabbit statue by the steps: body, head, ears, tail
      const rx = ex - 1.9, rz = zf + 0.3;
      rng(rx - 0.22, rx + 0.22, 0.0, 0.1, rz - 0.2, rz + 0.2, M.CONC);
      L.roundedBox(M.WHITE, rx, 0.38, rz, 0.4, 0.5, 0.34, 0.1); L.roundedBox(M.WHITE, rx, 0.72, rz + 0.04, 0.28, 0.26, 0.26, 0.08);
      for (const s of [-1, 1]) { bx(M.WHITE, rx + s * 0.07, 0.98, rz + 0.02, 0.07, 0.3, 0.05); bx(M.ACC2, rx + s * 0.07, 0.98, rz + 0.05, 0.035, 0.22, 0.01); }
      bx(M.DARK, rx - 0.06, 0.74, rz + 0.18, 0.03, 0.03, 0.02); bx(M.DARK, rx + 0.06, 0.74, rz + 0.18, 0.03, 0.03, 0.02); bx(M.ACC2, rx, 0.69, rz + 0.18, 0.04, 0.03, 0.02);
      bx(M.WHITE, rx, 0.3, rz - 0.2, 0.12, 0.12, 0.1);
      // big storybook display: an open book on a stand with coloured pages
      const sx = xr - 1.2, sz = zf + 0.3;
      rng(sx - 0.03, sx + 0.03, 0.0, 0.5, sz - 0.03, sz + 0.03, M.METAL);
      for (const s of [-1, 1]) { const p = bx(M.WHITE, 0, 0, 0, 0.42, 0.04, 0.34); L.transform(p, { rotZ: s * -12 }); L.transform(p, { move: [sx + s * 0.21, 0.56, sz] }); }
      bx(M.RED, sx, 0.53, sz, 0.04, 0.04, 0.36);
      for (let i = 0; i < 3; i++) { bx(cols[(i + 2) % 6], sx - 0.3 + i * 0.1, 0.59, sz + 0.0, 0.08, 0.03, 0.2); bx(cols[(i + 4) % 6], sx + 0.12 + i * 0.1, 0.59, sz, 0.08, 0.03, 0.2); }
      // star and moon cut-outs on the wall above the windows
      for (const [dx, c] of [[-2.2, M.FLOWER2], [2.2, M.FLOWER2]]) { const p = bx(c, 0, 0, 0, 0.3, 0.3, 0.03); L.transform(p, { rotZ: 45 }); L.transform(p, { move: [dx, 2.55, zf + 0.03] }); }
      cyl(M.FLOWER2, -2.2, 2.55, zf + 0.05, 0.16, 0.02, 'z', 8); 
    },
  });
}
