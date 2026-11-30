import { house } from './_house.mjs';
import { P, kbox, plant, tree, ac, utilities, chimney, vent, bicycle, path, win } from './_h.mjs';
export default async function make(row) {
  const { R, I, ex } = await house(row, {
    wall: { kind: 'brick', color: [212, 170, 150] }, roof: { color: [150, 160, 174], type: 'gable' }, wallH: 3.4, floors: 2, rise: 0.5, winY: 0.88, doorColor: P.mint, ox: 0.15, frontIn: 0.55, eaveF: 0.35,
    shutter: P.mint, signs: { num: '5-2', name: '한씨네' }, trim: P.ivory,
    front: [[-1.5, 0, { shut: 1, fl: 1 }], [1.5, 0, { shut: 1, fl: 1 }], [-1.5, 1, { shut: 1, fl: 1 }], [0, 1, { shut: 1 }], [1.5, 1, { shut: 1, fl: 1 }]], back: [[-1.6, 0, {}], [0, 0, {}], [1.6, 0, {}], [-1.6, 1, {}], [0, 1, {}], [1.6, 1, {}]], side: [[0, 0, {}], [0, 1, {}]],
  });
  const { hx, zf, roof } = ex;
  vent(R, 1.4, roof(-0.2), -0.2); chimney(R, -hx + 0.5, -0.5, 3.6, 3.93);
  ac(R, '+x', hx, 0.9, 2.5); utilities(R, '-x', -hx, 0.0, 1.6);
  plant(R, 0.95, zf + 0.35, 1.0); plant(R, -0.95, zf + 0.35, 1.0); bicycle(R, -1.9, zf + 0.3);
  path(R, 0, zf + 0.55, row.d / 2, 0.7);
  return R.out();
}
