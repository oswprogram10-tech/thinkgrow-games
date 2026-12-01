import { house } from './_house.mjs';
import { P, kbox, plant, tree, ac, utilities, chimney, vent, bicycle, path, win, B, D, sign, cylinder, decal, frustum } from './_h.mjs';
export default async function make(row) {
  const { R, I, ex } = await house(row, {
    wall: { kind: 'plaster', color: [244, 228, 200] }, roof: { color: [150, 170, 150], type: 'gable' }, wallH: 3.4, floors: 2, rise: 0.6, winY: 0.88, doorX: 1.6, doorColor: P.teal, frontIn: 0.6, porchW: 1.3, eaveF: 0.35,
    shutter: P.teal, signs: { num: '9-4', name: '공방', shop: ['공방', '열림'] }, colors: { awn: [240, 168, 160], awn2: [250, 240, 224], stoneWall: [226, 214, 196] },
    front: [[-1.5, 1, { shut: 1, fl: 1 }], [0, 1, {}], [1.6, 1, { shut: 1, fl: 1 }]], back: [[-1.6, 0, {}], [0, 0, {}], [1.6, 0, {}], [-1.6, 1, {}], [0, 1, {}], [1.6, 1, {}]], side: [[0, 0, {}], [0, 1, {}]],
  });
  const { hx, zf, roof } = ex;
  // workshop front: a warm plinth band, big shop windows with goods, striped awning, shop sign, open board
  kbox(I.stoneWall, -0.55, 0.9, zf + 0.02, 2.5, 1.62, 0.04, { uv: 1 });
  for (const u of [-1.2, -0.0]) { win(R, '+z', zf + 0.04, u, 0.95, 1.0, 0.95, { sill: true, flowers: false }); }
  // goods behind the glass: little pots and a shelf
  for (const u of [-1.2, 0]) { kbox(I.wood, u, 0.62, zf + 0.1, 0.9, 0.04, 0.1); kbox(I.pot, u - 0.25, 0.72, zf + 0.1, 0.12, 0.16, 0.08); kbox(I.yellow, u + 0.05, 0.72, zf + 0.1, 0.14, 0.16, 0.08); kbox(I.pink, u + 0.3, 0.7, zf + 0.1, 0.1, 0.12, 0.08); }
  const ay = 1.62;
  for (let i = 0; i < 6; i++) kbox(i % 2 ? I.awn2 : I.awn, -0.6 + (i - 2.5) * 0.4, ay, zf + 0.25, 0.4, 0.05, 0.5);
  kbox(I.awn, -0.6, ay - 0.12, zf + 0.5, 2.4, 0.1, 0.03);
  sign('+z', I.atlas, zf, -0.6, 2.05, 0.06, 0.9, 6);
  kbox(I.wood, 0.55, 0.3, zf + 0.5, 0.35, 0.6, 0.04); sign('+z', I.atlas, zf + 0.5, 0.55, 0.38, 0.023, 0.3, 6);
  vent(R, 1.2, roof(-0.2), -0.2); chimney(R, -hx + 0.5, -1.0, 3.6, 3.95);
  ac(R, '+x', hx, 0.6, 2.5); utilities(R, '-x', -hx, 0.6, 1.6);
  plant(R, 2.1, zf + 0.3, 1.0); plant(R, -2.1, zf + 0.3, 1.0); bicycle(R, -0.4, zf + 0.5);
  path(R, 1.6, zf + 0.6, row.d / 2, 0.7);
  return R.out();
}
