// 실내놀이터: flat roof with parapet, peach render, colourful dots and murals, toy blocks on the roof, slide and rocking horse outside, balloons.
import { run, txt } from './_cct-lib.mjs';
import { PALETTE as P } from '../../style.mjs';
export default async function make(row) {
  return run(row, {
    body: 'flat', ov: 0.35, wallH: 3.3, noTank: true, wall: [248, 224, 204], trim: P.ivory, roof: [206, 202, 196], accent: P.mint, accent2: P.butter, door: P.blush, awning: [P.blush, P.white], glass: [186, 214, 226],
    sign: { lines: [{ text: '실내놀이터', size: 64, color: '#d0705a' }], paper: '#fff6dc', border: '#f2b0a0' },
    atlas: [null, txt(128, 70, '놀이터 이용', 34, '#fff') + `<rect x="30" y="90" width="196" height="5" fill="#f2c0b0"/>` + txt(128, 140, '보호자 동반', 28, '#eee') + txt(128, 186, '양말 착용', 28, '#eee'),
      `${txt(128, 92, '볼풀장', 48, '#4a8aa8')}<circle cx="80" cy="170" r="22" fill="#f0a0a0"/><circle cx="128" cy="170" r="22" fill="#f0d070"/><circle cx="176" cy="170" r="22" fill="#90c8e0"/>`,
      `${txt(128, 92, '생일파티', 46, '#a05a8a')}${txt(128, 152, '예약 환영', 38, '#a05a8a')}`],
    async extras(L) {
      const { M, bx, rng, cyl, wb, wd, zf, xr, ex, wallH, W, H } = L, col = L.col;
      const cols = [M.RED, M.SKY, M.ACC, M.FLOWER2, M.ACC2, M.GREEN2, M.FLOWER];
      // coloured dots on the front wall (ball-pit feel) and a painted band
      [[-2.4, 2.75], [-2.0, 2.4], [2.4, 2.75], [2.0, 2.4], [-2.6, 2.2], [2.6, 2.2]].forEach(([x, y], i) => cyl(cols[i % 7], x, y, zf + 0.025, 0.2 - (i % 2) * 0.05, 0.03, 'z', 10));
      for (let i = 0; i < 9; i++) wb('+z', cols[i % 7], -xr + 0.3 + i * ((2 * xr - 0.6) / 8), 0.48, 0.01, 0.4, 0.3, 0.012);
      // toy blocks on the roof (a stacked pyramid) and ABC letters
      const ty = wallH + 0.14 + 0.1;
      [[xr - 1.4, 0], [xr - 0.9, 0], [xr - 0.4, 0]].forEach(([x, k], i) => bx(cols[i], x, ty + 0.1 + k * 0.4, zf - 1.5, 0.4, 0.4, 0.4));
      // mural on the east wall: sun, house, tree
      wb('+x', M.FLOWER2, -1.0, 2.2, 0.02, 0.6, 0.6, 0.02); wb('+x', M.SKY, 1.0, 1.5, 0.02, 1.4, 1.0, 0.02); wb('+x', M.RED, 1.0, 2.2, 0.03, 0.9, 0.4, 0.02); wb('+x', M.GREEN, -0.9, 1.1, 0.03, 0.5, 0.7, 0.02); wb('+x', M.WOOD, -0.9, 0.7, 0.03, 0.12, 0.3, 0.02);
      // slide next to the building (west side, front): a ladder tower and a curved chute (tilted slab)
      const sx = -xr - 0.0, sz = zf - 0.4;
      // rocking horse and balloons by the door
      const hx = ex - 2.0, hz = zf + 0.12;
      rng(hx - 0.2, hx + 0.2, 0.0, 0.03, hz - 0.2, hz + 0.2, M.METAL); L.roundedBox(M.ACC2, hx, 0.45, hz, 0.2, 0.34, 0.5, 0.06); L.roundedBox(M.ACC2, hx, 0.65, hz + 0.22, 0.14, 0.26, 0.16, 0.05); bx(M.ACC2, hx, 0.8, hz + 0.25, 0.05, 0.12, 0.08); bx(M.DARK, hx, 0.7, hz + 0.3, 0.03, 0.03, 0.02);
      for (const s of [-1, 1]) { const p = bx(M.WOODL, 0, 0, 0, 0.04, 0.04, 0.5); L.transform(p, { rotX: s * 20 }); L.transform(p, { move: [hx, 0.2, hz + s * 0.15] }); }
      for (let i = 0; i < 4; i++) { const x = ex + 1.6 + i * 0.18, y = 1.2 + (i % 2) * 0.25; cyl(cols[i], x, y, zf + 0.35 - (i % 2) * 0.1, 0.12, 0.02, 'z', 10); L.cylinder(cols[i], x, y, zf + 0.35 - (i % 2) * 0.1, 0.11, 0.2, { axis: 'y', seg: 8, res: 5 }); bx(M.METAL, x, y - 0.6, zf + 0.35 - (i % 2) * 0.1, 0.008, 1.0, 0.008); }
      cyl(M.METAL, ex + 1.6, 0.3, zf + 0.3, 0.012, 0.6, 'y', 6);
      // slide: ladder + platform + chute at the west side wall
      const lx = -xr - 0.1, lz = 0.0;
      rng(lx - 0.15, lx + 0.15, 0.0, 1.1, lz - 0.6, lz - 0.55, M.ACC); rng(lx - 0.15, lx + 0.15, 0.0, 1.1, lz - 0.1, lz - 0.05, M.ACC); rng(lx - 0.15, lx + 0.15, 1.05, 1.12, lz - 0.6, lz - 0.05, M.RED);
      for (let i = 1; i <= 4; i++) rng(lx - 0.15, lx + 0.15, i * 0.22, i * 0.22 + 0.03, lz - 0.6, lz - 0.05, M.WOODL);
      { const p = bx(M.SKY, 0, 0, 0, 0.34, 0.04, 1.65); L.transform(p, { rotX: 39 }); L.transform(p, { move: [lx, 0.6, lz + 0.55] }); for (const s2 of [-1, 1]) { const q = bx(M.SKY, 0, 0, 0, 0.03, 0.08, 1.65); L.transform(q, { rotX: 39 }); L.transform(q, { move: [lx + s2 * 0.17, 0.64, lz + 0.55] }); } }
    },
  });
}
