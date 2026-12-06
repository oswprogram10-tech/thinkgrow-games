// 얼음 코어 보존 연구동 (ice-core storage lab): the original's open diorama: floor slab, back wall, two full-depth side
// walls, a flat roof slab over the back strip with the raised clerestory lantern, no front wall. Its pieces stay in
// place: the long bench by the left wall (its top pushing out through the wall) with the teal display board and the
// three standing core canisters. Refined: icy sky-blue render with a navy base, the walk-in freezer with its frosted
// door in the back room, chest freezers by the right wall, a core-processing table with a long ice core, a nitrogen
// dewar, a parka on a hook, the signboard on the fascia, the condensing unit outside the left wall.
import {
  P, finish, box, cylinder, cylZ, transform, place, bar, win, plate, plateCrop, smallCrop, noteCrop, sticker, crop, cellCrop, decal, signboard,
  acUnit, pipe, waterTank, vent, pot, bench, bikeRack,
  WALL, WALL2, CONC, GLASS, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, SAND, PEACH, INNER,
} from './_bundle-bld007.mjs';
import { openShell, doorBay, innerWindow, tube, labBench, chair, boxes, bigPlant, notice, lantern } from './_bundle-bld007-open.mjs';

export default async function make(row) {
  const X0 = -2.85, X1 = 3.15, Z0 = -2.44, Z1 = 2.16, H = 3.02, ZR = -0.24, t = 0.18, cx = 0.15;
  const S = openShell({ X0, X1, Z0, Z1, H, dado: SKY });
  const W = S.W;

  // ---- the roof slab over the back strip, ceiling, fascia with the signboard, tube lights
  box(ROOF, cx, H + 0.075, (Z0 + ZR) / 2, 6.18, 0.15, ZR - Z0 + 0.02, { res: 1.2 });
  box(TRIM, cx, H + 0.075, ZR + 0.01, 6.2, 0.15, 0.04);
  box(INNER, cx, H - 0.03, (Z0 + t + ZR) / 2, W - 2 * t, 0.04, ZR - Z0 - t);
  box(WALL, cx, 2.77, ZR - 0.07, W - 2 * t, 0.46, 0.14, { uv: 1.5 });
  box(IVORY, cx, 2.52, ZR - 0.07, W - 2 * t, 0.04, 0.18);
  signboard(3, 0.15, 2.77, ZR, 3.1, 0.38, '+z', NAVY);
  for (const x of [-2.15, 0.0, 2.2]) box(BUTTER, x, 2.485, ZR - 0.07, 0.5, 0.03, 0.06);
  for (const x of [-1.6, 0.4]) tube(x, H - 0.05, -1.4, 1.0);

  // the clerestory lantern, water tank and vents on the slab
  lantern({ cx, LX: 1.35, LZ0: -2.17, LZ1: -0.51, LY0: H + 0.155, LY1: 3.62, capW: 3.0, capD: 1.88, capZ: -1.34, capT: 0.12, cells: ['ice', 'lab'], core: SKY });
  waterTank(2.45, H + 0.15, -1.35, 0.32, 0.2, WHITE);
  vent(-2.1, H + 0.15, -1.9, 0.24);
  vent(-2.1, H + 0.15, -0.8, 0.18);

  // ---- the long bench by the left wall (the original's): its top runs out through the wall onto an outside ledge,
  // teal legs, the display board with a chart, three standing core canisters with lids and frost bands
  box(WHITE, -2.08, 1.19, 0.03, 2.44, 0.08, 1.05);
  box(TRIM, -2.08, 1.135, 0.03, 2.4, 0.04, 1.0);
  for (const x of [-2.6, -1.15]) box(TEAL, x, 0.62, 0.03, 0.1, 1.0, 0.84);
  box(STEEL, -1.88, 0.35, 0.03, 1.4, 0.04, 0.06);
  box(TEAL, -2.08, 1.74, -0.36, 1.09, 0.93, 0.08);
  crop(decal(GLASS, -2.08, 1.76, -0.318, 0.95, 0.78, '+z'), cellCrop('ice'), 256, 256);
  for (const x of [-2.6, -2.08, -1.4]) {
    cylinder(WHITE, x, 1.42, 0.12, 0.13, 0.36, { seg: 10, res: 1 });
    cylinder(SKY, x, 1.36, 0.12, 0.135, 0.06, { seg: 10, res: 1, caps: false });
    cylinder(NAVY, x, 1.62, 0.12, 0.1, 0.05, { seg: 10, res: 1 });
  }
  box(WHITE, -3.12, 1.19, 0.03, 0.36, 0.08, 1.05);
  for (const z of [-0.35, 0.4]) bar(STEEL, [-2.88, 0.75, z], [-3.24, 1.15, z], 0.04);

  // ---- the walk-in freezer in the back right: insulated panels, the frosted door with its handle and strip curtain
  // glimpse, a display, the cooling unit on top
  const FX = -1.85, FZ = -1.6, FW = 1.6, FD = 1.28, FH = 2.35;
  box(WHITE, FX, 0.12 + FH / 2, FZ, FW, FH, FD);
  for (let i = 1; i < 3; i++) box(SKY, FX - FW / 2 + (FW * i) / 3, 0.12 + FH / 2, FZ + FD / 2 + 0.005, 0.03, FH - 0.06, 0.01);
  box(SKY, FX - 0.25, 1.15, FZ + FD / 2 + 0.03, 0.85, 1.9, 0.06);
  crop(decal(GLASS, FX - 0.25, 1.55, FZ + FD / 2 + 0.062, 0.36, 0.42, '+z'), cellCrop('ice'), 256, 256);
  box(STEEL, FX + 0.08, 1.1, FZ + FD / 2 + 0.09, 0.05, 0.5, 0.05);
  box(NAVY, FX + 0.5, 1.9, FZ + FD / 2 + 0.02, 0.32, 0.18, 0.03); box(BUTTER, FX + 0.5, 1.9, FZ + FD / 2 + 0.036, 0.24, 0.1, 0.01);
  sticker(SIGN, FX + 0.5, 1.45, FZ + FD / 2 + 0.006, 0.4, 0.2, '+z', noteCrop(3));
  box(STEEL, FX, 0.12 + FH + 0.17, FZ, 1.0, 0.34, 0.7); box(DARK, FX, 0.12 + FH + 0.17, FZ + 0.352, 0.7, 0.2, 0.01);

  // chest freezers by the right wall, sky lids, a frost-blue mat in front
  for (const z of [-0.05, 0.95]) {
    box(WHITE, 2.62, 0.55, z, 0.7, 0.86, 0.9);
    box(SKY, 2.62, 1.0, z, 0.74, 0.06, 0.94);
    box(STEEL, 2.25, 0.88, z, 0.03, 0.05, 0.4);
    box(BUTTER, 2.265, 0.65, z + 0.3, 0.01, 0.06, 0.1);
  }
  box(SKY, 1.95, 0.128, 0.45, 0.5, 0.01, 1.6);

  // ---- the core-processing table in the open half: a long ice core on a cradle, a core saw, a lamp arm, sample bags
  const TX = 0.35, TZ = 0.75;
  box(STEEL, TX, 0.9, TZ, 1.9, 0.05, 0.7);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(STEEL, TX + sx * 0.88, 0.5, TZ + sz * 0.3, 0.05, 0.76, 0.05);
  box(STEEL, TX, 0.3, TZ, 1.8, 0.03, 0.62);
  for (const x of [-0.5, 0.2]) box(NAVY, TX + x, 0.97, TZ, 0.06, 0.1, 0.24);
  cylinder(WHITE, TX - 0.15, 1.06, TZ, 0.07, 1.3, { axis: 'x', seg: 10, res: 1 });
  cylinder(SKY, TX - 0.55, 1.06, TZ, 0.073, 0.05, { axis: 'x', seg: 10, res: 1, caps: false });
  box(ACCENT, TX + 0.7, 1.05, TZ, 0.3, 0.2, 0.36); cylinder(STEEL, TX + 0.7, 1.2, TZ, 0.12, 0.02, { axis: 'z', seg: 10, res: 1 });
  bar(DARK, [TX - 0.8, 0.93, TZ - 0.3], [TX - 0.8, 1.5, TZ - 0.3], 0.03); bar(DARK, [TX - 0.8, 1.5, TZ - 0.3], [TX - 0.3, 1.6, TZ - 0.1], 0.03);
  box(BUTTER, TX - 0.3, 1.56, TZ - 0.1, 0.18, 0.06, 0.12);
  for (const x of [0.25, 0.42]) box(WHITE, TX + x, 0.96, TZ + 0.24, 0.12, 0.08, 0.14);
  chair(TX - 0.2, TZ + 0.65, Math.PI, ACCENT);
  // a nitrogen dewar on a dolly, the parka on its hook by the door, boxes
  cylinder(STEEL, 1.15, 0.52, -0.45, 0.22, 0.8, { seg: 10, res: 1, bevel: 0.05 });
  cylinder(NAVY, 1.15, 0.97, -0.45, 0.07, 0.12, { seg: 8, res: 1 });
  box(DARK, 1.15, 0.15, -0.45, 0.5, 0.05, 0.5);
  box(STEEL, -1.25, 1.9, Z1 - t - 0.03, 0.04, 0.04, 0.06);
  box(ACCENT, -1.25, 1.45, Z1 - t - 0.1, 0.42, 0.75, 0.12); box(ACCENT, -1.25, 1.84, Z1 - t - 0.1, 0.2, 0.12, 0.12);
  boxes(-0.55, -0.6, 0.3);

  // ---- the door bay at the entrance (front left), plate
  const DOORX = row.entrance.x;
  doorBay(S, DOORX, { w: 0.9, h: 2.0, color: NAVY, canopy: ACCENT, canopyDepth: 0.48, cell: 'ice' });
  plate(plateCrop(3), DOORX + 0.64, 1.7, Z1, 0.24, 0.12);

  // ---- the back room: a bench under the windows with a monitor and a microscope, a chair, notices
  for (const x of [0.15, 1.53]) innerWindow(x, 1.96, Z0 + t + 0.012, 0.7, 0.6, '+z', x > 0 ? 'ice' : 'lab');
  labBench(1.25, Z0 + t + 0.33, 2.6, '+z', ['monitor', 'scope', 'flasks'], { door: SKY });
  chair(0.9, -1.55, Math.PI * 1.1, NAVY);
  notice(2.6, 1.95, Z0 + t + 0.012, '+z', 3);
  notice(X1 - t - 0.012, 1.8, -1.4, '-x', 0);
  bigPlant(X1 - t - 0.3, 1.85, 0.9);

  // ---- outside: windows, pipes, the condensing unit by the left wall, bike rack and plants at the front
  for (const x of [-1.23, 0.15, 1.53]) win(x, 1.96, Z0, 0.7, 0.6, '-z', { cell: x === 0.15 ? 'ice' : 'lab', flowers: x === 0.15, shutters: x !== 0.15 ? ACCENT : null, sill: 0.1 });
  plate(noteCrop(3), 2.55, 1.3, Z0, 0.44, 0.22, '-z', IVORY);
  win(X1, 1.95, 1.75, 0.8, 0.7, '+x', { cell: 'ice', shutters: ACCENT, sill: 0.08 });
  win(X0, 2.0, -1.4, 0.8, 0.6, '-x', { cell: 'lab', sill: 0.08 });
  win(X0, 2.0, 1.45, 0.7, 0.6, '-x', { cell: 'ice', shutters: ACCENT, sill: 0.08 });
  pipe(X0 + 0.1, Z0, H + 0.1, '-z');
  pipe(X1 - 0.1, Z0, H + 0.1, '-z');
  acUnit(X0, 0, -1.5, '-x', true);
  bench(1.0, 2.4, '+z', 1.2);
  pot(DOORX + 0.78, 2.4, { kind: 'flower', flower: BLUSH, r: 0.15 });
  pot(2.6, 2.4, { kind: 'tall', r: 0.14 });

  return { ...(await finish({ wall: [170, 210, 238], wall2: [84, 112, 158], roof: [86, 124, 176], accent: [238, 140, 112], trim: P.navy, roofKind: 'roof', inner: [244, 250, 252], floor: [226, 236, 246] })), bake: { rays: 48, far: 1.2, strength: 0.5 } };
}
