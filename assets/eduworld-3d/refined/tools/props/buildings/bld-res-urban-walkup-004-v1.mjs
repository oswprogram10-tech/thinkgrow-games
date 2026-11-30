import { apartment } from './_apt.mjs';
import { box, cyl, face, win, pot, pipe } from './_rb.mjs';
export default async function make(row) {
  const a = await apartment(row, { floors: 4, cheapWin: true, ph: 0.5, brick: false, wall: [250, 232, 200], trim: [252, 248, 236], coreC: [190, 206, 188], name: '언덕위 하우스', sub: '나동 · 중앙계단', unit: '202동', house: '5-9', panelC: '#d9cfe8', doorC2: [200, 190, 226], signBg: '#efe9f6', signFg: '#6a5a8c',
    cols: [{ x: -2.25, w: 0.8, bal: [2, 3], ac: 0.55, acF: 2 }, { x: -1.2, w: 0.7, shut: 'lilac', fl: true }, { x: 1.2, w: 0.7, shut: 'lilac', fl: true }, { x: 2.25, w: 0.8, bal: [1, 2, 3], ac: -0.55, acF: 3 }] });
  const { M, R, r, F, ph, hw, zf, zb, cz } = a, Rr = R.id;
  // sloped site: a raised terrace and retaining wall on the left, with stairs, planter and rail
  box(Rr.conc, -1.75, 0.45, zf + 0.35, 2.3, 0.9, 0.7, { uv: 0.6 }); box(Rr.trim, -1.75, 0.92, zf + 0.35, 2.4, 0.05, 0.8);
  for (const i of [-1.05, 0, 1.05]) box(Rr.trim, -1.75 + i, 1.12, zf + 0.68, 0.04, 0.34, 0.04);
  box(Rr.trim, -1.75, 1.28, zf + 0.68, 2.2, 0.04, 0.05);
  for (let i = 0; i < 4; i++) box(Rr.leaf2, -2.45 + i * 0.28, 1.0, zf + 0.2, 0.26, 0.18, 0.3);
  for (let i = 0; i < 3; i++) box(Rr.conc, -0.7 + (i - 1) * 0.0, 0.15 + i * 0.25, zf + 0.35 + (2 - i) * 0.0, 0.5, 0.05, 0.5 - i * 0.0, { uv: 0.4 });
  F.at(Rr.atlas, r.fan, -1.0, 0.45, 0.72, 0.3, 0.3);
  // basement vent grilles in the retaining wall
  for (let i = 0; i < 2; i++) { F.box(Rr.dark, -2.3 + i * 0.9, 0.4, 0.71, 0.5, 0.22, 0.03); }
  // back bay (cantilever)
  const B = face('-z', zb); box(Rr.wall, -hw + 1.2, 4.4, zb - 0.15, 1.5, 1.45, 0.3, { uv: 1.5 }); box(Rr.trim, -hw + 1.2, 3.62, zb - 0.15, 1.6, 0.06, 0.36); box(Rr.trim, -hw + 1.2, 5.16, zb - 0.15, 1.6, 0.06, 0.36);
  win(B, M, -hw + 1.2, 4.4, 0.9, 0.85, { cheap: true });
  return a.R.out();
}
