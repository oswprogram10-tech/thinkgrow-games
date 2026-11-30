import { apartment } from './_apt.mjs';
import { box, cyl, face, win, ac, pipe } from './_rb.mjs';
export default async function make(row) {
  const bal = [1, 2, 3, 4, 5, 6, 7];
  const a = await apartment(row, { floors: 8, lite: true, sideOne: true, nbBack: 3, ph: 0.4, brick: false, topGap: 0.5, wall: [238, 232, 216], trim: [252, 248, 236], coreC: [186, 206, 222], coreW: 1.5, name: '푸른마을 아파트', sub: '1단지 · 분절입면', unit: '105동', house: '105', panelC: '#c9dde8',
    cols: [{ x: -2.85, w: 0.95, bal }, { x: -1.55, w: 0.8 }, { x: 1.55, w: 0.8 }, { x: 2.85, w: 0.95, bal }] });
  const { M, R, r, F, ph, fh, hb, hw, zf, N } = a, Rr = R.id;
  // segmented facade: tall vertical fins between the bays, a darker stair-light strip up the core
  for (const x of [-2.2, -0.85, 0.85, 2.2]) box(Rr.trim, x, (hb + ph) / 2, zf + 0.04, 0.16, hb - ph, 0.08);
  for (let f = 1; f < N; f++) for (const x of [-2.85, 2.85]) { /* balcony door sill glints are in the window itself */ }
  // roof: second tank, vent stack, antenna mast, stair bulkhead on the core
  box(Rr.wall, 0, a.H - 0.2, a.cz, 1.5, 0.3, 1.4); box(Rr.mint, 0, a.H - 0.03, a.cz, 1.6, 0.04, 1.5);
  box(Rr.steel, 1.9, hb + 0.3, a.cz + 0.5, 0.015, 0.6, 0.015);
  return a.R.out();
}
