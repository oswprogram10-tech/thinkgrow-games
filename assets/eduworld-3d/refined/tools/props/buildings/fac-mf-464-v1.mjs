// 전자기 적합성 차폐시험동 (EMC shielded test hall): the original's open diorama: floor slab, back wall, two tall
// full-depth side walls, a flat roof slab over the back strip with a raised box on it, no front wall. Its landmarks stay
// in place: the big shielded drum chamber lying along z by the left wall (pushing out through the wall, teal ring at its
// front) on its plinth, the test bench with three specimens and a backboard by the right wall, the tall teal rack of
// mint absorber panels standing out in front, and the teal base at the front right with the tall instrument cabinet and
// the small test cell with its round porthole. Refined: mint render with navy trim and lilac accents, the lantern on
// the roof, the signboard on the fascia, an antenna mast on a tripod aiming at the drum, cable trays, a visitors' bench.
import {
  P, finish, box, cylinder, cylZ, transform, place, bar, crop, cellCrop, decal, sticker, smallCrop, noteCrop, plate, plateCrop,
  pot, bins, bench,
  CONC, GLASS, SIGN, WOOD, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, SAND, PEACH, LILAC, WALL, WALL2,
} from './_bundle-bld014.mjs';
import { labBench, shelfUnit, chair, boxes, bigPlant, notice } from './_bundle-bld014-open.mjs';
import { flatLab, entrance, acLow, sideWindow } from './_bundle-bld014-shell.mjs';

export default async function make(row) {
  const X0 = -3.35, X1 = 3.65, Z0 = -3.41, Z1 = 2.09, H = 3.12, ZR = -0.77;
  const { S, t } = flatLab(row, {
    X0, X1, Z0, Z1, H, ZR, signX0: -1.0, sign: 1, LZ0: -3.08, LZ1: -1.10, lanternCells: ['lab', 'wave'], core: LILAC,
    winXs: [-1.46, 0.15, 1.76], cells: ['lab', 'wave', 'lab'], shutters: ACCENT, plateI: 1, noteI: 2, dado: LILAC, rail: false, tankX: 2.0, fanX: -2.4,
  });
  acLow(2.95, H + 0.15, -1.35, '+z');

  // ---- the shielded drum chamber by the left wall (the original's): plinth, white body with steel bands, the teal
  // door ring with a porthole, hinge, handle, a warning plate and a cable into the wall
  const DX = -2.45, DY = 1.55, DR = 1.24, DZ0 = -1.39, DZ1 = 0.4, DZ = (DZ0 + DZ1) / 2;
  box(NAVY, DX, 0.2, -0.46, 2.17, 0.39, 2.01, { uv: 1.5 });
  box(IVORY, DX, 0.41, -0.46, 2.21, 0.04, 2.05);
  cylZ(WHITE, DX, DY, DZ, DR, DZ1 - DZ0, { seg: 22, res: 4 });
  for (const z of [-1.05, -0.5]) cylZ(STEEL, DX, DY, z, DR + 0.025, 0.1, { seg: 22, res: 3, caps: false });
  cylZ(TEAL, DX, DY, DZ1 + 0.07, 1.285, 0.15, { seg: 22, res: 3, caps: false });
  cylZ(LILAC, DX, DY, DZ1 + 0.03, 0.82, 0.08, { seg: 16, res: 3 });
  cylZ(NAVY, DX + 0.1, DY + 0.1, DZ1 + 0.08, 0.34, 0.04, { seg: 14, res: 3 });
  crop(decal(GLASS, DX + 0.1, DY + 0.1, DZ1 + 0.102, 0.46, 0.46, '+z'), cellCrop('lab'), 256, 256);
  box(STEEL, DX + 0.72, DY, DZ1 + 0.1, 0.06, 0.4, 0.06);
  box(STEEL, DX - 0.8, DY + 0.5, DZ1 + 0.1, 0.1, 0.18, 0.08); box(STEEL, DX - 0.8, DY - 0.5, DZ1 + 0.1, 0.1, 0.18, 0.08);
  sticker(SIGN, DX + 0.1, DY - 0.62, DZ1 + 0.075, 0.42, 0.21, '+z', noteCrop(2));
  box(BUTTER, DX, DY + DR + 0.06, -0.5, 0.3, 0.1, 0.3); cylinder(ACCENT, DX, DY + DR + 0.15, -0.5, 0.07, 0.1, { seg: 8, res: 10 });
  // the antenna mast on a tripod, aimed at the drum's porthole, its cable along the floor
  const AX = -0.6, AZ = 1.35;
  for (const a of [0, 120, 240]) bar(STEEL, [AX, 1.0, AZ], [AX + Math.sin((a * Math.PI) / 180) * 0.4, 0.12, AZ + Math.cos((a * Math.PI) / 180) * 0.4], 0.03);
  box(STEEL, AX, 1.15, AZ, 0.05, 0.4, 0.05);
  transform(box(WHITE, 0, 0, 0, 0.5, 0.06, 0.06), { rotY: -30, move: [AX - 0.05, 1.38, AZ - 0.1] });
  for (const k of [-1, 1]) transform(box(LILAC, 0, 0, 0, 0.04, 0.3, 0.18), { rotY: -30, move: [AX - 0.25 + k * 0.03, 1.38, AZ - 0.22 + k * 0.08] });
  box(DARK, (AX + DX) / 2, 0.135, AZ - 0.2, 1.4, 0.02, 0.04);

  // ---- the test bench by the right wall (the original's): teal legs, ivory top, three specimen boxes (DUTs) with
  // leads, the backboard refined as a spectrum-analyser panel with a trace screen
  const BX = 2.54, BZ = -0.03;
  for (const x of [1.61, 3.47]) { box(TEAL, x, 0.62, BZ, 0.11, 1.0, 0.84); box(NAVY, x, 0.15, BZ, 0.2, 0.06, 0.9); }
  box(IVORY, BX, 1.19, BZ, 2.32, 0.14, 1.05);
  box(TRIM, BX, 1.11, BZ + 0.5, 2.32, 0.04, 0.04);
  for (const [x, m] of [[1.84, MINT], [2.54, PEACH], [3.23, SKY]]) { box(m, x, 1.43, BZ, 0.28, 0.34, 0.27); box(NAVY, x, 1.48, BZ + 0.14, 0.18, 0.1, 0.01); box(WHITE, x, 1.62, BZ, 0.2, 0.03, 0.2); }
  box(NAVY, BX, 1.74, -0.42, 1.09, 0.93, 0.09);
  crop(decal(GLASS, BX - 0.15, 1.8, -0.372, 0.62, 0.5, '+z'), cellCrop('wave'), 256, 256);
  for (const [y, m] of [[1.95, BUTTER], [1.8, LEAF], [1.65, ACCENT]]) box(m, BX + 0.38, y, -0.37, 0.08, 0.08, 0.02);
  box(WHITE, BX, 0.55, BZ, 1.7, 0.04, 0.7);
  boxes(BX - 0.4, BZ + 0.1, 0, 0.57);

  // ---- the absorber rack in front (the original's): two tall teal sides, three ivory shelves, mint absorber panels
  // standing in rows, a cable tray on top and a label
  const RX0 = -1.07, RX1 = 1.37, RZ0 = 2.32, RZ1 = 3.25, RCX = (RX0 + RX1) / 2, RCZ = (RZ0 + RZ1) / 2;
  for (const x of [RX0 + 0.055, RX1 - 0.055]) { box(TEAL, x, 1.395, RCZ, 0.11, 2.79, 0.93); box(NAVY, x, 0.03, RCZ, 0.18, 0.06, 1.0); }
  for (const y of [0.285, 1.215, 2.145]) { box(IVORY, RCX, y, RCZ, RX1 - RX0 - 0.1, 0.11, 0.93); box(TRIM, RCX, y, RZ1 + 0.005, RX1 - RX0 - 0.1, 0.06, 0.01); }
  for (const y of [0.64, 1.57, 2.5]) for (const x of [-0.5, 0.15, 0.8]) for (const z of [2.57, 3.0]) {
    box(z > 2.8 ? MINT : SAGE, x, y, z, 0.51, 0.56, 0.05);
  }
  for (const y of [0.64, 1.57, 2.5]) for (const x of [-0.5, 0.15, 0.8]) box(TEAL, x, y + 0.2, 3.03, 0.4, 0.04, 0.012);
  box(STEEL, RCX, 2.76, RCZ, RX1 - RX0, 0.06, 0.5);
  sticker(SIGN, RCX, 0.2, RZ1 + 0.012, 0.4, 0.2, '+z', smallCrop(0));

  // ---- the front-right test cell (the original's): teal base, the tall instrument cabinet with screens and knobs,
  // the small test cell with its bolted round porthole, a status lamp
  const CBX = 2.535, CBZ = 2.785;
  box(TEAL, CBX, 0.31, CBZ, 2.17, 0.62, 1.71, { uv: 1.5 });
  box(IVORY, CBX, 0.64, CBZ, 2.21, 0.04, 1.75);
  box(BUTTER, CBX, 0.35, CBZ + 0.86, 1.9, 0.08, 0.01);
  box(IVORY, 1.84, 1.5, CBZ, 0.46, 1.71, 1.24);
  for (const [y, c] of [[1.95, 'wave'], [1.45, 'lab']]) { box(NAVY, 1.84, y, CBZ + 0.63, 0.38, 0.34, 0.02); crop(decal(GLASS, 1.84, y, CBZ + 0.642, 0.32, 0.28, '+z'), cellCrop(c), 256, 256); }
  for (const x of [1.72, 1.84, 1.96]) box([ACCENT, BUTTER, LEAF][Math.round((x - 1.72) / 0.12)], x, 1.08, CBZ + 0.63, 0.06, 0.06, 0.03);
  box(SAND, 3.0, 1.165, CBZ, 1.09, 1.01, 1.01);
  box(TRIM, 3.0, 1.68, CBZ, 1.13, 0.04, 1.05);
  cylZ(TEAL, 3.0, 1.2, CBZ + 0.53, 0.34, 0.08, { seg: 16, res: 3 });
  cylZ(NAVY, 3.0, 1.2, CBZ + 0.56, 0.24, 0.04, { seg: 14, res: 3 });
  crop(decal(GLASS, 3.0, 1.2, CBZ + 0.582, 0.32, 0.32, '+z'), cellCrop('lab'), 256, 256);
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.78; box(STEEL, 3.0 + Math.cos(a) * 0.29, 1.2 + Math.sin(a) * 0.29, CBZ + 0.58, 0.05, 0.05, 0.03); }
  cylinder(LILAC, 3.35, 1.78, CBZ, 0.07, 0.16, { seg: 8, res: 10 });
  bar(DARK, [2.1, 1.0, CBZ + 0.2], [2.45, 1.0, CBZ + 0.2], 0.04);

  // ---- the back strip: a lab bench under the windows, a binder shelf, notices; a visitors' bench and a plant inside
  labBench(0.55, Z0 + t + 0.33, 2.3, '+z', ['monitor', 'scope'], { door: LILAC });
  shelfUnit(X1 - t - 0.21, -2.35, 1.1, 1.9, '-x', { rows: 3, fill: ['binder', 'box'] });
  notice(X0 + t + 0.012, 1.6, -2.6, '+x', 2);
  notice(X1 - t - 0.012, 1.55, 1.4, '-x', 0, 0.38);
  bench(0.15, 1.75, '+z', 1.3);
  bigPlant(1.75, 1.75, 0.9);
  chair(1.3, -2.2, 200, ACCENT);

  sideWindow(S, -2.3, 1.7, { cell: 'wave', colors: [LILAC, WHITE] });

  // ---- the entrance (front left) and its street life
  entrance(S, row, { awning: [LILAC, WHITE], color: NAVY, canopy: TEAL, cell: 'lab', plateI: 1, smallI: 0 });
  pot(-3.05, 2.45, { kind: 'flower', flower: LILAC, r: 0.15 });
  pot(-1.35, 2.45, { kind: 'tall', r: 0.13 });
  bins(-1.85, 1.25, '+z');

  return { ...(await finish({ wall: [186, 224, 206], wall2: [244, 246, 236], roof: [92, 112, 150], accent: [168, 136, 210], trim: P.navy, roofKind: 'roof', conc: [222, 214, 196], inner: [250, 250, 244], floor: [214, 208, 228] })), bake: { rays: 48, far: 1.2, strength: 0.5 } };
}
