// 저속 풍동 실험동 (low-speed wind tunnel hall): the open hall of bundle bld011 with the original's big round tunnel
// mouth on the left (pushing out through the side wall), a model aircraft on a sting in its jet, and the blower fan
// unit on the right; a control desk at the back and a cup anemometer on the roof.
import {
  finish, shell, P, box, roundedBox, cylinder, transform, cylZ, bar, place, win, innerWindow, acUnit, pipe, desk, chair, boxes, bigPlant, notice,
  bins, bench, bikeRack, extinguisher, sticker, smallCrop, cylX, WOOD, blower,
  WALL, CONC, GLASS, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, PEACH, SKY, WHITE, SAND, TRIM, SIGN, RED, ACCENT2,
} from './_bundle-bld011.mjs';

export default async function make(row) {
  const look = { wall: [250, 236, 208], wall2: [150, 190, 214], roof: [96, 150, 170], accent: P.sky, accent2: [150, 196, 222], trim: [92, 140, 160], floor: [206, 222, 226], conc: [226, 214, 192] };
  const out = await finish(look);
  const S = shell(row, { cx: 0.15, sign: 0, cell: 'flow', tankX: -2.4, doorColor: NAVY, canopy: TEAL, flower: BUTTER });
  const { X0, X1, Z0, Z1, zi, xl, xr } = S;

  // ---- the tunnel (as the original: axis along z, mouth facing the open front, through the left wall)
  const tx = -2.45, ty = 1.55, tz = 0.06, R = 1.24, L = 1.86;
  box(CONC, tx, 0.2, tz, 2.17, 0.4, 2.02);
  box(TEAL, tx, 0.405, tz, 2.21, 0.03, 2.06);
  for (const z of [-0.55, 0.65]) { box(TEAL, tx, 0.62, z, 1.7, 0.44, 0.22); box(STEEL, tx, 0.86, z, 1.9, 0.05, 0.26); }
  cylZ(IVORY, tx, ty, tz, R, L, { seg: 22, res: 3 });
  for (const z of [tz - L / 2 + 0.06, tz]) cylZ(SKY, tx, ty, z, R + 0.03, 0.1, { seg: 22, res: 3, caps: false });
  cylZ(TEAL, tx, ty, 0.99, R + 0.045, 0.16, { seg: 22, res: 3 });
  // the dark throat, a honeycomb straightener grid across it and a bolt ring
  cylZ(DARK, tx, ty, 1.075, R - 0.16, 0.02, { seg: 22, res: 3 });
  cylZ(STEEL, tx, ty, 1.09, R - 0.5, 0.02, { seg: 18, res: 3, caps: false });
  cylZ(DARK, tx, ty, 1.0, R - 0.52, 0.2, { seg: 18, res: 3 });
  box(STEEL, tx, ty, 1.1, 0.02, 2 * (R - 0.2), 0.015); box(STEEL, tx, ty, 1.1, 2 * (R - 0.2), 0.02, 0.015);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; box(STEEL, tx + Math.cos(a) * (R - 0.06), ty + Math.sin(a) * (R - 0.06), 1.08, 0.06, 0.06, 0.03); }
  sticker(SIGN, tx, ty + R + 0.02, tz + 0.5, 0.5, 0.25, 'up', [0, 384, 128, 64]);
  // a model aircraft on its sting in the jet, a smoke wand beside it
  const mz = 1.75;
  box(STEEL, tx, 0.14, mz, 0.5, 0.04, 0.5); bar(STEEL, [tx, 0.16, mz], [tx, 1.42, mz], 0.05);
  box(WHITE, tx, 1.5, mz, 0.12, 0.12, 0.8); box(SKY, tx, 1.5, mz + 0.42, 0.08, 0.08, 0.08);
  box(WHITE, tx, 1.5, mz - 0.05, 0.95, 0.03, 0.22); box(ACCENT2, tx - 0.42, 1.5, mz - 0.05, 0.1, 0.035, 0.22); box(ACCENT2, tx + 0.42, 1.5, mz - 0.05, 0.1, 0.035, 0.22);
  box(WHITE, tx, 1.5, mz - 0.36, 0.38, 0.025, 0.12); box(SKY, tx, 1.62, mz - 0.37, 0.025, 0.22, 0.12);
  bar(STEEL, [tx + 0.7, 0.14, mz - 0.1], [tx + 0.7, 1.25, mz - 0.1], 0.03); box(WHITE, tx + 0.7, 1.3, mz - 0.25, 0.04, 0.04, 0.3);
  box(STEEL, tx + 0.7, 0.14, mz - 0.1, 0.24, 0.04, 0.24);

  // ---- the blower fan unit on the right (as the original: teal base, ivory motor tower, sand fan box with a ring)
  blower(0);

  // ---- control desk against the back wall, chair, chart, boxes, plant, extinguisher
  desk(0.35, zi + 0.32, 1.6, '+z', { cell: 'flow', monitors: 2 });
  chair(0.4, -1.75, 180, NAVY);
  notice(-0.95, 1.55, zi + 0.012, '+z', 0, 0.5);
  notice(1.55, 1.3, zi + 0.012, '+z', 4, 0.36);
  boxes(xr - 0.4, -2.2, 10);
  bigPlant(-0.95, -2.3, 1.0);
  extinguisher(xr - 0.25, 1.95);
  // a shelf of instruments on the right inner wall at the back
  box(WOOD, xr - 0.2, 1.6, -1.5, 0.3, 0.04, 1.0);
  for (const [z, m] of [[-1.85, SKY], [-1.6, BUTTER], [-1.35, MINT], [-1.1, BLUSH]]) box(m, xr - 0.2, 1.72, z, 0.2, 0.2, 0.16);

  // ---- outside: side windows (shallow, the right side is close to the plot edge), AC unit, drainpipe, street life
  win(X1, 1.9, -1.4, 0.8, 0.7, '+x', { cell: 'flow', frame: NAVY, sill: 0.07 });
  innerWindow(xr, 1.9, -1.4, 0.8, 0.7, '-x', 'ctrl');
  win(X0, 2.0, -2.1, 0.6, 0.6, '-x', { cell: 'ctrl', frame: NAVY, sill: 0.1 });
  acUnit(X0, 0, 1.75, '-x');
  pipe(X0, 1.3, 3.2, '-x');
  bench(2.35, Z1 + 0.25, '+z', 1.3);
  bins(0.85, Z1 + 0.26, '+z');
  // an anemometer on the roof: a pole and three cups
  const ax = 2.95, az = -2.3;
  bar(STEEL, [ax, 3.27, az], [ax, 3.72, az], 0.04);
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; bar(STEEL, [ax, 3.72, az], [ax + Math.cos(a) * 0.16, 3.72, az + Math.sin(a) * 0.16], 0.02); box(BUTTER, ax + Math.cos(a) * 0.18, 3.72, az + Math.sin(a) * 0.18, 0.07, 0.07, 0.07); }
  return out;
}
