// 선박 캐비테이션 터널동 (ship cavitation tunnel hall): the original's open diorama kept open: floor slab, back wall
// with three windows, two full-depth side walls, a barrel-vault roof over the back strip, no front wall. Its pieces stay
// in place, refined: the big round tunnel section on its plinth at the right with the teal flange ring facing the
// street (now with a porthole showing a propeller and bubbles, bolts, a return pipe and pump behind); the small model
// basin at the left with its teal towing rail (now with water, a carriage and a model hull); the tall display counter
// in front with three sample cylinders and its screen. Added: the signboard on the vault's front beam, lab bench and
// shelves inside, door bay with canopy, back windows with shutters, AC unit, pipes, bins, bench and plants.
import {
  P, finish, box, cylinder, cylZ, transform, bar, crop, cellCrop, decal, sticker, smallCrop, noteCrop, plate, plateCrop,
  acUnit, pot, bins, bench, 
  CONC, GLASS, SIGN, WOOD, IVORY, TEAL, NAVY, MINT, SAGE, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, SAND, HAZARD, BRASS, WATER,
} from './_bundle-bld017.mjs';
import { labBench, chair, boxes, bigPlant, notice, gasBottles } from './_bundle-bld017-open.mjs';
import { shell, hazardBand, ring, wallVent, gutter } from './_bundle-bld017-lab.mjs';

export default async function make(row) {
  const { materials, textures } = await finish({ wall: [166, 208, 232], wall2: [108, 150, 182], roof: [96, 150, 170], accent: [236, 150, 120], trim: [84, 130, 156], inner: [248, 246, 238], floor: [200, 222, 226] });
  const S = shell(row, {
    X0: -3.68, X1: 4.0, Z0: -2.97, Z1: 2.03, H: 2.32, ZR: -0.57, roof: 'vault', roofTop: 2.95, sign: 0, signW: 3.0, signX: -1.05, signY: 2.12,
    winX: [-1.5, 0.2, 1.9], winY: 1.57, cells: ['prop', 'ice'], dado: SKY, awningAt: 1, backNote: 0, doorH: 1.85, canopyDepth: 0.5,
    door: { color: TEAL, canopy: ACCENT, cell: 'prop' }, tubes: [-1.8, 0.2], lights: [-1.2, 1.6],
  });
  const { X0, X1, Z0, Z1 } = S;

  // ---- the cavitation tunnel section at the right (the original's): plinth, round body along z, flange ring at the
  // front with a porthole (propeller and bubbles), bolts, a saddle, a gauge; behind it the return pipe and the pump
  const TX = 2.55, TY = 1.55, R = 1.17, TZ0 = -0.42, TZ1 = 1.0;
  box(CONC, TX, 0.2, 0.11, 2.17, 0.4, 2.01, { uv: 1 });
  hazardBand(TX, 0.32, 1.12, 2.17, 0.1, 4);
  for (const z of [-0.1, 0.75]) box(TEAL, TX, 0.5, z, 1.6, 0.22, 0.24);
  cylZ(IVORY, TX, TY, (TZ0 + TZ1) / 2, R, TZ1 - TZ0, { seg: 20, res: 10 });
  for (const z of [TZ0 + 0.1, (TZ0 + TZ1) / 2]) cylZ(TEAL, TX, TY, z, R + 0.03, 0.08, { seg: 20, res: 10, caps: false });
  ring(TEAL, TX, TY, TZ1 + 0.05, R + 0.02, 0.14, { n: 14 });
  cylZ(NAVY, TX, TY, TZ1 + 0.02, 0.78, 0.06, { seg: 14, res: 10 });
  cylZ(WATER, TX, TY, TZ1 + 0.05, 0.68, 0.02, { seg: 14, res: 10 });
  for (let k = 0; k < 3; k++) transform(box(BUTTER, 0, 0.24, 0, 0.17, 0.46, 0.02), { rotZ: k * 120 + 15, move: [TX, TY, TZ1 + 0.075] });
  cylZ(NAVY, TX, TY, TZ1 + 0.08, 0.07, 0.05, { seg: 8, res: 10 });
  for (const [dx, dy, s] of [[0.32, 0.18, 0.05], [0.44, -0.08, 0.04], [0.5, 0.3, 0.03]]) box(WHITE, TX + dx, TY + dy, TZ1 + 0.07, s, s, 0.02);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * Math.PI + 0.39; box(STEEL, TX + Math.cos(a) * 0.86, TY + Math.sin(a) * 0.86, TZ1 + 0.04, 0.06, 0.06, 0.06); }
  // gauge and a little control box on the tunnel's left side
  cylinder(WHITE, TX - R - 0.02, TY + 0.25, 0.5, 0.11, 0.04, { axis: 'x', seg: 10, res: 10 });
  box(NAVY, TX - R + 0.02, TY - 0.35, 0.3, 0.12, 0.3, 0.26);
  box(BUTTER, TX - R - 0.045, TY - 0.3, 0.3, 0.01, 0.05, 0.08);
  // return pipe from the tunnel's back up and down to the pump by the back wall
  cylZ(TEAL, TX, TY, (TZ0 - 1.75) / 2 + 0.0, 0.26, -1.75 - TZ0 + 0.04, { seg: 12, res: 10, caps: false });
  cylZ(TEAL, TX, TY, -1.78, 0.32, 0.08, { seg: 12, res: 10 });
  cylinder(TEAL, TX, 0.82, -2.0, 0.28, 1.36, { seg: 12, res: 10 });
  cylinder(TEAL, TX, TY, -2.0, 0.3, 0.6, { seg: 12, res: 10 });
  box(NAVY, TX + 0.62, 0.42, -2.08, 0.6, 0.5, 0.54);
  cylinder(SKY, TX + 0.62, 0.42, -2.08, 0.2, 0.62, { axis: 'x', seg: 10, res: 10 });
  box(DARK, TX + 0.3, 0.06, -2.05, 1.5, 0.12, 0.8);

  // ---- the model basin at the left (the original's): rims, water, the teal towing rail on two posts, a carriage
  // with a model hull in the water
  const BX = -2.35, BZ = -0.28, BW = 2.2, BD = 1.9;
  box(CONC, BX, 0.11, BZ, BW + 0.24, 0.22, BD + 0.24);
  for (const s of [-1, 1]) { box(IVORY, BX + s * (BW / 2 - 0.08), 0.49, BZ, 0.17, 0.54, BD); box(IVORY, BX, 0.49, BZ + s * (BD / 2 - 0.08), BW, 0.54, 0.17); }
  for (const s of [-1, 1]) { box(TEAL, BX + s * (BW / 2 - 0.08), 0.77, BZ, 0.2, 0.03, BD + 0.02); box(TEAL, BX, 0.77, BZ + s * (BD / 2 - 0.08), BW + 0.02, 0.03, 0.2); }
  box(WATER, BX, 0.66, BZ, BW - 0.3, 0.02, BD - 0.3);
  for (const [dx, dz] of [[-0.5, 0.4], [0.3, -0.5], [0.7, 0.3]]) box(WHITE, BX + dx, 0.672, BZ + dz, 0.22, 0.01, 0.03);
  for (const x of [BX - BW / 2 + 0.08, BX + BW / 2 - 0.08]) box(TEAL, x, 0.86, BZ, 0.12, 0.2, 0.2);
  box(TEAL, BX, 0.97, BZ, BW + 0.12, 0.12, 0.24);
  box(BUTTER, BX + 0.25, 0.94, BZ, 0.36, 0.2, 0.4);
  box(STEEL, BX + 0.25, 0.82, BZ, 0.04, 0.16, 0.04);
  box(ACCENT, BX + 0.25, 0.7, BZ, 0.62, 0.08, 0.16);
  box(WHITE, BX + 0.25, 0.755, BZ, 0.5, 0.03, 0.12);
  // a ruler on the basin rim
  box(BUTTER, BX, 0.79, BZ + BD / 2 - 0.08, 1.4, 0.01, 0.05);

  // ---- inside life: a lab bench on the back wall between basin and tunnel, a chair, shelves at the back left,
  // gas bottles, boxes, a plant, notices
  labBench(0.1, Z0 + 0.5, 1.7, '+z', ['monitor', 'flasks'], { door: SKY });
  chair(0.2, Z0 + 1.25, 180, NAVY);
  boxes(-2.9, Z0 + 0.5, -10);
  gasBottles(-1.15, Z0 + 0.4, '+z', [SKY, BUTTER]);
  boxes(1.3, -1.2, 15);
  bigPlant(-3.25, 1.4, 0.9);
  notice(X0 + 0.19, 1.45, -1.9, '+x', 1);
  notice(X1 - 0.19, 1.45, -2.35, '-x', 0, 0.36);

  // ---- the display counter in front (the original's): ivory top on teal legs, the screen panel at its back, three
  // sample cylinders of water with ivory caps; drawers and a visitor note
  const DZ = 2.67;
  box(IVORY, 0.2, 1.19, DZ, 2.32, 0.12, 1.05);
  for (const x of [-0.73, 1.13]) box(TEAL, x, 0.565, DZ, 0.11, 1.13, 0.84);
  box(TEAL, 0.2, 0.3, DZ, 1.8, 0.05, 0.7);
  box(SKY, 0.2, 0.92, DZ - 0.1, 1.75, 0.42, 0.6);
  for (const x of [-0.25, 0.65]) box(WHITE, x, 0.92, DZ + 0.205, 0.8, 0.34, 0.01);
  box(TEAL, 0.2, 1.74, 2.28, 1.09, 0.93, 0.09);
  crop(decal(GLASS, 0.2, 1.78, 2.327, 0.92, 0.7, '+z'), cellCrop('prop'), 256, 256);
  box(STEEL, 0.2, 1.31, 2.28, 0.3, 0.12, 0.08);
  for (const x of [-0.5, 0.2, 0.9]) {
    cylinder(MINT, x, 1.43, DZ + 0.05, 0.13, 0.36, { seg: 10, res: 10 });
    cylinder(WATER, x, 1.36, DZ + 0.05, 0.135, 0.2, { seg: 10, res: 10, caps: false });
    cylinder(IVORY, x, 1.63, DZ + 0.05, 0.14, 0.05, { seg: 10, res: 10 });
    box(WHITE, x, 1.41, DZ + 0.185, 0.1, 0.06, 0.01);
  }
  sticker(SIGN, -0.45, 1.06, DZ + 0.53, 0.42, 0.21, '+z', noteCrop(0));
  sticker(SIGN, 0.85, 1.06, DZ + 0.53, 0.42, 0.21, '+z', smallCrop(0));

  // ---- street life: plants by the door, AC unit on the left wall, bins and a bench at the right, a planter
  pot(-1.5, 2.35, { kind: 'flower', flower: BLUSH });
  pot(-3.15, 2.3, { kind: 'tall', r: 0.16 });
  acUnit(X0, 1.05, 0.55, '-x');
  wallVent(3.3, 1.75, Z0, '-z');
  wallVent(X0, 1.9, -2.2, '-x');
  gutter(0.16, 2.2, Z0 - 0.1, 7.7);
  bins(3.35, 2.6);
  bench(2.05, 2.75, '+z', 1.15);
  return { materials, textures, bake: { far: 0.8, strength: 0.5 } };
}
