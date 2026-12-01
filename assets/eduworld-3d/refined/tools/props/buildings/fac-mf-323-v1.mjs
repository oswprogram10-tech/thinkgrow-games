// 야생조류 충돌 재활동 (wild bird window-strike rehabilitation): the original's open diorama kept open. Back strip
// under a flat teal roof with a glazed clerestory, three back windows (with anti-collision dot stickers), the
// recovery corner at the left (turf mat, low partition, treatment table with a carrier and a nest basket) and an
// outside planter bed with a bird feeder against the left wall.
import {
  P, box, cylinder, transform, finish, shell, doorBay, signboard, win, innerWin, notice, tube, acUnit, pipe, waterTank, vent, pot, bins, bench, bike,
  chair, desk, awning, boxes, bigPlant, shrub, bar, plate, smallCrop, sticker, glassPane,
  WALL, CONC, SIGN, WOOD, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, PEACH, SKY, WHITE, SAND, TURF, INNER, LILAC,
} from './_bundle-bld009.mjs';

const bird = (x, y, z, c = SKY, rot = 0) => [
  transform(box(c, 0, 0.07, 0, 0.16, 0.12, 0.1), { rotY: rot, move: [x, y, z] }), transform(box(c, 0.08, 0.15, 0, 0.08, 0.08, 0.08), { rotY: rot, move: [x, y, z] }),
  transform(box(BUTTER, 0.135, 0.15, 0, 0.04, 0.025, 0.03), { rotY: rot, move: [x, y, z] }), transform(box(c, -0.1, 0.09, 0, 0.08, 0.02, 0.06), { rotY: rot, move: [x, y, z] }),
];

export default async function make(row) {
  const { materials, textures } = await finish({ wall: [252, 228, 188], wall2: [228, 172, 136], accent: P.sky, trim: P.teal, door: [92, 150, 126], floor: [214, 228, 214] });
  const S = shell({ X0: -2.73, X1: 3.27, Z0: -2.44, Z1: 2.16, H: 3.02, roofZ: -0.24, over: 0.09, clere: { w: 2.7, d: 1.66, h: 0.45, cap: 0.12, x: 0.27 }, dado: SKY });
  const { xl, xr, zi, fy, H, rz, top } = S, dx = row.entrance.x;

  // signboard on the roof's fascia and on the door pier, door bay at the entrance
  signboard(0, 0.27, H - 0.21, rz, 2.7, 0.42);
  const pier = 2 * (dx - xl);
  doorBay(dx, S.Z1 - 0.09, row.d / 2, { pier, top: 2.95, plateIdx: 0 });
  signboard(0, dx, 2.68, S.Z1 - 0.0, pier - 0.2, (pier - 0.2) * 0.156);

  // back wall: three windows with dot stickers, flower boxes; inside faces too; drainpipes at the corners
  for (const [i, x] of [-1.11, 0.27, 1.65].entries()) {
    win(x, 1.96, S.Z0, 0.8, 0.72, '-z', { cell: 'bird', flowers: i !== 1, frame: TEAL });
    innerWin(x, 1.96, zi, 0.8, 0.72, '+z', 'bird');
    awning(x, 2.44, S.Z0, 1.0, 0.21, '-z', [PEACH, WHITE], 5);
  }
  pipe(-2.55, S.Z0, H + 0.1, '-z'); pipe(3.1, S.Z0, H + 0.1, '-z');

  // right wall (outside): two framed windows, a vent grille, a pipe
  win(S.X1, 1.9, -1.4, 0.8, 0.75, '+x', { cell: 'bird', frame: TEAL, sill: 0.08 });
  win(S.X1, 1.9, 0.9, 0.8, 0.75, '+x', { cell: 'lab', frame: TEAL, sill: 0.08 });
  box(STEEL, S.X1 + 0.02, 2.7, -0.25, 0.04, 0.3, 0.4); for (let k = 0; k < 2; k++) box(DARK, S.X1 + 0.045, 2.63 + k * 0.13, -0.25, 0.01, 0.02, 0.34);
  // inner face of the right windows
  innerWin(xr, 1.9, -1.4, 0.8, 0.75, '-x', 'bird'); innerWin(xr, 1.9, 0.9, 0.8, 0.75, '-x', 'lab');

  // left wall (outside): a small window, the planter bed with shrubs and a bird feeder
  win(S.X0, 1.8, -1.5, 0.6, 0.6, '-x', { cell: 'bird', frame: TEAL, sill: 0.08, grille: true });
  box(TURF, -3.045, 0.05, 0.03, 0.63, 0.1, 2.0, { uv: 1 });
  box(IVORY, -3.05, 0.32, 0.03, 0.3, 0.44, 1.7); box(CLAY, -3.05, 0.55, 0.03, 0.34, 0.04, 1.74);
  for (const z of [-0.55, 0.0, 0.55]) shrub(-3.05, z, 0.32, 0.56);
  for (const [z, c] of [[-0.3, BLUSH], [0.3, BUTTER]]) box(c, -3.0, 0.92, z, 0.1, 0.06, 0.1);
  box(WOOD, -3.25, 0.8, -0.9, 0.05, 1.6, 0.05); box(WOOD, -3.25, 1.62, -0.9, 0.2, 0.03, 0.24);
  transform(box(CLAY, 0, 0, 0, 0.22, 0.04, 0.34), { rotX: 0, rotZ: 25, move: [-3.25, 1.78, -0.9] }); box(SAND, -3.25, 1.68, -0.9, 0.14, 0.14, 0.18);
  bird(-3.2, 1.62, -0.72, SKY, 90);

  // ---- inside: the recovery corner (turf mat, low partition, treatment table)
  box(TURF, -1.55, fy + 0.02, 0.03, 1.94, 0.03, 2.1, { uv: 1 });
  box(IVORY, -0.62, fy + 0.46, 0.03, 0.12, 0.92, 1.7); box(WOOD, -0.62, fy + 0.94, 0.03, 0.16, 0.05, 1.76);
  for (const z of [-0.6, 0.0, 0.6]) box(STEEL, -0.62, fy + 0.5, z + 0.3, 0.13, 0.02, 0.02);
  // treatment table
  for (const lx of [-2.3, -1.4]) for (const lz of [-0.4, 0.45]) box(TEAL, lx, fy + 0.45, lz, 0.06, 0.9, 0.06);
  box(TEAL, -1.85, fy + 0.25, 0.03, 0.95, 0.04, 0.9); box(SAND, -1.85, fy + 0.33, 0.03, 0.7, 0.12, 0.6);
  box(WHITE, -1.85, fy + 0.93, 0.03, 1.3, 0.06, 1.05); box(MINT, -1.85, fy + 0.965, 0.1, 0.8, 0.01, 0.5);
  // carrier (teal, with a grille door) and a nest basket with a recovering bird, a scale
  box(TEAL, -2.22, fy + 1.18, -0.15, 0.46, 0.44, 0.5); box(DARK, -2.22, fy + 1.16, 0.105, 0.3, 0.26, 0.01);
  for (let k = 0; k < 4; k++) box(STEEL, -2.33 + k * 0.075, fy + 1.16, 0.115, 0.015, 0.26, 0.01);
  box(IVORY, -2.22, fy + 1.43, -0.15, 0.18, 0.04, 0.05);
  cylinder(WOOD, -1.5, fy + 1.03, 0.05, 0.24, 0.14, { seg: 10, res: 10 }); cylinder(SAND, -1.5, fy + 1.105, 0.05, 0.19, 0.02, { seg: 10, res: 10 });
  bird(-1.52, fy + 1.1, 0.05, PEACH, -20);
  box(WHITE, -1.85, fy + 1.0, 0.42, 0.26, 0.06, 0.2); box(NAVY, -1.85, fy + 1.035, 0.47, 0.12, 0.01, 0.06);
  // a perch stand with two birds in the turf corner
  box(WOOD, -1.0, fy + 0.6, 0.75, 0.05, 1.2, 0.05); box(WOOD, -1.0, fy + 1.15, 0.75, 0.6, 0.04, 0.04); box(WOOD, -1.0, fy + 0.85, 0.75, 0.4, 0.04, 0.04);
  box(WOOD, -1.0, fy + 0.03, 0.75, 0.4, 0.04, 0.4);
  bird(-1.2, fy + 1.17, 0.75, LILAC); bird(-0.85, fy + 0.87, 0.75, BUTTER, 180);

  // recovery cage rack along the back wall (cubbies with bar fronts, towels, a bird in two of them)
  const rx = 0.75, rw = 2.2;
  box(IVORY, rx, fy + 0.65, zi + 0.25, rw, 1.3, 0.5);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
    const cx = rx - rw / 2 + (rw / 3) * (c + 0.5), cy = fy + 0.36 + r * 0.6;
    box(SKY, cx, cy, zi + 0.505, rw / 3 - 0.1, 0.5, 0.01);
    for (let k = 0; k < 3; k++) box(STEEL, cx - 0.2 + k * 0.2, cy, zi + 0.52, 0.015, 0.48, 0.015);
    box(STEEL, cx, cy + 0.2, zi + 0.52, rw / 3 - 0.14, 0.02, 0.02);
    if ((r + c) % 2 === 0) box([PEACH, LILAC, BUTTER][c], cx, cy - 0.17, zi + 0.4, 0.4, 0.08, 0.12);
    sticker(SIGN, cx + 0.16, cy + 0.17, zi + 0.535, 0.16, 0.08, '+z', smallCrop(0));
  }
  box(WOOD, rx, fy + 1.32, zi + 0.25, rw + 0.04, 0.04, 0.52);
  bird(0.1, fy + 1.34, zi + 0.25, SKY, 10); boxes(1.7, zi + 0.25, 0, fy + 1.34);
  // notices
  notice(-1.9, 1.95, zi + 0.012, '+z', 0, 0.56); notice(xr, 1.3, 1.5, '-x', 4, 0.44);
  // desk with a monitor at the right wall, a stool, a sink bench, a plant
  desk(xr - 0.33, 0.2, 1.2, '-x'); chair(2.35, 0.2, -90, NAVY);
  box(WHITE, xr - 0.3, fy + 0.44, -1.35, 0.6, 0.88, 1.0); box(WHITE, xr - 0.3, fy + 0.9, -1.35, 0.64, 0.05, 1.04);
  box(STEEL, xr - 0.3, fy + 0.93, -1.35, 0.44, 0.02, 0.5); box(STEEL, xr - 0.48, fy + 1.1, -1.35, 0.04, 0.3, 0.04);
  for (const z of [-1.7, -1.0]) box(SKY, xr - 0.005, fy + 0.45, z, 0.01, 0.6, 0.3);
  bigPlant(2.75, 1.6, 1.1);
  boxes(0.2, 1.4, 20);
  // ceiling lights under the roof
  for (const x of [-1.5, 0.27, 2.0]) tube(x, H - 0.01, -1.2, 1.0);

  // roof: water tank, an AC condenser, vents
  waterTank(-2.0, top, -1.4, 0.3, 0.36, SKY); acUnit(2.55, top, -1.75, '+z', true);
  vent(-1.0, top, -2.1); vent(2.0, top, -0.6, 0.25);

  // the street strip in front: bench, bins, bicycle, potted plants
  bench(1.4, 2.42, '+z', 1.2); bins(2.65, 2.42, '+z'); bike(-0.1, 2.48, '+z', BLUSH);
  pot(-2.67, 2.45, { kind: 'flower', flower: BLUSH, r: 0.14 });

  return { materials, textures };
}
