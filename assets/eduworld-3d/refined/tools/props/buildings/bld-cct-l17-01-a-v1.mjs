// 국립공원 방문자센터: timber cabin, gable roof, log porch, stone chimney, trail map board, bear statue, mountain emblem, signpost.
import { run, txt } from './_cct-lib.mjs';
import { PALETTE as P } from '../../style.mjs';
export default async function make(row) {
  return run(row, {
    body: 'gable', ov: 0.3, wallH: 2.75, wallKind: 'siding', wall: [214, 178, 134], trim: P.ivory, roof: [128, 156, 140], accent: P.sage, accent2: P.clay, door: [140, 108, 80], awning: [P.sage, P.cream], canopy: false, signY: 2.45, shutters: false,
    sign: { lines: [{ text: '국립공원 방문자센터', size: 50, color: '#fff6e4' }], paper: '#6f8f6c', border: '#d8e8c8' },
    atlas: [null, `<rect x="16" y="16" width="224" height="224" fill="#f4ecd4" stroke="#8a6a4a" stroke-width="8"/>` + txt(128, 54, '탐방로 안내', 30, '#5a4a3a') + `<path d="M40 190q40-70 80-30t90-90" fill="none" stroke="#c86a5a" stroke-width="7" stroke-dasharray="14 8"/><path d="M60 120l30-40 30 40z" fill="#7aa870"/><path d="M130 150l36-56 36 56z" fill="#5f9a68"/>` + txt(128, 226, '정상 2.4km', 22, '#5a4a3a'),
      txt(128, 90, '숲 해설', 46, '#4a6a4a') + txt(128, 150, '매주 토요일', 34, '#4a6a4a'), txt(128, 92, '쓰레기는', 40, '#8a5a4a') + txt(128, 150, '되가져가요', 36, '#8a5a4a')],
    async extras(L) {
      const { M, bx, rng, cyl, wb, wd, zf, xr, ex, wallH, W, D, H } = L, col = L.col;
      // log porch deck and four posts holding the roof edge, a rail between
      rng(-xr, xr, 0.0, 0.2, zf, zf + 0.33, M.WOOD);
      for (const x of [-xr + 0.15, -1.6, 1.6, xr - 0.15]) cyl(M.WOOD, x, 1.4, zf + 0.3, 0.07, 2.4, 'y', 8);
      for (const s of [-1, 1]) { rng(s > 0 ? 1.6 : -xr + 0.15, s > 0 ? xr - 0.15 : -1.6, 0.85, 0.9, zf + 0.27, zf + 0.33, M.WOOD); rng(s > 0 ? 1.6 : -xr + 0.15, s > 0 ? xr - 0.15 : -1.6, 0.45, 0.5, zf + 0.27, zf + 0.33, M.WOOD); }
      // mountain emblem in the gable end? on the front wall above the sign
      bx(col('Rock', [150, 160, 150], 1), -xr + 0.9, 2.2, zf + 0.02, 0.02, 0.02, 0.02);
      for (const [dx, h, c] of [[-0.25, 0.4, [120, 160, 130]], [0.2, 0.5, [150, 186, 150]]]) { const p = bx(col('Mt' + dx, c, 1), 0, 0, 0, 0.36, 0.36, 0.03); L.transform(p, { rotZ: 45 }); L.transform(p, { move: [ex + dx + 2.3, 2.3, zf + 0.04] }); }
      // trail map board on two posts, with a little roof
      const mx = -xr + 1.0, mz = zf + 0.28;
      for (const s of [-1, 1]) cyl(M.WOOD, mx + s * 0.45, 0.6, mz, 0.04, 1.2, 'y', 6);
      bx(M.WOOD, mx, 1.15, mz, 1.0, 0.7, 0.04); L.decal(M.ATLAS, mx, 1.15, mz + 0.03, 0.9, 0.6, '+z').uvs = [0, 0.5, 0.5, 0.5, 0.5, 0, 0, 0];
      { const p = bx(M.WOOD, 0, 0, 0, 1.2, 0.04, 0.3); L.transform(p, { rotX: -12 }); L.transform(p, { move: [mx, 1.56, mz + 0.0] }); }
      // bear statue (carved wood) by the east end of the porch: body, head, ears, snout
      const bxp = xr - 0.7, bz = zf + 0.28;
      L.roundedBox(col('Bear', [150, 106, 78], 1), bxp, 0.42, bz, 0.5, 0.7, 0.4, 0.12); L.roundedBox(col('Bear', [150, 106, 78], 1), bxp, 0.95, bz + 0.04, 0.34, 0.3, 0.3, 0.1);
      for (const s of [-1, 1]) bx(col('Bear', [150, 106, 78], 1), bxp + s * 0.15, 1.12, bz, 0.1, 0.1, 0.06);
      bx(col('Snout', [214, 184, 150], 1), bxp, 0.9, bz + 0.2, 0.14, 0.1, 0.06); bx(M.DARK, bxp, 0.93, bz + 0.24, 0.04, 0.03, 0.02); for (const s of [-1, 1]) bx(M.DARK, bxp + s * 0.08, 1.0, bz + 0.2, 0.03, 0.03, 0.02);
      for (const s of [-1, 1]) bx(col('Bear', [150, 106, 78], 1), bxp + s * 0.17, 0.1, bz + 0.14, 0.14, 0.2, 0.14);
      // signpost with trail arrows, log pile, recycling bins
      cyl(M.WOOD, ex + 1.9, 0.9, zf + 0.3, 0.04, 1.8, 'y', 6);
      for (const [i, y] of [[0, 1.6], [1, 1.35]]) { const p = bx(M.WOODL, 0, 0, 0, 0.6, 0.18, 0.03); bx(M.DARK, ex + 1.9 + (i ? -0.08 : 0.08), y, zf + 0.33, 0.4, 0.02, 0.005); L.transform(p, { move: [ex + 1.9 + (i ? -0.2 : 0.2), y, zf + 0.3] }); }
      for (let i = 0; i < 3; i++) cyl(M.WOOD, -xr + 0.5 + i * 0.16, 0.08, -zf - 0.2, 0.08, 0.5, 'x', 8); cyl(M.WOOD, -xr + 0.58, 0.22, -zf - 0.2, 0.08, 0.5, 'x', 8);
      for (const [i, c] of [[0, M.GREEN2], [1, M.SKY]]) { rng(xr - 0.7 + i * 0.4 - 0.15, xr - 0.7 + i * 0.4 + 0.15, 0.0, 0.5, -zf - 0.3, -zf - 0.0, c); }
      // flag: green park flag on a pole at the roof's front corner
      cyl(M.METAL, -xr + 0.0, 1.9, zf + 0.3, 0.02, 3.8 - 0.0, 'y', 6);
      bx(M.ACC, -xr + 0.28, 3.4, zf + 0.3, 0.5, 0.32, 0.015); bx(M.WHITE, -xr + 0.28, 3.4, zf + 0.31, 0.2, 0.2, 0.012);
    },
  });
}
