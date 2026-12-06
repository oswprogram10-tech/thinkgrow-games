// 지하수 인공함양 시험동 (groundwater artificial recharge test hall): the original's open diorama kept open, refined:
// the long low shell with the flat teal roof slab over the back strip, the door frame at the front left, and the
// original's equipment in place: the three tall mint infiltration columns in a row with the teal header pipe over
// them, and the ivory recharge water tank with its teal band and lid on a sand plinth. Added: soil layers showing in
// each column (gravel, sand, clay, water), flanges, piezometer tubes and taps, the header's risers and the drop pipe
// to the tank, a pump and a flow meter, the injection wellhead with its valve wheel, sand bags, the core-sample desk
// and shelves in the back room, a rooftop water tank and vent, bins, a bench, a bicycle stand, plants and the plate.
import {
  finish, aFrame, noteCrop, box, cylinder, transform, bar, crop, decal, cellCrop, sticker, smallCrop, pot, bins, bench, bikeRack, vent, waterTank, place, cylZ,
  IVORY, TEAL, NAVY, MINT, SKY, STEEL, DARK, BUTTER, ACCENT, WHITE, BLUSH, SAND, SAGE, SIGN, GLASS, BRASS, CONC, WOOD, CLAY, LEAF, LILAC, PEACH, HAZARD, TRIM,
} from './_bundle-bld019.mjs';
import { chair, bigPlant, shelfUnit, boxes } from './_bundle-bld019-open.mjs';
import { lab, desk, roofAC, ring } from './_bundle-bld019-lab.mjs';

export default async function make(row) {
  const S = lab(row, {
    X0: -5.0, X1: 5.0, Z0: -2.55, Z1: 2.26, H: 2.02, ZR: -0.24, slabW: 10.18, slabT: 0.16, winX: [-2.3, 0, 2.3], winY: 1.41,
    sign: 2, cells: ['aquifer', 'sea'], dado: BUTTER, fascia: 0.4, signW: 3.0, signX: 0.4, door: { color: NAVY, canopy: ACCENT, cell: 'aquifer', h: 1.58 },
  });
  const { top } = S;
  waterTank(3.6, top, -1.4, 0.34, 0.42, SKY);
  roofAC(-3.6, top, -1.3, '+z');
  vent(1.2, top, -1.3, 0.3);

  // ---- the three infiltration columns (the original's): base flange, soil layers, mint water head, a cap, a riser
  const CZ = 1.15, CR = 0.36, HY = 3.09;
  for (const x of [-1.55, 0, 1.55]) {
    box(CONC, x, 0.15, CZ, 0.9, 0.06, 0.9);
    cylinder(STEEL, x, 0.24, CZ, CR + 0.06, 0.12, { seg: 12, res: 10 });
    // gravel, sand, clay, sand, then the mint water column (opaque layers for the glass column)
    const layers = [[0.3, 0.45, [SAND, 0]], [0.45, 0.85, [CLAY, 0]], [0.85, 1.2, [SAND, 0]], [1.2, 1.38, [WOOD, 0]], [1.38, 2.62, [MINT, 0]]];
    for (const [y0, y1, [m]] of layers) cylinder(m, x, (y0 + y1) / 2, CZ, CR, y1 - y0, { seg: 12, res: 10, caps: false });
    for (const y of [0.3, 1.38, 2.0]) cylinder(WHITE, x, y, CZ, CR + 0.025, 0.05, { seg: 12, res: 10, caps: false });
    cylinder(TEAL, x, 2.7, CZ, CR + 0.04, 0.16, { seg: 12, res: 10 });
    cylinder(STEEL, x, (2.78 + HY) / 2, CZ, 0.06, HY - 2.78, { seg: 8, res: 10, caps: false });
    // piezometer tubes up the front with their level marks, a sampling tap, the column's tag
    for (const [dx, lv] of [[-0.14, 1.6], [0.14, 1.75]]) { box(WHITE, x + dx, 1.25, CZ + CR + 0.04, 0.03, 1.9, 0.03); box(ACCENT, x + dx, lv, CZ + CR + 0.06, 0.04, 0.12, 0.02); }
    box(ACCENT, x + CR, 0.6, CZ + 0.15, 0.1, 0.08, 0.08);
    box(STEEL, x + CR + 0.05, 0.53, CZ + 0.15, 0.03, 0.1, 0.03);
    box(BUTTER, x, 2.2, CZ + CR + 0.01, 0.2, 0.12, 0.01);
  }
  // the header across and down to the tank (the original's teal pipe), with a valve and two hangers
  const TXk = 2.63;
  cylinder(TEAL, (TXk - 1.55) / 2, HY, CZ, 0.085, TXk + 1.55 + 0.17, { axis: 'x', seg: 10, res: 10 });
  cylinder(TEAL, TXk, (1.8 + HY) / 2, CZ, 0.075, HY - 1.8, { seg: 10, res: 10, caps: false });
  box(ACCENT, 0.8, HY, CZ, 0.14, 0.17, 0.2);
  box(STEEL, 0.8, HY, CZ + 0.15, 0.03, 0.03, 0.12);

  // ---- the recharge water tank (the original's): sand plinth, ivory body, teal band and lid, a sight gauge
  box(SAND, TXk, 0.155, CZ, 1.3, 0.07, 1.3);
  box(CONC, TXk, 0.07, CZ, 1.33, 0.1, 1.33);
  cylinder(IVORY, TXk, 0.19 + 0.775, CZ, 0.55, 1.55, { seg: 16, res: 1.6 });
  cylinder(TEAL, TXk, 0.7, CZ, 0.575, 0.07, { seg: 16, res: 10, caps: false });
  cylinder(TEAL, TXk, 1.79, CZ, 0.5, 0.1, { seg: 16, res: 10 });
  cylinder(STEEL, TXk + 0.22, 1.86, CZ - 0.15, 0.1, 0.06, { seg: 8, res: 10 });
  box(WHITE, TXk - 0.3, 1.0, CZ + 0.5, 0.05, 1.1, 0.05);
  box(SKY, TXk - 0.3, 0.75, CZ + 0.52, 0.03, 0.6, 0.03);
  sticker(SIGN, TXk + 0.1, 1.25, CZ + 0.556, 0.4, 0.2, '+z', smallCrop(0));
  // a pump and the flow meter beside it, piped to the tank foot
  box(NAVY, 3.85, 0.3, CZ + 0.1, 0.5, 0.36, 0.36);
  cylinder(SKY, 3.85, 0.42, CZ + 0.1, 0.13, 0.5, { axis: 'x', seg: 10, res: 10 });
  bar(TEAL, [3.6, 0.32, CZ + 0.1], [TXk + 0.5, 0.32, CZ + 0.1], 0.08);
  box(WHITE, 4.15, 0.75, CZ + 0.1, 0.18, 0.18, 0.12);
  crop(decal(GLASS, 4.15, 0.75, CZ + 0.162, 0.14, 0.14, '+z'), cellCrop('aquifer'), 256, 256);
  box(STEEL, 4.15, 0.48, CZ + 0.1, 0.05, 0.36, 0.05);

  // ---- the injection wellhead on the left floor: casing, flange, valve wheel, gauge, a ring of hazard paint
  const WX = -3.9, WZ = 0.15;
  box(HAZARD, WX, 0.13, WZ, 1.0, 0.01, 1.0);
  box(CONC, WX, 0.14, WZ, 0.8, 0.02, 0.8);
  cylinder(STEEL, WX, 0.5, WZ, 0.14, 0.7, { seg: 10, res: 10 });
  cylinder(TEAL, WX, 0.72, WZ, 0.22, 0.06, { seg: 12, res: 10 });
  cylinder(STEEL, WX, 0.95, WZ, 0.05, 0.4, { seg: 6, res: 10 });
  cylinder(BLUSH, WX, 1.16, WZ, 0.18, 0.035, { seg: 10, res: 10, caps: false });
  box(BLUSH, WX, 1.16, WZ, 0.36, 0.03, 0.03); box(BLUSH, WX, 1.16, WZ, 0.03, 0.03, 0.36);
  cylZ(WHITE, WX + 0.25, 0.85, WZ, 0.07, 0.04, { seg: 10, res: 10 });
  bar(TEAL, [WX + 0.14, 0.45, WZ], [-1.9, 0.45, CZ - 0.3], 0.07);
  bar(TEAL, [-1.9, 0.45, CZ - 0.3], [-1.55 - CR, 0.45, CZ - 0.05], 0.07);
  // sand bags and a sieve by the wall
  for (const [x, y, z] of [[-4.5, 0.21, -0.6], [-4.15, 0.21, -0.65], [-4.33, 0.37, -0.62]]) box(SAND, x, y, z, 0.36, 0.17, 0.5);

  // ---- the back room under the slab: core-sample desk, core boxes, shelves, a plant
  desk(-0.4, -1.95, 1.5, '+z', 'aquifer', { mug: BUTTER });
  chair(-0.35, -1.15, 185, NAVY);
  shelfUnit(1.25, -2.05, 1.2, 1.7, '+z', { rows: 4, fill: ['jar', 'binder', 'box'] });
  for (let i = 0; i < 3; i++) { const z = -1.95 + i * 0.36; box(WOOD, 3.2, 0.2, z, 1.2, 0.14, 0.3); for (const [k, m] of [[-0.35, CLAY], [0, SAND], [0.35, WOOD]]) box(m, 3.2 + k, 0.28, z, 0.3, 0.05, 0.08); }
  boxes(-2.0, -1.9, 12);
  bigPlant(-4.5, -1.9, 0.9);

  // ---- the street front: bench, bicycle, bins, plants and an A-frame
  const lift = (ps) => ps.flat(3).forEach((p) => transform(p, { move: [0, 0.12, 0] }));
  lift(bench(0.75, 1.95, '+z', 1.2));
  boxes(-2.45, 1.75, 20);
  lift(bins(4.15, 1.95, '+z'));
  pot(-0.8, 2.0, { y: 0.12, kind: 'flower', flower: BLUSH });
  pot(2.2, 2.0, { y: 0.12, kind: 'tall', r: 0.15 });
  pot(-2.3, 2.55, { kind: 'flower', flower: BUTTER, r: 0.14 });
  aFrame(2.95, 2.5, noteCrop(2), '+z');
  return finish({ wall: [248, 236, 202], wall2: [232, 206, 150], roof: [96, 148, 164], accent: [214, 150, 96], trim: [100, 142, 158], inner: [252, 248, 236], floor: [226, 222, 200] });
}
