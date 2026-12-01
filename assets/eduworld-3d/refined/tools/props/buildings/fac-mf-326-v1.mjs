// 환경 방사능 감시소 (environmental radiation monitoring station): the original's low open diorama kept open, with
// its landmarks: the tall guyed sensor mast inside the left of the room, the teal gantry in front carrying the
// large detector ring (a portal monitor) under its flat cap, the sample bench with three sample cups and a monitor,
// the console with a screen beside the gantry. Added: a roadside dose-rate post with a display, signs, street life.
import {
  P, box, cylinder, transform, finish, shell, doorBay, signboard, win, innerWin, notice, tube, acUnit, pipe, waterTank, vent, pot, bins,
  chair, boxes, awning, bigPlant, bar, plate, smallCrop, sticker, glassPane, labBench, ring, plateCrop,
  WALL, CONC, SIGN, WOOD, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, PEACH, SKY, WHITE, SAND, INNER, LILAC,
} from './_bundle-bld009.mjs';

export default async function make(row) {
  const { materials, textures } = await finish({ wall: [198, 224, 244], wall2: [92, 112, 140], accent: P.butter, trim: P.teal, door: [92, 132, 168], floor: [232, 226, 206], inner: [252, 250, 240] });
  const S = shell({ X0: -1.71, X1: 2.09, Z0: -2.14, Z1: 1.06, H: 1.82, t: 0.18, roofZ: -0.6, over: 0.09, clere: null, fascia: 0.26, dado: SKY });
  const { xl, xr, zi, fy, H, rz, top } = S, dx = row.entrance.x;

  // door bay (a short framed pier joined to the left wall), plate
  doorBay(dx, S.Z1 - 0.09, row.entrance.z, { pier: 1.2, w: 0.78, h: 1.5, top: 2.02, plateIdx: 3, canopy: TEAL });
  // back windows + inner faces, pipes
  for (const x of [-0.68, 0.19, 1.07]) { win(x, 1.31, S.Z0, 0.6, 0.5, '-z', { cell: 'screen', frame: TEAL, mull: 0, sill: 0.12 }); innerWin(x, 1.31, zi, 0.6, 0.5, '+z', 'screen'); awning(x, 1.68, S.Z0, 0.76, 0.2, '-z', [BUTTER, WHITE], 4); }
  pipe(-1.55, S.Z0, H + 0.1, '-z'); pipe(1.93, S.Z0, H + 0.1, '-z');
  // right wall: a window, the AC unit on a bracket
  win(S.X1, 1.25, -0.5, 0.7, 0.55, '+x', { cell: 'lab', frame: TEAL, sill: 0.08 }); innerWin(xr, 1.25, -0.5, 0.7, 0.55, '-x', 'lab');
  acUnit(S.X1, 0.45, -1.5, '+x');
  // roof: water tank and a vent
  waterTank(1.4, top, -1.4, 0.26, 0.3, SKY); vent(-0.9, top, -1.6, 0.2);

  // ---- the guyed sensor mast (inside, left), crossarm sensors, anchors
  const mx = -1.22, mz = -0.42;
  box(CONC, mx, fy + 0.05, mz, 0.4, 0.1, 0.4);
  box(TEAL, mx, (fy + 4.08) / 2, mz, 0.15, 4.08 - fy, 0.15);
  for (const y of [1.0, 2.0, 3.0]) box(IVORY, mx, y, mz, 0.2, 0.04, 0.2);
  box(IVORY, mx, 3.31, mz, 1.09, 0.08, 0.08);
  for (const s of [-1, 1]) { box(WHITE, mx + s * 0.5, 3.43, mz, 0.12, 0.16, 0.12); box(STEEL, mx + s * 0.5, 3.53, mz, 0.2, 0.02, 0.02); box(STEEL, mx + s * 0.5, 3.53, mz, 0.02, 0.02, 0.2); }
  cylinder(WHITE, mx, 4.16, mz, 0.12, 0.16, { seg: 10, res: 10 }); cylinder(BUTTER, mx, 4.27, mz, 0.07, 0.06, { seg: 8, res: 10 }); box(STEEL, mx, 4.32, mz, 0.02, 0.06, 0.02);
  box(NAVY, mx + 0.12, 1.3, mz, 0.08, 0.3, 0.2); box(BUTTER, mx + 0.165, 1.36, mz, 0.01, 0.06, 0.06);
  bar(STEEL, [mx, 3.25, mz], [-2.6, 0.08, mz], 0.025); bar(STEEL, [mx, 3.25, mz], [0.18, fy + 0.08, mz], 0.025);
  box(CONC, -2.58, 0.05, mz, 0.14, 0.1, 0.24); box(CONC, 0.18, fy + 0.05, mz, 0.14, 0.1, 0.24);

  // ---- the gantry in front with the detector ring (portal monitor)
  const gx = 0.35, gz0 = 0.69, gz1 = 2.24, px = [-0.45, 1.15];
  for (const x of px) for (const z of [gz0, gz1]) box(TEAL, x, 3.73 / 2, z, 0.14, 3.73, 0.14);
  for (const z of [gz0, gz1]) { box(TEAL, gx, 3.0, z, 1.74, 0.12, 0.1); box(TEAL, gx, 3.62, z, 1.74, 0.1, 0.1); }
  for (const z of [gz0, gz1]) { bar(IVORY, [px[0], 3.05, z], [gx, 3.58, z], 0.05); bar(IVORY, [gx, 3.58, z], [px[1], 3.05, z], 0.05); }
  for (const x of px) box(TEAL, x, 3.0, (gz0 + gz1) / 2, 0.1, 0.12, gz1 - gz0);
  box(IVORY, gx, 3.825, 1.47, 2.4, 0.19, 1.78); box(TEAL, gx, 3.71, 1.47, 2.3, 0.05, 1.68);
  box(MINT, gx, 0.03, 1.47, 1.5, 0.06, gz1 - gz0 + 0.14); for (const s of [-1, 1]) box(BUTTER, gx + s * 0.6, 0.065, 1.47, 0.08, 0.012, gz1 - gz0);
  // the ring (two layers), its feet, the status lamp
  ring(IVORY, gx, 1.72, 1.47, 0.62, 0.16, 0.8, 16);
  ring(MINT, gx, 1.72, 1.47, 0.53, 0.04, 0.82, 12);
  for (const s of [-1, 1]) { box(IVORY, gx + s * 0.42, 0.6, 1.47, 0.18, 1.1, 0.5); box(TEAL, gx + s * 0.42, 0.08, 1.47, 0.3, 0.06, 0.7); }
  box(NAVY, gx, 2.42, 1.88, 0.4, 0.14, 0.04); for (const [k, m] of [MINT, BUTTER, BLUSH].entries()) box(m, gx - 0.12 + k * 0.12, 2.42, 1.905, 0.07, 0.07, 0.01);
  // signboard on the gantry's front beam
  signboard(3, gx, 3.31, gz1 + 0.07, 2.1, 0.33);
  // the console beside the gantry: table, screen facing the street
  const cx = 1.67, cz = 1.47;
  for (const x of [1.31, 2.03]) for (const z of [cz - 0.42, cz + 0.42]) box(TEAL, x, 0.56, z, 0.06, 1.12, 0.06);
  box(IVORY, cx, 1.16, cz, 0.93, 0.08, 1.0);
  box(NAVY, cx, 1.62, cz - 0.28, 0.9, 0.62, 0.08); glassPane(cx, 1.62, cz - 0.235, 0.8, 0.5, '+z', 'screen');
  box(STEEL, cx, 1.26, cz - 0.28, 0.1, 0.14, 0.06); box(WHITE, cx, 1.205, cz + 0.05, 0.5, 0.02, 0.18); box(SAND, cx + 0.3, 1.24, cz + 0.25, 0.2, 0.08, 0.22);

  // ---- inside: the sample bench with three cups and a monitor, the shielded detector, a stool, notices
  labBench(1.15, -0.2, 1.4, '+z', ['cups', 'flasks'], { doors: SKY, h: 0.84 });
  box(TEAL, 1.15, 1.42, -0.52, 0.9, 0.6, 0.08); glassPane(1.15, 1.42, -0.475, 0.8, 0.5, '+z', 'screen'); box(STEEL, 1.15, 1.02, -0.52, 0.06, 0.2, 0.06);
  chair(1.0, 0.55, 180, NAVY);
  cylinder(NAVY, -0.6, fy + 0.42, -1.45, 0.3, 0.84, { seg: 12, res: 1, bevel: 0.04 }); cylinder(STEEL, -0.6, fy + 0.88, -1.45, 0.22, 0.08, { seg: 10, res: 10 });
  cylinder(STEEL, -0.6, fy + 1.12, -1.45, 0.14, 0.4, { seg: 10, res: 10 }); box(BUTTER, -0.6, fy + 0.6, -1.14, 0.2, 0.1, 0.01);
  notice(-0.1, 1.45, zi + 0.012, '+z', 3, 0.44);
  boxes(1.55, -1.6, 0, fy);
  tube(0.2, H - 0.01, -1.3, 1.2);

  // ---- outside: the roadside dose-rate post, bins, plants
  const qx = 2.5, qz = 0.4;
  box(CONC, qx, 0.04, qz, 0.3, 0.08, 0.36); box(WHITE, qx, 0.78, qz, 0.28, 1.4, 0.28);
  box(NAVY, qx, 1.15, qz + 0.145, 0.24, 0.16, 0.01); sticker(SIGN, qx, 1.15, qz + 0.152, 0.22, 0.12, '+z', smallCrop(2));
  box(BUTTER, qx, 1.52, qz, 0.1, 0.08, 0.1);
  transform(box(NAVY, 0, 0, 0, 0.3, 0.03, 0.34), { rotX: 25, move: [qx, 1.62, qz] });
  bins(-2.15, 1.98, '+z');
  pot(-1.4, 2.12, { kind: 'flower', flower: BLUSH, r: 0.13 }); pot(2.4, 2.1, { kind: 'flower', flower: BUTTER, r: 0.13 });
  return { materials, textures };
}
