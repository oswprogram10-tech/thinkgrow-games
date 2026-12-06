// 환경 시료 소각분석실 (environmental sample incineration lab): the original's open diorama kept open, refined: the
// shell with the teal roof slab and mint clerestory lantern over the back strip, the door frame at the front left,
// and the original's pieces in place: the long ivory bench on two teal leg frames, the teal back panel, the muffle
// furnace on the bench with its brass door, and the two mint jars either side (now desiccators). Added: the glowing
// furnace window, its control panel with the flame screen, an exhaust hood and duct to the ceiling, the roof flue,
// tongs and a crucible tray, the sample shelf and desk in the back room, a fire extinguisher, plants, bins, plates.
import {
  finish, aFrame, noteCrop, box, cylinder, transform, bar, crop, decal, cellCrop, sticker, smallCrop, pot, bins, vent, waterTank, place,
  IVORY, TEAL, NAVY, MINT, SKY, STEEL, DARK, BUTTER, ACCENT, WHITE, BLUSH, SAND, SAGE, SIGN, GLASS, BRASS, CONC, WOOD, CLAY, LEAF, LILAC, PEACH, HAZARD,
} from './_bundle-bld018.mjs';
import { chair, bigPlant, shelfUnit, gasBottles } from './_bundle-bld018-open.mjs';
import { lab, desk, roofAC, tableBench } from './_bundle-bld018-lab.mjs';

export default async function make(row) {
  const S = lab(row, {
    X0: -3.0, X1: 3.0, Z0: -2.44, Z1: 2.16, H: 2.67, ZR: -0.235, slabW: 6.18, slabT: 0.155, winX: [-1.38, 0, 1.38], winY: 1.77,
    sign: 2, cells: ['burn', 'micro'], dado: PEACH, fascia: 0.42, signW: 2.7, signX: 0.35, door: { color: CLAY, canopy: ACCENT, cell: 'burn' },
    lantern: { LX: 1.35, LZ0: -2.17, LZ1: -0.51, LY1: 3.27, capW: 3.0, capD: 1.88, capT: 0.12 }, core: MINT, post: TEAL,
  });
  const { top } = S;
  vent(2.25, top, -1.9, 0.38, STEEL);
  // the incinerator flue stack on the slab front, with a band and a rain cap, fed by the duct under the ceiling
  cylinder(STEEL, 2.35, top + 0.25, -0.55, 0.11, 0.5, { seg: 10, res: 10 });
  cylinder(ACCENT, 2.35, top + 0.3, -0.55, 0.115, 0.08, { seg: 10, res: 10, caps: false });
  cylinder(DARK, 2.35, top + 0.53, -0.55, 0.2, 0.03, { seg: 10, res: 10 });
  for (const s of [-1, 1]) box(STEEL, 2.35 + s * 0.12, top + 0.505, -0.55, 0.02, 0.05, 0.02);
  box(CONC, 2.35, top + 0.02, -0.55, 0.34, 0.04, 0.34);
  waterTank(2.3, top, -0.85, 0.26, 0.22, SKY);
  roofAC(-2.3, top, -1.3, '+z');

  // ---- the bench (the original's): ivory top on teal leg frames, a lower shelf with sample tubs
  const BZ = 1.1, YT = 1.26;
  tableBench(0, BZ, 3.88, 1.05, YT, { legX: 1.55 });
  for (const x of [-1.2, -0.75, 0.75, 1.2]) { box(x < 0 ? SKY : BLUSH, x, 0.6, BZ, 0.32, 0.22, 0.4); box(WHITE, x, 0.72, BZ, 0.34, 0.03, 0.42); }
  // the teal back panel behind the furnace, a hood over it and the exhaust duct up to the ceiling
  box(TEAL, 0, 1.735, 0.71, 1.09, 0.93, 0.09);
  box(STEEL, 0, 2.42, 1.0, 1.2, 0.1, 0.8);
  box(STEEL, 0, 2.52, 0.95, 0.7, 0.1, 0.5);
  box(STEEL, 0, 2.58, 0.25, 0.36, 0.14, 1.0);
  box(STEEL, 0, 2.6, -0.25, 0.42, 0.18, 0.04);
  // the muffle furnace (the original's tan box) with its brass door, window and control panel
  const FY0 = YT, FZ = 1.1;
  box(PEACH, 0, FY0 + 0.54, FZ, 1.39, 1.08, 1.09);
  box(IVORY, 0, FY0 + 1.1, FZ, 1.45, 0.05, 1.15);
  box(DARK, 0, FY0 + 0.03, FZ, 1.3, 0.06, 1.0);
  box(BRASS, -0.15, FY0 + 0.52, FZ + 0.56, 0.77, 0.47, 0.04);
  box(DARK, -0.15, FY0 + 0.56, FZ + 0.585, 0.36, 0.2, 0.01);
  box(BUTTER, -0.15, FY0 + 0.56, FZ + 0.59, 0.3, 0.14, 0.01);
  box(ACCENT, -0.15, FY0 + 0.47, FZ + 0.592, 0.3, 0.05, 0.01);
  box(STEEL, -0.15, FY0 + 0.33, FZ + 0.62, 0.5, 0.04, 0.04);
  for (const s of [-1, 1]) box(STEEL, -0.15 + s * 0.22, FY0 + 0.33, FZ + 0.59, 0.03, 0.03, 0.06);
  // control panel on the right of the door: the flame screen and two dials
  box(NAVY, 0.5, FY0 + 0.6, FZ + 0.555, 0.3, 0.6, 0.02);
  crop(decal(GLASS, 0.5, FY0 + 0.75, FZ + 0.568, 0.24, 0.22, '+z'), cellCrop('burn'), 256, 256);
  for (const y of [0.48, 0.38]) cylinder(IVORY, 0.5, FY0 + y, FZ + 0.57, 0.04, 0.03, { axis: 'z', seg: 8, res: 10 });
  box(ACCENT, 0.5, FY0 + 0.38 - 0.08, FZ + 0.568, 0.08, 0.04, 0.01);
  sticker(SIGN, -0.15, FY0 + 0.92, FZ + 0.548, 0.36, 0.18, '+z', smallCrop(1));
  // the desiccators (the original's two mint jars) and a crucible tray with tongs
  for (const x of [-1.16, 1.16]) {
    cylinder(MINT, x, YT + 0.15, BZ, 0.14, 0.3, { seg: 10, res: 10 });
    cylinder(WHITE, x, YT + 0.33, BZ, 0.15, 0.06, { seg: 10, res: 10, bevel: 0.03 });
    cylinder(TEAL, x, YT + 0.39, BZ, 0.04, 0.06, { seg: 8, res: 10 });
  }
  box(STEEL, -0.95, YT + 0.02, BZ + 0.38, 0.5, 0.03, 0.22);
  for (let k = 0; k < 3; k++) cylinder(WHITE, -1.12 + k * 0.17, YT + 0.07, BZ + 0.38, 0.05, 0.08, { seg: 8, res: 10, caps: false });
  bar(STEEL, [0.9, YT + 0.02, BZ + 0.3], [1.35, YT + 0.04, BZ + 0.42], 0.025);
  bar(STEEL, [0.9, YT + 0.02, BZ + 0.33], [1.35, YT + 0.06, BZ + 0.36], 0.025);
  // a heat-proof glove and a sample notebook
  box(ACCENT, 1.5, YT + 0.03, BZ - 0.2, 0.18, 0.05, 0.26);
  box(BUTTER, 0.95, YT + 0.015, BZ - 0.25, 0.26, 0.02, 0.2);

  // ---- the back room under the slab: the analysis desk, sample shelf, gas bottles, a plant
  desk(-0.9, -1.95, 1.4, '+z', 'burn', { mug: PEACH });
  chair(-0.85, -1.15, 175, NAVY);
  shelfUnit(1.25, -2.03, 1.2, 1.9, '+z', { rows: 3, fill: ['jar', 'box'] });
  gasBottles(2.45, -2.1, '+z', [PEACH, SKY]);
  bigPlant(-2.5, -1.85, 1.0);
  // a fire extinguisher by the door bay
  cylinder(ACCENT, -1.45, 0.4, 1.95, 0.09, 0.5, { seg: 8, res: 10, bevel: 0.04 });
  box(DARK, -1.45, 0.7, 1.95, 0.05, 0.1, 0.05);

  // ---- the street front: bins in the open front corner, plants
  const lift = (ps) => ps.flat(3).forEach((p) => transform(p, { move: [0, 0.12, 0] }));
  lift(bins(2.45, 1.5, '-x'));
  pot(-1.0, 1.95, { y: 0.12, kind: 'flower', flower: BUTTER });
  pot(1.35, 2.4, { kind: 'flower', flower: BLUSH, r: 0.15 });
  pot(-0.3, 2.42, { kind: 'tall', r: 0.16 });
  aFrame(-0.85, 2.38, noteCrop(2), '+z');
  return finish({ wall: [242, 230, 212], wall2: [244, 202, 178], roof: [108, 160, 172], accent: [232, 146, 112], trim: [112, 156, 168], inner: [252, 248, 240], floor: [230, 220, 208] });
}
