import { house } from './_house.mjs';
import { P, kbox, plant, tree, ac, utilities, bicycle, path, win, B, sign, cylinder } from './_h.mjs';
export default async function make(row) {
  const { R, I, ex } = await house(row, {
    wall: { kind: 'plaster', color: [240, 206, 200] }, roof: { color: [118, 150, 150], type: 'hip', ix: 1.2, iz: 1.2 }, wallH: 3.4, floors: 2, rise: 0.76, winY: 0.88, doorColor: P.lilac,
    shutter: P.lilac, signs: { num: '30', name: '1층 101', shop: ['201호', '202호'] }, frontIn: 0.55, eaveF: 0.35, porchW: 1.6,
    front: [[-1.9, 0, { fl: 1 }], [-0.95, 0, {}], [1.1, 0, {}], [1.9, 0, { fl: 1 }], [-0.7, 1, {}], [0.7, 1, {}], [1.9, 1, { fl: 1 }]], back: [[-2, 0, {}], [-0.7, 0, {}], [0.7, 0, {}], [2, 0, {}], [-2, 1, {}], [-0.7, 1, {}], [0.7, 1, {}], [2, 1, {}]], side: [[-1.2, 0, {}], [1.0, 0, {}], [-1.2, 1, {}], [1.0, 1, {}]],
  });
  const { hx, zf, cx } = ex;
  // balcony on the upper front left: slab, railing, laundry pole with washing
  const by = 1.72, bz = zf + 0.3;
  kbox(I.trim, -1.9, by, bz, 1.3, 0.08, 0.6);
  for (const k of [-1, 1]) kbox(I.trim, -1.9 + k * 0.6, by + 0.35, zf + 0.57, 0.04, 0.7, 0.04);
  kbox(I.trim, -1.9, by + 0.7, zf + 0.57, 1.28, 0.04, 0.04); kbox(I.trim, -1.9, by + 0.7, bz, 0.04, 0.04, 0.6);
  for (let i = -5; i <= 5; i++) kbox(I.trim, -1.9 + i * 0.11, by + 0.35, zf + 0.57, 0.02, 0.62, 0.02);
  kbox(I.metal, -1.9, by + 0.9, bz, 1.2, 0.025, 0.025); for (const k of [-1, 1]) kbox(I.metal, -1.9 + k * 0.6, by + 0.5, bz, 0.025, 0.8, 0.025);
  [[-2.3, P.blush], [-2.05, P.sky], [-1.8, P.butter], [-1.55, P.white]].forEach(([x, c], i) => kbox(i % 2 ? I.pink : I.white, x, by + 0.72, bz, 0.16, 0.3, 0.02));
  ac(R, '+x', hx, 1.0, 2.5); ac(R, '-x', -hx, 1.0, 1.0); utilities(R, '+x', hx, -1.2, 1.6);
  plant(R, 0.4, zf + 0.3, 1.0); plant(R, 1.9, zf + 0.35, 1.0); tree(R, -2.2, zf + 0.3, 0.9); bicycle(R, -0.9, zf + 0.35);
  path(R, 0, zf + 0.6, row.d / 2, 0.7);
  return R.out();
}
