// 우주체 충격시험동 (space-body impact test hall): the original's open diorama: floor slab running out into a raised
// forecourt, back wall, two tall full-depth side walls, a flat roof slab over the back strip with a raised box on it,
// no front wall. Its landmarks stay in place: the drop tower straddling the left wall (four teal posts, ivory head,
// the teal drop carriage hanging between two guide frames), the test bench with three specimens and a backboard by the
// right wall, the control booth (teal floor, mint glass side, back panel, console desk with monitor) out on the
// forecourt. Refined: butter render with teal trim, the lantern on the roof, the signboard on the fascia, a hoist,
// cables and an impact pad with hazard stripes, satellite test models, lab bench, street life on the forecourt.
import {
  P, finish, box, cylinder, cylZ, transform, place, bar, crop, cellCrop, decal, sticker, smallCrop, noteCrop, plate, plateCrop,
  pot, bins, bench, bikeRack, acUnit,
  CONC, GLASS, SIGN, WOOD, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, SAND, PEACH, WALL, WALL2,
} from './_bundle-bld014.mjs';
import { labBench, shelfUnit, chair, boxes, bigPlant, notice, gasBottles } from './_bundle-bld014-open.mjs';
import { flatLab, entrance, sideWindow } from './_bundle-bld014-shell.mjs';

/** A small satellite test model: body, two solar wings, antenna dish, on a fixture plate. */
export function satellite(x, y, z, s = 1, body = BUTTER) {
  const p = [box(STEEL, 0, 0.02 * s, 0, 0.3 * s, 0.04 * s, 0.24 * s), box(body, 0, 0.17 * s, 0, 0.2 * s, 0.24 * s, 0.2 * s), box(NAVY, 0, 0.17 * s, 0.101 * s, 0.12 * s, 0.12 * s, 0.005)];
  for (const sx of [-1, 1]) p.push(box(STEEL, sx * 0.16 * s, 0.17 * s, 0, 0.12 * s, 0.015 * s, 0.015 * s), box(SKY, sx * 0.32 * s, 0.17 * s, 0, 0.22 * s, 0.13 * s, 0.015 * s), box(NAVY, sx * 0.32 * s, 0.17 * s, 0.009 * s, 0.2 * s, 0.01 * s, 0.006));
  p.push(cylinder(WHITE, 0, 0.32 * s, 0, 0.07 * s, 0.03 * s, { seg: 8, res: 10 }), box(STEEL, 0, 0.36 * s, 0, 0.012, 0.08 * s, 0.012));
  return place(p, x, y, z, '+z');
}

export default async function make(row) {
  const X0 = -3.35, X1 = 3.65, Z0 = -3.45, Z1 = 2.05, H = 3.12, ZR = -0.81, ZF = row.d / 2;
  const { S, t } = flatLab(row, {
    X0, X1, Z0, Z1, H, ZR, signX0: -1.12, sign: 0, LZ0: -3.12, LZ1: -1.14, lanternCells: ['sat', 'lab'], core: MINT,
    winXs: [-1.46, 0.15, 1.76], cells: ['sat', 'lab', 'wave'], shutters: ACCENT, plateI: 0, noteI: 1, dado: SKY, rail: false, tankX: 1.95, fanX: -0.9, acX: 3.0,
  });

  // ---- the forecourt: the slab carried out to the front, paving joints, a step down along its front edge
  box(CONC, 0.15, 0.06, (Z1 + ZF - 0.28) / 2, X1 - X0, 0.12, ZF - 0.28 - Z1, { uv: 1 });
  box(WALL2, 0.15, 0.03, ZF - 0.14, X1 - X0, 0.06, 0.28, { uv: 1 });

  // ---- the drop tower (the original's): four teal posts straddling the left wall, ivory head frame with a hoist,
  // two lattice guide frames, the drop carriage on cables with a test article, the impact pad with hazard stripes
  const TX0 = -3.62, TX1 = -1.3, TZ0 = -1.42, TZ1 = 0.44, TY = 3.26, TCX = (TX0 + TX1) / 2, TCZ = (TZ0 + TZ1) / 2;
  for (const x of [TX0, TX1]) for (const z of [TZ0, TZ1]) { box(TEAL, x, TY / 2, z, 0.14, TY, 0.14); box(NAVY, x, 0.06, z, 0.24, 0.12, 0.24); }
  box(IVORY, TCX + 0.04, TY + 0.09, TCZ, 2.56, 0.18, 2.09);
  box(TRIM, TCX + 0.04, TY - 0.02, TCZ, 2.5, 0.05, 2.03);
  box(ACCENT, TCX + 0.04, TY + 0.09, TZ1 + 0.11, 2.4, 0.06, 0.02);
  for (const z of [TZ0, TZ1]) {
    // guide frames between the post pairs: rails, cross braces, rungs
    for (const y of [1.9, 3.0]) box(TEAL, TCX, y, z, TX1 - TX0, 0.06, 0.06);
    bar(STEEL, [TX0 + 0.07, 1.95, z], [TX1 - 0.07, 2.95, z], 0.035);
    bar(STEEL, [TX1 - 0.07, 1.95, z], [TX0 + 0.07, 2.95, z], 0.035);
  }
  for (const x of [TCX - 0.55, TCX + 0.55]) box(STEEL, x, TY / 2, TZ0 + 0.1, 0.06, TY - 0.2, 0.06);
  // the hoist under the head, cables down to the carriage
  box(NAVY, TCX, TY - 0.2, TCZ, 0.5, 0.26, 0.4);
  cylinder(BUTTER, TCX, TY - 0.2, TCZ + 0.24, 0.12, 0.08, { axis: 'z', seg: 10, res: 10 });
  for (const dx of [-0.4, 0.4]) bar(DARK, [TCX + dx * 0.4, TY - 0.3, TCZ], [TCX + dx, 1.56, TCZ], 0.02);
  // the carriage (original's teal box with its ivory deck) and a satellite test article on it
  const CY = 1.24, CZ = -0.49;
  box(TEAL, TCX + 0.04, CY, CZ, 1.39, 0.62, 0.93);
  box(IVORY, TCX + 0.04, 1.56, CZ, 1.4, 0.04, 0.94);
  for (const s of [-1, 1]) box(STEEL, TCX + 0.04 + s * 0.72, CY, CZ, 0.06, 0.5, 0.2);
  sticker(SIGN, TCX + 0.04, CY, CZ + 0.468, 0.4, 0.2, '+z', smallCrop(1));
  satellite(TCX + 0.04, 1.58, CZ, 1.1, BUTTER);
  // impact pad on the floor below: crushable blocks, a hazard-striped curb
  box(SAND, TCX + 0.04, 0.27, CZ, 1.6, 0.3, 1.1);
  box(WHITE, TCX + 0.04, 0.44, CZ, 1.5, 0.04, 1.0);
  box(BUTTER, TCX + 0.04, 0.17, CZ + 0.56, 1.6, 0.1, 0.03);
  for (let i = 0; i < 4; i++) box(DARK, TCX - 0.56 + i * 0.4, 0.17, CZ + 0.575, 0.2, 0.1, 0.01);

  // ---- the test bench by the right wall (the original's): teal legs, ivory top, three specimen pods, backboard
  // refined as an instrument panel with a trace screen; shaker blocks under the pods
  const BX = 2.53, BZ = -0.07;
  for (const x of [1.6, 3.46]) { box(TEAL, x, 0.62, BZ, 0.11, 1.0, 0.84); box(NAVY, x, 0.15, BZ, 0.2, 0.06, 0.9); }
  box(IVORY, BX, 1.19, BZ, 2.32, 0.14, 1.05);
  box(TRIM, BX, 1.11, BZ + 0.5, 2.32, 0.04, 0.04);
  box(NAVY, BX, 0.62, BZ, 1.7, 0.5, 0.6);
  for (const x of [1.84, 2.53, 3.23]) {
    box(STEEL, x, 1.29, BZ, 0.36, 0.06, 0.36);
    cylinder(MINT, x, 1.46, BZ, 0.14, 0.3, { seg: 10, res: 10 });
    cylinder(WHITE, x, 1.62, BZ, 0.06, 0.04, { seg: 8, res: 10 });
  }
  box(TEAL, BX, 1.74, -0.46, 1.09, 0.93, 0.09);
  crop(decal(GLASS, BX - 0.15, 1.8, -0.41, 0.6, 0.5, '+z'), cellCrop('wave'), 256, 256);
  for (const [y, m] of [[1.95, BUTTER], [1.8, LEAF], [1.65, ACCENT]]) box(m, BX + 0.38, y, -0.41, 0.08, 0.08, 0.02);
  bar(DARK, [BX - 0.5, 1.3, -0.46], [BX - 0.9, 0.2, -1.2], 0.04);

  // ---- the control booth on the forecourt (the original's): teal floor, back panel with a window onto the hall, a
  // framed mint glass side, the console desk with two monitors and a keyboard, a chair, a red test lamp
  const KX0 = -1.01, KX1 = 1.31, KZ0 = 1.82, KZ1 = 3.68, KCX = (KX0 + KX1) / 2, KCZ = (KZ0 + KZ1) / 2;
  box(TEAL, KCX, 0.15, KCZ, KX1 - KX0, 0.06, KZ1 - KZ0);
  box(WALL2, KCX, 1.05, KZ0 + 0.06, KX1 - KX0, 1.86, 0.12, { uv: 1.5 });
  box(IVORY, KCX, 2.0, KZ0 + 0.06, KX1 - KX0 + 0.04, 0.05, 0.16);
  crop(decal(GLASS, KCX + 0.5, 1.5, KZ0 + 0.122, 0.8, 0.45, '+z'), cellCrop('sat'), 256, 256);
  box(WHITE, KCX + 0.5, 1.5, KZ0 + 0.125, 0.84, 0.03, 0.01);
  box(MINT, KX0 - 0.0, 1.05, KCZ, 0.08, 1.7, 1.8);
  box(TEAL, KX0, 1.95, KCZ, 0.12, 0.08, 1.86); box(TEAL, KX0, 1.05, KZ1 - 0.04, 0.12, 1.86, 0.08);
  box(WHITE, KX0 + 0.045, 1.2, KCZ, 0.01, 0.03, 1.7);
  for (const x of [-0.41, 0.7]) box(TEAL, x, 0.65, 2.75, 0.11, 1.0, 0.84);
  box(IVORY, 0.15, 1.19, 2.75, 1.39, 0.14, 1.05);
  box(NAVY, 0.15, 1.62, 2.47, 1.16, 0.7, 0.12);
  crop(decal(GLASS, 0.15, 1.62, 2.532, 1.04, 0.58, '+z'), cellCrop('wave'), 256, 256);
  box(STEEL, 0.15, 1.3, 2.47, 0.1, 0.12, 0.08);
  box(NAVY, -0.55, 1.5, 2.6, 0.4, 0.3, 0.05); crop(decal(GLASS, -0.55, 1.5, 2.626, 0.34, 0.24, '+z'), cellCrop('lab'), 256, 256);
  box(WHITE, 0.15, 1.27, 2.95, 0.6, 0.02, 0.18); box(DARK, 0.6, 1.27, 2.95, 0.08, 0.02, 0.1);
  cylinder(ACCENT, 1.05, 2.1, KZ0 + 0.12, 0.08, 0.14, { seg: 8, res: 10 }); box(DARK, 1.05, 2.02, KZ0 + 0.12, 0.14, 0.03, 0.14);
  chair(0.15, 3.35, 180, NAVY);

  // ---- the back strip: a lab bench under the windows with a monitor and a scope, a shelf of test articles, notices
  labBench(0.6, Z0 + t + 0.33, 2.3, '+z', ['monitor', 'scope'], { door: TEAL });
  shelfUnit(X1 - t - 0.21, -2.4, 1.1, 1.9, '-x', { rows: 3, fill: ['binder', 'box'] });
  box(STEEL, -0.7, 0.3, -1.4, 0.6, 0.36, 0.5);
  satellite(-0.7, 0.48, -1.4, 1.4, PEACH);
  notice(X0 + t + 0.012, 1.6, -2.6, '+x', 1);
  notice(X1 - t - 0.012, 1.55, 1.55, '-x', 0, 0.38);
  boxes(2.6, 1.55, 15);
  bigPlant(1.75, 1.7, 0.9);

  sideWindow(S, -1.35, 1.75, { cell: 'sat', colors: [ACCENT, WHITE] });

  // ---- the entrance (front left, the original's door bay) and the street life on the forecourt
  entrance(S, row, { awning: [ACCENT, WHITE], color: NAVY, canopy: TEAL, cell: 'sat', plateI: 0, smallI: 0, steps: 0 });
  box(WALL2, row.entrance.x, 0.125, Z1 + 0.35, 1.2, 0.01, 0.6);
  bikeRack(-2.86, 3.1, '+x', BLUSH);
  bins(1.95, 2.45, '+z');
  pot(-1.55, 3.3, { y: 0.12, kind: 'flower', flower: BLUSH, r: 0.15 });
  pot(2.6, 3.4, { y: 0.12, kind: 'tall', r: 0.14 });
  acUnit(3.15, 0.12, 2.95, '+z', true);

  return { ...(await finish({ wall: [246, 222, 160], wall2: [250, 240, 216], roof: [98, 162, 170], accent: [232, 120, 92], trim: [70, 128, 140], roofKind: 'roof', conc: [222, 210, 186], inner: [252, 248, 236], floor: [208, 222, 220] })), bake: { rays: 48, far: 1.2, strength: 0.5 } };
}
