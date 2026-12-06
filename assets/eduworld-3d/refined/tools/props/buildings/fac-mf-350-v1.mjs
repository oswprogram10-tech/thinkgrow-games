// 도로포장 가속시험장 (accelerated pavement test hall): the original's open diorama: floor slab, back wall, two tall
// full-depth side walls, a flat roof slab over the back strip with the raised glazed lantern, no front wall. Its
// landmarks stay in place: the load controller on its teal plinth by the left wall (control column, the cabinet with
// the round gauge ring), the rail track with wooden sleepers along the right, the small cabinet out of the right
// wall. Refined: butter render, a pavement test strip between the rails and the loading carriage with its tyre on
// them, the signboard on a fascia beam under the roof slab's front edge, a bench, shelf and lamps in the back room,
// windows with shutters, pipes, a roof tank and vents, bins, AC unit and plants at the front.
import {
  P, finish, box, cylinder, cylZ, transform, place, bar, win, plate, plateCrop, smallCrop, noteCrop, sticker, crop, cellCrop, decal, signboard,
  acUnit, awning, pipe, waterTank, vent, fanBox, pot, bins, bench, roundedBox,
  WALL, WALL2, CONC, GLASS, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, SAND, INNER, PEACH,
} from './_bundle-bld013.mjs';
import { openShell, doorBay, innerWindow, lamp, labBench, chair, boxes, bigPlant, notice, shelfUnit, lantern } from './_bundle-bld013-open.mjs';

export default async function make(row) {
  const X0 = -3.49, X1 = 3.51, Z0 = -2.89, Z1 = 2.61, H = 3.12, ZR = -0.25, t = 0.18, cx = 0.01;
  const S = openShell({ X0, X1, Z0, Z1, H, dado: PEACH });
  const RT = H + 0.15;

  // ---- the roof slab over the back strip, the fascia beam with the signboard, ceiling, lamps
  box(ROOF, cx, H + 0.075, (Z0 + ZR) / 2, 7.18, 0.15, ZR - Z0, { res: 1.6, uv: 1.5 });
  box(WALL2, cx, H - 0.2, ZR - 0.1, S.W - 2 * t, 0.5, 0.2, { uv: 1.5 });
  box(IVORY, cx, H - 0.46, ZR - 0.1, S.W - 2 * t, 0.04, 0.24);
  box(TRIM, cx, H + 0.075, ZR + 0.01, 7.2, 0.16, 0.04);
  signboard(1, cx + 0.3, H - 0.2, ZR + 0.0, 3.0, 0.4, '+z', NAVY);
  box(INNER, cx, H - 0.02, (Z0 + t + ZR - 0.2) / 2, S.W - 2 * t, 0.03, ZR - 0.2 - Z0 - t);
  for (const x of [-1.6, 0.9]) lamp(x, H - 0.04, -1.5, 0.4, TEAL);

  // the lantern on the slab (the original's mint glass band and ivory cap), a squat tank, vents
  lantern({ cx, LX: 1.575, LZ0: -2.57, LZ1: -0.59, LY0: RT, LY1: 3.72, capW: 3.5, capD: 2.24, capZ: -1.58, capT: 0.12, core: MINT, post: NAVY, cells: ['lab', 'core'] });
  waterTank(-2.55, RT, -1.6, 0.36, 0.24, SKY);
  fanBox(2.6, RT, -1.9, 0.5);
  vent(2.6, RT, -0.8, 0.3);

  // ---- the load controller by the left wall (the original's): teal plinth, control column, gauge cabinet
  const MX = -2.59, MZ = 0.06;
  box(TEAL, MX, 0.31, MZ, 2.17, 0.62, 1.7, { uv: 1.5 });
  box(IVORY, MX + 0.02, 0.64, MZ, 2.17, 0.04, 1.74);
  box(BUTTER, MX + 0.3, 0.3, MZ + 0.852, 1.4, 0.1, 0.01);
  for (let i = 0; i < 4; i++) box(DARK, MX - 0.2 + i * 0.32, 0.3, MZ + 0.854, 0.12, 0.1, 0.01);
  sticker(SIGN, MX + 0.6, 0.48, MZ + 0.852, 0.4, 0.2, '+z', smallCrop(1));
  roundedBox(IVORY, -3.29, 1.47, MZ, 0.47, 1.71, 1.24, 0.05, { seg: 1, res: 4 });
  box(NAVY, -3.06, 1.85, MZ, 0.02, 0.5, 0.7);
  crop(decal(GLASS, -3.048, 1.85, MZ, 0.62, 0.42, '+x'), cellCrop('core'), 256, 256);
  for (const [dz, m] of [[-0.15, ACCENT], [0, BUTTER], [0.15, LEAF]]) box(m, -3.055, 1.45, MZ + dz, 0.02, 0.07, 0.07);
  box(NAVY, -3.29, 1.85, MZ + 0.625, 0.3, 0.4, 0.02);
  crop(decal(GLASS, -3.29, 1.85, MZ + 0.637, 0.24, 0.32, '+z'), cellCrop('lab'), 256, 256);
  cylinder(ACCENT, -3.29, 2.37, MZ, 0.06, 0.1, { seg: 8, res: 10 });
  box(SKY, -2.13, 1.12, MZ, 1.08, 1.01, 1.01, { uv: 1.5 });
  box(IVORY, -2.13, 1.64, MZ, 1.12, 0.04, 1.05);
  // the gauge ring on its front (the original's teal ring): white dial, needle, ticks
  cylZ(TEAL, -2.13, 1.24, MZ + 0.53, 0.33, 0.07, { seg: 12, res: 10 });
  cylZ(WHITE, -2.13, 1.24, MZ + 0.56, 0.27, 0.02, { seg: 12, res: 10 });
  transform(box(ACCENT, 0, 0.1, 0, 0.03, 0.22, 0.01), { rotZ: -40, move: [-2.13, 1.24, MZ + 0.575] });
  for (let k = 0; k < 5; k++) { const a = (-70 + k * 35) * Math.PI / 180; box(NAVY, -2.13 + Math.sin(a) * 0.22, 1.24 + Math.cos(a) * 0.22, MZ + 0.573, 0.03, 0.03, 0.01); }
  box(DARK, -0.2, 0.135, MZ + 0.55, 2.6, 0.03, 0.05);

  // ---- the rail track (the original's): sleepers, two rails, the pavement test strip between them, end stops
  const RX0 = 1.81, RX1 = 2.99, RC = (RX0 + RX1) / 2, RZ0 = -1.37, RZ1 = 2.35;
  for (let i = 0; i < 7; i++) box(WOOD, RC, 0.15, -1.22 + i * 0.568, 1.71, 0.06, 0.15, { uv: 1.2 });
  for (const x of [RX0, RX1]) { box(STEEL, x, 0.265, (RZ0 + RZ1) / 2, 0.09, 0.15, RZ1 - RZ0); box(ACCENT, x, 0.3, RZ1 + 0.06, 0.16, 0.2, 0.1); box(ACCENT, x, 0.3, RZ0 - 0.06, 0.16, 0.2, 0.1); }
  const L = RZ1 - RZ0 - 0.1;
  [[DARK, 0.4], [CONC, 0.3], [DARK, 0.3]].reduce((z, [m, f]) => { box(m, RC, 0.21, z + (L * f) / 2, RX1 - RX0 - 0.12, 0.06, L * f - 0.02, { uv: 1 }); return z + L * f; }, RZ0 + 0.05);
  for (let k = 0; k < 6; k++) box(BUTTER, RC, 0.242, RZ0 + 0.3 + k * 0.6, 0.06, 0.005, 0.3);
  // the loading carriage on the rails: two teal side frames, a top beam with a weight block and motor, the tyre
  const CZ = 0.55, CW = 0.9;
  for (const x of [RX0 - 0.1, RX1 + 0.1]) {
    for (const s of [-1, 1]) box(TEAL, x, 0.86, CZ + s * CW / 2, 0.1, 1.06, 0.1);
    box(TEAL, x, 0.42, CZ, 0.12, 0.12, CW + 0.2);
    for (const s of [-1, 1]) cylinder(STEEL, x + (x < RC ? 0.09 : -0.09), 0.42, CZ + s * CW / 2, 0.08, 0.05, { axis: 'x', seg: 8, res: 10 });
  }
  box(IVORY, RC, 1.44, CZ, RX1 - RX0 + 0.4, 0.12, CW + 0.2);
  box(PEACH, RC, 1.66, CZ, 0.7, 0.32, 0.6); box(BUTTER, RC, 1.66, CZ + 0.305, 0.4, 0.08, 0.01);
  box(NAVY, RC + 0.55, 1.6, CZ, 0.3, 0.22, 0.3);
  for (const s of [-1, 1]) box(STEEL, RC + s * 0.22, 1.0, CZ, 0.06, 0.76, 0.06);
  cylinder(DARK, RC, 0.56, CZ, 0.32, 0.3, { axis: 'x', seg: 14, res: 10 });
  cylinder(STEEL, RC, 0.56, CZ, 0.14, 0.32, { axis: 'x', seg: 8, res: 10 });
  box(STEEL, RC, 0.88, CZ, 0.42, 0.06, 0.12);

  // ---- the cabinet out of the right wall (the original's ivory block): door, sticker, conduit
  place([box(IVORY, 0, 0.43, 0.075, 0.93, 0.54, 0.15), box(TEAL, 0, 0.72, 0.08, 0.97, 0.05, 0.16), box(IVORY, 0, 0.43, 0.155, 0.82, 0.44, 0.01),
    sticker(SIGN, -0.15, 0.48, 0.161, 0.3, 0.15, '+z', smallCrop(1)), box(STEEL, 0.32, 0.43, 0.165, 0.03, 0.12, 0.01), box(STEEL, 0.3, 1.2, 0.04, 0.05, 0.9, 0.05)], X1, 0, 0.49, '+x');

  // ---- the door bay at the entrance (front left): plate, notice
  const DOORX = row.entrance.x;
  doorBay(S, DOORX, { w: 0.95, h: 2.0, color: NAVY, canopy: ACCENT, canopyDepth: 0.5, cell: 'core' });
  plate(plateCrop(1), DOORX + 0.66, 1.75, Z1, 0.22, 0.11);
  plate(noteCrop(2), DOORX, 2.7, Z1, 0.6, 0.3, '+z', IVORY);

  // ---- the back room: bench under the windows, shelf, chair, notices, plant, boxes
  for (const [x, c] of [[-1.6, 'core'], [0.01, 'lab'], [1.62, 'core']]) innerWindow(x, 2.02, Z0 + t + 0.012, 0.7, 0.6, '+z', c);
  labBench(-0.8, Z0 + t + 0.33, 2.0, '+z', ['monitor', 'jars'], { door: ACCENT });
  chair(-0.9, -1.85, Math.PI * 1.1, TEAL);
  shelfUnit(2.55, Z0 + t + 0.22, 1.2, 1.8, '+z', { rows: 4, fill: ['box', 'jar', 'binder'] });
  notice(X1 - t - 0.012, 1.6, -0.6, '-x', 2, 0.44);
  notice(X0 + t + 0.012, 2.1, -1.8, '+x', 0, 0.4);
  bigPlant(0.6, 1.95, 1.0);
  boxes(0.9, -0.6, 0.3);

  // ---- outside: back windows, side windows, pipes, bins, AC, bench, plants
  for (const [x, c] of [[-1.6, 'core'], [0.01, 'lab'], [1.62, 'core']]) win(x, 2.02, Z0, 0.7, 0.6, '-z', { cell: c, shutters: x !== 0.01 ? ACCENT : null, sill: 0.1 });
  awning(0.01, 2.02 + 0.36, Z0, 0.9, 0.19, '-z', [ACCENT, WHITE], 24);
  plate(plateCrop(1), -2.6, 1.6, Z0, 0.24, 0.12, '-z');
  plate(noteCrop(0), 0.0, 1.2, Z0, 0.44, 0.22, '-z', IVORY);
  win(X0, 2.2, -1.7, 0.7, 0.7, '-x', { cell: 'lab', shutters: ACCENT, sill: 0.1 });
  win(X1, 2.2, -1.7, 0.7, 0.7, '+x', { cell: 'core', shutters: ACCENT, sill: 0.1 });
  pipe(X0 + 0.12, Z0, RT, '-z');
  pipe(X1 - 0.12, Z0, RT, '-z');
  bins(-0.2, 2.76, '+z');
  acUnit(0.95, 0, 2.8, '+z', true);
  pot(1.7, 2.85, { kind: 'tall', r: 0.13 });
  pot(DOORX - 0.72, 2.85, { kind: 'flower', flower: BLUSH, r: 0.15 });
  pot(DOORX + 0.74, 2.85, { kind: 'bush', r: 0.13 });

  return { ...(await finish({ wall: [246, 222, 146], wall2: [206, 130, 98], roof: [92, 118, 152], accent: [84, 150, 196], trim: P.navy, roofKind: 'flat', inner: [252, 248, 236], floor: [220, 214, 200], conc: [214, 206, 190] })), bake: { rays: 48, far: 1.2, strength: 0.42 } };
}
