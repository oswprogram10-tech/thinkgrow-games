// 반사경 진공코팅동 (mirror vacuum-coating hall): the original's open diorama: floor slab, back wall, two low
// full-depth side walls, a shallow barrel vault (curved across x) over the back strip, no front wall. Its landmarks stay
// in place: the big vacuum chamber drum lying along z by the right wall (pushing out through it, teal ring at its
// front) on its plinth, the long roller conveyor by the left wall (its end pushing out through the wall), the tall
// teal rack in front with three shelves of mint panels (refined as mirror blanks in slots). Refined: warm peach brick,
// a teal standing-seam vault with roof lights, the signboard on the vault's arched front, the chamber's porthole with a
// violet plasma glow, pumps and gauges, mirror blanks on the rollers, a bench, bicycle, bins and plants out front.
import {
  P, finish, box, cylinder, cylZ, transform, place, bar, crop, cellCrop, decal, sticker, smallCrop, noteCrop, plate, plateCrop,
  pot, bins, bench, bikeRack,
  CONC, GLASS, SIGN, WOOD, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, SAND, PEACH, LILAC, WALL, WALL2,
} from './_bundle-bld014.mjs';
import { labBench, shelfUnit, chair, boxes, bigPlant, notice, gasBottles } from './_bundle-bld014-open.mjs';
import { vaultLab, entrance, acLow, sideWindow } from './_bundle-bld014-shell.mjs';

/** A round mirror blank standing on edge (disc along x-y facing +z), or lying flat on rollers. */
function blank(x, y, z, r, flat = false) {
  const p = [cylinder(SKY, 0, 0, 0, r, 0.04, { seg: 10, res: 10 })];
  for (const q of p) transform(q, { rotX: flat ? 0 : 90, move: [x, y, z] });
  return p;
}

export default async function make(row) {
  const X0 = -3.38, X1 = 4.02, Z0 = -2.94, Z1 = 2.06, H = 2.32, ZV = -0.54;
  const { S, v, t } = vaultLab(row, {
    X0, X1, Z0, Z1, H, ZV, sign: 2, signX: -0.55, signW: 3.0, frontX1: 1.55, winXs: [-1.38, 0.32, 2.03], cells: ['sat', 'lab', 'wave'], shutters: BUTTER,
    plateI: 2, noteI: 0, dado: PEACH, skylight: MINT,
  });

  // ---- the vacuum chamber drum by the right wall (the original's): plinth, steel-banded body, teal door ring, the
  // porthole with the plasma glow, a gauge, the turbo pump and its pipe, a hoist rail over it
  const DX = 2.85, DY = 1.55, DR = 1.24, DZ0 = -0.79, DZ1 = 0.99, DZ = (DZ0 + DZ1) / 2;
  box(NAVY, DX, 0.2, 0.14, 2.17, 0.39, 2.01, { uv: 1.5 });
  box(IVORY, DX, 0.41, 0.14, 2.21, 0.04, 2.05);
  cylZ(WHITE, DX, DY, DZ, DR, DZ1 - DZ0, { seg: 22, res: 4 });
  for (const z of [-0.45, 0.45]) cylZ(STEEL, DX, DY, z, DR + 0.025, 0.1, { seg: 22, res: 3, caps: false });
  cylZ(TEAL, DX, DY, DZ1 + 0.08, 1.285, 0.16, { seg: 22, res: 3, caps: false });
  cylZ(BUTTER, DX, DY, DZ1 + 0.03, 0.85, 0.08, { seg: 16, res: 3 });
  cylZ(NAVY, DX - 0.15, DY + 0.1, DZ1 + 0.08, 0.36, 0.04, { seg: 14, res: 3 });
  cylZ(LILAC, DX - 0.15, DY + 0.1, DZ1 + 0.1, 0.28, 0.02, { seg: 14, res: 3 });
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; box(STEEL, DX - 0.15 + Math.cos(a) * 0.44, DY + 0.1 + Math.sin(a) * 0.44, DZ1 + 0.09, 0.06, 0.06, 0.03); }
  cylZ(IVORY, DX + 0.55, DY - 0.5, DZ1 + 0.08, 0.13, 0.05, { seg: 10, res: 3 });
  box(ACCENT, DX + 0.55, DY - 0.47, DZ1 + 0.11, 0.02, 0.1, 0.01);
  sticker(SIGN, DX - 0.5, DY - 0.62, DZ1 + 0.075, 0.36, 0.18, '+z', smallCrop(0));
  // turbo pump under the drum's flank and its pipe up into the body
  cylinder(STEEL, 1.75, 0.65, 0.3, 0.16, 0.42, { seg: 10, res: 10 });
  cylinder(NAVY, 1.75, 0.93, 0.3, 0.2, 0.1, { seg: 10, res: 10 });
  bar(STEEL, [1.75, 0.98, 0.3], [1.95, 1.05, 0.3], 0.09);

  // ---- the roller conveyor by the left wall (the original's): teal frame on two legs, seven ivory rollers, mirror
  // blanks riding on it, a guard rail and the clean-room curtain where it passes through the wall
  const CX = -2.43, CZ = -0.25;
  for (const x of [-3.79, -1.06]) { box(TEAL, x, 0.505, CZ, 0.14, 1.01, 0.99); box(NAVY, x, 0.04, CZ, 0.22, 0.08, 1.04); }
  box(TEAL, CX, 1.1, CZ, 3.41, 0.19, 0.96);
  for (let i = 0; i < 7; i++) cylZ(IVORY, -3.9 + i * 0.49, 1.23, CZ, 0.05, 0.93, { seg: 8, res: 10 });
  for (const s of [-1, 1]) box(STEEL, CX, 1.36, CZ + s * 0.47, 3.41, 0.04, 0.03);
  blank(-2.2, 1.3, CZ, 0.32, true);
  blank(-1.45, 1.3, CZ, 0.26, true);
  box(BUTTER, CX, 1.1, CZ + 0.485, 3.2, 0.06, 0.01);
  for (let i = 0; i < 5; i++) box(DARK, CX - 1.4 + i * 0.7, 1.1, CZ + 0.49, 0.18, 0.06, 0.01);

  // ---- the mirror rack in front (the original's): teal sides, three ivory shelves, blanks standing in slots
  const RX0 = -0.89, RX1 = 1.54, RZ0 = 2.23, RZ1 = 3.16, RCX = (RX0 + RX1) / 2, RCZ = (RZ0 + RZ1) / 2;
  for (const x of [RX0 + 0.055, RX1 - 0.055]) { box(TEAL, x, 1.395, RCZ, 0.11, 2.79, 0.93); box(NAVY, x, 0.03, RCZ, 0.18, 0.06, 0.93); }
  for (const y of [0.285, 1.215, 2.145]) { box(IVORY, RCX, y, RCZ, RX1 - RX0 - 0.1, 0.11, 0.93); box(TRIM, RCX, y, RZ1 + 0.005, RX1 - RX0 - 0.1, 0.06, 0.01); }
  for (const [y, r] of [[0.62, 0.27], [1.55, 0.25], [2.47, 0.24]]) for (const x of [-0.33, 0.32, 0.97]) {
    box(MINT, x, y - 0.02, 2.55, 0.5, 0.5, 0.04); blank(x, y, 2.95, r);
  }
  box(STEEL, RCX, 2.76, RCZ, RX1 - RX0, 0.06, 0.5);
  sticker(SIGN, RCX, 0.2, RZ1 + 0.012, 0.4, 0.2, '+z', smallCrop(1));

  // ---- the back strip: a coating-prep bench with a scope, a shelf, gas bottles for the process, notices
  labBench(-1.0, Z0 + t + 0.33, 2.2, '+z', ['scope', 'monitor'], { door: PEACH });
  chair(-0.6, -1.65, 190, NAVY);
  gasBottles(1.0, Z0 + t, '+z', [SKY, LILAC]);
  notice(X0 + t + 0.012, 1.55, -1.9, '+x', 0);
  notice(1.65, 1.55, Z0 + t + 0.012, '+z', 4, 0.36);
  bigPlant(0.0, 1.55, 0.9);
  boxes(0.9, 1.4, -10);

  sideWindow(S, -2.1, 1.45, { cell: 'lab', colors: [TEAL, WHITE] });

  // ---- the entrance (front left) and the street life in front
  entrance(S, row, { h: 1.85, awning: [TEAL, WHITE], color: NAVY, canopy: TEAL, cell: 'sat', plateI: 2, smallI: 0 });
  pot(-3.1, 2.45, { kind: 'flower', flower: BUTTER, r: 0.15 });
  bench(2.3, 2.5, '+z', 1.3);
  bikeRack(3.25, 2.9, '+x', SKY);
  bins(-1.3, 1.35, '+z');
  acLow(-1.35, 0, 2.78, '+z');

  return { ...(await finish({ wall: [246, 192, 160], wall2: [248, 236, 216], roof: [100, 176, 176], accent: [232, 120, 100], trim: P.navy, roofKind: 'siding', conc: P.sand, inner: [252, 246, 238], floor: [216, 222, 226] })), bake: { rays: 48, far: 1.2, strength: 0.5 } };
}
