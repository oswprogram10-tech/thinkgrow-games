// 건축 외피 성능시험동 (building-envelope test hall): the open hall of bundle bld011 with the original's pieces refined
// in place: the tall teal rack of facade specimen panels on the left (3 shelves x 9 panels, its outer post standing
// outside the left wall, here a weather-test rig with a spray bar), and the blower fan unit on the right (air
// leakage test). Added: a mock-up window on a test frame, a sample desk and chart.
import {
  finish, shell, P, box, roundedBox, cylinder, transform, cylZ, cylX, bar, place, win, innerWindow, acUnit, pipe, desk, chair, boxes, bigPlant, notice,
  bins, bench, bikeRack, extinguisher, sticker, smallCrop, noteCrop, crop, decal, cellCrop, blower,
  WALL, WALL2, CONC, GLASS, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, PEACH, SKY, LILAC, WHITE, SAND, TRIM, SIGN, RED, ACCENT2, WOOD,
} from './_bundle-bld011.mjs';

export default async function make(row) {
  const look = { wall: [250, 240, 208], wall2: [168, 204, 170], roof: [90, 152, 150], accent: P.mint, accent2: [150, 200, 160], trim: [84, 140, 128], floor: [214, 224, 210], conc: [226, 216, 196] };
  const out = await finish(look);
  const S = shell(row, { cx: 0.12, sign: 3, cell: 'panel', doorColor: TEAL, canopy: NAVY, flower: BLUSH, stripe: MINT, tankMat: SKY });
  const { X0, X1, Z0, Z1, zi, xl, xr } = S;

  // ---- the specimen rack (as the original: posts at x -3.65 and -1.33, shelves at y 0.29 / 1.22 / 2.15, three
  // rows of upright panels at z -0.16 / 0.06 / 0.28); the inner post at -1.33, the outer frame outside the wall
  const rz = 0.06, rd = 0.93, kinds = [GLASS, CLAY, WOOD, GLASS, SAND, GLASS, SKY, GLASS, PEACH];
  for (const z of [rz - rd / 2 + 0.03, rz + rd / 2 - 0.03]) box(TEAL, -1.33, 1.43, z, 0.11, 2.79, 0.08);
  box(TEAL, -1.33, 2.81, rz, 0.11, 0.08, rd);
  [0.29, 1.22, 2.15].forEach((y, r) => {
    box(IVORY, (xl - 1.33) / 2, y, rz, -1.33 - xl, 0.08, rd);
    box(TRIM, -1.33 + 0.01, y, rz, 0.13, 0.1, rd);
    [-2.98, -2.42, -1.86].forEach((x, c) => [-0.16, 0.06, 0.28].forEach((z, k) => {
      const m = kinds[(r * 3 + c + k) % kinds.length];
      if (k === 2 && m === GLASS) {
        box(NAVY, x, y + 0.32, z, 0.51, 0.56, 0.04);
        crop(decal(GLASS, x, y + 0.32, z + 0.022, 0.43, 0.48, '+z'), cellCrop(['panel', 'ctrl', 'flow'][(r + c) % 3]), 256, 256);
      } else box(m === GLASS ? MINT : m, x, y + 0.32, z, 0.51, 0.56, 0.05);
    }));
    sticker(SIGN, -1.33 + 0.072, y - 0.0, rz, 0.3, 0.1, '+x', [0, 384 + 64 * (r % 2), 128, 64]);
  });
  // a weather-test rig on the outside of the left wall: two teal posts, a mock-up window, a spray bar, a drip tray
  const ox = -3.65, oz0 = -0.4, oz1 = 0.52;
  for (const z of [oz0, oz1]) box(TEAL, ox, 1.4, z, 0.11, 2.79, 0.1);
  box(TEAL, ox, 2.76, (oz0 + oz1) / 2, 0.11, 0.08, oz1 - oz0 + 0.1);
  win(X0, 1.5, rz, 0.6, 0.9, '-x', { cell: 'panel', frame: TEAL, sill: 0.08, mull: 1 });
  cylZ(STEEL, ox + 0.02, 2.55, rz, 0.035, oz1 - oz0 - 0.1, { seg: 6, res: 3 });
  for (let k = 0; k < 4; k++) box(SKY, ox + 0.02, 2.5, oz0 + 0.18 + k * 0.19, 0.04, 0.05, 0.04);
  box(STEEL, ox + 0.05, 0.1, rz, 0.2, 0.08, oz1 - oz0);
  bar(STEEL, [ox + 0.02, 2.55, oz1 - 0.05], [ox + 0.02, 0.2, oz1 + 0.2], 0.03);

  // ---- the blower unit on the right (as the original) for the air-leakage test, with a mock-up window on a frame
  blower(-0.04);
  const wx = 0.4, wz = 0.7;
  box(STEEL, wx, 0.15, wz, 1.3, 0.06, 0.6);
  for (const s of [-1, 1]) box(TEAL, wx + s * 0.6, 1.15, wz, 0.08, 2.0, 0.08);
  box(TEAL, wx, 2.12, wz, 1.28, 0.08, 0.08);
  box(WALL2, wx, 1.15, wz - 0.02, 1.12, 1.9, 0.06, { uv: 1.5 });
  place([box(WHITE, 0, 0, 0.02, 0.8, 1.0, 0.06), crop(decal(GLASS, 0, 0, 0.052, 0.7, 0.9, '+z'), cellCrop('panel'), 256, 256), box(WHITE, 0, 0, 0.06, 0.03, 0.9, 0.02)], wx, 1.25, wz, '+z');
  // a duct from the blower box to the mock-up's frame
  cylX(STEEL, 1.5, 0.75, wz, 0.12, 1.0, { seg: 8, res: 0.15 });
  sticker(SIGN, wx, 0.5, wz + 0.035, 0.36, 0.18, '+z', smallCrop(0));

  // ---- back wall: sample desk with a monitor, chart, boxes, plant, extinguisher
  desk(0.6, zi + 0.32, 1.6, '+z', { cell: 'panel', monitors: 2 });
  chair(0.65, -1.75, 190, TEAL);
  notice(-0.75, 1.5, zi + 0.012, '+z', 3, 0.5);
  boxes(xr - 0.4, -2.25, -8);
  bigPlant(-1.1, -2.3, 1.0);
  extinguisher(xr - 0.25, 1.95);

  // ---- outside: side windows, drainpipe, AC unit, street life
  win(X1, 1.9, -1.4, 0.8, 0.7, '+x', { cell: 'panel', frame: NAVY, sill: 0.07 });
  innerWindow(xr, 1.9, -1.4, 0.8, 0.7, '-x', 'ctrl');
  win(X0, 2.0, -2.1, 0.6, 0.6, '-x', { cell: 'ctrl', frame: NAVY, sill: 0.1 });
  acUnit(X0 + 0.04, 0, 1.75, '-x');
  pipe(X0, -1.3, 3.2, '-x');
  bench(2.35, Z1 + 0.25, '+z', 1.3);
  bins(0.6, Z1 + 0.26, '+z');
  return out;
}
