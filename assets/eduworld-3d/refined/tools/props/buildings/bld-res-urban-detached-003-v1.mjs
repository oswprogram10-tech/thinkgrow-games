import { house } from './_house.mjs';
import { P, kbox, plant, tree, ac, utilities, chimney, tank, bicycle, path, win } from './_h.mjs';
import { prism as pr } from '../../kit.mjs';
export default async function make(row) {
  const { R, I, ex } = await house(row, {
    wall: { kind: 'brick', color: [226, 176, 154] }, roof: { color: [168, 150, 176], type: 'gable' }, wallH: 2.6, floors: 1, rise: 1.25, winY: 1.1, doorColor: P.butter,
    shutter: P.lilac, signs: { num: '7-1', name: '최씨네' }, trim: P.ivory, chimney: [226, 190, 170],
    front: [[-1.35, 0, { shut: 1, fl: 1 }], [1.35, 0, { shut: 1, fl: 1 }]], back: [[-1.3, 0, {}], [0, 0, {}], [1.3, 0, {}]], side: [[-0.3, 0, {}]],
  });
  const { hx, zf, roof, ey } = ex;
  // attic dormer: gable dormer on the front slope with a window
  const dz = zf - 0.15, dy = roof(dz);
  kbox(I.wall, 0, dy + 0.35, dz - 0.05, 0.95, 0.7, 0.5, { uv: 2 });
  pr(I.roof, I.wall, 0, dy + 0.7, dz - 0.05, 1.15, 0.7, 0.4, { ridge: 'z', slab: 0.06, uv: 1, res: 1 });
  win(R, '+z', dz + 0.2, 0, dy + 0.38, 0.5, 0.5, { flowers: false });
  chimney(R, hx - 0.45, -0.9, 3.0, 3.95);
  ac(R, '+x', hx, 0.9, 1.4); utilities(R, '-x', -hx, 0.9, 1.9);
  plant(R, 0.95, zf + 0.38, 1.0); plant(R, -0.95, zf + 0.38, 0.9); tree(R, -1.75, zf + 0.28, 0.9); bicycle(R, 1.5, zf + 0.35);
  path(R, 0, zf + 0.6, row.d / 2, 0.7);
  return R.out();
}
