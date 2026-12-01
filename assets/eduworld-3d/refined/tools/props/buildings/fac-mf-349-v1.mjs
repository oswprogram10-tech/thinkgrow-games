// 음향 수조 시험동 (acoustic water tank test hall): the original's open diorama: a long floor slab, back wall, two
// low full-depth side walls, a flat teal roof slab over the back strip and no front wall. Its landmarks stay in place:
// the walled acoustic water tank by the left wall with the measuring bridge across it, the tall four-post gantry on
// the right with its ivory canopy, X braces and the hanging transducer, and the sound-source machine on its teal
// plinth at the front (control column and the round speaker). Refined: sky render, the water and hydrophone, a well
// under the gantry, a lab bench and tube lights in the back room, the signboard standing on the roof slab, water tank,
// AC unit and vent on the roof, windows with shutters at the back, bench, bins and plants at the front.
import {
  P, finish, box, cylinder, cylZ, transform, place, bar, win, plate, plateCrop, smallCrop, noteCrop, sticker, crop, cellCrop, decal, signboard,
  acUnit, awning, pipe, waterTank, vent, pot, bins, bench, planter, roundedBox,
  WALL, WALL2, CONC, GLASS, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, SAND, INNER, PEACH,
} from './_bundle-bld013.mjs';
import { openShell, doorBay, innerWindow, tube, labBench, chair, boxes, bigPlant, notice, shelfUnit } from './_bundle-bld013-open.mjs';

export default async function make(row) {
  const X0 = -4.96, X1 = 5.04, Z0 = -3.02, Z1 = 1.78, H = 2.02, ZR = -0.72, t = 0.18;
  const S = openShell({ X0, X1, Z0, Z1, H, dado: MINT, rail: false });
  const RT = H + 0.16;

  // ---- the roof slab over the back strip: fascia, ceiling, tube lights
  box(ROOF, 0, H + 0.08, (Z0 + ZR) / 2, 10.26, 0.16, ZR - Z0, { res: 1.6, uv: 1.5 });
  box(TRIM, 0, H + 0.08, ZR + 0.01, 10.26, 0.17, 0.04);
  box(INNER, 0.04, H - 0.02, (Z0 + t + ZR) / 2, S.W - 2 * t, 0.03, ZR - Z0 - t);
  for (const x of [-2.2, 1.2]) tube(x, H - 0.03, -1.9, 1.1);

  // the signboard standing on the slab's front edge (two steel legs behind), roof tank, AC unit, vents
  signboard(0, -0.3, RT + 0.36, ZR - 0.12, 3.3, 0.52, '+z', NAVY);
  for (const x of [-1.6, 1.0]) { box(STEEL, x, RT + 0.3, ZR - 0.2, 0.06, 0.6, 0.06); bar(STEEL, [x, RT + 0.5, ZR - 0.2], [x, RT, ZR - 0.7], 0.05); }
  waterTank(-3.9, RT, -1.95, 0.4, 0.72, SKY);
  acUnit(-2.4, RT, -2.55, '+z', true);
  vent(-1.3, RT, -2.5, 0.32);
  vent(1.4, RT, -2.3, 0.26);
  box(IVORY, 0.4, RT + 0.04, -1.6, 0.6, 0.08, 0.6); box(STEEL, 0.4, RT + 0.12, -1.6, 0.5, 0.08, 0.5);

  // ---- the acoustic water tank by the left wall (the original's): concrete plinth, walls with an ivory coping, white
  // liner, water with ripples, a viewing port in its front wall, a ladder, and the measuring bridge across it
  const TX0 = -4.76, TX1 = -2.26, TZ0 = -1.62, TZ1 = 0.74, TX = (TX0 + TX1) / 2, TZ = (TZ0 + TZ1) / 2, TW = TX1 - TX0, TD = TZ1 - TZ0, TH = 0.86, tw = 0.14;
  box(CONC, TX, 0.17, TZ, TW + 0.1, 0.1, TD + 0.1);
  box(WALL2, TX, TH / 2 + 0.11, TZ1 - tw / 2, TW, TH - 0.22, tw, { uv: 1.5 });
  box(WALL2, TX, TH / 2 + 0.11, TZ0 + tw / 2, TW, TH - 0.22, tw, { uv: 1.5 });
  box(WALL2, TX1 - tw / 2, TH / 2 + 0.11, TZ, tw, TH - 0.22, TD - 2 * tw, { uv: 1.5 });
  box(WALL2, TX0 + tw / 2, TH / 2 + 0.11, TZ, tw, TH - 0.22, TD - 2 * tw, { uv: 1.5 });
  box(IVORY, TX, TH, TZ1 - tw / 2, TW + 0.04, 0.05, tw + 0.04); box(IVORY, TX, TH, TZ0 + tw / 2, TW + 0.04, 0.05, tw + 0.04);
  box(IVORY, TX1 - tw / 2, TH, TZ, tw + 0.04, 0.05, TD); box(IVORY, TX0 + tw / 2, TH, TZ, tw + 0.04, 0.05, TD);
  box(WHITE, TX, TH - 0.08, TZ1 - tw - 0.005, TW - 2 * tw, 0.12, 0.01); box(WHITE, TX, TH - 0.08, TZ0 + tw + 0.005, TW - 2 * tw, 0.12, 0.01);
  box(SKY, TX, TH - 0.15, TZ, TW - 2 * tw, 0.02, TD - 2 * tw);
  for (const [dx, dz, w] of [[-0.5, -0.5, 0.7], [0.3, 0.1, 0.9], [-0.2, 0.45, 0.5], [0.55, -0.6, 0.4]]) box(WHITE, TX + dx, TH - 0.138, TZ + dz, w, 0.004, 0.03);
  // the viewing port in the front wall: navy frame, water-blue glass, white streak, a little hydrophone inside
  box(NAVY, TX + 0.2, 0.52, TZ1 + 0.005, 1.2, 0.42, 0.02);
  box(SKY, TX + 0.2, 0.52, TZ1 + 0.018, 1.08, 0.3, 0.01);
  bar(WHITE, [TX - 0.25, 0.4, TZ1 + 0.025], [TX - 0.1, 0.64, TZ1 + 0.025], 0.03);
  box(BUTTER, TX + 0.45, 0.55, TZ1 + 0.024, 0.08, 0.08, 0.006);
  sticker(SIGN, TX - 0.75, 0.55, TZ1 + 0.003, 0.36, 0.18, '+z', smallCrop(0));
  // a ladder on the tank's right side
  for (const z of [TZ1 - 0.6, TZ1 - 0.2]) bar(STEEL, [TX1 + 0.3, 0.12, z], [TX1 + 0.02, TH + 0.3, z], 0.035);
  for (let k = 0; k < 3; k++) box(STEEL, TX1 + 0.26 - k * 0.08, 0.35 + k * 0.22, TZ1 - 0.4, 0.04, 0.03, 0.44);
  // the measuring bridge (the original's teal beam): two posts on the side walls, a carriage, a rod to a hydrophone
  const BZ = -0.44, BY = 0.95;
  for (const x of [TX0 + 0.08, TX1 - 0.08]) box(TEAL, x, (TH + BY) / 2, BZ, 0.1, BY - TH, 0.24);
  box(TEAL, TX, BY + 0.05, BZ, TW + 0.16, 0.12, 0.26);
  box(IVORY, TX, BY + 0.125, BZ, TW + 0.1, 0.03, 0.2);
  box(NAVY, TX + 0.2, BY + 0.24, BZ, 0.36, 0.2, 0.36); box(BUTTER, TX + 0.2, BY + 0.24, BZ + 0.185, 0.16, 0.06, 0.01);
  box(STEEL, TX + 0.2, (BY + TH - 0.3) / 2, BZ, 0.04, BY - TH + 0.3, 0.04);
  cylinder(BUTTER, TX + 0.2, TH - 0.15, BZ, 0.08, 0.1, { seg: 8, res: 10 });
  box(DARK, TX + 0.2, BY + 0.38, BZ - 0.1, 0.02, 0.1, 0.02);
  bar(DARK, [TX + 0.2, BY + 0.43, BZ - 0.1], [TX - 0.9, BY + 0.43, BZ - 0.1], 0.02);

  // ---- the gantry on the right (the original's): four teal posts, X braces, ivory canopy, hoist, transducer over a
  // small water well in the floor
  const GX0 = 2.29, GX1 = 4.62, GZ0 = -1.0, GZ1 = 0.86, GC = (GX0 + GX1) / 2, GZ = (GZ0 + GZ1) / 2, GT = 3.25;
  for (const x of [GX0, GX1]) for (const z of [GZ0, GZ1]) { box(TEAL, x, GT / 2, z, 0.14, GT, 0.14); box(STEEL, x, 0.15, z, 0.26, 0.06, 0.26); }
  for (const z of [GZ0, GZ1]) { bar(IVORY, [GX0, 0.3, z], [GX1, 3.04, z], 0.06); bar(IVORY, [GX1, 0.3, z], [GX0, 3.04, z], 0.06); box(TEAL, GC, 3.1, z, GX1 - GX0, 0.1, 0.1); }
  for (const x of [GX0, GX1]) box(TEAL, x, 3.1, GZ, 0.1, 0.1, GZ1 - GZ0);
  box(IVORY, GC, GT + 0.095, GZ, 2.56, 0.19, 2.09);
  box(TRIM, GC, GT - 0.02, GZ, 2.44, 0.04, 1.96);
  box(NAVY, GC, 2.95, GZ, 0.5, 0.26, 0.4); box(BUTTER, GC, 2.95, GZ + 0.205, 0.26, 0.06, 0.01);
  for (const s of [-1, 1]) box(STEEL, GC + s * 0.4, 2.2, GZ, 0.03, 1.34, 0.03);
  box(STEEL, GC, 2.25, GZ, 0.03, 1.4, 0.03);
  // the transducer (the original's teal block): ribbed body, a navy face with a round emitter, eye bolts
  box(TEAL, GC, 1.24, GZ, 1.39, 0.62, 0.93);
  box(IVORY, GC, 1.57, GZ, 1.43, 0.05, 0.97);
  for (const x of [-0.45, 0, 0.45]) box(MINT, GC + x, 1.24, GZ + 0.47, 0.06, 0.5, 0.02);
  box(NAVY, GC, 1.24, GZ - 0.475, 1.1, 0.46, 0.02);
  cylZ(STEEL, GC, 0.92, GZ, 0.28, 0.06, { seg: 12, res: 10 });
  box(TEAL, GC, 1.12, GZ + 0.476, 0.4, 0.14, 0.01);
  sticker(SIGN, GC - 0.25, 1.38, GZ + 0.476, 0.4, 0.2, '+z', smallCrop(1));
  // the well under it: ivory curb, water, a yellow safety edge
  box(IVORY, GC, 0.16, GZ, 1.9, 0.08, 1.55);
  box(BUTTER, GC, 0.205, GZ, 1.94, 0.01, 1.59);
  box(SKY, GC, 0.212, GZ, 1.66, 0.01, 1.3);
  box(WHITE, GC - 0.3, 0.218, GZ + 0.2, 0.6, 0.004, 0.03); box(WHITE, GC + 0.35, 0.218, GZ - 0.25, 0.45, 0.004, 0.03);

  // ---- the sound-source machine at the front (the original's): teal plinth, the control column with its screen,
  // the speaker box with the teal ring, cone and dust cap
  const MX = 0.04, MZ = 2.39;
  box(TEAL, MX, 0.29, MZ, 2.17, 0.58, 1.71, { uv: 1.5 });
  box(IVORY, MX, 0.6, MZ - 0.01, 2.21, 0.04, 1.69);
  box(BUTTER, MX, 0.08, MZ + 0.86, 2.17, 0.1, 0.01);
  for (let i = 0; i < 5; i++) box(DARK, MX - 0.85 + i * 0.42, 0.08, MZ + 0.862, 0.16, 0.1, 0.01);
  sticker(SIGN, MX + 0.55, 0.36, MZ + 0.857, 0.6, 0.3, '+z', noteCrop(1));
  roundedBox(IVORY, -0.65, 1.47, MZ, 0.47, 1.71, 1.24, 0.05, { seg: 1, res: 4 });
  box(NAVY, -0.65, 1.85, MZ + 0.625, 0.36, 0.5, 0.02);
  crop(decal(GLASS, -0.65, 1.85, MZ + 0.637, 0.3, 0.42, '+z'), cellCrop('sound'), 256, 256);
  for (const [dx, m] of [[-0.1, ACCENT], [0, BUTTER], [0.1, LEAF]]) box(m, -0.65 + dx, 1.45, MZ + 0.628, 0.06, 0.06, 0.02);
  box(TEAL, -0.65, 1.15, MZ + 0.626, 0.3, 0.3, 0.02);
  cylinder(ACCENT, -0.65, 2.37, MZ + 0.3, 0.06, 0.1, { seg: 8, res: 10 });
  box(PEACH, 0.51, 1.12, MZ, 1.09, 1.01, 1.01, { uv: 1.5 });
  box(IVORY, 0.51, 1.64, MZ, 1.13, 0.04, 1.05);
  cylZ(TEAL, 0.51, 1.24, MZ + 0.53, 0.36, 0.08, { seg: 12, res: 10 });
  cylZ(NAVY, 0.51, 1.24, MZ + 0.56, 0.29, 0.04, { seg: 12, res: 10 });
  cylZ(STEEL, 0.51, 1.24, MZ + 0.59, 0.09, 0.05, { seg: 8, res: 10 });
  for (const s of [-1, 1]) cylZ(DARK, 0.51 + s * 0.4, 0.74, MZ + 0.51, 0.04, 0.02, { seg: 6, res: 10 });
  bar(DARK, [0.0, 1.0, MZ - 0.5], [-0.42, 1.0, MZ - 0.5], 0.04);

  // ---- the door bay at the entrance (front left): plate, notice
  const DOORX = row.entrance.x;
  doorBay(S, DOORX, { w: 0.9, h: 1.6, color: ACCENT, canopy: TEAL, canopyDepth: 0.5, cell: 'lab' });
  plate(plateCrop(0), DOORX + 0.6, 1.35, Z1, 0.2, 0.1);

  // ---- the back room: bench under the windows, shelf, chair, notices, plant, boxes
  for (const [x, c] of [[-2.26, 'sound'], [0.04, 'lab'], [2.34, 'core']]) innerWindow(x, 1.41, Z0 + t + 0.012, 0.7, 0.6, '+z', c);
  labBench(-0.75, Z0 + t + 0.33, 2.1, '+z', ['monitor', 'flasks'], { door: TEAL, h: 0.82 });
  chair(-0.9, -1.95, Math.PI * 1.1, ACCENT);
  shelfUnit(1.3, Z0 + t + 0.22, 1.0, 1.7, '+z', { rows: 4, fill: ['box', 'binder', 'jar'] });
  notice(1.3, 1.3, -0.73, '+z', 0, 0.36);
  notice(X1 - t - 0.012, 1.35, -2.1, '-x', 4, 0.36);
  bigPlant(X1 - t - 0.35, 1.35, 0.95);
  boxes(1.6, 1.25, 0.4);
  pot(-1.6, 1.4, { y: 0.12, r: 0.14, kind: 'tall' });

  // ---- outside: back windows, side windows, pipes, bins, bench, plants
  for (const [x, c] of [[-2.26, 'sound'], [0.04, 'lab'], [2.34, 'core']]) win(x, 1.41, Z0, 0.7, 0.6, '-z', { cell: c, shutters: x !== 0.04 ? ACCENT : null, sill: 0.1 });
  awning(0.04, 1.41 + 0.36, Z0, 0.9, 0.19, '-z', [ACCENT, WHITE], 24);
  plate(noteCrop(0), -1.1, 1.0, Z0, 0.4, 0.2, '-z', IVORY);
  plate(plateCrop(0), 3.6, 1.5, Z0, 0.24, 0.12, '-z');
  win(X0, 1.35, -2.0, 0.6, 0.55, '-x', { cell: 'sound', shutters: ACCENT, sill: 0.1 });
  win(X1, 1.35, -2.0, 0.6, 0.55, '+x', { cell: 'lab', shutters: ACCENT, sill: 0.1 });
  pipe(X0 + 0.12, Z0, RT, '-z');
  pipe(X1 - 0.12, Z0, RT, '-z');
  bins(4.35, 2.55, '+z');
  bench(2.55, 2.6, '+z', 1.3);
  planter(-2.0, 2.35, 1.1, { flowers: [BLUSH, BUTTER] });
  pot(DOORX - 0.72, 2.05, { kind: 'flower', flower: BLUSH, r: 0.15 });
  pot(DOORX + 0.72, 2.05, { kind: 'bush', r: 0.13 });

  return { ...(await finish({ wall: [178, 222, 244], wall2: [80, 150, 180], roof: [74, 138, 156], accent: [232, 128, 104], trim: P.navy, roofKind: 'flat', inner: [250, 248, 238], floor: [206, 222, 226], conc: [214, 206, 190] })), bake: { rays: 48, far: 1.2, strength: 0.42 } };
}
