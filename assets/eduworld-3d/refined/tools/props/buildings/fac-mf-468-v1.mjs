// 낙뢰 재현 시험동 (lightning reproduction hall): the original's open diorama kept open, with its own pieces in place,
// refined: at the left the tall four-post gantry over the left wall with its flat canopy, the two insulating screens
// and the teal electrode head hung between them; at the right the test table on its teal legs with the back screen and
// three insulator samples; in front of the open face the sample rack with its mint test panels, three deep. Added:
// a lightning bolt from the electrode to the rod of a model house on a ground plate, the control desk in the back
// room, the signboard on the fascia, street life at the front.
import {
  P, finish, box, cylinder, cylZ, bar, crop, cellCrop, decal, sticker, smallCrop, pot, bench, bins,
  IVORY, TEAL, NAVY, MINT, SKY, STEEL, DARK, BUTTER, ACCENT, WHITE, BLUSH, SAND, CLAY, LILAC, LEAF, SIGN, GLASS, BRASS, HAZARD, CONC,
} from './_bundle-bld015.mjs';
import { prism } from '../../kit.mjs';
import { chair, bigPlant, notice, labBench } from './_bundle-bld015-open.mjs';
import { hall, bushing, panelRack, controlDesk } from './_bundle-bld015-hv.mjs';

export default async function make(row) {
  const S = hall(row, { ox: 0.15, oz: -0.47, sign: 1, dado: LILAC, core: SKY, cells: ['bolt', 'lab'], right: [-1.9, 1.6], left: [],
    door: { color: TEAL, canopy: ACCENT, canopyDepth: 0.48, cell: 'bolt' }, tank: MINT });
  const { X0, X1, Z0, Z1, t } = S;

  // ---- the gantry at the left: four posts, the flat canopy over the wall top, two insulating screens
  const GX = [-3.62, -1.30], GZ = [-1.19, 0.67];
  for (const x of GX) for (const z of GZ) { box(TEAL, x, 1.63, z, 0.14, 3.26, 0.14); box(DARK, x, 0.04, z, 0.24, 0.08, 0.24); }
  box(IVORY, -2.46, 3.35, -0.26, 2.56, 0.19, 2.09);
  box(TEAL, -2.46, 3.235, -0.26, 2.5, 0.05, 2.03);
  for (const z of GZ) {
    box(TEAL, -2.46, 3.05, z, 2.3, 0.08, 0.1); box(TEAL, -2.46, 0.32, z, 2.3, 0.08, 0.1);
    for (let i = 0; i < 5; i++) box(IVORY, -3.3 + i * 0.42, 1.68, z, 0.2, 2.66, 0.05);
  }
  // the electrode head hung from the canopy on two insulator strings, a rod and a sphere tip
  for (const s of [-1, 1]) { bushing(-2.46 + s * 0.45, 1.55, -0.26, 1.62, 0.05, { sheds: 5, cap: STEEL }); }
  box(TEAL, -2.46, 1.24, -0.26, 1.39, 0.62, 0.93);
  box(NAVY, -2.46, 1.24, 0.215, 1.2, 0.44, 0.02);
  crop(decal(GLASS, -2.46, 1.24, 0.228, 1.1, 0.36, '+z'), cellCrop('bolt'), 256, 256);
  cylinder(STEEL, -2.46, 0.82, -0.26, 0.04, 0.22, { seg: 6, res: 10 });
  cylinder(BRASS, -2.46, 0.69, -0.26, 0.09, 0.1, { seg: 8, res: 10, bevel: 0.04 });
  // the bolt down to a model house with a lightning rod on a ground plate
  const bolt = [[-2.46, 0.66, -0.26], [-2.3, 0.56, -0.2], [-2.52, 0.48, -0.22], [-2.38, 0.4, -0.24]];
  for (let i = 0; i < bolt.length - 1; i++) bar(HAZARD, bolt[i], bolt[i + 1], 0.04);
  box(STEEL, -2.46, 0.13, -0.26, 1.0, 0.03, 0.8);
  box(SAND, -2.42, 0.22, -0.26, 0.36, 0.16, 0.3);
  prism(CLAY, SAND, -2.42, 0.3, -0.26, 0.42, 0.34, 0.08, { ridge: 'x', slab: 0.03 });
  bar(STEEL, [-2.38, 0.36, -0.26], [-2.38, 0.42, -0.24], 0.015);
  sticker(SIGN, -2.46, 0.52, 0.69, 0.4, 0.2, '+z', smallCrop(1));

  // ---- the test table at the right (the original's): teal legs, back screen, three insulator samples
  box(IVORY, 2.53, 1.19, 0.16, 2.32, 0.14, 1.05);
  box(HAZARD, 2.53, 1.19, 0.69, 2.32, 0.05, 0.01);
  for (const x of [1.60, 3.40]) box(TEAL, x, 0.56, 0.16, 0.11, 1.12, 0.84);
  box(DARK, 2.53, 0.3, 0.16, 1.7, 0.04, 0.7);
  box(TEAL, 2.53, 1.74, -0.22, 1.09, 0.93, 0.09);
  crop(decal(GLASS, 2.53, 1.76, -0.17, 0.95, 0.75, '+z'), cellCrop('scope'), 256, 256);
  for (const x of [1.84, 2.53, 3.18]) { bushing(x, 1.26, 0.2, 0.32, 0.1, { sheds: 3, mat: MINT, shed: WHITE }); }
  for (const x of [1.84, 3.18]) sticker(SIGN, x, 0.95, 0.587, 0.22, 0.11, '+z', smallCrop(0));

  // ---- the sample rack in front of the open face (the original's), three panels deep
  panelRack(-1.02, 1.31, 2.98, { panels: [MINT, SKY, MINT] });

  // ---- the back room: control desk, chair, notices, a plant
  controlDesk(-0.1, Z0 + t + 0.4, 1.6, '+z', 'bolt');
  chair(-0.1, Z0 + t + 1.15, Math.PI, NAVY);
  labBench(1.8, Z0 + t + 0.33, 1.4, '+z', ['flasks'], { door: ACCENT });
  notice(-1.5, 1.75, Z0 + t + 0.012, '+z', 2);
  notice(X1 - t - 0.012, 1.7, -2.1, '-x', 3, 0.4);
  bigPlant(-0.95, Z0 + t + 0.45, 0.9);

  // ---- outside: bench, bins, pots
  bench(1.95, 2.88, '+z', 1.0);
  bins(3.05, 2.86, '+z');
  pot(row.entrance.x + 0.8, 2.6, { kind: 'flower', flower: BLUSH, r: 0.14 });
  pot(X0 + 0.25, 2.6, { kind: 'tall', r: 0.13 });

  return { ...(await finish({ wall: [204, 188, 236], wall2: [96, 100, 156], roof: [118, 112, 170], accent: [236, 150, 120], trim: P.navy, roofKind: 'roof', inner: [250, 246, 252], floor: [214, 218, 232] })), bake: { rays: 48, far: 1.2, strength: 0.5 } };
}
