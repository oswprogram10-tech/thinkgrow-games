import { house } from './_house.mjs';
import { P, kbox, plant, tree, ac, utilities, chimney, bicycle, path, win } from './_h.mjs';
export default async function make(row) {
  const { R, I, ex } = await house(row, {
    wall: { kind: 'siding', color: [190, 218, 214] }, roof: { color: [214, 150, 128], type: 'hip', ix: 0.8, iz: 0.7 }, wallH: 1.75, floors: 1, rise: 0.71, doorColor: P.peach,
    shutter: P.butter, signs: { num: '3-12', name: '이씨네' }, frontIn: 0.8, eaveF: 0.8, porchW: 3.2, doorH: 1.4, canopy: [214, 150, 128],
    front: [[-1.5, 0, { shut: 1, fl: 1 }], [1.5, 0, { shut: 1, fl: 1 }]], back: [[-1.4, 0, {}], [0, 0, {}], [1.4, 0, {}]], side: [[-0.3, 0, {}]],
  });
  const { hx, zf } = ex;
  plant(R, 1.3, zf + 0.3, 1.0); plant(R, -1.3, zf + 0.3, 1.0); bicycle(R, -1.7, zf + 0.5);
  ac(R, '+x', hx, 0.9, 1.2); utilities(R, '-x', -hx, 0.9, 1.4);
  kbox(I.wood, 1.2, 0.3, zf + 0.5, 0.9, 0.06, 0.4); kbox(I.woodDark, 1.2, 0.15, zf + 0.5, 0.8, 0.3, 0.06);
  path(R, 0, zf + 0.85, row.d / 2, 0.7);
  return R.out();
}
