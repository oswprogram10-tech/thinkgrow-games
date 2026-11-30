import { apartment } from './_apt.mjs';
export default async function make(row) {
  const a = await apartment(row, { floors: 3, ph: 0.25, brick: true, wall: [238, 196, 172], trim: [250, 244, 230], coreC: [176, 208, 224], name: '새봄빌라', sub: '가동 · 중앙계단', unit: '101동', house: '31-7',
    cols: [{ x: -2.15, w: 0.8, bal: [1, 2], ac: 0.55, acF: 1 }, { x: -1.15, w: 0.7, shut: 'mint', fl: true, grille: true }, { x: 1.15, w: 0.7, shut: 'mint', fl: true, grille: true }, { x: 2.15, w: 0.8, bal: [1, 2], ac: -0.55, acF: 1 }] });
  return a.R.out();
}
