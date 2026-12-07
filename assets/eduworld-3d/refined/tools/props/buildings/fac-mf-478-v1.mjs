// 심부 지하수 관측정 (deep groundwater observation well): the original's small open diorama kept open: floor slab,
// back wall with three windows, two full-depth side walls, a flat roof slab over the back strip, no front wall. Its
// pieces stay in place, refined: the teal well casing with its broad ivory wellhead cap (now with flange bands, bolts,
// a cable reel and a level logger on top, a depth plate), the teal discharge pipe running to the right (now with a
// valve wheel, a flow meter and an elbow down to a drain), the tall data desk with its screen outside the right wall.
// Added: the signboard on the roof's fascia, a sampling bench with bottles, a pump, a hose reel, door bay with
// canopy, back windows with shutters, AC unit, pipes, bins, plants.
import {
  P, finish, box, cylinder, cylZ, transform, bar, crop, cellCrop, decal, sticker, smallCrop, noteCrop,
  acUnit, pot, bins,
  CONC, GLASS, SIGN, WOOD, IVORY, TEAL, NAVY, MINT, SAGE, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, SAND, HAZARD, PEACH, CLAY, BRASS, WATER,
} from './_bundle-bld017.mjs';
import { chair, boxes, notice, shelfUnit } from './_bundle-bld017-open.mjs';
import { shell, ring, wallVent, gutter } from './_bundle-bld017-lab.mjs';

export default async function make(row) {
  const { materials, textures } = await finish({ wall: [170, 222, 198], wall2: [96, 158, 140], roof: [80, 146, 150], accent: [238, 150, 116], trim: [78, 136, 136], inner: [250, 248, 238], floor: [214, 226, 214] });
  const S = shell(row, {
    X0: -2.27, X1: 1.53, Z0: -1.74, Z1: 1.46, H: 1.82, ZR: -0.21, roof: 'slab', roofTop: 1.98, sign: 3, signW: 2.5, signX: -0.37, signY: 1.79,
    winX: [-1.25, -0.37, 0.5], winY: 1.22, cells: ['water', 'rock'], dado: MINT, awningAt: null, backNote: null, doorH: 1.45, canopyDepth: 0.43,
    door: { color: TEAL, canopy: ACCENT, cell: 'water', stepDepth: 0.3 }, tubes: [-1.3, 0.6],
  });
  const { X0, X1, Z0, Z1, H } = S;

  // ---- the well (the original's): concrete pad, teal casing with flange bands, the wide ivory cap with bolts, the
  // cable reel and level logger on top, a depth plate and a gauge
  const WX = -0.37, WZ = 0.72;
  cylinder(SAND, WX, 0.2, WZ, 0.72, 0.16, { seg: 16, res: 10 });
  cylinder(TEAL, WX, 0.85, WZ, 0.54, 1.39, { seg: 16, res: 10 });
  for (const y of [0.4, 1.0]) cylinder(NAVY, WX, y, WZ, 0.56, 0.06, { seg: 16, res: 10, caps: false });
  cylinder(IVORY, WX, 1.67, WZ, 0.775, 0.2, { seg: 18, res: 10, bevel: 0.04 });
  for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * Math.PI; box(STEEL, WX + Math.cos(a) * 0.66, 1.78, WZ + Math.sin(a) * 0.66, 0.05, 0.03, 0.05); }
  for (const s of [-1, 1]) box(STEEL, WX + s * 0.2, 1.82, WZ, 0.04, 0.12, 0.3);
  cylinder(ACCENT, WX, 1.86, WZ, 0.09, 0.32, { axis: 'x', seg: 10, res: 10 });
  box(NAVY, WX + 0.42, 1.84, WZ + 0.1, 0.18, 0.12, 0.14);
  box(BUTTER, WX + 0.42, 1.86, WZ + 0.172, 0.06, 0.03, 0.01);
  box(WHITE, WX, 1.24, WZ + 0.545, 0.4, 0.2, 0.02);
  crop(decal(GLASS, WX, 1.24, WZ + 0.556, 0.36, 0.18, '+z'), [128 + 54, 128 + 86, 54, 28], 256, 256);
  cylinder(WHITE, WX - 0.4, 0.7, WZ + 0.4, 0.08, 0.04, { axis: 'z', seg: 10, res: 10 });
  // ---- the discharge pipe to the right (the original's): along x at 1.1 m, a valve wheel, a flow meter, the elbow
  // down to a floor drain
  const PY = 1.1, PZ = WZ;
  cylinder(TEAL, 0.62, PY, PZ, 0.13, 1.0, { axis: 'x', seg: 10, res: 10, caps: false });
  cylinder(TEAL, 1.18, (PY + 0.2) / 2, PZ, 0.13, PY - 0.2 + 0.13, { seg: 10, res: 10 });
  cylinder(NAVY, 0.3, PY, PZ, 0.16, 0.06, { axis: 'x', seg: 10, res: 10 });
  ring(ACCENT, 0.3, PY + 0.32, PZ, 0.14, 0.03, { n: 8, axis: 'y' });
  box(STEEL, 0.3, PY + 0.22, PZ, 0.03, 0.2, 0.03);
  box(WHITE, 0.75, PY, PZ, 0.24, 0.32, 0.32);
  box(NAVY, 0.75, PY + 0.04, PZ + 0.165, 0.16, 0.14, 0.01);
  box(DARK, 1.18, 0.135, PZ, 0.4, 0.03, 0.4);
  // ---- the sampling corner: a low bench with bottles at the back right, a pump and a hose reel at the left, boxes
  box(WHITE, 0.45, 0.72, -1.3, 1.4, 0.05, 0.5);
  for (const x of [-0.2, 1.1]) box(STEEL, x, 0.42, -1.3, 0.05, 0.6, 0.45);
  for (let k = 0; k < 5; k++) { cylinder([WATER, SKY, WATER, MINT, WATER][k], 0.0 + k * 0.2, 0.86, -1.32, 0.05, 0.22, { seg: 6, res: 10 }); box(NAVY, k * 0.2, 0.99, -1.32, 0.05, 0.04, 0.05); }
  box(ACCENT, 0.95, 0.83, -1.25, 0.24, 0.16, 0.2);
  box(NAVY, -1.6, 0.35, -1.1, 0.5, 0.42, 0.36);
  cylinder(SKY, -1.6, 0.38, -0.85, 0.12, 0.2, { axis: 'z', seg: 8, res: 10 });
  cylinder(TEAL, -1.75, 0.9, -1.5, 0.28, 0.12, { axis: 'z', seg: 12, res: 10 });
  cylinder(DARK, -1.75, 0.9, -1.43, 0.12, 0.04, { axis: 'z', seg: 8, res: 10 });
  notice(X0 + 0.19, 1.15, -0.5, '+x', 3, 0.36);
  shelfUnit(X1 - 0.4, -0.5, 0.9, 1.25, '-x', { rows: 3, d: 0.32, fill: ['jar', 'binder'] });
  boxes(-1.5, 0.15, 10);

  // ---- the data desk outside the right wall (the original's): teal legs, ivory top, the screen panel, a stool
  box(IVORY, 2.0, 1.19, -0.06, 0.84, 0.12, 1.05);
  for (const x of [1.66, 2.33]) box(TEAL, x, 0.565, -0.06, 0.1, 1.13, 0.84);
  box(TEAL, 2.0, 0.4, -0.06, 0.6, 0.04, 0.7);
  box(TEAL, 1.92, 1.6, -0.36, 0.76, 0.6, 0.08);
  crop(decal(GLASS, 1.92, 1.62, -0.317, 0.66, 0.46, '+z'), cellCrop('water'), 256, 256);
  box(WHITE, 1.95, 1.265, 0.15, 0.4, 0.03, 0.14);
  box(BUTTER, 2.2, 1.28, 0.2, 0.14, 0.04, 0.1);
  cylinder(NAVY, 2.0, 0.62, 0.62, 0.17, 0.06, { seg: 10, res: 10 });
  cylinder(STEEL, 2.0, 0.3, 0.62, 0.03, 0.6, { seg: 6, res: 10 });
  cylinder(DARK, 2.0, 0.02, 0.62, 0.16, 0.04, { seg: 8, res: 10 });

  // ---- street life: plants by the door, bins beside the desk, the AC unit on the back wall
  pot(-1.0, 1.75, { kind: 'flower', flower: BLUSH, r: 0.14 });
  pot(0.6, 1.7, { kind: 'bush', r: 0.16 });
  bins(2.05, 1.27, '+x');
  acUnit(1.0, 0, Z0, '-z');
  wallVent(X0, 1.45, -1.0, '-x', 0.34, 0.26);
  gutter(-0.37, 1.86, Z0 - 0.1, 3.9);
  return { materials, textures, bake: { far: 0.8, strength: 0.5 } };
}
