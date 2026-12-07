// 빙해 선박 시험수조동 (ice-sea ship model basin): the original's long open diorama kept open: floor slab, back wall
// with three windows, two full-depth side walls, a flat roof slab over the back strip, no front wall. Its pieces stay
// in place, refined: the long test basin across the front with its rims (now with a teal coping, icy water, the four
// big ice floes and broken ice around them), and a towing carriage on rails over the basin pulling a model ship through
// the ice. Added: the signboard on the roof's fascia, a cold room's life at the back (chillers, a lab bench with the
// ice screen, a parka rack, a chest freezer, ice-chip bins), door bay with canopy, back windows with shutters, AC unit,
// pipes, bins, bench and plants.
import {
  P, finish, box, cylinder, cylZ, transform, bar, crop, cellCrop, decal, sticker, smallCrop, noteCrop,
  acUnit, pot, bins, bench,
  CONC, GLASS, SIGN, WOOD, IVORY, TEAL, NAVY, MINT, SAGE, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, SAND, HAZARD, PEACH, CLAY, LILAC, WATER,
} from './_bundle-bld017.mjs';
import { labBench, chair, boxes, bigPlant, notice } from './_bundle-bld017-open.mjs';
import { shell, wallVent, gutter } from './_bundle-bld017-lab.mjs';

export default async function make(row) {
  const { materials, textures } = await finish({ wall: [200, 194, 236], wall2: [124, 134, 190], roof: [88, 108, 158], accent: [104, 168, 222], trim: [96, 112, 170], inner: [246, 248, 252], floor: [206, 222, 236] });
  const S = shell(row, {
    X0: -5.0, X1: 5.0, Z0: -2.54, Z1: 2.26, H: 2.02, ZR: -0.24, roof: 'slab', roofTop: 2.18, sign: 1, signW: 3.4, signX: 0.4,
    winX: [-2.3, 0, 2.3], winY: 1.41, cells: ['ice', 'prop'], dado: SKY, awningAt: 1, backNote: 1, doorH: 1.6, canopyDepth: 0.48,
    door: { color: NAVY, canopy: ACCENT, cell: 'ice' }, tubes: [-3.2, -1.0, 1.4, 3.6], lights: [-1.8, 2.6],
  });
  const { X0, X1, Z0, Z1 } = S;

  // ---- the test basin (the original's): concrete base, rims with a teal coping, icy water, ice floes and broken ice
  const BZ = 1.15, BW = 5.86, BD = 2.76;
  box(CONC, 0, 0.11, BZ, BW, 0.22, BD, { uv: 1 });
  for (const s of [-1, 1]) {
    box(IVORY, s * (BW / 2 - 0.235), 0.49, BZ, 0.19, 0.54, BD - 0.28);
    box(IVORY, 0, 0.49, BZ + s * (BD / 2 - 0.235), BW - 0.28, 0.54, 0.19);
    box(TEAL, s * (BW / 2 - 0.235), 0.775, BZ, 0.27, 0.04, BD - 0.2);
    box(TEAL, 0, 0.775, BZ + s * (BD / 2 - 0.235), BW - 0.2, 0.04, 0.27);
  }
  box(WATER, 0, 0.65, BZ, BW - 0.6, 0.03, BD - 0.6);
  // the original's four big floes, and broken ice
  for (const [x, z, r] of [[-1.55, 0.69, 8], [-0.47, 1.62, -6], [0.78, 0.84, 12], [1.86, 1.62, -10]]) transform(box(WHITE, 0, 0, 0, 0.93, 0.1, 0.7), { rotY: r, move: [x, 0.69, z] });
  for (const [x, z, w, d, r] of [[-2.3, 1.5, 0.4, 0.3, 20], [-1.0, 1.95, 0.3, 0.26, -15], [0.2, 0.4, 0.36, 0.24, 30], [1.3, 1.95, 0.32, 0.3, 10], [2.4, 0.6, 0.34, 0.3, -25], [0.1, 1.2, 0.28, 0.22, 5]]) transform(box(IVORY, 0, 0, 0, w, 0.06, d), { rotY: r, move: [x, 0.675, z] });
  // a broken lane through the ice behind the model ship (open water) and the depth scale on the back rim
  box(BUTTER, -2.2, 0.79, -0.09 + 0.05, 1.2, 0.01, 0.05);
  // ---- the towing carriage on rails along the basin's long rims: wheels, two side frames, the bridge with a rail,
  // a control box, the tow post and the model ship in the ice
  for (const z of [-0.09, 2.39]) box(STEEL, 0, 0.815, z, BW - 0.3, 0.04, 0.06);
  const CX = -0.1;
  for (const z of [-0.09, 2.39]) {
    for (const dx of [-0.32, 0.32]) cylinder(DARK, CX + dx, 0.9, z, 0.07, 0.08, { axis: 'z', seg: 8, res: 10 });
    box(NAVY, CX, 1.06, z, 0.86, 0.2, 0.14);
    box(NAVY, CX, 1.34, z, 0.14, 0.4, 0.14);
  }
  box(NAVY, CX, 1.58, BZ, 0.9, 0.12, BD - 0.2);
  box(STEEL, CX, 1.64, BZ, 0.8, 0.02, BD - 0.4);
  for (const s of [-1, 1]) box(BUTTER, CX + s * 0.42, 1.86, BZ, 0.04, 0.04, BD - 0.4);
  for (const z of [0.2, 1.15, 2.1]) for (const s of [-1, 1]) box(BUTTER, CX + s * 0.42, 1.74, z, 0.04, 0.24, 0.04);
  box(WHITE, CX, 1.8, 0.4, 0.4, 0.3, 0.3);
  box(ACCENT, CX, 1.8, 0.555, 0.3, 0.16, 0.01);
  box(STEEL, CX + 0.25, 1.2, BZ, 0.05, 0.75, 0.05);
  bar(STEEL, [CX + 0.25, 0.85, BZ], [CX + 0.4, 0.78, BZ], 0.03);
  // the model ship: red hull, white deck house, a tow bar to the carriage
  box(CLAY, CX + 0.55, 0.72, BZ, 0.9, 0.12, 0.3);
  transform(box(CLAY, 0, 0, 0, 0.22, 0.12, 0.22), { rotY: 45, move: [CX + 1.0, 0.72, BZ] });
  box(WHITE, CX + 0.45, 0.82, BZ, 0.34, 0.12, 0.2);
  box(NAVY, CX + 0.4, 0.92, BZ, 0.1, 0.1, 0.1);
  box(SKY, CX - 0.15, 0.668, BZ, 0.7, 0.012, 0.36);

  // ---- the cold room at the back: chillers on the back wall, a lab bench with the ice screen and a chair, a parka
  // rack, a chest freezer, ice-chip bins, a notice
  for (const x of [-4.2, 4.15]) {
    box(WHITE, x, 0.62, Z0 + 0.5, 0.95, 1.0, 0.62);
    cylZ(STEEL, x, 0.72, Z0 + 0.815, 0.3, 0.02, { seg: 12, res: 10 });
    box(DARK, x, 0.72, Z0 + 0.812, 0.06, 0.5, 0.01);
    box(ACCENT, x, 0.2, Z0 + 0.815, 0.8, 0.12, 0.01);
    box(SKY, x + 0.3, 1.18, Z0 + 0.4, 0.1, 0.12, 0.4);
  }
  labBench(-1.4, Z0 + 0.5, 1.7, '+z', ['monitor', 'flasks'], { door: SKY });
  chair(-1.3, Z0 + 1.25, 160, NAVY);
  // parka rack: a rail on two posts, three coats
  box(STEEL, 1.4, 1.5, Z0 + 0.42, 1.0, 0.03, 0.03);
  for (const s of [-1, 1]) box(STEEL, 1.4 + s * 0.5, 0.82, Z0 + 0.42, 0.04, 1.38, 0.04);
  [[ACCENT, 1.1], [PEACH, 1.4], [BUTTER, 1.7]].forEach(([m, x]) => { box(m, x, 1.12, Z0 + 0.45, 0.26, 0.66, 0.2); box(m, x, 1.48, Z0 + 0.45, 0.16, 0.1, 0.14); });
  box(WHITE, 2.9, 0.48, Z0 + 0.55, 1.1, 0.72, 0.62);
  box(SKY, 2.9, 0.86, Z0 + 0.55, 1.14, 0.06, 0.66);
  box(STEEL, 2.9, 0.7, Z0 + 0.865, 0.3, 0.04, 0.03);
  for (const x of [3.9, 4.45]) { box(SKY, x, 0.32, 0.6, 0.44, 0.4, 0.44); box(WHITE, x, 0.53, 0.6, 0.38, 0.04, 0.38); }
  boxes(-4.25, 0.4, 20);
  bigPlant(-3.4, -0.05, 0.85);
  notice(X0 + 0.19, 1.4, -1.4, '+x', 1);
  notice(X1 - 0.19, 1.4, -1.2, '-x', 0, 0.36);

  // ---- street life: plants by the door, a bench and bins at the right, the AC unit at the back on the ground
  pot(-2.45, 2.5, { kind: 'flower', flower: BLUSH, r: 0.16 });
  pot(-4.6, 2.5, { kind: 'tall', r: 0.15 });
  bench(3.95, 2.45, '+z', 1.3);
  bins(4.2, 1.45, '+z');
  acUnit(3.3, 0, Z0, '-z');
  wallVent(X1, 1.6, -1.5, '+x');
  wallVent(X0, 1.6, -1.5, '-x');
  wallVent(-4.0, 1.75, Z0, '-z');
  gutter(0, 2.06, Z0 - 0.1, 10.1);
  return { materials, textures, bake: { far: 0.8, strength: 0.5 } };
}
