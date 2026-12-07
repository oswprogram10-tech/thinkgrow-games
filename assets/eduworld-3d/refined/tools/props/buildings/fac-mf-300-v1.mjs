// 토석류 실험 수로장 (debris-flow test flume): a long open hall (back wall, two side walls, a flat roof strip over the
// back), the four-step concrete flume coming down from the roof to the catch basin in front, the door portal at the
// left front, and the lab on both sides of the flume: control desk and camera on the left, pump and sieves on the right.
import {
  finish, box, cylinder, transform, place, bar, cyl, cylX, cylZ, pane, sticker, plate, plateCrop, smallCrop, stripCrop, signboard,
  openShell, portal, win, acUnit, pipe, vent, pot, bins, bench, bikeRack, rocks, tube, notice, workBench, shelfUnit, chair, planter,
  WALL, WALL2, CONC, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, PEACH, SKY, WHITE, SAND, TRIM,
  INNER, WATER, ROCK, MUD, RED, ORANGE,
} from './_bundle-bld008.mjs';

export default async function make(row) {
  const { materials, textures } = await finish({ wall: [246, 226, 178], wall2: [204, 150, 112], roof: [104, 164, 172], accent: [104, 176, 214], trim: [80, 140, 150], inner: [252, 248, 236], floor: [210, 222, 214] });
  const H = 2.02, Z0 = -3.28, Z1 = 1.52;

  // ---- the hall: open front, flat roof strip at the back (split round the flume's head)
  const S = openShell({ X0: -5, X1: 5, Z0, Z1, H, base: 0.42 });
  for (const s of [-1, 1]) {
    const x0 = 1.16, x1 = 5.09, cx = s * (x0 + x1) / 2;
    box(TEAL, cx, 2.1, -2.125, x1 - x0, 0.16, 2.31);
    box(IVORY, cx, 2.2, -0.985, x1 - x0, 0.05, 0.07);
    box(DARK, cx, 2.0, -0.99, x1 - x0 - 0.2, 0.03, 0.05);
    vent(s * 3.6, 2.18, -2.6, 0.22);
    tube(s * 3.0, 2.02, -1.6, 1.4);
  }
  vent(4.4, 2.18, -2.0, 0.18, WHITE);
  for (const x of [-2.3, 0, 2.3]) win(x, 1.41, Z0, 0.7, 0.6, '-z', { cell: 'lab', frame: TEAL, hood: ACCENT });
  for (const x of [-4.85, 4.85]) pipe(x, Z0, 2.1, '-z');

  // ---- the flume: four stepped U-channels down to the catch basin
  const steps = [[1.35, 0.47], [0.42, 0.93], [-0.51, 1.40], [-1.60, 1.86]];
  steps.forEach(([zc, yb], k) => {
    const d = 1.16, ht = 0.62;
    box(CONC, 0, yb + 0.06, zc, 2.17, 0.12, d, { uv: 1 });
    for (const s of [-1, 1]) {
      box(IVORY, s * 1.025, yb + ht / 2, zc, 0.12, ht, d);
      box(TEAL, s * 1.025, yb + ht - 0.015, zc, 0.16, 0.03, d + 0.02);
      if (k === 0) for (let m = 0; m < 3; m++) box(m % 2 ? RED : WHITE, s * 0.958, yb + 0.2 + m * 0.12, zc + d / 2 - 0.08, 0.012, 0.12, 0.04); // depth gauge
    }
    // the water running down the bed, sediment and stones caught on it
    box(WATER, 0, yb + 0.135, zc, 1.9, 0.03, d - 0.04);
    box(WHITE, 0, yb + 0.15, zc + d / 2 - 0.06, 1.86, 0.03, 0.1); // foam at the drop
    box(MUD, -0.3 + (k % 2) * 0.5, yb + 0.16, zc - 0.2, 0.8, 0.05, 0.5);
    rocks([[-0.55 + k * 0.3, yb + 0.12, zc + 0.15, 0.16, k * 40], [0.45 - k * 0.2, yb + 0.12, zc - 0.25, 0.12, k * 25]]);
    // steel legs to the floor (the front step stands on its own legs out on the ground)
    if (k < 3) for (const s of [-1, 1]) for (const dz of [-0.45, 0.45]) box(STEEL, s * 0.9, (yb + 0.12) / 2, zc + dz, 0.07, yb - 0.12, 0.07);
  });
  // the head: a heap of soil and rocks ready to go, a release gate with its wheel, a water pipe from the pump
  box(MUD, 0, 2.12, -1.85, 1.85, 0.36, 0.6);
  rocks([[-0.4, 2.1, -1.6, 0.2, 10], [0.3, 2.1, -1.7, 0.24, 60], [0.0, 2.2, -1.95, 0.18, 30]]);
  box(SKY, 0, 2.3, -1.05, 1.95, 0.3, 0.05);
  for (const s of [-1, 1]) box(STEEL, s * 0.92, 2.28, -1.05, 0.06, 0.38, 0.1);
  cylZ(RED, 0.65, 2.38, -0.99, 0.09, 0.03, { seg: 10 });
  bar(SKY, [2.6, 0.5, -2.4], [2.6, 2.32, -2.4], 0.1);
  bar(SKY, [2.6, 2.32, -2.4], [0.9, 2.32, -2.4], 0.1);
  // the catch basin in front, with the sediment fan, a grate and a measuring staff
  box(CONC, 0, 0.11, 2.59, 3.07, 0.22, 1.83, { uv: 1 });
  for (const s of [-1, 1]) box(IVORY, s * 1.4, 0.49, 2.59, 0.19, 0.54, 1.55);
  box(IVORY, 0, 0.49, 1.81, 2.79, 0.54, 0.19);
  box(IVORY, 0, 0.49, 3.36, 2.79, 0.54, 0.19);
  box(TEAL, 0, 0.775, 3.36, 2.83, 0.03, 0.23);
  box(TEAL, 0, 0.775, 1.81, 2.83, 0.03, 0.23);
  box(WATER, 0, 0.5, 2.59, 2.62, 0.04, 1.36);
  box(MUD, -0.2, 0.53, 2.2, 1.6, 0.05, 0.5);
  box(MUD, -0.1, 0.55, 2.15, 0.9, 0.05, 0.3);
  rocks([[-0.6, 0.5, 2.3, 0.18, 0], [0.5, 0.5, 2.2, 0.14, 45]]);
  for (let k = 0; k < 4; k++) box(STEEL, -0.75 + k * 0.5, 0.53, 3.1, 0.03, 0.02, 0.36);
  box(WHITE, 1.15, 0.95, 3.15, 0.08, 0.7, 0.04);
  for (let m = 0; m < 4; m++) box(m % 2 ? RED : NAVY, 1.15, 0.7 + m * 0.14, 3.175, 0.06, 0.06, 0.01);

  // ---- left lab: control desk, camera on its tripod, sample shelf
  workBench(-3.4, S.zi + 0.3, 2.2, '+z', ['monitor', 'boxes', 'monitor'], { door: ACCENT, h: 0.8 });
  chair(-3.9, -2.0, 160, ACCENT);
  chair(-2.9, -1.9, 200, ACCENT);
  shelfUnit(S.xl + 0.2, -1.0, 1.5, 1.6, '+x', { rows: 4, fill: ['jar', 'box', 'binder'] });
  notice(-1.8, 1.35, S.zi + 0.02, '+z', 1, 0.5);
  notice(-4.6, 1.4, S.zi + 0.02, '+z', 0, 0.36);
  for (const a of [0, 120, 240]) { const r = (a * Math.PI) / 180; bar(DARK, [-1.75 + Math.sin(r) * 0.28, 0.12, 0.2 + Math.cos(r) * 0.28], [-1.75, 1.15, 0.2], 0.03); }
  box(NAVY, -1.72, 1.25, 0.2, 0.26, 0.2, 0.34);
  cylX(DARK, -1.56, 1.25, 0.2, 0.07, 0.1, { seg: 8 });
  box(BUTTER, -1.85, 1.38, 0.2, 0.06, 0.04, 0.06);

  // ---- right lab: the pump, the sieve table, sample sacks and a wheelbarrow
  box(SKY, 2.6, 0.38, -2.4, 0.6, 0.5, 0.5);
  cylX(NAVY, 3.05, 0.38, -2.4, 0.18, 0.4, { seg: 10 });
  box(CONC, 2.8, 0.15, -2.4, 1.2, 0.06, 0.7);
  workBench(3.55, S.zi + 0.3, 1.5, '+z', ['analyzer', 'boxes'], { door: TEAL, h: 0.82 });
  for (let k = 0; k < 3; k++) cyl(k % 2 ? STEEL : WHITE, 4.0, 1.0 + k * 0.1, -2.75, 0.17, 0.09, 8);
  shelfUnit(S.xr - 0.2, -0.6, 1.4, 1.5, '-x', { rows: 3, fill: ['box', 'jar', 'box'] });
  for (const [x, z, r] of [[1.6, 0.6, 10], [1.95, 0.75, -15], [1.75, 0.95, 30]]) transform(box(SAND, 0, 0, 0, 0.34, 0.24, 0.5), { rotY: r, move: [x, 0.24, z] });
  box(MUD, 2.95, 0.42, 0.7, 0.7, 0.12, 0.5);
  box(TEAL, 2.95, 0.38, 0.7, 0.78, 0.16, 0.58);
  cylX(DARK, 2.5, 0.25, 0.7, 0.13, 0.06, { seg: 10 });
  for (const s of [-1, 1]) bar(STEEL, [3.3, 0.38, 0.7 + s * 0.2], [3.8, 0.55, 0.7 + s * 0.22], 0.03);
  notice(2.4, 1.4, S.zi + 0.02, '+z', 1, 0.36);

  // ---- the door portal at the entrance, its plate and the open sign
  const D = row.entrance;
  portal(D.x, Z1, { w: 0.92, h: 1.72, top: H, floor: 0.12, steps: 1, stepDepth: 0.48, color: ACCENT, canopy: TEAL, canopyDepth: 0.55, cell: 'lab' });
  plate(plateCrop(1), D.x + 0.78, 1.45, Z1 + 0.005, 0.24, 0.12, '+z');
  sticker(SIGN, D.x - 0.78, 1.15, Z1 + 0.005, 0.32, 0.08, '+z', stripCrop(1));
  pot(D.x - 1.0, 1.85, { r: 0.16, kind: 'flower', flower: BUTTER });
  pot(D.x + 0.95, 1.9, { r: 0.14, kind: 'bush' });

  // ---- the name board on posts in the front yard, bins, a bench, the bicycle and the AC unit
  const SX = 3.3, SZ = 1.85;
  for (const s of [-1, 1]) box(TEAL, SX + s * 1.25, 0.8, SZ, 0.1, 1.6, 0.1);
  signboard(1, SX, 1.38, SZ + 0.05, 2.5, 0.35, '+z', IVORY);
  planter(SX, SZ + 0.05, 2.2, { d: 0.34, flowers: [BLUSH, BUTTER] });
  bins(2.25, 3.05, '+z');
  pot(4.5, 2.9, { r: 0.2, kind: 'tall' });
  pot(4.0, 3.15, { r: 0.15, kind: 'flower', flower: PEACH });
  acUnit(-4.45, 0, 2.1, '+z', true);
  bench(-1.95, 3.0, '+z', 0.9);
  rocks([[-4.8, 0, 3.2, 0.3, 20], [4.9, 0, 1.75, 0.24, 60]]);
  return { materials, textures };
}
