import { house } from './_house.mjs';
import { P, kbox, plant, tree, ac, utilities, chimney, bicycle, path, win } from './_h.mjs';
export default async function make(row) {
  const { R, I, ex } = await house(row, {
    wall: { kind: 'plaster', color: [236, 214, 214] }, roof: { color: [128, 150, 172], type: 'hip', ix: 1.1, iz: 0.9 }, wallH: 3.4, floors: 2, rise: 0.86, winY: 0.88, doorX: 1.485, doorColor: P.sky,
    shutter: P.sky, signs: { num: '21-8', name: '정씨네' },
    front: [[-1.7, 0, { shut: 1, fl: 1 }], [-0.4, 0, { shut: 1 }], [-1.7, 1, { shut: 1, fl: 1 }], [-0.4, 1, { shut: 1 }], [1.485, 1, { fl: 1 }]], back: [[-1.8, 0, {}], [-0.6, 0, {}], [0.6, 0, {}], [1.8, 0, {}], [-1.8, 1, {}], [-0.6, 1, {}], [0.6, 1, {}], [1.8, 1, {}]], side: [[-0.3, 0, {}], [-0.3, 1, { fl: 1 }]],
  });
  const { hx, zf } = ex;
  ac(R, '-x', -hx, 0.9, 2.5); utilities(R, '+x', hx, 0.9, 1.8);
  // balcony-style laundry pole under the upper window
  plant(R, 0.2, zf + 0.3, 1.0); plant(R, 2.35, zf + 0.35, 0.9); tree(R, -2.0, zf + 0.3, 0.9); bicycle(R, -0.8, zf + 0.35);
  path(R, 1.485, zf + 0.7, row.d / 2, 0.7);
  return R.out();
}
