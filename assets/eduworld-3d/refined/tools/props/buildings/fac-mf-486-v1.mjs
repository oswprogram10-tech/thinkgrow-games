// 방사성폐기물 중간저장동 (radioactive waste interim storage hall): the original's open diorama kept open, refined:
// the tall shell with the flat teal roof slab over the back strip and its mint lantern with the ivory cap, the door
// frame at the front left, and the original's landmark: the drum rack on two teal end frames with three ivory shelves,
// running out through the pass-through gap in the left wall. Added: mint waste drums with lids and warning
// labels on each shelf, hazard floor stripes, the radiation portal at the door, an overhead gantry crane with its
// hoist, two concrete dry casks and a pallet of drums, the dose display, notice, extinguisher and louvres on the right wall, the dose desk and shelves in the back room, a roof AC, vents
// and a small water tank, bins, a bench, plants and the plate.
import {
  finish, aFrame, noteCrop, box, cylinder, transform, bar, crop, decal, cellCrop, sticker, smallCrop, pot, bins, bench, vent, waterTank, place, cylZ, plate,
  IVORY, TEAL, NAVY, MINT, SKY, STEEL, DARK, BUTTER, ACCENT, WHITE, BLUSH, SAND, SAGE, SIGN, GLASS, BRASS, CONC, WOOD, CLAY, LEAF, LILAC, PEACH, HAZARD, TRIM,
} from './_bundle-bld019.mjs';
import { chair, bigPlant, shelfUnit, boxes } from './_bundle-bld019-open.mjs';
import { lab, desk, roofAC } from './_bundle-bld019-lab.mjs';

/** A steel-lidded waste drum standing at (x, y, z): body, a lid and a warning label facing +z. */
function drum(x, y, z, m = MINT, r = 0.26, h = 0.62) {
  cylinder(m, x, y + h / 2, z, r, h, { seg: 10, res: 10 });
  box(STEEL, x, y + h + 0.012, z, r * 1.1, 0.025, r * 1.1);
  sticker(SIGN, x, y + h * 0.5, z + r + 0.006, r * 1.1, r * 0.55, '+z', smallCrop(1));
}

export default async function make(row) {
  const S = lab(row, {
    X0: -2.82, X1: 3.18, Z0: -2.44, Z1: 2.15, H: 4.12, ZR: -0.24, slabW: 6.18, slabT: 0.15, winX: [-1.2, 0.18, 1.56], winY: 2.57,
    sign: 3, cells: ['rad', 'aquifer'], dado: LILAC, fascia: 0.5, signW: 3.6, signX: 0.4, door: { color: NAVY, canopy: ACCENT, cell: 'rad' },
    lantern: { LX: 1.35, LZ0: -2.17, LZ1: -0.51, LY1: 4.72, capW: 3.0, capD: 1.88, capT: 0.12 }, core: MINT, post: TEAL,
    gap: { z0: -0.5, z1: 0.55, y1: 2.95 },
  });
  const { top } = S;
  roofAC(2.55, top, -1.0, '+z');
  vent(-2.3, top, -1.6, 0.3);
  waterTank(-2.3, top, -0.75, 0.26, 0.24, SKY);
  box(TRIM, 3.225, 2.1, -2.2, 0.09, 4.2, 0.09);
  box(TRIM, 3.225, 2.1, 1.9, 0.09, 4.2, 0.09);

  // ---- the drum rack (the original's): teal end frames, three ivory shelves, three drums on each, out through the gap
  const RX0 = -3.22, RX1 = -0.89, RZ = 0.03, RD = 0.93;
  for (const x of [RX0, RX1]) { box(TEAL, x, 1.4, RZ, 0.11, 2.8, RD); box(DARK, x + (x < -3 ? 0.03 : 0), 0.06, RZ, 0.15, 0.12, RD + 0.06); }
  for (const y of [0.29, 1.22, 2.15]) {
    box(IVORY, (RX0 + RX1) / 2, y, RZ, RX1 - RX0, 0.11, RD);
    box(HAZARD, (RX0 + RX1) / 2, y, RZ + RD / 2 + 0.005, RX1 - RX0 - 0.12, 0.05, 0.01);
    [-2.7, -2.05, -1.4].forEach((x, i) => drum(x, y + 0.055, RZ, [MINT, MINT, SKY][(i + Math.round(y)) % 3]));
  }
  box(TEAL, (RX0 + RX1) / 2, 2.78, RZ, RX1 - RX0, 0.08, RD);
  sticker(SIGN, (RX0 + RX1) / 2 + 0.4, 2.56, RZ + RD / 2 + 0.006, 0.5, 0.25, '+z', smallCrop(0));
  // hazard stripes on the floor in front of the rack
  for (let i = 0; i < 7; i++) box(i % 2 ? DARK : HAZARD, -2.55 + i * 0.27, 0.127, 0.75, 0.27, 0.01, 0.14);

  // ---- the radiation portal at the door: two monitor posts and a head bar
  const DX = row.entrance.x;
  for (const s of [-1, 1]) { box(WHITE, DX + s * 0.62, 1.12, 1.45, 0.2, 2.0, 0.34); box(LILAC, DX + s * 0.62, 1.4, 1.45, 0.21, 0.7, 0.3); }
  box(WHITE, DX, 2.2, 1.45, 1.44, 0.16, 0.34);
  box(NAVY, DX - 0.62, 1.7, 1.625, 0.16, 0.12, 0.01);
  crop(decal(GLASS, DX, 2.2, 1.622, 0.3, 0.12, '+z'), cellCrop('rad'), 256, 256);
  box(LEAF, DX + 0.62, 2.0, 1.625, 0.06, 0.06, 0.01);

  // ---- the overhead gantry crane: rails on both side walls, a yellow bridge beam, the hoist and its hook
  const RY = 3.55, xl = S.X0 + S.t, xr = S.X1 - S.t;
  for (const x of [xl + 0.07, xr - 0.07]) { box(STEEL, x, RY, 0.95, 0.14, 0.12, 2.3); for (const z of [0.0, 1.9]) bar(STEEL, [x, RY - 0.06, z], [x > 0 ? xr : xl, RY - 0.4, z], 0.05); }
  box(HAZARD, (xl + xr) / 2, RY + 0.14, 1.2, xr - xl, 0.22, 0.2);
  box(DARK, (xl + xr) / 2, RY + 0.14, 1.31, xr - xl - 0.4, 0.04, 0.01);
  box(NAVY, 0.9, RY - 0.08, 1.2, 0.36, 0.3, 0.3);
  box(DARK, 0.9, (RY - 0.23 + 2.6) / 2, 1.2, 0.02, RY - 0.23 - 2.6, 0.02);
  box(HAZARD, 0.9, 2.55, 1.2, 0.14, 0.12, 0.1);
  box(STEEL, 0.9, 2.42, 1.2, 0.04, 0.14, 0.04);

  // ---- two concrete dry casks at the back right and a pallet of drums on the floor
  for (const x of [1.3, 2.4]) {
    box(DARK, x, 0.16, -1.45, 0.98, 0.06, 0.98);
    cylinder(SAND, x, 0.19 + 0.8, -1.45, 0.45, 1.6, { seg: 14, res: 2 });
    cylinder(STEEL, x, 1.82, -1.45, 0.42, 0.06, { seg: 14, res: 10 });
    for (const y of [0.55, 1.35]) cylinder(LILAC, x, y, -1.45, 0.465, 0.07, { seg: 12, res: 10, caps: false });
    sticker(SIGN, x, 1.0, -1.45 + 0.456, 0.4, 0.2, '+z', smallCrop(1));
  }
  box(WOOD, 1.9, 0.18, 0.95, 1.2, 0.12, 0.9);
  for (const x of [1.6, 2.2]) drum(x, 0.24, 0.95, x < 2 ? SKY : MINT);

  // ---- the right inner wall: the dose display, a notice, a fire extinguisher and two louvred vents up high
  const xw = S.X1 - S.t - 0.012;
  box(NAVY, xw - 0.03, 2.1, 0.3, 0.06, 0.5, 0.8);
  crop(decal(GLASS, xw - 0.062, 2.1, 0.3, 0.7, 0.42, '-x'), cellCrop('rad'), 256, 256);
  place([box(WOOD, 0, 0, 0.01, 0.62, 0.38, 0.02), sticker(SIGN, 0, 0, 0.022, 0.56, 0.3, '+z', noteCrop(3))], xw, 1.5, 1.35, '-x');
  cylinder(BLUSH, xw - 0.1, 0.5, 1.85, 0.08, 0.5, { seg: 8, res: 10 });
  box(DARK, xw - 0.1, 0.8, 1.85, 0.06, 0.1, 0.06);
  for (const z of [-0.65, -1.75]) { box(WHITE, xw - 0.02, 3.5, z, 0.04, 0.4, 0.6); for (let k = 0; k < 4; k++) box(STEEL, xw - 0.05, 3.36 + k * 0.09, z, 0.03, 0.03, 0.54); }

  // ---- the back room under the slab: dose desk, shelves, a plant, a notice
  desk(-0.25, -1.95, 1.4, '+z', 'rad', { mug: LILAC });
  chair(-0.2, -1.15, 185, NAVY);
  shelfUnit(-1.85, -2.05, 1.2, 1.8, '+z', { rows: 4, fill: ['binder', 'box', 'jar'] });
  bigPlant(0.75, -2.0, 0.85);

  // ---- the street front: bench, bins, plants and an A-frame
  const lift = (ps) => ps.flat(3).forEach((p) => transform(p, { move: [0, 0.12, 0] }));
  lift(bench(1.15, 1.9, '+z', 1.2));
  lift(bins(2.6, 1.95, '+z'));
  pot(-0.6, 1.95, { y: 0.12, kind: 'flower', flower: LILAC });
  pot(0.1, 2.0, { y: 0.12, kind: 'tall', r: 0.15 });
  pot(-0.75, 2.5, { kind: 'flower', flower: BUTTER, r: 0.14 });
  aFrame(0.4, 2.38, noteCrop(3), '+z');
  return finish({ wall: [246, 238, 216], wall2: [206, 196, 230], roof: [98, 146, 162], accent: [150, 130, 200], trim: [98, 136, 160], inner: [250, 248, 244], floor: [228, 218, 242] });
}
