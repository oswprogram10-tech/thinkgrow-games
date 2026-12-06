// 미세플라스틱 분석실 (microplastics analysis lab): the original's open diorama kept open, refined: the shell with the
// teal roof slab and mint clerestory lantern over the back strip, the door frame at the front left, and the
// original's pieces in place: the long ivory bench on two teal leg frames, the teal back panel, the three mint
// filtration columns with their teal feed pipes running to the front, and the small mint beakers. Added: steel caps
// and funnels on the columns, valves and a manifold, collection flasks, a microscope with the particle view, a sieve
// stack, sample bags of beach sand, the analysis desk and shelves in the back room, bins, plants and plates.
import {
  finish, aFrame, noteCrop, box, cylinder, transform, bar, crop, decal, cellCrop, sticker, smallCrop, pot, bins, vent, waterTank, place, bikeRack,
  IVORY, TEAL, NAVY, MINT, SKY, STEEL, DARK, BUTTER, ACCENT, WHITE, BLUSH, SAND, SAGE, SIGN, GLASS, BRASS, CONC, WOOD, CLAY, LEAF, LILAC, PEACH, HAZARD,
} from './_bundle-bld018.mjs';
import { chair, bigPlant, shelfUnit, boxes } from './_bundle-bld018-open.mjs';
import { lab, desk, roofAC, tableBench } from './_bundle-bld018-lab.mjs';

export default async function make(row) {
  const S = lab(row, {
    X0: -3.0, X1: 3.0, Z0: -2.44, Z1: 2.16, H: 3.02, ZR: -0.235, slabW: 6.18, slabT: 0.155, winX: [-1.38, 0, 1.38], winY: 1.96,
    sign: 3, cells: ['micro', 'drop'], dado: MINT, fascia: 0.44, signW: 2.7, signX: 0.35, door: { color: TEAL, canopy: ACCENT, cell: 'micro' },
    lantern: { LX: 1.35, LZ0: -2.17, LZ1: -0.51, LY1: 3.62, capW: 3.0, capD: 1.88, capT: 0.12 }, core: SKY, post: TEAL,
  });
  const { top } = S;
  waterTank(2.3, top, -1.3, 0.3, 0.24, MINT);
  roofAC(-2.3, top, -1.3, '+z');
  vent(2.4, top, -0.5, 0.3);

  // ---- the bench (the original's): ivory top on teal leg frames, a lower shelf with sample crates
  const BZ = 1.1, YT = 1.26;
  tableBench(0, BZ, 3.88, 1.05, YT, { legX: 1.55 });
  for (const x of [-1.1, -0.4, 0.4, 1.1]) { box(x < 0 ? SKY : SAGE, x, 0.6, BZ, 0.5, 0.22, 0.5); box(WHITE, x, 0.6, BZ + 0.252, 0.2, 0.08, 0.005); }
  // the teal back panel behind the columns
  box(TEAL, 0, 1.735, 0.71, 1.09, 0.93, 0.09);
  box(STEEL, 0, 2.21, 0.75, 3.0, 0.05, 0.05);
  // the three filtration columns (the original's mint cylinders) with caps, funnels and the teal feed pipes forward
  for (const x of [-1.09, 0, 1.09]) {
    box(STEEL, x, YT + 0.03, BZ, 0.42, 0.06, 0.42);
    cylinder(MINT, x, YT + 0.47, BZ, 0.17, 0.8, { seg: 12, res: 10 });
    for (const y of [0.25, 0.5, 0.7]) cylinder(WHITE, x, YT + y, BZ, 0.175, 0.02, { seg: 12, res: 10, caps: false });
    cylinder(STEEL, x, YT + 0.9, BZ, 0.19, 0.06, { seg: 12, res: 10 });
    cylinder(TEAL, x, YT + 0.91, BZ + 0.38, 0.04, 0.77, { axis: 'z', seg: 8, res: 10 });
    box(ACCENT, x, YT + 0.91, BZ + 0.6, 0.12, 0.08, 0.06);
    bar(TEAL, [x, YT + 0.9, BZ + 0.76], [x, YT + 0.3, BZ + 0.76], 0.03);
    // the collection beaker under the outlet (the original's small mint cups)
    cylinder(MINT, x, YT + 0.12, BZ + 0.36, 0.1, 0.24, { seg: 10, res: 10, caps: false });
    cylinder(SKY, x, YT + 0.06, BZ + 0.36, 0.095, 0.1, { seg: 10, res: 10 });
  }
  bar(STEEL, [-1.09, YT + 0.92, BZ], [-1.09, 2.21, 0.75], 0.03);
  bar(STEEL, [0, YT + 0.92, BZ], [0, 2.21, 0.75], 0.03);
  bar(STEEL, [1.09, YT + 0.92, BZ], [1.09, 2.21, 0.75], 0.03);
  // a microscope and a sieve stack at the bench ends
  box(WHITE, -1.65, YT + 0.03, BZ, 0.28, 0.06, 0.3);
  box(WHITE, -1.65, YT + 0.22, BZ - 0.1, 0.08, 0.36, 0.08);
  transform(box(NAVY, 0, 0, 0, 0.07, 0.26, 0.07), { rotX: 30, move: [-1.65, YT + 0.36, BZ + 0.0] });
  box(STEEL, -1.65, YT + 0.14, BZ + 0.03, 0.2, 0.02, 0.16);
  for (let k = 0; k < 4; k++) cylinder(k % 2 ? STEEL : BRASS, 1.68, YT + 0.05 + k * 0.08, BZ, 0.13, 0.07, { seg: 10, res: 10 });
  cylinder(SAND, 1.68, YT + 0.37, BZ, 0.12, 0.02, { seg: 10, res: 10 });
  sticker(SIGN, 0, 1.45, 0.76, 0.36, 0.18, '+z', smallCrop(0));

  // ---- the back room under the slab: the analysis desk with the particle view, shelves, sample bags, a plant
  desk(-0.95, -1.95, 1.4, '+z', 'micro', { mug: MINT });
  chair(-0.9, -1.15, 185, TEAL);
  shelfUnit(1.25, -2.03, 1.2, 2.1, '+z', { rows: 4, fill: ['jar', 'binder', 'box'] });
  for (const [x, z, m] of [[2.4, -1.9, SAND], [2.55, -1.55, PEACH], [2.25, -1.45, SAND]]) { box(m, x, 0.3, z, 0.36, 0.36, 0.3); box(WHITE, x, 0.5, z, 0.16, 0.06, 0.12); }
  bigPlant(-2.5, -1.85, 1.05);

  // ---- the street front: a bicycle rack in the open right corner, bins outside, plants
  const lift = (ps) => ps.flat(3).forEach((p) => transform(p, { move: [0, 0.12, 0] }));
  lift(bins(2.45, 1.5, '-x'));
  pot(-1.0, 1.95, { y: 0.12, kind: 'flower', flower: BLUSH });
  pot(1.35, 2.4, { kind: 'flower', flower: BUTTER, r: 0.15 });
  pot(-0.3, 2.42, { kind: 'tall', r: 0.16 });
  aFrame(-0.85, 2.38, noteCrop(3), '+z');
  return finish({ wall: [234, 236, 222], wall2: [184, 222, 206], roof: [96, 154, 170], accent: [92, 168, 196], trim: [96, 146, 164], inner: [248, 250, 246], floor: [210, 228, 226] });
}
