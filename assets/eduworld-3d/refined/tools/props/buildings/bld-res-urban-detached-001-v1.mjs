import { house } from './_house.mjs';
import { P, kbox, plant, tree, ac, utilities, chimney, tank, vent, bicycle, path, win } from './_h.mjs';
export default async function make(row) {
  const { R, I, ex } = await house(row, {
    wall: { kind: 'plaster', color: [244, 224, 196] }, roof: { color: [150, 172, 168], type: 'gable' }, wallH: 1.8, rise: 0.6, floors: 1, doorColor: P.teal,
    shutter: P.sage, signs: { num: '12-3', name: '박씨네' },
    front: [[-1.3, 0, { shut: 1, fl: 1 }], [1.3, 0, { shut: 1, fl: 1 }]], back: [[-1.2, 0, {}], [0, 0, {}], [1.2, 0, {}]], side: [[-0.2, 0, {}]],
  });
  const { hx, zf, roof } = ex;
  chimney(R, hx - 0.5, -0.9, 2.0, 2.75); tank(R, -0.9, -0.1, roof, { r: 0.24, h: 0.34, legs: 0.1 });
  ac(R, '+x', hx, 0.9, 1.25); utilities(R, '-x', -hx, 0.9);
  plant(R, 0.95, zf + 0.38, 1.0); plant(R, -0.95, zf + 0.38, 0.9); tree(R, -1.7, zf + 0.26, 0.9); path(R, 0, zf + 0.6, row.d / 2 - 0.0, 0.7);
  return R.out();
}
