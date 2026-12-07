// 변압기 성능시험동 (transformer performance test hall): the original's open diorama kept open, with its own pieces in
// place, refined: the big teal transformer with three bushings and its louvred front standing out before the open
// face; the sample rack with mint panels by the left wall (through it, as the original); the raised test bed on teal
// feet at the right under two busbars that run out through the right wall; the leaning teal piece by the transformer
// is a step ladder. Added: radiator fins and a conservator on the transformer, insulator posts carrying the busbars,
// a small transformer under test on the bed, the control desk in the back room, the signboard, street life.
import {
  P, finish, box, cylinder, cylZ, bar, crop, cellCrop, decal, sticker, smallCrop, pot, bench, bins,
  IVORY, TEAL, NAVY, MINT, SKY, STEEL, DARK, BUTTER, ACCENT, WHITE, BLUSH, SAND, SAGE, SIGN, GLASS, BRASS, HAZARD, CONC,
} from './_bundle-bld015.mjs';
import { chair, bigPlant, notice } from './_bundle-bld015-open.mjs';
import { hall, bushing, panelRack, controlDesk, transformer, stepLadder } from './_bundle-bld015-hv.mjs';

export default async function make(row) {
  const S = hall(row, { ox: -0.14, oz: -0.66, sign: 3, dado: SKY, core: MINT, cells: ['lab', 'coil'], right: [], left: [-2.4],
    door: { color: TEAL, canopy: ACCENT, canopyDepth: 0.48, cell: 'lab' }, tank: SKY });
  const { X0, X1, Z0, Z1, t } = S;

  // ---- the sample rack by the left wall (the original's)
  panelRack(-3.90, -1.58, -0.45, { panels: [MINT, SKY, MINT] });

  // ---- the raised test bed at the right: teal feet, a deck with a safety edge, the busbars on insulator posts
  for (const x of [0.86, 3.65]) box(TEAL, x, 0.235, -0.02, 0.23, 0.47, 1.40);
  box(IVORY, 2.25, 0.64, -0.02, 3.41, 0.34, 1.86);
  box(STEEL, 2.08, 0.815, -0.02, 2.4, 0.01, 1.6);
  box(HAZARD, 2.08, 0.66, 0.915, 2.4, 0.08, 0.01);
  for (const z of [-0.88, 0.83]) {
    cylinder(TEAL, 2.25, 1.71, z, 0.055, 2.79, { axis: 'x', seg: 8, res: 10 });
    bushing(1.05, 0.81, z, 0.8, 0.06, { sheds: 3 });
    box(IVORY, X1 + 0.02, 1.71, z, 0.24, 0.22, 0.22);
  }
  // the transformer under test on the bed, wired to the busbars, and a meter cart
  box(SAGE, 2.05, 1.12, -0.05, 0.9, 0.6, 0.7);
  box(DARK, 2.05, 1.43, -0.05, 0.94, 0.04, 0.74);
  for (const k of [-1, 0, 1]) { box(IVORY, 2.05 + k * 0.28, 1.56, -0.05, 0.08, 0.22, 0.08); box(BRASS, 2.05 + k * 0.28, 1.69, -0.05, 0.1, 0.05, 0.1); }
  bar(BRASS, [1.77, 1.72, -0.05], [1.9, 1.71, -0.85], 0.02);
  bar(BRASS, [2.33, 1.72, -0.05], [2.4, 1.71, 0.8], 0.02);
  sticker(SIGN, 2.05, 1.12, 0.302, 0.3, 0.15, '+z', smallCrop(0));
  box(NAVY, 3.0, 1.05, 0.35, 0.5, 0.45, 0.4);
  crop(decal(GLASS, 3.0, 1.1, 0.552, 0.4, 0.3, '+z'), cellCrop('scope'), 256, 256);

  // ---- the big transformer before the open face (the original's), and the step ladder beside it
  transformer(-0.14, 2.79, 1.86, 1.86, 1.24, { fins: [-1, 1], body: TEAL });
  stepLadder(1.0, 3.16, 1.15, { rotY: 0, mat: TEAL });

  // ---- the back room: control desk, chair, notices, a plant, a meter shelf
  controlDesk(-0.3, Z0 + t + 0.4, 1.6, '+z', 'coil');
  chair(-0.3, Z0 + t + 1.15, Math.PI, NAVY);
  notice(-1.9, 1.75, Z0 + t + 0.012, '+z', 0);
  notice(1.3, 1.75, Z0 + t + 0.012, '+z', 5, 0.36);
  bigPlant(X0 + t + 0.4, Z0 + t + 0.45, 0.9);
  box(IVORY, 2.3, 0.6, Z0 + t + 0.3, 1.4, 0.96, 0.55);
  box(WHITE, 2.3, 1.1, Z0 + t + 0.3, 1.44, 0.04, 0.6);
  for (const x of [1.85, 2.3, 2.75]) { box(NAVY, x, 1.28, Z0 + t + 0.25, 0.34, 0.32, 0.3); box(MINT, x, 1.3, Z0 + t + 0.405, 0.24, 0.14, 0.01); }

  // ---- outside: bench, bins, bike rack, pots
  bench(2.0, 2.65, '+z', 1.1);
  bins(3.2, 2.75, '+z');
  pot(-3.3, 2.4, { kind: 'flower', flower: BUTTER, r: 0.15 });
  pot(row.entrance.x + 0.8, 2.4, { kind: 'flower', flower: BLUSH, r: 0.14 });
  pot(1.6, 3.3, { kind: 'tall', r: 0.13 });

  return { ...(await finish({ wall: [214, 138, 110], wall2: [92, 112, 140], roof: [126, 140, 168], accent: [96, 170, 166], trim: P.navy, roofKind: 'brick', wallKind: 'brick', inner: [252, 244, 234], floor: [214, 222, 228] })), bake: { rays: 48, far: 1.2, strength: 0.5 } };
}
