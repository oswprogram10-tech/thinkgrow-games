import { house } from './_house.mjs';
import { P, kbox, plant, tree, ac, utilities, chimney, vent, bicycle, path, win, B, sign, cylinder, frustum } from './_h.mjs';
import { prism } from '../../kit.mjs';
export default async function make(row) {
  const { R, I, ex } = await house(row, {
    wall: { kind: 'siding', color: [196, 214, 184] }, roof: { color: [196, 146, 122], type: 'gable' }, wallH: 2.5, floors: 1, rise: 1.4, winY: 1.1, doorColor: P.clay, frontIn: 0.95, porchW: 1.5, eaveF: 0.3,
    shutter: P.cream, signs: { num: '3-5', name: '김씨네' }, chimney: [214, 190, 176], colors: { grass: [186, 214, 160], petal: [244, 190, 200] },
    front: [[1.5, 0, { shut: 1, fl: 1 }]], back: [[-1.4, 0, {}], [0, 0, {}], [1.4, 0, {}]], side: [[-0.2, 0, {}]],
  });
  const { hx, zf, roof } = ex, D = row.d;
  kbox(I.grass, 0, 0.03, 0, row.w, 0.06, D, { uv: 1, res: 1 });
  // bay window on the front left
  kbox(I.wall, -1.35, 1.1, zf + 0.15, 1.1, 1.2, 0.3, { uv: 1.2 }); kbox(I.roof, -1.35, 1.78, zf + 0.15, 1.3, 0.07, 0.5, { uv: 1 });
  win(R, '+z', zf + 0.3, -1.35, 1.1, 0.7, 0.8, { flowers: true }); win(R, '-x', -1.9, zf + 0.15, 1.1, 0.35, 0.8, { sill: false }); win(R, '+x', -0.8, zf + 0.15, 1.1, 0.35, 0.8, { sill: false });
  // front gable over the door
  const gz = zf - 0.05, gy = roof(gz);
  kbox(I.wall, 0.0, gy + 0.4, gz, 1.5, 0.8, 0.5, { uv: 1.2 });
  prism(I.roof, I.wall, 0, gy + 0.8, gz, 1.75, 0.8, 0.4, { ridge: 'z', slab: 0.06, uv: 1, res: 1 });
  win(R, '+z', gz + 0.25, 0, gy + 0.42, 0.45, 0.45, { flowers: false });
  // pergola over the porch: beams and slats
  for (const s of [-1, 1]) kbox(I.wood, s * 0.8, 2.0, zf + 0.5, 0.08, 0.08, 0.9);
  for (let i = 0; i < 6; i++) kbox(I.wood, 0, 2.06, zf + 0.12 + i * 0.16, 1.8, 0.04, 0.06);
  chimney(R, hx - 0.5, -0.7, 2.2, 4.1, 0.4, 0.4);
  // picket fence along the front, with a gate gap at the path
  for (const [x0, x1] of [[-2.35, -0.55], [0.55, 2.35]]) {
    const n = Math.round((x1 - x0) / 0.19);
    for (let i = 0; i <= n; i++) kbox(I.trim, x0 + (i * (x1 - x0)) / n, 0.34, D / 2 - 0.06, 0.09, 0.56, 0.03);
    kbox(I.trim, (x0 + x1) / 2, 0.18, D / 2 - 0.09, x1 - x0, 0.05, 0.03); kbox(I.trim, (x0 + x1) / 2, 0.44, D / 2 - 0.09, x1 - x0, 0.05, 0.03);
  }
  for (const s of [-1, 1]) kbox(I.trim, s * 0.58, 0.4, D / 2 - 0.06, 0.1, 0.7, 0.1);
  mailboxPost(R, I, 1.85, D / 2 - 0.4);
  // flower beds beside the path
  for (const s of [-1, 1]) { kbox(I.soil, s * 1.55, 0.09, zf + 0.5, 1.2, 0.06, 0.34); [-0.4, -0.15, 0.1, 0.35].forEach((f, k) => kbox([I.pink, I.yellow, I.lilac, I.petal][k], s * 1.55 + f, 0.17, zf + 0.5, 0.1, 0.1, 0.1)); }
  tree(R, -1.9, 0.2, 1.1); tree(R, 2.0, -1.4, 1.0, I.leaf2); plant(R, 0.7, zf + 0.1, 1.0);
  path(R, 0, zf + 0.95, D / 2 - 0.08, 0.7);
  ac(R, '+x', hx, 0.8, 1.2); utilities(R, '-x', -hx, 0.8, 1.4);
  return R.out();
}
function mailboxPost(R, I, x, z) { kbox(I.woodDark, x, 0.4, z, 0.06, 0.8, 0.06); kbox(I.red, x, 0.88, z, 0.26, 0.2, 0.16); kbox(I.redDark, x, 1.0, z, 0.28, 0.03, 0.18); }
