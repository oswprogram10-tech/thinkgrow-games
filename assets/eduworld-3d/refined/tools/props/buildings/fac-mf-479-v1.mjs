// 자기 청정 관측실 (magnetically clean observation room): the original's open diorama kept open, refined: the shell
// with the teal roof slab over the back strip, the three instrument shelters on the slab (louvred white boxes), the
// tall teal sensor mast standing in the open room with its crossarm and two guy wires, the door frame at the front
// left. Inside: a stone magnetometer pier with a fluxgate sensor, a pair of Helmholtz calibration rings, a wooden
// data desk with the X/Y/Z traces, a shelf of non-magnetic tools, a plant. Outside: the bicycle parked out by the
// left wall (no iron inside), an AC unit, bins, potted plants, plates and pipes.
import {
  finish, box, cylinder, bar, crop, decal, cellCrop, sticker, smallCrop, pot, bins, acUnit, pipe, vent, place,
  IVORY, TEAL, NAVY, MINT, SKY, STEEL, DARK, BUTTER, ACCENT, WHITE, BLUSH, SAND, SAGE, SIGN, GLASS, BRASS, CONC, WOOD, CLAY, LEAF, LILAC, PEACH, HAZARD,
} from './_bundle-bld018.mjs';
import { chair, bigPlant, shelfUnit, boxes } from './_bundle-bld018-open.mjs';
import { lab, desk, ring, roofAC } from './_bundle-bld018-lab.mjs';

export default async function make(row) {
  const S = lab(row, {
    X0: -3.39, X1: 3.81, Z0: -2.64, Z1: 2.36, H: 2.42, ZR: -0.24, slabW: 7.38, slabT: 0.16, winX: [-1.45, 0.21, 1.87], winY: 1.64,
    sign: 0, cells: ['mag', 'micro'], dado: SKY, fascia: 0.42, signW: 2.8, signX: 0.6, door: { color: TEAL, canopy: ACCENT, cell: 'mag' },
  });
  const { top } = S;

  // ---- the three instrument shelters on the slab (the original's three boxes): louvred white boxes, little roofs
  for (const x of [-1.37, 0.21, 1.79]) {
    box(DARK, x, top + 0.03, -0.74, 0.8, 0.06, 0.74);
    box(WHITE, x, top + 0.25, -0.74, 0.86, 0.38, 0.8);
    for (const y of [0.14, 0.24, 0.34]) box(IVORY, x, top + y, -0.33, 0.8, 0.035, 0.04);
    box(TEAL, x, top + 0.47, -0.74, 0.96, 0.06, 0.9);
    box(STEEL, x + 0.3, top + 0.54, -0.74, 0.04, 0.08, 0.04);
  }
  roofAC(2.95, top, -1.6, '-z');
  vent(-2.7, top, -1.9, 0.35);
  vent(-2.3, top, -1.9, 0.25);

  // ---- the sensor mast (the original's teal pole at x -2.47) with its crossarm, sensors and guy wires
  const MX = -2.47, MZ = 0.04;
  box(CONC, MX, 0.17, MZ, 0.42, 0.1, 0.42);
  cylinder(TEAL, MX, 2.2, MZ, 0.085, 4.0, { seg: 8, res: 10 });
  for (const y of [1.2, 2.4, 3.6]) cylinder(IVORY, MX, y, MZ, 0.1, 0.06, { seg: 8, res: 10 });
  box(IVORY, MX, 3.31, MZ, 1.09, 0.08, 0.08);
  for (const s of [-1, 1]) {
    cylinder(WHITE, MX + s * 0.5, 3.43, MZ, 0.07, 0.18, { seg: 8, res: 10 });
    cylinder(ACCENT, MX + s * 0.5, 3.54, MZ, 0.08, 0.04, { seg: 8, res: 10 });
  }
  cylinder(WHITE, MX, 4.24, MZ, 0.1, 0.22, { seg: 8, res: 10 });
  cylinder(SKY, MX, 4.33, MZ, 0.12, 0.04, { seg: 8, res: 10 });
  box(BUTTER, MX, 3.95, MZ + 0.09, 0.05, 0.05, 0.04);
  // guy wires: one to a ground anchor in the room, one to an eye on the left wall top
  bar(STEEL, [MX + 0.06, 3.9, MZ], [-1.04, 0.17, MZ], 0.02);
  box(DARK, -1.04, 0.15, MZ, 0.16, 0.06, 0.16);
  box(STEEL, -1.12, 0.32, MZ, 0.05, 0.16, 0.05);
  bar(STEEL, [MX - 0.06, 3.9, MZ], [-3.3, 2.46, MZ], 0.02);
  box(STEEL, -3.3, 2.47, MZ, 0.14, 0.05, 0.14);
  sticker(SIGN, MX, 1.6, MZ + 0.087, 0.3, 0.15, '+z', smallCrop(1));

  // ---- the magnetometer pier (stone) with a fluxgate sensor under a dome, a mat around it
  const PX = 1.0, PZ = 0.55;
  box(SAND, PX, 0.128, PZ, 1.5, 0.012, 1.2);
  box(CONC, PX, 0.55, PZ, 0.55, 0.85, 0.55, { uv: 0.6 });
  box(IVORY, PX, 0.99, PZ, 0.65, 0.05, 0.65);
  cylinder(BRASS, PX, 1.1, PZ, 0.12, 0.16, { seg: 10, res: 10 });
  cylinder(WHITE, PX, 1.24, PZ, 0.16, 0.12, { seg: 10, res: 10, bevel: 0.05 });
  bar(NAVY, [PX - 0.1, 1.04, PZ + 0.25], [PX - 0.6, 0.13, PZ + 0.5], 0.025);
  sticker(SIGN, PX, 0.7, PZ + 0.278, 0.4, 0.2, '+z', smallCrop(0));
  // the Helmholtz calibration rings beside it on a wooden frame
  const RX = 2.75, RZ = 0.9;
  for (const dz of [-0.22, 0.22]) ring(ACCENT, RX, 1.1, RZ + dz, 0.55, 0.07, { n: 12, axis: 'z' });
  for (const dz of [-0.22, 0.22]) box(WOOD, RX, 0.38, RZ + dz, 0.12, 0.5, 0.12);
  box(WOOD, RX, 0.17, RZ, 0.9, 0.08, 0.7);
  cylinder(WHITE, RX, 1.1, RZ, 0.08, 0.16, { axis: 'z', seg: 8, res: 10 });
  bar(WOOD, [RX, 0.6, RZ], [RX, 1.02, RZ], 0.04);

  // ---- the back room under the slab: the data desk, a shelf, chair, boxes and a plant
  desk(-0.3, -2.05, 1.5, '+z', 'mag');
  chair(-0.25, -1.2, 180, NAVY);
  shelfUnit(2.0, -2.22, 1.2, 1.7, '+z', { fill: ['binder', 'box', 'jar'] });
  boxes(3.25, -1.9, 15);
  bigPlant(-2.9, -2.05, 1.1);
  box(LILAC, -1.4, 0.55, -2.2, 0.6, 0.86, 0.45);
  for (const y of [0.35, 0.62, 0.89]) box(IVORY, -1.4, y, -1.97, 0.5, 0.2, 0.02);
  // a rug, a step stool by the mast
  box(PEACH, -0.2, 0.13, 1.3, 1.2, 0.01, 0.8);
  box(WOOD, -1.7, 0.3, 0.9, 0.4, 0.3, 0.3);

  // ---- outside the left wall: the bicycle parked away from the instruments, a wall rack, the AC unit
  const BX = -3.64;
  box(STEEL, -3.43, 0.7, 1.3, 0.06, 0.06, 1.0);
  for (const dz of [-0.45, 0.45]) {
    cylinder(DARK, BX, 0.32, 1.3 + dz, 0.31, 0.04, { axis: 'x', seg: 12, res: 10 });
    cylinder(STEEL, BX, 0.32, 1.3 + dz, 0.06, 0.06, { axis: 'x', seg: 6, res: 10 });
  }
  bar(BLUSH, [BX, 0.32, 0.85], [BX, 0.62, 1.25], 0.05); bar(BLUSH, [BX, 0.62, 1.25], [BX, 0.32, 1.75], 0.05);
  bar(BLUSH, [BX, 0.32, 0.85], [BX, 0.66, 1.65], 0.045);
  box(DARK, BX, 0.72, 1.0, 0.1, 0.05, 0.22); box(DARK, BX, 0.88, 1.7, 0.52, 0.035, 0.035); box(WOOD, BX, 0.62, 1.88, 0.2, 0.16, 0.2);
  acUnit(-3.39, 0, -1.4, '-x', true);
  pipe(-3.39, 2.1, 2.58, '-x');

  // ---- the street front: bins beside the door bay, plants by the open face, a bench inside the front
  bins(-0.7, 2.55, '+z');
  pot(0.35, 2.15, { y: 0.12, kind: 'flower', flower: BLUSH });
  pot(3.45, 2.1, { y: 0.12, kind: 'tall', r: 0.2 });
  pot(-3.6, -0.3, { kind: 'flower', flower: BUTTER, r: 0.16 });
  return finish({ wall: [238, 230, 208], wall2: [196, 214, 224], roof: [108, 166, 172], accent: P_ACCENT, trim: [96, 150, 160], inner: [250, 248, 240], floor: [214, 226, 228] });
}
const P_ACCENT = [236, 150, 128];
