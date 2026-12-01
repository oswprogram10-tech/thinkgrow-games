// 환경독성 시험소 (environmental toxicity test lab): the original's open diorama kept open. Back strip under a flat
// teal roof with a glazed clerestory, three back windows, the exposure test chamber with its round teal porthole on
// a teal equipment plinth at the left with a tall reagent cabinet beside it, an aquarium bench (fish / daphnia tests)
// along the back wall, a lab island; outside the left wall the plinth's exhaust box and a duct up to the roof.
import {
  P, box, cylinder, transform, finish, shell, doorBay, signboard, win, innerWin, notice, tube, acUnit, pipe, waterTank, vent, pot, bins, bench, bike,
  chair, desk, awning, boxes, bigPlant, bar, plate, smallCrop, sticker, glassPane, labBench, ring, shelf,
  WALL, CONC, SIGN, WOOD, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, PEACH, SKY, WHITE, SAND, INNER, LILAC,
} from './_bundle-bld009.mjs';

export default async function make(row) {
  const { materials, textures } = await finish({ wall: [246, 206, 182], wall2: [206, 150, 120], accent: P.mint, trim: P.teal, door: [96, 150, 128], floor: [214, 226, 232] });
  const S = shell({ X0: -3.45, X1: 3.55, Z0: -2.89, Z1: 2.61, H: 3.12, roofZ: -0.25, over: 0.09, clere: { w: 3.15, d: 1.98, h: 0.45, cap: 0.12, x: 0.05 }, dado: PEACH });
  const { xl, xr, zi, fy, H, rz, top } = S, dx = row.entrance.x;

  signboard(2, 0.05, H - 0.21, rz, 2.6, 0.4);
  const pier = 2 * (dx - xl);
  doorBay(dx, S.Z1 - 0.09, row.d / 2, { pier, top: 2.95, w: 0.95, plateIdx: 2, canopy: TEAL });
  signboard(2, dx, 2.7, S.Z1, pier - 0.3, (pier - 0.3) * 0.156);

  // back wall windows, their inner faces, pipes
  for (const [i, x] of [-1.56, 0.05, 1.66].entries()) {
    win(x, 2.02, S.Z0, 0.82, 0.72, '-z', { cell: 'lab', frame: TEAL, flowers: i !== 1 });
    innerWin(x, 2.02, zi, 0.82, 0.72, '+z', 'lab');
    awning(x, 2.5, S.Z0, 1.02, 0.21, '-z', [TEAL, WHITE], 5);
  }
  pipe(-3.27, S.Z0, H + 0.1, '-z'); pipe(3.37, S.Z0, H + 0.1, '-z');
  // right wall windows, a vent grille, a warning plate
  win(S.X1, 1.95, -1.6, 0.9, 0.75, '+x', { cell: 'lab', frame: TEAL, sill: 0.08 });
  win(S.X1, 1.95, 0.9, 0.9, 0.75, '+x', { cell: 'screen', frame: TEAL, sill: 0.08 });
  innerWin(xr, 1.95, -1.6, 0.9, 0.75, '-x', 'lab'); innerWin(xr, 1.95, 0.9, 0.9, 0.75, '-x', 'screen');
  box(STEEL, S.X1 + 0.02, 2.75, -0.35, 0.04, 0.3, 0.42); for (let k = 0; k < 2; k++) box(DARK, S.X1 + 0.045, 2.69 + k * 0.12, -0.35, 0.01, 0.03, 0.34);
  plate(smallCrop(0), S.X1, 1.35, -0.35, 0.5, 0.25, '+x', BUTTER);

  // ---- the test chamber on its teal plinth (left), the tall reagent cabinet
  const pz = 0.06, px0 = xl, px1 = -1.47;
  box(TEAL, (px0 + px1) / 2, fy + 0.25, pz, px1 - px0, 0.5, 1.7);
  for (let k = 0; k < 3; k++) box(DARK, -2.0 + k * 0.18, fy + 0.25, pz + 0.855, 0.1, 0.3, 0.01);
  box(IVORY, (px0 + px1) / 2, fy + 0.51, pz, px1 - px0 + 0.04, 0.03, 1.74);
  const cy = 0.62 + 0.54;
  box(SAND, -2.09, cy, pz, 1.08, 1.08, 1.08); box(IVORY, -2.09, cy + 0.56, pz, 1.12, 0.05, 1.12);
  ring(TEAL, -2.09, cy + 0.04, pz + 0.56, 0.31, 0.09, 0.08, 14);
  glassPane(-2.09, cy + 0.04, pz + 0.545, 0.44, 0.44, '+z', 'lab');
  box(STEEL, -1.79, cy + 0.04, pz + 0.6, 0.04, 0.2, 0.04);
  box(NAVY, -1.6, cy + 0.3, pz + 0.3, 0.02, 0.3, 0.3); glassPane(-1.588, cy + 0.3, pz + 0.3, 0.24, 0.2, '+x', 'screen');
  for (const k of [0, 1, 2]) box([MINT, BUTTER, BLUSH][k], -1.588, cy + 0.06, pz + 0.2 + k * 0.1, 0.01, 0.05, 0.05);
  bar(STEEL, [-2.3, cy + 0.54, pz - 0.3], [-2.3, H - 0.02, pz - 0.3], 0.1);
  // tall cabinet (glazed doors, hazard label)
  box(IVORY, -3.0, 0.62 + 0.855, pz, 0.46, 1.71, 1.24);
  box(WHITE, -3.0, 0.62 + 0.855, pz + 0.625, 0.4, 1.6, 0.02); glassPane(-3.0, 0.62 + 1.05, pz + 0.637, 0.32, 0.9, '+z', 'store');
  sticker(SIGN, -3.0, 0.62 + 0.4, pz + 0.637, 0.34, 0.17, '+z', smallCrop(0));
  // ---- the aquarium bench along the back wall, a reagent shelf above
  labBench(0.6, zi + 0.32, 2.8, '+z', ['tank', 'tank', 'tank', 'tank'], { doors: PEACH });
  box(WOOD, 0.6, 2.75, zi + 0.12, 2.8, 0.04, 0.24);
  for (let i = 0; i < 5; i++) box([WHITE, CLAY, SAND, MINT][i % 4], -0.4 + i * 0.5, 2.85, zi + 0.12, 0.12, 0.16, 0.12);
  notice(-1.0, 1.45, zi + 0.012, '+z', 2, 0.5);
  // the lab island, stools
  labBench(0.7, 0.75, 2.0, '+z', ['flasks', 'scope', 'sink'], { doors: MINT });
  box(STEEL, 0.7, fy + 1.45, 0.45, 2.0, 0.04, 0.3); for (const s of [-1, 1]) box(STEEL, 0.7 + s * 0.95, fy + 1.2, 0.45, 0.04, 0.5, 0.04);
  for (let i = 0; i < 5; i++) box([WHITE, SKY, BLUSH, WHITE, BUTTER][i], 0.0 + i * 0.35, fy + 1.55, 0.45, 0.1, 0.16, 0.1);
  chair(0.2, 1.55, 180, TEAL); chair(1.3, 1.55, 180, TEAL);
  // right wall: chemical cabinet, desk, safety shower
  box(BUTTER, xr - 0.28, fy + 0.6, -0.4, 0.52, 1.2, 0.9); box(ACCENT, xr - 0.535, fy + 0.62, -0.4, 0.01, 1.0, 0.8);
  sticker(SIGN, xr - 0.545, fy + 0.95, -0.4, 0.4, 0.2, '-x', smallCrop(0)); box(STEEL, xr - 0.55, fy + 0.6, -0.4, 0.03, 0.2, 0.03);
  desk(xr - 0.33, 1.55, 1.2, '-x'); chair(2.6, 1.55, -90, NAVY);
  box(LEAF, xr - 0.15, fy + 1.1, -1.9, 0.05, 2.2, 0.05); box(LEAF, xr - 0.35, fy + 2.2, -1.9, 0.4, 0.05, 0.05); cylinder(LEAF, xr - 0.52, fy + 2.12, -1.9, 0.14, 0.08, { seg: 8, res: 10 });
  box(LEAF, xr - 0.3, fy + 1.0, -1.9, 0.3, 0.05, 0.05); cylinder(WHITE, xr - 0.42, fy + 1.06, -1.9, 0.1, 0.06, { seg: 8, res: 10 });
  boxes(-1.0, 1.8, 15);
  for (const x of [-2.0, 0.05, 2.1]) tube(x, H - 0.01, -1.5, 1.0);

  // outside the left wall: the plinth's exhaust box and a duct up past the roof
  box(TEAL, -3.545, 0.33, pz, 0.17, 0.62, 1.7);
  for (let k = 0; k < 4; k++) box(DARK, -3.635, 0.18 + k * 0.1, pz, 0.01, 0.04, 1.4);
  cylinder(STEEL, -3.555, 2.0, pz + 0.5, 0.08, 3.3, { seg: 8, res: 10 });
  for (const y of [1.2, 2.4]) box(STEEL, -3.5, y, pz + 0.5, 0.12, 0.04, 0.2);
  cylinder(STEEL, -3.545, 3.7, pz + 0.5, 0.095, 0.08, { seg: 8, res: 10 });
  win(S.X0, 1.9, -1.6, 0.6, 0.6, '-x', { cell: 'lab', frame: TEAL, sill: 0.08, grille: true });

  // roof: water tank, AC condenser, vents
  waterTank(-2.6, top, -1.5, 0.3, 0.34, SKY); acUnit(2.7, top, -2.0, '+z', true);
  vent(-1.8, top, -2.5, 0.22); vent(2.6, top, -0.7, 0.2);

  // street strip
  bench(-0.6, 2.87, '+z', 1.1); bike(0.9, 2.92, '+z', MINT); bins(2.95, 2.87, '+z');
  pot(-3.35, 2.9, { kind: 'flower', flower: BLUSH, r: 0.14 }); pot(-1.35, 2.9, { kind: 'bush', r: 0.13 }); pot(2.2, 2.9, { kind: 'flower', flower: BUTTER, r: 0.12 });
  return { materials, textures };
}
