import { house } from './_house.mjs';
import { P, kbox, plant, tree, ac, utilities, chimney, vent, bicycle, path, win, door, B, sign } from './_h.mjs';
export default async function make(row) {
  const { R, I, ex } = await house(row, {
    wall: { kind: 'plaster', color: [220, 234, 216] }, roof: { color: [168, 128, 118], type: 'gable' }, wallH: 3.4, floors: 2, rise: 0.8, winY: 0.88, doorColor: P.peach, frontIn: 1.95, porchD: 0.9, porchW: 1.5, eaveF: 0.4, ox: 0.2,
    shutter: P.peach, signs: { num: '14-6', name: '윤씨네', shop: ['2층', '입구'] }, doorX: -0.9, canopyW: 1.4,
    front: [[-2.0, 1, { fl: 1 }], [-0.4, 1, { shut: 1 }], [0.4, 0, { shut: 1, fl: 1 }]], back: [[-1.6, 0, {}], [0, 0, {}], [1.6, 0, {}], [-1.6, 1, {}], [0, 1, {}], [1.6, 1, {}]], side: [[-1.3, 0, {}], [0.8, 0, {}], [-1.3, 1, {}], [0.8, 1, {}]],
  });
  const { hx, zf, roof } = ex;
  // upper-floor door reached by an outside stair along the right
  const ux = 1.55, fh = 1.7;
  door(R, zf, ux, { y0: fh, h: 1.4, leaf: I.door });
  kbox(I.conc, ux, fh - 0.04, zf + 0.25, 1.2, 0.08, 0.5, { uv: 1 });
  const n = 8; for (let i = 0; i < n; i++) { const top = fh - 0.04 - (i + 1) * ((fh - 0.04) / n); kbox(I.conc, ux, top / 2 - 0.0, zf + 0.5 + (i + 0.5) * 0.17, 1.0, top, 0.17, { uv: 1 }); }
  for (const s of [-1, 1]) { kbox(I.trim, ux + s * 0.52, fh + 0.4, zf + 0.15, 0.04, 0.8, 0.04); kbox(I.trim, ux + s * 0.52, fh + 0.33, zf + 0.5 + 0.68, 0.04, 0.04, 1.36); }
  kbox(I.trim, ux + 0.52, fh + 0.75, zf + 0.35, 0.04, 0.04, 0.7); kbox(I.trim, ux - 0.52, fh + 0.75, zf + 0.35, 0.04, 0.04, 0.7);
  const hr = (x) => { for (let i = 0; i < n; i += 1) { const y = fh - (i + 1) * ((fh - 0.04) / n) + 0.9; kbox(I.trim, x, y - 0.1, zf + 0.5 + (i + 0.5) * 0.17, 0.035, 0.035, 0.035); } };
  hr(ux + 0.52); hr(ux - 0.52);
  vent(R, 0.8, roof(-0.2), -0.2); chimney(R, -hx + 0.5, -1.2, 3.6, 3.9);
  ac(R, '+x', hx, 0.2, 2.5); utilities(R, '-x', -hx, 1.2, 1.6);
  plant(R, -1.9, zf + 0.3, 1.0); plant(R, 0.2, zf + 0.35, 1.0); tree(R, -2.0, zf + 1.0, 0.9);
  path(R, -0.9, zf + 0.9, row.d / 2 - 0.9, 0.7); bicycle(R, -1.2, zf + 1.4);
  return R.out();
}
