// 해양 산성화 실험동 (ocean acidification lab): the original's open diorama kept open, refined: the long low shell
// with the flat teal roof slab over the back strip, the door frame at the front left, and the original's pieces in
// place: the seawater mesocosm tank on the left with its teal sensor beam across, and on the right the long ivory
// bench on two teal leg panels running out through the right wall (the sample hatch) under its two teal light rails.
// Added: blue water with ripples, probes and a buoy, the seawater intake pipe through the left wall, small acid-test
// aquaria with air lines on the bench, LED bars, CO2 bottles, a lifebuoy, the pH desk and shelves in the back room,
// the AC unit, bins, a bench, a bicycle stand, plants and the plate.
import {
  finish, aFrame, noteCrop, box, cylinder, transform, bar, crop, decal, cellCrop, sticker, smallCrop, pot, bins, bench, bikeRack, place, cylZ, acUnit,
  IVORY, TEAL, NAVY, MINT, SKY, STEEL, DARK, BUTTER, ACCENT, WHITE, BLUSH, SAND, SAGE, SIGN, GLASS, BRASS, CONC, WOOD, CLAY, LEAF, LILAC, PEACH, HAZARD, TRIM,
} from './_bundle-bld019.mjs';
import { chair, bigPlant, shelfUnit, boxes, gasBottles } from './_bundle-bld019-open.mjs';
import { lab, desk, ring } from './_bundle-bld019-lab.mjs';

export default async function make(row) {
  const S = lab(row, {
    X0: -4.97, X1: 5.03, Z0: -2.55, Z1: 2.26, H: 2.02, ZR: -0.24, slabW: 10.18, slabT: 0.16, winX: [-2.27, 0.03, 2.33], winY: 1.41,
    sign: 1, cells: ['sea', 'aero'], dado: MINT, fascia: 0.4, signW: 2.9, signX: 0.4, door: { color: TEAL, canopy: ACCENT, cell: 'sea', h: 1.58 },
  });

  // ---- the mesocosm tank (the original's): concrete base, ivory rims, blue water, the teal sensor beam across
  const TX = -3.62, TZ = 0.04, TW = 2.3, TD = 2.0, RH = 0.8;
  box(CONC, TX, 0.17, TZ, TW + 0.2, 0.1, TD + 0.2);
  for (const s of [-1, 1]) { box(IVORY, TX + s * (TW / 2 - 0.08), (0.22 + RH) / 2, TZ, 0.16, RH - 0.22, TD); box(IVORY, TX, (0.22 + RH) / 2, TZ + s * (TD / 2 - 0.08), TW, RH - 0.22, 0.16); }
  box(WHITE, TX, RH + 0.01, TZ + TD / 2 - 0.08, TW + 0.02, 0.02, 0.18);
  box(TEAL, TX, RH - 0.1, TZ, TW - 0.3, 0.04, TD - 0.3);
  for (const [dx, dz, w] of [[-0.5, -0.4, 0.6], [0.3, -0.1, 0.8], [-0.2, 0.35, 0.7], [0.5, 0.55, 0.4]]) box(WHITE, TX + dx, RH - 0.075, TZ + dz, w, 0.01, 0.03);
  box(TEAL, TX - 0.3, 0.5, TZ + TD / 2 + 0.002, 0.9, 0.12, 0.01);
  sticker(SIGN, TX + 0.6, 0.5, TZ + TD / 2 + 0.005, 0.4, 0.2, '+z', smallCrop(0));
  // the sensor beam on two posts, probes into the water, a cable tray, a buoy
  for (const s of [-1, 1]) box(TEAL, TX + s * (TW / 2 - 0.08), (RH + 1.0) / 2, TZ, 0.1, 1.0 - RH, 0.1);
  box(TEAL, TX, 0.97, TZ, TW, 0.12, 0.26);
  box(STEEL, TX, 1.05, TZ, TW - 0.2, 0.04, 0.16);
  for (const [dx, m] of [[-0.7, ACCENT], [-0.25, BLUSH], [0.2, BUTTER], [0.65, ACCENT]]) { box(STEEL, TX + dx, 0.77, TZ + 0.06, 0.03, 0.36, 0.03); box(m, TX + dx, 0.9, TZ + 0.17, 0.08, 0.1, 0.06); }
  box(NAVY, TX + 0.95, 1.18, TZ, 0.26, 0.22, 0.16);
  crop(decal(GLASS, TX + 0.95, 1.18, TZ + 0.082, 0.2, 0.16, '+z'), cellCrop('sea'), 256, 256);
  cylinder(BUTTER, TX - 0.6, RH - 0.05, TZ - 0.5, 0.11, 0.12, { seg: 10, res: 10 });
  box(DARK, TX - 0.6, RH + 0.05, TZ - 0.5, 0.02, 0.14, 0.02);
  // the wave paddle at the back end and the seawater intake through the left wall (out to the street side)
  box(WHITE, TX, 0.55, TZ - TD / 2 + 0.25, TW - 0.4, 0.4, 0.05);
  box(STEEL, TX, 0.88, TZ - TD / 2 + 0.22, 0.08, 0.3, 0.08);
  cylinder(TEAL, -4.99, 0.62, 0.5, 0.075, 0.3, { axis: 'x', seg: 8, res: 10 });
  box(TEAL, -5.07, 0.38, 0.5, 0.15, 0.6, 0.15);
  box(ACCENT, -5.07, 0.62, 0.5, 0.16, 0.16, 0.2);
  // a lifebuoy on the inner left wall
  ring(BLUSH, -4.76, 1.35, -0.6, 0.24, 0.08, { n: 8, axis: 'x' });
  for (const a of [0, 90, 180, 270]) { const r = (a * Math.PI) / 180; box(WHITE, -4.75, 1.35 + Math.sin(r) * 0.24, -0.6 + Math.cos(r) * 0.24, 0.09, 0.1, 0.1); }

  // ---- the long bench (the original's): ivory top through the right wall, teal leg panels, light rails over it
  const B0 = 1.74, B1 = 5.15, BZ = 0.41, BD = 1.86, BY = 0.81;
  box(IVORY, (B0 + B1) / 2, BY - 0.17, BZ, B1 - B0, 0.34, BD);
  box(WHITE, (B0 + 4.8) / 2, BY + 0.005, BZ, 4.8 - B0, 0.01, BD - 0.1);
  box(ACCENT, (B0 + 4.85) / 2, BY - 0.12, BZ + BD / 2 + 0.006, 4.85 - B0, 0.06, 0.01);
  for (const x of [2.05, 4.6]) { box(TEAL, x, 0.3, BZ, 0.23, 0.36, 1.4); box(DARK, x, 0.14, BZ, 0.3, 0.05, 1.5); }
  // the hatch frame outside the right wall
  box(TEAL, 5.09, BY - 0.17, BZ, 0.04, 0.5, BD + 0.1);
  box(STEEL, 5.12, BY + 0.2, BZ, 0.06, 0.04, 0.8);
  // the overhead rails on posts with LED bars and air lines
  for (const z of [-0.45, 1.26]) {
    box(TEAL, (2.05 + 4.6) / 2, 1.71, z, 2.79, 0.11, 0.11);
    for (const x of [2.05, 4.6]) box(TEAL, x, (BY + 1.71) / 2, z, 0.08, 1.71 - BY, 0.08);
  }
  for (const x of [2.5, 3.32, 4.14]) { box(STEEL, x, 1.74, BZ, 0.05, 0.05, 1.82); box(BUTTER, x, 1.68, BZ, 0.1, 0.03, 1.6); }
  // six small test aquaria (pH levels) with their air lines, a label strip each
  for (let i = 0; i < 6; i++) {
    const x = 2.35 + (i % 3) * 0.82, z = i < 3 ? -0.02 : 0.82, tint = [MINT, SKY, TEAL][i % 3];
    box(WHITE, x, BY + 0.21, z, 0.6, 0.42, 0.44);
    box(tint, x, BY + 0.19, z, 0.56, 0.32, 0.4);
    box(WHITE, x, BY + 0.42, z, 0.62, 0.02, 0.46);
    box([SAND, CLAY, SAGE][i % 3], x, BY + 0.06, z, 0.54, 0.06, 0.38);
    if (i >= 3) box([BUTTER, PEACH, BLUSH][i % 3], x, BY + 0.3, z + 0.225, 0.3, 0.08, 0.01);
    box(STEEL, x + 0.18, (BY + 0.42 + 1.66) / 2, z, 0.015, 1.66 - BY - 0.42, 0.015);
  }
  // CO2 bottles at the bench foot, a pH meter
  gasBottles(4.55, -0.85, '-x', [SKY, MINT]);
  box(NAVY, 1.95, BY + 0.12, 1.15, 0.22, 0.24, 0.16);
  crop(decal(GLASS, 1.95, BY + 0.14, 1.232, 0.16, 0.14, '+z'), cellCrop('sea'), 256, 256);

  // ---- the back room under the slab: desk with the pH screen, shelves, boxes, a plant
  desk(-0.6, -1.95, 1.5, '+z', 'sea', { mug: BLUSH });
  chair(-0.55, -1.15, 185, TEAL);
  shelfUnit(0.95, -2.05, 1.2, 1.7, '+z', { rows: 4, fill: ['jar', 'binder', 'box'] });
  boxes(-2.0, -1.9, -8);
  bigPlant(-1.55, -1.75, 0.85);
  shelfUnit(3.6, -2.05, 1.4, 1.2, '+z', { rows: 3, fill: ['box', 'jar'] });

  // ---- the street front: bench, bicycle, bins, plants, the AC unit and an A-frame
  const lift = (ps) => ps.flat(3).forEach((p) => transform(p, { move: [0, 0.12, 0] }));
  lift(bench(-0.6, 1.85, '+z', 1.3));
  lift(bikeRack(0.95, 1.7, '+x', SKY));
  lift(bins(3.0, 1.95, '+z'));
  acUnit(4.45, 0, 2.3, '+z', true);
  pot(-1.6, 2.0, { y: 0.12, kind: 'flower', flower: PEACH });
  pot(-2.25, 2.55, { kind: 'flower', flower: BUTTER, r: 0.14 });
  pot(-4.6, 2.5, { kind: 'tall', r: 0.15 });
  aFrame(2.0, 2.5, noteCrop(1), '+z');
  return finish({ wall: [244, 238, 212], wall2: [160, 214, 204], roof: [92, 150, 164], accent: [80, 170, 190], trim: [90, 144, 160], inner: [248, 250, 244], floor: [196, 228, 230] });
}
