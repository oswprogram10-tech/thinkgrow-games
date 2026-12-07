// 전력 케이블 내전압 시험동 (power cable withstand-voltage hall): the original's open diorama kept open, with its own
// pieces in place, refined: the two tall insulator columns with their teal corona domes left and right, the brass
// conductor between them, and the teal cable drum on its low concrete pad at the open front. Added: the drum's flanges,
// windings and stand, the cable led up to a termination on the left column, a chained test area with the floor
// border, the control desk and a cable sample shelf in the back room, the signboard on the fascia, street life.
import {
  P, finish, box, cylinder, cylZ, bar, crop, cellCrop, decal, sticker, smallCrop, pot, bench, bikeRack,
  IVORY, TEAL, NAVY, MINT, SKY, STEEL, DARK, BUTTER, ACCENT, WHITE, BLUSH, SAND, WOOD, SIGN, GLASS, BRASS, HAZARD, CONC, PEACH,
} from './_bundle-bld015.mjs';
import { chair, bigPlant, notice, labBench } from './_bundle-bld015-open.mjs';
import { hall, bushing, chainFence, controlDesk, ring } from './_bundle-bld015-hv.mjs';

export default async function make(row) {
  const S = hall(row, { ox: 0, oz: -0.14, sign: 2, dado: MINT, core: PEACH, cells: ['coil', 'scope'], right: [-1.55], left: [-1.55],
    door: { color: NAVY, canopy: ACCENT, canopyDepth: 0.48, cell: 'coil' }, tank: SKY });
  const { X0, X1, Z0, Z1, t } = S;

  // ---- the chained test area and the two insulator columns with their corona domes, the conductor between
  chainFence(-2.75, 2.75, 0.75, 1.95, { open: 2 });
  for (const s of [-1, 1]) {
    const x = s * 2.17, z = 1.34;
    box(CONC, x, 0.2, z, 0.7, 0.16, 0.7);
    bushing(x, 0.28, z, 2.0, 0.17, { sheds: 6, mat: WHITE });
    cylinder(TEAL, x, 2.44, z, 0.465, 0.23, { seg: 12, res: 10, bevel: 0.09 });
    ring(BRASS, x, 2.44, z, 0.47, 0.05, { n: 8, axis: 'y' });
  }
  cylinder(BRASS, 0, 2.63, 1.34, 0.06, 4.34, { axis: 'x', seg: 8, res: 10 });
  for (const s of [-1, 1]) box(STEEL, s * 2.17, 2.6, 1.34, 0.12, 0.1, 0.12);

  // ---- the cable drum at the open front on its pad (the original's): flanges, windings, a stand
  box(CONC, 0, 0.25, 2.58, 1.55, 0.19, 0.93);
  box(HAZARD, 0, 0.345, 2.58 + 0.47, 1.55, 0.01, 0.06);
  for (const s of [-1, 1]) {
    cylZ(TEAL, 0, 0.77, 2.58 + s * 0.17, 0.62, 0.05, { seg: 14, res: 3 });
    bar(STEEL, [s * 0.55, 0.36, 2.58 + s * 0.27], [0, 0.77, 2.58 + s * 0.24], 0.06);
    bar(STEEL, [-s * 0.55, 0.36, 2.58 + s * 0.27], [0, 0.77, 2.58 + s * 0.24], 0.06);
  }
  cylZ(DARK, 0, 0.77, 2.58, 0.5, 0.3, { seg: 14, res: 3 });
  cylZ(STEEL, 0, 0.77, 2.58, 0.08, 0.62, { seg: 8, res: 3 });
  for (const s of [-1, 1]) cylZ(BUTTER, 0, 0.77, 2.58 + s * 0.2, 0.2, 0.012, { seg: 8, res: 3 });
  sticker(SIGN, 0.3, 0.33, 3.047, 0.3, 0.1, '+z', smallCrop(1));
  // the cable off the drum's top, along the floor and up to a termination on the left column
  bar(DARK, [0, 1.27, 2.45], [-0.6, 0.16, 1.85], 0.07);
  bar(DARK, [-0.6, 0.16, 1.85], [-1.85, 0.16, 1.5], 0.07);
  bar(DARK, [-1.85, 0.16, 1.5], [-1.98, 0.9, 1.4], 0.07);
  box(PEACH, -1.98, 1.0, 1.4, 0.14, 0.22, 0.14);

  // ---- the back room: control desk, chair, cable sample bench, notices, a plant
  controlDesk(-1.2, Z0 + t + 0.4, 1.6, '+z', 'coil');
  chair(-1.2, Z0 + t + 1.15, Math.PI, NAVY);
  labBench(1.4, Z0 + t + 0.33, 1.8, '+z', ['monitor', 'jars'], { door: ACCENT });
  notice(-2.75, 1.75, Z0 + t + 0.012, '+z', 3);
  notice(X1 - t - 0.012, 1.7, -0.6, '-x', 4, 0.4);
  bigPlant(X0 + t + 0.4, -0.35, 0.9);
  // a cable sample rack by the right wall: cut cable ends on a stand
  box(IVORY, X1 - t - 0.25, 0.5, -0.5, 0.4, 0.76, 1.1);
  for (let i = 0; i < 4; i++) { cylZ(i % 2 ? DARK : NAVY, X1 - t - 0.25, 0.96, -0.85 + i * 0.23, 0.08, 0.2, { seg: 8, res: 3 }); }

  // ---- outside: bench, bins, pots
  bench(-1.3, 2.88, '+z', 0.8);
  bikeRack(2.55, 2.88, '+x', BLUSH);
  pot(row.entrance.x + 0.8, 2.85, { kind: 'flower', flower: BLUSH, r: 0.14 });
  pot(X0 + 0.25, 2.85, { kind: 'tall', r: 0.13 });

  return { ...(await finish({ wall: [164, 214, 192], wall2: [64, 120, 116], roof: [78, 138, 128], accent: [232, 150, 96], trim: [58, 104, 112], roofKind: 'roof', inner: [244, 252, 246], floor: [222, 220, 206] })), bake: { rays: 48, far: 1.2, strength: 0.5 } };
}
