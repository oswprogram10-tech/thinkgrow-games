// 강우 재현 실험동 (rain simulation hall): an open room (back wall with three windows, two full side walls) whose back
// strip has a flat roof with a glazed roof monitor; in front, the rain rig: four teal posts carrying an ivory canopy
// with three spray bars and nozzles raining into a test basin (a tilted soil plot inside). The door stands at the
// left front, the name board hangs under the canopy's front edge.
import {
  finish, box, cylinder, transform, place, bar, cyl, cylX, pane, sticker, plate, plateCrop, smallCrop, stripCrop,
  openShell, flatRoof, door, signboard, win, acUnit, pipe, waterTank, vent, pot, bins, bench, bikeRack, tube, notice, screen,
  workBench, shelfUnit, chair, cone, firstAid, clock,
  WALL, WALL2, CONC, SIGN, TILE, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, SKY, WHITE, SAND, TRIM,
  INNER, WATER, SOIL, RAIN, DEEP, WOOD, POOL, ORANGE,
} from './_bundle-bld012.mjs';

export default async function make(row) {
  const out = await finish({ wall: [246, 236, 210], wall2: [176, 200, 214], roof: [112, 170, 186], accent: [120, 176, 214], trim: [104, 160, 178], inner: [250, 248, 238], floor: [206, 222, 226], conc: [222, 214, 196], water: [128, 212, 212] });
  const H = 3.12, Z0 = -2.89, Z1 = 2.61, X0 = -3.5, X1 = 3.5;
  const s = openShell({ X0, X1, Z0, Z1, H, t: 0.18, base: 0.5, dado: SKY, dadoH: 1.0 });

  // ---- the back strip: flat roof with a glazed roof monitor, the control desk under it
  flatRoof(-3.59, 3.59, Z0 - 0.06, -0.25, 3.27);
  const mz = -1.58;
  box(MINT, 0, 3.5, mz, 3.1, 0.44, 1.94);
  for (let i = 0; i <= 4; i++) for (const sz of [-1, 1]) box(IVORY, -1.55 + i * 0.775, 3.5, mz + sz * 0.98, 0.05, 0.44, 0.03);
  for (const sx of [-1, 1]) box(IVORY, sx * 1.56, 3.5, mz, 0.04, 0.44, 1.96);
  box(IVORY, 0, 3.775, mz, 3.5, 0.11, 2.24);
  box(TRIM, 0, 3.715, mz, 3.54, 0.03, 2.28);
  vent(-2.7, 3.27, -1.6, 0.3);
  waterTank(2.75, 3.27, -1.6, 0.3, 0.4, SKY, 0.12);
  for (const x of [-2.4, 0, 2.4]) tube(x, 3.11, -1.2, 1.0);
  // control desk, screen, shelves, notices
  workBench(-0.6, Z0 + 0.5, 2.4, '+z', ['monitor', 'laptop', 'monitor', 'jars'], { door: SKY, cell: 'rain' });
  chair(-1.1, -1.55, 10);
  screen(-0.6, 2.35, s.zi + 0.01, 1.3, 0.75, '+z', 'rain');
  shelfUnit(2.55, Z0 + 0.4, 1.3, 1.9, '+z', { fill: ['boot', 'box', 'binder'] });
  notice(1.25, 1.7, s.zi + 0.01, '+z', 0, 0.5);
  clock(1.25, 2.4, s.zi + 0.01, '+z');
  firstAid(-2.6, 1.5, s.zi + 0.01, '+z');
  // raincoats on hooks on the left inner wall
  for (let k = 0; k < 3; k++) {
    const z = -1.9 + k * 0.4;
    box(STEEL, s.xl + 0.04, 1.75, z, 0.08, 0.03, 0.03);
    box([BUTTER, SKY, BLUSH][k], s.xl + 0.08, 1.38, z, 0.08, 0.7, 0.3);
    box([BUTTER, SKY, BLUSH][k], s.xl + 0.08, 1.78, z, 0.1, 0.12, 0.16);
  }
  box(NAVY, s.xl + 0.15, 0.32, -1.5, 0.3, 0.4, 0.6); // a pump unit
  box(DARK, s.xl + 0.31, 0.38, -1.5, 0.01, 0.16, 0.3);

  // ---- the test basin under the rig
  const bx = 1.86, bz0 = -0.1, bz1 = 2.55, bcz = (bz0 + bz1) / 2, bd = bz1 - bz0;
  box(CONC, 0, 0.11, bcz, 2 * bx + 0.14, 0.22, bd + 0.14);
  box(POOL, 0, 0.44, bcz, 2 * bx - 0.3, 0.02, bd - 0.3, { uv: 0.6 });
  box(WATER, 0, 0.5, bcz, 2 * bx - 0.32, 0.04, bd - 0.32);
  for (const sz of [-1, 1]) {
    box(IVORY, 0, 0.5, bcz + sz * (bd / 2 - 0.08), 2 * bx, 0.56, 0.16);
    box(IVORY, sz * (bx - 0.08), 0.5, bcz, 0.16, 0.56, bd - 0.32);
  }
  box(TRIM, 0, 0.8, bcz + bd / 2 - 0.08, 2 * bx + 0.02, 0.04, 0.18);
  sticker(SIGN, 1.1, 0.5, bz1 + 0.002, 0.6, 0.15, '+z', stripCrop(2));
  // the tilted soil plot: half bare, half planted
  const plot = [box(STEEL, 0, 0, 0, 1.8, 0.08, 1.3), box(SOIL, 0, 0.07, 0, 1.74, 0.07, 1.24)];
  for (let i = 0; i < 6; i++) plot.push(box(i % 2 ? SAGE : LEAF, 0.15 + (i % 3) * 0.24, 0.16, -0.4 + Math.floor(i / 3) * 0.5, 0.18, 0.12, 0.2));
  for (const p of plot) transform(p, { rotX: 14, move: [-0.6, 0.78, 0.9] });
  box(STEEL, -0.6, 0.6, 0.35, 1.7, 0.3, 0.06); box(STEEL, -0.6, 0.6, 1.5, 1.7, 0.08, 0.06);
  box(TEAL, -0.6, 0.62, 1.62, 0.5, 0.12, 0.16); // run-off gutter box
  // a rain gauge and a flow meter on the rim
  cyl(WHITE, 1.3, 1.0, 2.47, 0.09, 0.4, 10); cyl(DARK, 1.3, 1.2, 2.47, 0.07, 0.01, 10, false);
  box(NAVY, 1.4, 0.55, 0.5, 0.5, 0.15, 0.4); // a small test tray
  for (const [x, z] of [[0.9, 1.7], [0.3, 2.1], [1.2, 1.1], [-1.2, 2.2]]) box(WHITE, x, 0.525, z, 0.18, 0.01, 0.18);

  // ---- the rain rig: posts, canopy, spray bars, nozzles, rain
  for (const x of [-2.17, 2.17]) for (const z of [-0.21, 2.89]) {
    box(TEAL, x, 1.86, z, 0.14, 3.72, 0.14);
    box(CONC, x, 0.05, z, 0.3, 0.1, 0.3);
    box(TEAL, x, 3.62, z, 0.2, 0.08, 0.2);
  }
  box(IVORY, 0, 3.81, 1.34, 4.57, 0.19, 3.33, { res: 1.2 });
  box(TRIM, 0, 3.69, 1.34, 4.5, 0.05, 3.26);
  for (const z of [-0.21, 2.89]) box(TEAL, 0, 3.66, z, 4.34, 0.1, 0.1);
  for (const x of [-1.55, 0, 1.55]) {
    box(TEAL, x, 3.6, 1.34, 0.1, 0.1, 2.6);
    for (const z of [0.41, 1.34, 2.27]) {
      box(STEEL, x, 3.5, z, 0.08, 0.12, 0.08); box(WHITE, x, 3.43, z, 0.15, 0.03, 0.15);
      for (const [dx, dz, top] of [[-0.1, 0.06, 3.3], [0.09, -0.07, 3.2]]) box(RAIN, x + dx, (top + 0.56) / 2 + 0.05, z + dz, 0.018, top - 0.66, 0.018);
    }
  }
  box(TEAL, 0, 3.6, -0.05, 3.2, 0.08, 0.08); // supply header
  bar(TEAL, [2.08, 3.55, -0.05], [2.08, 0.4, -0.05], 0.07);
  box(NAVY, 2.08, 0.25, -0.05, 0.36, 0.3, 0.3); // pump
  box(BUTTER, 2.08, 0.3, 0.105, 0.14, 0.08, 0.01);
  bar(STEEL, [-2.12, 0.3, -0.21], [2.12, 3.55, -0.21], 0.025);
  bar(STEEL, [2.12, 0.3, 2.89], [-2.12, 3.1, 2.89], 0.025);
  // the name board hanging under the canopy's front edge
  for (const x of [-1.25, 1.25]) box(STEEL, x, 3.62, 2.98, 0.03, 0.12, 0.03);
  signboard(0, 0, 3.33, 2.97, 2.7, 0.38, '+z', IVORY);
  sticker(SIGN, 2.17, 2.1, 2.983, 0.4, 0.2, '+z', smallCrop(0));
  box(BUTTER, 2.17, 2.1, 2.97, 0.44, 0.24, 0.02);

  // ---- the door: a short wall flank at the left front with the door, canopy, light and steps
  box(WALL, -2.65, 1.3, 2.53, 1.34, 2.6, 0.16, { uv: 1.5 });
  box(IVORY, -2.65, 2.62, 2.53, 1.4, 0.05, 0.22);
  door(-2.38, 2.61, '+z', { w: 0.8, h: 1.95, floor: 0.12, color: TEAL, canopy: TEAL, steps: 1, stepDepth: 0.46, canopyDepth: 0.5, cell: 'lab' });
  plate(plateCrop(0), -3.05, 1.6, 2.61, 0.3, 0.15, '+z');
  box(SAGE, -2.38, 0.005, 2.9, 0.8, 0.01, 0.36); // door mat
  pot(-3.25, 2.88, { kind: 'flower', flower: SKY, r: 0.16 });
  pot(-1.62, 2.92, { kind: 'tall', r: 0.14 });

  // ---- street side: bench, bins, bicycle, cone
  bench(1.0, 2.88, '+z', 1.2, TEAL);
  cone(-1.1, 2.95);
  bins(2.95, 1.7, '-x', 0.12);
  bikeRack(2.75, 0.45, '-x', BLUSH);
  box(CONC, 0, 0.005, 2.86, 7.0, 0.01, 0.5); // the apron in front

  // ---- outside walls: back windows with hoods, side AC, pipes, hose reel, meters
  for (const x of [-1.61, 0, 1.61]) win(x, 2.02, Z0, 0.72, 0.62, '-z', { cell: x ? 'lab' : 'rain', hood: SKY, mull: 1, sill: 0.12 });
  pipe(-3.3, Z0, 3.1, '-z'); pipe(3.3, Z0, 3.1, '-z');
  acUnit(2.4, 0, Z0, '-z');
  pipe(X1, 0.6, 3.05, '+x');
  win(X1, 2.0, -1.5, 0.9, 0.6, '+x', { cell: 'lab', sill: 0.08 });
  box(WHITE, X0 - 0.06, 0.9, 0.6, 0.12, 0.5, 0.4); box(NAVY, X0 - 0.125, 0.95, 0.6, 0.01, 0.2, 0.24); // meter box
  pipe(X0, -2.6, 3.05, '-x');
  notice(X0, 1.6, 1.5, '-x', 0, 0.5);

  return { ...out, bake: { rays: 48, far: 1.2 } };
}
