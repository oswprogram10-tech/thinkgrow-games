// 대기 에어로졸 챔버동 (atmospheric aerosol chamber hall): the original's open diorama kept open, refined: the shell
// with the teal barrel vault over the back strip, the door frame at the front left, and the original's equipment in
// place: the tall ivory aerosol chamber with its teal bands and top outlet, the smaller column beside it and the teal
// duct between them, and the horizontal smog chamber drum with its teal front ring on a sand plinth. Added: a caged
// ladder and a top platform, flanges and sample ports, a viewing window on the drum, gauges, a sampling desk with the
// particle screen, shelves, gas bottles, vents on the vault, bins, a bench, plants and the plate.
import {
  finish, aFrame, noteCrop, box, cylinder, transform, bar, crop, decal, cellCrop, sticker, smallCrop, pot, bins, bench, vent, place, cylZ, plate, plateCrop,
  IVORY, TEAL, NAVY, MINT, SKY, STEEL, DARK, BUTTER, ACCENT, WHITE, BLUSH, SAND, SAGE, SIGN, GLASS, BRASS, CONC, WOOD, CLAY, LEAF, LILAC, PEACH, HAZARD, TRIM,
} from './_bundle-bld019.mjs';
import { chair, bigPlant, shelfUnit, boxes, gasBottles } from './_bundle-bld019-open.mjs';
import { lab, desk, ladder, ring } from './_bundle-bld019-lab.mjs';

export default async function make(row) {
  const S = lab(row, {
    X0: -3.75, X1: 3.65, Z0: -2.64, Z1: 2.36, H: 2.32, ZR: -0.24, slabT: 0.12, winX: [-1.76, -0.05, 1.65], winY: 1.57,
    sign: 0, cells: ['aero', 'sea'], dado: SKY, fascia: 0.46, signW: 3.6, signX: 0.4, door: { color: NAVY, canopy: ACCENT, cell: 'aero', h: 1.75 },
    vault: { rise: 0.6, n: 10 },
  });
  const { yAt } = S;
  // vents on the vault and a slim downpipe down the right wall
  vent(-1.0, yAt(-1.44) - 0.04, -1.44, 0.26);
  vent(0.6, yAt(-1.44) - 0.04, -1.44, 0.26);
  box(TRIM, 3.70, 1.2, -2.3, 0.1, 2.4, 0.1);
  box(TRIM, 3.70, 1.2, 1.9, 0.1, 2.4, 0.1);

  // ---- the tall aerosol chamber (the original's): sand plinth, ivory body, teal bands, a top outlet
  const AX = -2.81, AZ = 0.04, AR = 0.8;
  box(SAND, AX, 0.155, AZ, 1.85, 0.07, 1.85);
  box(CONC, AX, 0.07, AZ, 1.89, 0.1, 1.89);
  cylinder(IVORY, AX, 0.19 + 1.39, AZ, AR, 2.78, { seg: 16, res: 1.4, bevel: 0.04 });
  for (const y of [0.7, 1.7, 2.71]) cylinder(TEAL, AX, y, AZ, AR + 0.03, 0.07, { seg: 16, res: 10, caps: false });
  cylinder(TEAL, AX, 3.12, AZ, 0.15, 0.3, { seg: 10, res: 10 });
  cylinder(STEEL, AX, 3.3, AZ, 0.2, 0.06, { seg: 10, res: 10 });
  cylinder(TEAL, AX, 3.37, AZ, 0.1, 0.08, { seg: 8, res: 10 });
  // a round viewport and the sample ports facing the street, the chamber's label
  cylZ(NAVY, AX + 0.15, 1.25, AZ + AR - 0.02, 0.2, 0.08, { seg: 12, res: 10 });
  crop(decal(GLASS, AX + 0.15, 1.25, AZ + AR + 0.025, 0.3, 0.3, '+z'), cellCrop('aero'), 256, 256);
  for (const [dx, y] of [[-0.35, 0.95], [-0.42, 1.45], [0.5, 2.1]]) { cylZ(STEEL, AX + dx, y, AZ + AR * 0.9, 0.05, 0.25, { seg: 6, res: 10 }); box(ACCENT, AX + dx, y, AZ + AR * 0.9 + 0.14, 0.12, 0.12, 0.03); }
  sticker(SIGN, AX + 0.2, 2.2, AZ + AR + 0.02, 0.5, 0.25, '+z', smallCrop(0));
  // the caged ladder on its left side up to a ring platform
  ladder(AX - 0.45, 0.19, 2.95, AZ + 0.55, '-x', { w: 0.36, step: 0.4 });
  for (const s of [-1, 1]) box(STEEL, AX, 2.86, AZ + s * 0.55, 1.5, 0.04, 0.04);
  box(STEEL, AX - 0.75, 2.86, AZ, 0.04, 0.04, 1.14);

  // ---- the smaller column (the original's) and the teal duct over to it
  const BX = -1.41, BZ = 0.35, BR = 0.46;
  box(CONC, BX, 0.09, BZ, 1.15, 0.18, 1.15);
  cylinder(IVORY, BX, 0.19 + 1.0, BZ, BR, 2.0, { seg: 12, res: 2.1 });
  for (const y of [0.7, 1.7]) cylinder(TEAL, BX, y, BZ, BR + 0.03, 0.06, { seg: 12, res: 10, caps: false });
  cylinder(STEEL, BX, 2.22, BZ, 0.2, 0.06, { seg: 10, res: 10 });
  crop(decal(GLASS, BX, 1.2, BZ + BR + 0.012, 0.26, 0.34, '+z'), cellCrop('aero'), 256, 256);
  box(NAVY, BX, 1.2, BZ + BR - 0.01, 0.32, 0.4, 0.04);
  // duct: up from the big chamber's shoulder, across, down the small column's side (the original's teal pipes)
  bar(TEAL, [AX + 0.55, 2.45, AZ + 0.2], [BX - 0.05, 2.45, BZ - 0.05], 0.16);
  bar(TEAL, [AX + 0.4, 1.0, AZ + 0.3], [AX + 0.55, 2.52, AZ + 0.2], 0.12);
  bar(TEAL, [BX - 0.05, 2.52, BZ - 0.05], [BX - 0.05, 2.22, BZ - 0.05], 0.14);
  bar(TEAL, [BX + 0.35, 2.15, BZ + 0.22], [BX + 0.35, 0.45, BZ + 0.22], 0.1);
  box(ACCENT, BX + 0.35, 1.3, BZ + 0.3, 0.16, 0.16, 0.06);
  cylZ(WHITE, BX + 0.35, 1.55, BZ + 0.3, 0.09, 0.04, { seg: 10, res: 10 });
  box(NAVY, BX + 0.35, 1.58, BZ + 0.325, 0.01, 0.07, 0.005);

  // ---- the smog chamber drum (the original's): plinth, ivory drum along z, teal front ring and a window
  const DXc = 2.42, DY = 1.52, DR = 1.16, DZ0 = -0.16, DZ1 = 1.34;
  box(SAND, DXc, 0.2, (DZ0 + DZ1) / 2, 2.1, 0.32, 1.7);
  for (const z of [DZ0 + 0.25, DZ1 - 0.25]) box(TEAL, DXc, 0.42, z, 1.6, 0.18, 0.18);
  cylZ(IVORY, DXc, DY, (DZ0 + DZ1) / 2, DR, DZ1 - DZ0, { seg: 20, res: 0.8 });
  for (const z of [DZ0 + 0.5, DZ0 + 1.0]) cylZ(TEAL, DXc, DY, z, DR + 0.025, 0.05, { seg: 20, res: 10, caps: false });
  ring(TEAL, DXc, DY, DZ1 + 0.04, DR + 0.06, 0.14, { n: 12, axis: 'z' });
  cylZ(SKY, DXc, DY, DZ1 + 0.01, DR - 0.08, 0.04, { seg: 20, res: 10 });
  cylZ(NAVY, DXc, DY, DZ1 + 0.035, 0.42, 0.03, { seg: 14, res: 10 });
  crop(decal(GLASS, DXc, DY, DZ1 + 0.052, 0.56, 0.56, '+z'), cellCrop('aero'), 256, 256);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; box(STEEL, DXc + Math.cos(a) * (DR - 0.2), DY + Math.sin(a) * (DR - 0.2), DZ1 + 0.05, 0.06, 0.06, 0.03); }
  box(STEEL, DXc + 0.7, DY - 0.2, DZ1 + 0.08, 0.05, 0.4, 0.05);
  // UV lamps on top of the drum and an inlet to the tall chamber's duct
  for (const z of [DZ0 + 0.35, DZ1 - 0.35]) { box(LILAC, DXc, DY + DR + 0.05, z, 0.9, 0.08, 0.14); box(WHITE, DXc, DY + DR + 0.1, z, 0.8, 0.03, 0.08); }
  bar(TEAL, [DXc - DR + 0.1, DY + 0.5, 0.2], [0.2, 2.1, 0.2], 0.1);
  bar(TEAL, [0.2, 2.1, 0.2], [BX + 0.45, 2.1, BZ - 0.1], 0.1);
  // a step stool and the instruments cart beside the drum
  box(HAZARD, 0.95, 0.27, 1.6, 0.5, 0.3, 0.36);
  box(NAVY, 0.95, 0.44, 1.6, 0.5, 0.04, 0.36);

  // ---- the back room under the vault: the sampling desk, shelves, gas bottles, boxes, a plant
  desk(-0.4, -2.05, 1.5, '+z', 'aero', { mug: PEACH });
  chair(-0.35, -1.25, 185, NAVY);
  shelfUnit(1.4, -2.15, 1.3, 1.95, '+z', { rows: 4, fill: ['box', 'binder', 'jar'] });
  gasBottles(2.8, -2.2, '+z', [SKY, PEACH, MINT]);
  boxes(-1.75, -1.95, 10);
  bigPlant(-3.3, -2.05, 0.9);

  // ---- the street front: bench, A-frame, bins, plants and the bicycle stand in the open corner
  const lift = (ps) => ps.flat(3).forEach((p) => transform(p, { move: [0, 0.12, 0] }));
  lift(bench(-0.6, 1.95, '+z', 1.3));
  lift(bins(3.05, 2.0, '+z'));
  pot(-1.55, 2.05, { y: 0.12, kind: 'flower', flower: BLUSH });
  pot(0.4, 2.1, { y: 0.12, kind: 'tall', r: 0.16 });
  pot(-1.95, 2.62, { kind: 'flower', flower: BUTTER, r: 0.15 });
  aFrame(1.5, 2.5, noteCrop(0), '+z');
  return finish({ wall: [246, 236, 208], wall2: [178, 210, 230], roof: [100, 150, 168], accent: [104, 170, 214], trim: [96, 140, 160], inner: [250, 248, 240], floor: [200, 226, 238] });
}
