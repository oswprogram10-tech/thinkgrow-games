// 극저온 액화 연구동 (cryogenic liquefaction lab): the original's open diorama: floor slab, back wall, two low
// full-depth side walls, a shallow barrel vault (curved across x) over the back strip, no front wall. Its pieces stay
// in place: the three-shelf rack by the left wall (pushing out through the wall) with the teal post beside it, the door
// at the front left. Refined: icy sky-blue render, a blue standing-seam vault with roof lights, the signboard on the
// vault's arched front; inside the room the cryo life: dewar flasks and canisters on the rack, the liquefier cold box
// with frosted pipes under the vault, a compressor skid, a big liquid-nitrogen dewar on casters, a lab bench, gloves
// and face shield on hooks; out front a bicycle, AC unit, bins and plants.
import {
  P, finish, box, cylinder, cylZ, transform, place, bar, crop, cellCrop, decal, sticker, smallCrop, noteCrop, plate, plateCrop,
  pot, bins, bench, bikeRack,
  CONC, GLASS, SIGN, WOOD, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, SAND, PEACH, LILAC, WALL, WALL2,
} from './_bundle-bld014.mjs';
import { labBench, chair, boxes, bigPlant, notice, gasBottles } from './_bundle-bld014-open.mjs';
import { vaultLab, entrance, acLow, sideWindow } from './_bundle-bld014-shell.mjs';

/** A dewar flask: body, neck, cap (on the floor or a shelf at y). */
function dewar(x, y, z, r = 0.12, h = 0.34, m = SKY) {
  return [cylinder(m, x, y + h / 2, z, r, h, { seg: 8, res: 10 }), cylinder(STEEL, x, y + h + 0.03, z, r * 0.45, 0.06, { seg: 8, res: 10 }), box(WHITE, x, y + h + 0.075, z, r * 0.8, 0.03, r * 0.8)];
}

export default async function make(row) {
  const X0 = -3.55, X1 = 3.765, Z0 = -2.64, Z1 = 2.36, H = 2.32, ZV = -0.24;
  const { S, v, t } = vaultLab(row, {
    X0, X1, Z0, Z1, H, ZV, sign: 3, signX: 0.15, signW: 3.2, winXs: [-1.56, 0.15, 1.85], cells: ['ice', 'lab', 'ice'], shutters: NAVY,
    plateI: 3, noteI: 3, dado: SKY, skylight: WHITE,
  });

  // ---- the rack by the left wall (the original's): three ivory shelves on steel legs, the teal riser post beside
  // it, dewar flasks, canisters and sample boxes on the shelves
  const SX = -2.8, SZ = 0.24;
  for (const x of [-3.5, -1.82]) for (const z of [SZ - 0.66, SZ + 0.66]) box(STEEL, x, 0.95, z, 0.05, 1.7, 0.05);
  for (const y of [0.7, 1.16, 1.63]) box(IVORY, SX, y, SZ, 2.08, 0.1, 1.46);
  box(TEAL, -2.61, 0.93, 0.04, 0.19, 1.86, 0.19);
  box(STEEL, -2.61, 1.9, 0.04, 0.26, 0.08, 0.26);
  dewar(-2.3, 0.75, SZ + 0.3, 0.14, 0.3, SKY); dewar(-2.0, 0.75, SZ - 0.3, 0.11, 0.3, WHITE);
  dewar(-2.2, 1.21, SZ + 0.35, 0.1, 0.26, LILAC); box(SAND, -2.05, 1.32, SZ - 0.2, 0.3, 0.22, 0.3);
  dewar(-2.3, 1.68, SZ + 0.25, 0.1, 0.22, SKY); box(WHITE, -2.05, 1.76, SZ - 0.25, 0.26, 0.16, 0.26); box(SKY, -2.05, 1.85, SZ - 0.25, 0.2, 0.03, 0.2);
  sticker(SIGN, -1.8, 0.45, SZ + 0.72, 0.36, 0.18, '+z', noteCrop(3));
  // the outside end of the rack, past the wall: a steel guard
  box(STEEL, -3.83, 1.16, SZ, 0.03, 1.1, 1.46);

  // ---- the liquefier cold box under the vault (back right): tall white column, frosted bands, gauges, pipes up into
  // the vault and down to the compressor; a platform ladder
  const LX = 2.75, LZ = -1.55;
  cylinder(WHITE, LX, 1.12, LZ, 0.5, 2.0, { seg: 14, res: 0.6 });
  for (const y of [0.5, 1.2, 1.9]) cylinder(SKY, LX, y, LZ, 0.515, 0.08, { seg: 14, res: 10, caps: false });
  cylinder(NAVY, LX, 2.16, LZ, 0.3, 0.08, { seg: 10, res: 10 });
  box(NAVY, LX, 0.14, LZ, 1.1, 0.06, 1.1);
  for (const [dx, m] of [[-0.25, BUTTER], [0.1, MINT]]) { cylZ(IVORY, LX + dx, 1.35, LZ + 0.52, 0.1, 0.04, { seg: 8, res: 3 }); box(m, LX + dx, 1.37, LZ + 0.545, 0.02, 0.08, 0.01); }
  sticker(SIGN, LX, 0.85, LZ + 0.51, 0.4, 0.2, '+z', smallCrop(1));
  bar(SKY, [LX - 0.4, 1.9, LZ + 0.3], [1.2, 1.9, -0.9], 0.08);
  bar(SKY, [1.2, 1.9, -0.9], [1.2, 0.2, -0.9], 0.08);
  bar(STEEL, [LX + 0.45, 1.6, LZ], [X1 - t - 0.05, 1.6, LZ], 0.06);
  // ---- the compressor skid by the right wall: navy cabinet with louvres, a fan grille and a gauge panel
  const KX = 3.05, KZ = 0.75;
  box(NAVY, KX, 0.6, KZ, 1.1, 0.96, 1.3);
  box(IVORY, KX, 1.1, KZ, 1.14, 0.05, 1.34);
  for (let i = 0; i < 4; i++) box(STEEL, KX - 0.552, 0.4 + i * 0.12, KZ - 0.2, 0.01, 0.04, 0.7);
  cylinder(STEEL, KX, 1.16, KZ, 0.32, 0.06, { seg: 12, res: 10 }); box(DARK, KX, 1.2, KZ, 0.46, 0.02, 0.06);
  box(WHITE, KX - 0.552, 0.85, KZ + 0.4, 0.01, 0.26, 0.36);
  sticker(SIGN, KX - 0.558, 0.85, KZ + 0.4, 0.3, 0.15, '-x', smallCrop(0));
  bar(STEEL, [KX, 1.1, KZ - 0.65], [KX - 0.3, 1.5, -1.3], 0.06);
  // ---- the big LN2 dewar on casters, a hand truck, gas bottles
  const NX = 1.2, NZ = 0.85;
  cylinder(STEEL, NX, 0.82, NZ, 0.36, 1.2, { seg: 12, res: 0.6 });
  cylinder(SKY, NX, 0.82, NZ, 0.37, 0.18, { seg: 12, res: 10, caps: false });
  for (const s of [-1, 1]) box(STEEL, NX + s * 0.22, 1.5, NZ, 0.04, 0.2, 0.04);
  box(STEEL, NX, 1.6, NZ, 0.5, 0.04, 0.04);
  box(DARK, NX, 0.17, NZ, 0.76, 0.06, 0.76);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cylinder(DARK, NX + sx * 0.3, 0.17, NZ + sz * 0.3, 0.05, 0.06, { seg: 6, res: 10 });
  sticker(SIGN, NX, 0.9, NZ + 0.375, 0.4, 0.2, '+z', noteCrop(3));
  gasBottles(-0.3, Z0 + t, '+z', [SKY, WHITE, LILAC]);

  // ---- the back strip: a bench under the windows, chair, notices, gloves and face shield on hooks
  labBench(-1.6, Z0 + t + 0.33, 1.8, '+z', ['monitor', 'flasks'], { door: SKY });
  chair(-1.4, -1.55, 200, ACCENT);
  notice(X0 + t + 0.012, 1.55, -1.7, '+x', 3);
  box(STEEL, X1 - t - 0.03, 1.6, 1.6, 0.04, 0.04, 0.6);
  box(BUTTER, X1 - t - 0.06, 1.42, 1.45, 0.04, 0.3, 0.18); box(BUTTER, X1 - t - 0.06, 1.42, 1.72, 0.04, 0.3, 0.18);
  box(SKY, X1 - t - 0.06, 1.48, 2.0, 0.03, 0.3, 0.26);
  bigPlant(0.0, 1.9, 0.85);
  boxes(-0.85, 1.85, 10);

  sideWindow(S, -0.3, 1.45, { cell: 'ice', colors: [ACCENT, WHITE] });

  // ---- the entrance (front left) and the street life in front
  entrance(S, row, { h: 1.85, awning: [ACCENT, WHITE], color: NAVY, canopy: ACCENT, cell: 'ice', plateI: 3, smallI: 0 });
  pot(-3.25, 2.62, { kind: 'flower', flower: BLUSH, r: 0.14 });
  pot(-1.45, 2.62, { kind: 'tall', r: 0.13 });
  bikeRack(2.6, 2.62, '+x', ACCENT);
  acLow(0.85, 0, 2.62, '+z');
  bins(-0.75, 0.9, '+z');

  return { ...(await finish({ wall: [170, 214, 244], wall2: [246, 248, 246], roof: [92, 136, 188], accent: [238, 132, 108], trim: P.navy, roofKind: 'siding', conc: [220, 216, 204], inner: [248, 252, 252], floor: [214, 226, 232] })), bake: { rays: 48, far: 1.2, strength: 0.5 } };
}
