// 미세중력 낙하탑 (microgravity drop tower): the original's open diorama kept open, refined: the shell with the teal
// roof slab and its mint clerestory lantern over the back strip, the door frame at the front left, and the landmark:
// the tall drop tower standing in the open room (four teal corner posts, the white drop tube, the teal release drum
// and the ivory platform on top, the bracing on the front and back faces). Added: ring beams and coloured bands, a
// caged ladder, the tower's own signboard, the deceleration chamber at the tube foot with a capsule on a cart, the
// control desk with the drop screen, shelves, a water tank, an AC unit, bins, a bench, plants, plates and pipes.
import {
  finish, box, cylinder, transform, bar, crop, decal, cellCrop, sticker, smallCrop, signboard, pot, bins, bench, waterTank, place,
  IVORY, TEAL, NAVY, MINT, SKY, STEEL, DARK, BUTTER, ACCENT, WHITE, BLUSH, SAND, SAGE, SIGN, GLASS, BRASS, CONC, WOOD, CLAY, LEAF, LILAC, PEACH, HAZARD, TRIM,
} from './_bundle-bld018.mjs';
import { chair, bigPlant, shelfUnit, boxes, gasBottles } from './_bundle-bld018-open.mjs';
import { lab, desk, roofAC, ladder } from './_bundle-bld018-lab.mjs';

export default async function make(row) {
  const S = lab(row, {
    X0: -3.5, X1: 3.5, Z0: -2.89, Z1: 2.61, H: 3.12, ZR: -0.25, slabW: 7.18, slabT: 0.15, winX: [-1.61, 0, 1.61], winY: 2.02,
    sign: 1, cells: ['drop', 'mag'], dado: LILAC, signW: 3.2, signX: 0.4, door: { color: NAVY, canopy: ACCENT, cell: 'drop' },
    lantern: { LX: 1.575, LZ0: -2.57, LZ1: -0.59, LY1: 3.72, capW: 3.5, capD: 2.24, capT: 0.12 }, core: MINT, post: TEAL,
  });
  const { top } = S;
  waterTank(2.6, top, -1.6, 0.34, 0.38, SKY);
  roofAC(-2.6, top, -1.45, '+z');

  // ---- the drop tower (the original's): four posts, ring beams, bracing, the tube, the drum and the platform
  const TX = 0, TZ = 1.34, PX = 1.01, PZ0 = 0.33, PZ1 = 2.35, TOP = 8.71;
  box(CONC, TX, 0.2, TZ, 2.4, 0.16, 2.3);
  box(HAZARD, TX, 0.285, TZ + 1.15, 2.4, 0.01, 0.06);
  for (const x of [-PX, PX]) for (const z of [PZ0, PZ1]) { box(TEAL, x, 4.37, z, 0.14, 8.2, 0.14); box(DARK, x, 0.33, z, 0.24, 0.1, 0.24); }
  const LV = [0.9, 2.5, 4.1, 5.7, 7.3, 8.15];
  for (const y of LV.slice(1, 5)) {
    for (const z of [PZ0, PZ1]) box(IVORY, TX, y, z, 2.02, 0.08, 0.08);
    for (const x of [-PX, PX]) box(IVORY, x, y, TZ, 0.08, 0.08, 1.94);
  }
  for (let i = 0; i < LV.length - 1; i++) for (const z of [PZ0, PZ1]) {
    bar(STEEL, [-PX + 0.05, LV[i], z], [PX - 0.05, LV[i + 1], z], 0.03);
    bar(STEEL, [PX - 0.05, LV[i], z], [-PX + 0.05, LV[i + 1], z], 0.03);
  }
  // the drop tube with bands
  cylinder(IVORY, TX, 4.26, TZ, 0.5, 7.92, { seg: 16, res: 10 });
  [[1.6, LILAC], [3.3, TEAL], [5.0, LILAC], [6.6, TEAL]].forEach(([y, m]) => cylinder(m, TX, y, TZ, 0.515, 0.14, { seg: 16, res: 10, caps: false }));
  // a viewing port and a height mark on the tube front
  box(NAVY, TX, 2.3, TZ + 0.5, 0.36, 0.5, 0.04);
  crop(decal(GLASS, TX, 2.3, TZ + 0.523, 0.28, 0.42, '+z'), cellCrop('drop'), 256, 256);
  // the release drum and the platform on top (the original's teal drum and ivory cap)
  cylinder(TEAL, TX, 8.37, TZ, 0.69, 0.3, { seg: 16, res: 10 });
  cylinder(HAZARD, TX, 8.29, TZ, 0.70, 0.06, { seg: 16, res: 10, caps: false });
  box(IVORY, TX, TOP - 0.09, TZ, 2.25, 0.18, 2.25);
  box(NAVY, TX, TOP - 0.15, TZ, 2.29, 0.05, 2.29);
  box(BUTTER, TX + 1.05, TOP - 0.09, TZ + 1.13, 0.1, 0.08, 0.02);
  box(BUTTER, TX - 1.05, TOP - 0.09, TZ + 1.13, 0.1, 0.08, 0.02);
  // the tower's own signboard on the front ring beam, and a caged ladder up the right face
  box(NAVY, TX, 6.05, PZ1 + 0.04, 0.06, 0.6, 0.06);
  signboard(1, TX, 6.05, PZ1 + 0.06, 1.9, 0.3, '+z', NAVY);
  ladder(PX + 0.07, 0.3, 8.15, TZ, '+x', { cage: true, mat: STEEL, w: 0.42, step: 0.42, hoop: 1.5 });

  // ---- the deceleration chamber at the tube foot (front) and a capsule on a cart beside the tower
  box(LILAC, TX, 0.5, TZ + 0.75, 0.9, 0.44, 0.5);
  box(NAVY, TX, 0.5, TZ + 1.005, 0.6, 0.3, 0.01);
  sticker(SIGN, TX, 0.5, TZ + 1.012, 0.4, 0.2, '+z', smallCrop(1));
  const CX = -1.95, CZ = 1.0;
  box(STEEL, CX, 0.5, CZ, 0.7, 0.05, 0.5);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { box(STEEL, CX + sx * 0.3, 0.33, CZ + sz * 0.2, 0.03, 0.34, 0.03); cylinder(DARK, CX + sx * 0.3, 0.17, CZ + sz * 0.2, 0.05, 0.03, { axis: 'z', seg: 8, res: 10 }); }
  cylinder(WHITE, CX, 0.83, CZ, 0.19, 0.6, { seg: 12, res: 10, bevel: 0.06 });
  cylinder(LILAC, CX, 0.83, CZ, 0.2, 0.08, { seg: 12, res: 10, caps: false });
  cylinder(TEAL, CX, 1.15, CZ, 0.08, 0.06, { seg: 8, res: 10 });
  box(STEEL, CX - 0.38, 0.75, CZ, 0.03, 0.5, 0.4);

  // ---- the control room under the slab: desk with the drop screen, a second desk, shelves, bottles, a plant
  desk(-1.2, -2.35, 1.5, '+z', 'drop');
  chair(-1.15, -1.5, 180, NAVY);
  desk(0.7, -2.35, 1.3, '+z', 'mag', { mug: SKY });
  shelfUnit(2.55, -2.47, 1.3, 2.0, '+z', { rows: 3, fill: ['binder', 'jar'] });
  pot(-2.85, -2.5, { y: 0.12, kind: 'tall', r: 0.18 });
  bigPlant(-3.0, -1.15, 1.1);

  // ---- the street front: a bench and plants in the open front, bins outside by the right wall
  const lift = (ps) => ps.flat(3).forEach((p) => transform(p, { move: [0, 0.12, 0] }));
  lift(bench(3.0, 0.85, '-x', 1.3));
  lift(bins(2.35, 2.2, '+z'));
  pot(1.55, 2.25, { y: 0.12, kind: 'flower', flower: BLUSH });
  pot(3.2, 2.3, { y: 0.12, kind: 'tall', r: 0.2 });
  pot(-1.35, 2.85, { kind: 'flower', flower: BUTTER, r: 0.15 });
  return finish({ wall: [238, 230, 216], wall2: [214, 204, 234], roof: [104, 158, 176], accent: [172, 146, 214], trim: [104, 126, 170], inner: [250, 248, 242], floor: [222, 218, 234] });
}
