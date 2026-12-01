// 생태 시료 장기보관동 (long-term ecological sample store): the original's open diorama kept open. Back strip under a
// flat teal roof with a glazed clerestory, three back windows, the tall teal-ended sample rack running in from the
// left wall (three shelves of sample boxes), ultra-low freezers and nitrogen dewars inside, and outside the left wall
// a liquid-nitrogen tank in a teal cage where the original's rack end stood.
import {
  P, box, cylinder, transform, finish, shell, doorBay, signboard, win, innerWin, notice, tube, acUnit, pipe, waterTank, vent, pot, bins, bench, bike,
  chair, desk, awning, boxes, bigPlant, shrub, bar, plate, smallCrop, sticker, glassPane, shelf,
  WALL, CONC, SIGN, WOOD, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, PEACH, SKY, WHITE, SAND, INNER, LILAC,
} from './_bundle-bld009.mjs';

/** An upright ultra-low freezer, front +z, centred at (x, z) on the floor. */
function freezer(x, z, w = 0.72, h = 1.85, y = 0.12) {
  box(WHITE, x, y + h / 2, z, w, h, 0.78);
  box(IVORY, x, y + h / 2 + 0.04, z + 0.395, w - 0.08, h - 0.3, 0.02);
  box(NAVY, x, y + h - 0.12, z + 0.395, w - 0.12, 0.14, 0.02); box(MINT, x - 0.12, y + h - 0.12, z + 0.408, 0.2, 0.07, 0.005);
  box(STEEL, x + w / 2 - 0.1, y + h * 0.55, z + 0.42, 0.04, 0.4, 0.04);
  sticker(SIGN, x - 0.04, y + h * 0.66, z + 0.407, 0.36, 0.18, '+z', smallCrop(1));
  box(DARK, x, y + 0.06, z, w - 0.04, 0.12, 0.74);
}
/** A nitrogen dewar on casters. */
function dewar(x, z, r = 0.2, h = 0.7, y = 0.12) {
  cylinder(STEEL, x, y + 0.05 + h / 2, z, r, h, { seg: 10, res: 1, bevel: 0.04 });
  cylinder(WHITE, x, y + h + 0.1, z, r * 0.45, 0.1, { seg: 8, res: 10 });
  box(SKY, x, y + 0.05 + h * 0.6, z + r - 0.01, 0.16, 0.1, 0.03);
  box(DARK, x, y + 0.025, z, r * 1.8, 0.05, r * 1.8);
}

export default async function make(row) {
  const { materials, textures } = await finish({ wall: [208, 238, 216], wall2: [120, 178, 176], accent: P.sky, trim: P.navy, door: [92, 132, 168], floor: [226, 222, 236], roof: [112, 170, 172], inner: [250, 250, 242] });
  const S = shell({ X0: -2.82, X1: 3.18, Z0: -2.44, Z1: 2.16, H: 2.67, roofZ: -0.24, over: 0.09, clere: { w: 2.7, d: 1.66, h: 0.45, cap: 0.12, x: 0.18 }, dado: MINT });
  const { xl, xr, zi, fy, H, rz, top } = S, dx = row.entrance.x;

  signboard(1, 0.18, H - 0.21, rz, 2.6, 0.4);
  const pier = 2 * (dx - xl);
  doorBay(dx, S.Z1 - 0.09, row.d / 2, { pier, top: 2.62, h: 1.9, plateIdx: 1, canopy: NAVY });
  signboard(1, dx, 2.44, S.Z1, pier - 0.24, (pier - 0.24) * 0.156);

  // back wall: three windows (hoods), their inner faces; pipes
  for (const [i, x] of [-1.2, 0.18, 1.56].entries()) {
    win(x, 1.77, S.Z0, 0.8, 0.7, '-z', { cell: 'store', frame: NAVY, flowers: i === 1, grille: i !== 1 });
    innerWin(x, 1.77, zi, 0.8, 0.7, '+z', 'store');
    awning(x, 2.24, S.Z0, 1.0, 0.21, '-z', [NAVY, WHITE], 5);
  }
  pipe(-2.64, S.Z0, H + 0.1, '-z'); pipe(3.0, S.Z0, H + 0.1, '-z');
  // right wall: one window, a vent, a pipe
  win(S.X1, 1.75, -1.2, 0.9, 0.7, '+x', { cell: 'store', frame: NAVY, sill: 0.08 });
  innerWin(xr, 1.75, -1.2, 0.9, 0.7, '-x', 'store');
  box(STEEL, S.X1 + 0.02, 2.2, 0.9, 0.04, 0.32, 0.42); for (let k = 0; k < 2; k++) box(DARK, S.X1 + 0.045, 2.14 + k * 0.12, 0.9, 0.01, 0.03, 0.34);
  plate(smallCrop(0), S.X1, 1.4, 0.9, 0.5, 0.25, '+x', BUTTER);

  // outside the left wall: the liquid nitrogen tank in a teal cage (where the original's rack end stands)
  const cx = -3.05;
  box(CONC, cx, 0.04, 0.03, 0.44, 0.08, 0.93);
  for (const z of [-0.42, 0.48]) box(TEAL, cx - 0.17, 1.33, z, 0.1, 2.5, 0.06);
  box(TEAL, cx - 0.17, 2.6, 0.03, 0.1, 0.08, 0.96); box(TEAL, cx - 0.17, 0.5, 0.03, 0.08, 0.06, 0.9); box(TEAL, cx - 0.17, 1.6, 0.03, 0.08, 0.06, 0.9);
  for (let k = 0; k < 4; k++) box(STEEL, cx - 0.17, 1.33, -0.24 + k * 0.18, 0.02, 2.4, 0.02);
  cylinder(WHITE, cx + 0.02, 1.08, 0.03, 0.18, 1.9, { seg: 10, res: 2, bevel: 0.08 });
  box(NAVY, cx + 0.02, 1.4, 0.21, 0.12, 0.12, 0.02); box(BUTTER, cx + 0.02, 1.4, 0.222, 0.06, 0.06, 0.005);
  bar(STEEL, [cx + 0.02, 2.0, 0.03], [S.X0, 2.0, 0.03], 0.04);
  plate(smallCrop(1), cx - 0.2, 2.2, 0.03, 0.3, 0.15, '-x', WHITE);
  win(S.X0, 1.7, -1.4, 0.6, 0.55, '-x', { cell: 'store', frame: NAVY, sill: 0.08 });

  // ---- inside: the long sample rack from the left wall, teal end panel
  const r0 = xl, r1 = -0.86, rlen = r1 - r0, rcx = (r0 + r1) / 2, rz0 = 0.03;
  box(TEAL, r1 - 0.03, fy + 1.15, rz0, 0.06, 2.3, 0.93);
  box(TEAL, r0 + 0.03, fy + 1.15, rz0, 0.04, 2.3, 0.93);
  for (const [k, y] of [0.17, 0.9, 1.63, 2.3].entries()) {
    box(IVORY, rcx, fy + y, rz0, rlen - 0.04, 0.05, 0.9);
    if (k === 3) break;
    for (let i = 0; i < 3; i++) {
      const bx = r0 + 0.05 + (rlen - 0.1) * (i + 0.5) / 3;
      box([SAND, SKY, SAND][(i + k) % 3], bx, fy + y + 0.27, rz0 + 0.1, 0.5, 0.5, 0.6);
      sticker(SIGN, bx, fy + y + 0.33, rz0 + 0.402, 0.26, 0.13, '+z', smallCrop(k === 1 ? 1 : 0));
    }
  }
  // freezers along the back wall, a chest freezer, dewars
  freezer(-0.3, zi + 0.42); freezer(0.5, zi + 0.42, 0.72, 1.85);
  box(WHITE, 1.55, fy + 0.45, zi + 0.4, 1.1, 0.9, 0.7); box(IVORY, 1.55, fy + 0.92, zi + 0.4, 1.14, 0.06, 0.74); box(NAVY, 1.55, fy + 0.7, zi + 0.755, 0.3, 0.1, 0.01);
  boxes(1.4, zi + 0.4, 0, fy + 0.95);
  dewar(2.55, zi + 0.4); dewar(2.65, -1.0, 0.16, 0.55);
  notice(0.1, 2.15, zi + 0.012, '+z', 1, 0.5);
  // label desk at the right wall with a stool; tube rack shelf; plant
  desk(xr - 0.33, 0.35, 1.2, '-x'); chair(2.3, 0.35, -90, TEAL);
  shelf(xr - 0.22, 1.55, 0.9, 1.4, '-x', { rows: 3, d: 0.36, fill: ['tube', 'binder'] });
  bigPlant(-0.3, 1.6, 1.0);
  // a sample cart in the middle
  box(STEEL, 0.6, fy + 0.45, 0.9, 0.04, 0.8, 0.04); box(WHITE, 0.6, fy + 0.2, 0.9, 0.8, 0.04, 0.5); box(WHITE, 0.6, fy + 0.7, 0.9, 0.8, 0.04, 0.5);
  for (const k of [-0.2, 0.0, 0.2]) box([MINT, BLUSH, BUTTER][Math.round(k * 5 + 1)], 0.6 + k * 1.5, fy + 0.77, 0.9, 0.22, 0.1, 0.3);
  box(SAND, 0.6, fy + 0.32, 0.9, 0.5, 0.2, 0.35);
  for (const x of [-1.6, 0.18, 1.9]) tube(x, H - 0.01, -1.2, 1.0);

  // roof: water tank, AC condensers, vents
  waterTank(-2.1, top, -1.4, 0.28, 0.3, SKY); acUnit(2.45, top, -1.75, '+z', true);
  vent(-1.2, top, -2.1, 0.22); vent(2.4, top, -0.6, 0.2);

  // street strip: bins, bench, bicycle, planters
  bins(2.7, 2.42, '+z'); bike(1.4, 2.48, '+z', SKY); bench(0.0, 2.42, '+z', 1.0);
  pot(-2.75, 2.45, { kind: 'flower', flower: BUTTER, r: 0.14 }); pot(-0.85, 2.45, { kind: 'bush', r: 0.13 });
  return { materials, textures };
}
