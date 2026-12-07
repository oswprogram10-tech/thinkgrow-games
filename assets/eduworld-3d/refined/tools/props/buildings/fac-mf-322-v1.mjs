// 해양동물 구조 재활센터 (marine animal rescue and rehab centre): a tall open hall (back wall, two side walls) with a
// gable roof over the back strip; the rehab pool on the left runs out through the left wall, the treatment pen with
// its tank on the right, and the rescue deck on teal legs in front under its rail frame, the name board on top.
import {
  finish, box, cylinder, transform, place, bar, cyl, cylX, cylZ, pane, sticker, plate, plateCrop, smallCrop, stripCrop, signboard,
  openShell, portal, gableStrip, win, acUnit, pipe, vent, pot, bins, bench, rocks, tube, notice, workBench, shelfUnit, chair,
  WALL, WALL2, CONC, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, PEACH, SKY, WHITE, SAND, TRIM,
  INNER, WATER, ROCK, MUD, RED, ORANGE,
} from './_bundle-bld008.mjs';

/** A seal lying at (x, y, z) along x, head to +x (s = -1: to -x). */
function seal(x, y, z, s = 1) {
  const p = [box(STEEL, 0, 0.12, 0, 0.62, 0.24, 0.3), box(WHITE, 0.02, 0.06, 0, 0.5, 0.1, 0.26), box(STEEL, 0.36, 0.22, 0, 0.2, 0.2, 0.22),
    box(DARK, 0.465, 0.24, 0.05, 0.02, 0.035, 0.035), box(DARK, 0.465, 0.24, -0.05, 0.02, 0.035, 0.035), box(DARK, 0.47, 0.18, 0, 0.02, 0.03, 0.05),
    box(STEEL, -0.38, 0.05, 0, 0.2, 0.05, 0.3), box(STEEL, 0.12, 0.04, 0.18, 0.16, 0.04, 0.1), box(STEEL, 0.12, 0.04, -0.18, 0.16, 0.04, 0.1)];
  return place(p, x, y, z, s > 0 ? 0 : 180);
}
/** A sea turtle at (x, y, z), heading +z. */
function turtle(x, y, z) {
  return [box(LEAF, x, y + 0.1, z, 0.46, 0.14, 0.54), box(SAGE, x, y + 0.19, z, 0.34, 0.06, 0.4), box(BUTTER, x, y + 0.04, z, 0.42, 0.04, 0.5),
    box(SAGE, x, y + 0.1, z + 0.34, 0.14, 0.11, 0.16), box(DARK, x - 0.05, y + 0.13, z + 0.42, 0.02, 0.02, 0.01), box(DARK, x + 0.05, y + 0.13, z + 0.42, 0.02, 0.02, 0.01),
    transform(box(SAGE, 0, 0, 0, 0.3, 0.03, 0.12), { rotY: -30, move: [x + 0.3, y + 0.05, z + 0.18] }), transform(box(SAGE, 0, 0, 0, 0.3, 0.03, 0.12), { rotY: 30, move: [x - 0.3, y + 0.05, z + 0.18] }),
    box(WHITE, x + 0.26, y + 0.06, z - 0.2, 0.14, 0.05, 0.1)];
}

export default async function make(row) {
  const { materials, textures } = await finish({ wall: [186, 214, 236], wall2: [104, 140, 180], roof: [80, 132, 168], accent: [242, 150, 128], trim: [74, 116, 156], inner: [250, 250, 244], floor: [204, 226, 230] });
  const H = 4.12, Z0 = -2.98, Z1 = 1.55, t = 0.18, X0 = -3.0;

  // ---- the hall; its left wall is cut where the pool runs out
  const S = openShell({ X0, X1: 3, Z0, Z1, H, base: 0.5, left: false, dado: SKY });
  const P0 = -1.53, P1 = 0.55, rim = 0.8;
  for (const [a, b, y0] of [[S.zi, P0, 0], [P1, Z1, 0], [P0, P1, rim]]) {
    box(WALL, X0 + t / 2, (y0 + H) / 2, (a + b) / 2, t, H - y0, b - a, { res: 1.4, uv: 1.5 });
    box(INNER, X0 + t + 0.006, (Math.max(y0, 0.13) + H) / 2, (a + b) / 2, 0.012, H - Math.max(y0, 0.13), b - a, { res: 1.4, uv: 1.5 });
    if (!y0) { box(WALL2, X0 - 0.012, 0.25, (a + b) / 2, 0.03, 0.5, b - a, { uv: 1.5 }); box(SKY, X0 + t + 0.014, 0.6, (a + b) / 2, 0.006, 0.9, b - a); box(TRIM, X0 + t + 0.016, 0.18, (a + b) / 2, 0.02, 0.1, b - a); }
    else box(TRIM, X0 + t / 2, y0 + 0.03, (a + b) / 2, t + 0.06, 0.06, b - a);
  }
  box(WALL2, X0 - 0.012, 0.25, (Z0 + S.zi) / 2, 0.03, 0.5, S.zi - Z0);
  box(IVORY, X0 + t / 2, H + 0.02, (Z0 + Z1) / 2 + 0.015, t + 0.06, 0.04, Z1 - Z0 + 0.03);
  box(TRIM, X0 + t / 2, H / 2, Z1 - 0.02, t + 0.05, H, 0.06);
  gableStrip(0, 4.1, -3.09, -0.85, 6.18, 6.0, 0.668);
  vent(-1.5, 4.3, -2.3, 0.3);
  for (const x of [-1.38, 0, 1.38]) win(x, 2.57, Z0, 0.7, 0.6, '-z', { cell: 'sea', frame: NAVY, sill: 0.1, hood: ACCENT });
  for (const x of [-2.9, 2.9]) pipe(x, Z0, 4.1, '-z');
  acUnit(3.0, 1.2, -2.0, '+x');
  // a lifebuoy on the left wall outside
  transform(cylinder(ORANGE, 0, 0, 0, 0.24, 0.07, { seg: 14, res: 10, caps: false }), { rotZ: 90, move: [X0 - 0.04, 1.6, 0.95] });
  for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 + 0.4; box(WHITE, X0 - 0.045, 1.6 + Math.sin(a) * 0.24, 0.95 + Math.cos(a) * 0.24, 0.08, 0.09, 0.09); }

  // ---- the rehab pool (runs out through the left wall), a seal, the rail bridge, a ladder and a ball
  const PX0 = -3.507, PX1 = -0.82, pcx = (PX0 + PX1) / 2, pcz = (P0 + P1) / 2;
  box(CONC, pcx, 0.11, pcz, PX1 - PX0, 0.22, P1 - P0, { uv: 1 });
  for (const s of [-1, 1]) box(IVORY, s < 0 ? PX0 + 0.095 : PX1 - 0.095, 0.49, pcz, 0.19, 0.54, P1 - P0 - 0.02);
  for (const z of [P0 + 0.095, P1 - 0.095]) box(IVORY, pcx, 0.49, z, PX1 - PX0 - 0.38, 0.54, 0.19);
  box(TEAL, pcx, 0.775, P1 - 0.095, PX1 - PX0, 0.03, 0.23);
  box(WATER, pcx, 0.6, pcz, PX1 - PX0 - 0.36, 0.04, P1 - P0 - 0.36);
  seal(-1.55, 0.78, P1 - 0.12, -1);
  cyl(BLUSH, -2.5, 0.64, 0.0, 0.12, 0.12, 10);
  for (const x of [PX0 + 0.3, PX1 - 0.25]) box(TEAL, x, 0.85, pcz, 0.07, 0.4, 0.07);
  box(TEAL, pcx, 0.91, pcz, PX1 - PX0 - 0.1, 0.08, 0.08);
  for (const s of [-1, 1]) box(STEEL, -1.2 + s * 0.15, 0.75, P0 + 0.25, 0.03, 0.55, 0.03);
  for (let k = 0; k < 3; k++) box(STEEL, -1.2, 0.55 + k * 0.15, P0 + 0.25, 0.3, 0.025, 0.03);
  cyl(SKY, -0.5, 0.27, -0.3, 0.16, 0.3, 10, false);
  box(PEACH, -0.5, 0.42, -0.3, 0.2, 0.06, 0.2);

  // ---- the treatment pen on the right with its tank
  const x0 = 0.95, x1 = 2.75, zb = -1.09, zf = 0.77, cx = (x0 + x1) / 2, cz = (zb + zf) / 2;
  for (const x of [x0, x1]) for (const z of [zb, zf]) box(TEAL, x, 1.69, z, 0.14, 3.14, 0.14);
  box(IVORY, cx, 3.355, cz, x1 - x0 + 0.3, 0.19, zf - zb + 0.3);
  box(TEAL, cx, 3.25, zf + 0.15, x1 - x0 + 0.3, 0.03, 0.04);
  for (const z of [zb, zf]) { box(IVORY, cx, 0.6, z, x1 - x0, 0.9, 0.05); bar(IVORY, [x0 + 0.08, 1.1, z + 0.03], [x1 - 0.08, 3.2, z + 0.03], 0.035); box(TEAL, cx, 3.18, z, x1 - x0, 0.05, 0.05); }
  box(WHITE, cx, 1.05, zf + 0.04, 0.6, 0.12, 0.01) && sticker(SIGN, cx, 1.05, zf + 0.045, 0.48, 0.12, '+z', stripCrop(0));
  // the tank on its stand: teal body, glass front with fish, a heat lamp over it
  for (const dx of [-0.6, 0.6]) for (const dz of [-0.35, 0.35]) box(STEEL, cx + dx, 0.53, cz + dz, 0.05, 0.8, 0.05);
  box(TEAL, cx, 1.24, cz, 1.4, 0.62, 0.93);
  pane(cx, 1.24, cz + 0.467, 1.24, 0.5, '+z', 'sea');
  box(WATER, cx, 1.56, cz, 1.3, 0.02, 0.83);
  box(STEEL, cx, 2.5, cz, 0.03, 1.5, 0.03);
  cyl(BUTTER, cx, 1.78, cz, 0.12, 0.08, 8);
  cyl(ORANGE, cx, 1.85, cz, 0.16, 0.08, 8, false);

  // ---- the back: fish fridge, prep bench and sink, towel shelf, the aquarium window, lights and notes
  workBench(-1.6, S.zi + 0.3, 2.0, '+z', ['sink', 'meds', 'boxes'], { door: ACCENT, h: 0.84 });
  box(WHITE, 0.35, 0.92, S.zi + 0.36, 0.7, 1.6, 0.64);
  box(STEEL, 0.6, 1.1, S.zi + 0.69, 0.03, 0.5, 0.03);
  box(SKY, 0.35, 1.6, S.zi + 0.682, 0.4, 0.12, 0.01);
  shelfUnit(1.85, S.zi + 0.2, 1.4, 1.8, '+z', { rows: 4, fill: ['towel', 'box', 'towel'] });
  box(NAVY, -0.9, 2.6, S.zi + 0.03, 1.9, 1.1, 0.06);
  pane(-0.9, 2.6, S.zi + 0.065, 1.78, 0.98, '+z', 'sea');
  tube(-1.2, 4.1, -2.0, 1.4);
  tube(1.4, 4.1, -2.0, 1.4);
  notice(2.8, 1.7, -2.0, '-x', 3, 0.5);
  notice(0.35, 2.0, S.zi + 0.02, '+z', 2, 0.4);

  // ---- the rescue deck in front: ivory top on teal legs, the rail frame with the name board, a turtle being treated
  const DX0 = -0.95, DX1 = 2.25, dcx = (DX0 + DX1) / 2, DZ0 = 1.31, DZ1 = row.d / 2, dcz = (DZ0 + DZ1) / 2;
  for (const x of [DX0 + 0.3, DX1 - 0.3]) box(TEAL, x, 0.235, dcz, 0.23, 0.47, DZ1 - DZ0 - 0.46);
  box(IVORY, dcx, 0.64, dcz, DX1 - DX0, 0.34, DZ1 - DZ0);
  box(TEAL, dcx, 0.5, DZ1 + 0.003, DX1 - DX0, 0.06, 0.01);
  box(WOOD, dcx, 0.815, dcz, DX1 - DX0 - 0.1, 0.02, DZ1 - DZ0 - 0.1);
  for (const x of [DX0 + 0.06, DX1 - 0.06]) for (const z of [DZ0 + 0.08, DZ1 - 0.08]) box(TEAL, x, 1.26, z, 0.08, 0.9, 0.08);
  for (const z of [DZ0 + 0.08, DZ1 - 0.08]) box(TEAL, dcx, 1.71, z, DX1 - DX0, 0.11, 0.11);
  for (const x of [DX0 + 0.06, DX1 - 0.06]) box(TEAL, x, 1.71, dcz, 0.1, 0.1, DZ1 - DZ0 - 0.16);
  signboard(3, dcx, 1.99, DZ1 - 0.1, 2.9, 0.41, '+z', IVORY);
  for (const s of [-1, 1]) box(STEEL, dcx + s * 1.1, 1.82, DZ1 - 0.08, 0.04, 0.12, 0.04);
  turtle(dcx - 0.4, 0.825, dcz - 0.05);
  box(SKY, dcx + 0.55, 0.84, dcz + 0.1, 0.6, 0.03, 0.4);
  cyl(BUTTER, dcx + 1.05, 0.95, dcz - 0.35, 0.13, 0.24, 10, false);
  box(WHITE, dcx + 0.7, 1.71, dcz, 0.2, 0.12, 0.2) && bar(STEEL, [dcx + 0.7, 1.65, dcz], [dcx + 0.7, 1.25, dcz], 0.02);
  box(ORANGE, dcx + 0.7, 1.22, dcz, 0.16, 0.06, 0.1);

  // ---- the door portal at the left front, plate, rescue strip, plants and bins
  const D = row.entrance;
  portal(D.x, Z1, { w: 0.95, h: 1.95, top: 2.75, floor: 0.12, steps: 1, stepDepth: 0.56, color: ACCENT, canopy: NAVY, canopyDepth: 0.6, cell: 'sea' });
  plate(plateCrop(3), D.x + 0.8, 1.6, Z1 + 0.005, 0.24, 0.12, '+z');
  sticker(SIGN, D.x - 0.79, 1.4, Z1 + 0.005, 0.3, 0.075, '+z', stripCrop(2));
  pot(D.x - 0.95, 2.6, { r: 0.15, kind: 'flower', flower: BLUSH });
  pot(-1.25, 2.95, { r: 0.13, kind: 'bush' });
  bins(2.76, 2.45, '+x');
  rocks([[-3.25, 0, 1.6, 0.2, 40]], SAND);
  bench(-2.0, 2.85, '+z', 1.0);
  return { materials, textures };
}
