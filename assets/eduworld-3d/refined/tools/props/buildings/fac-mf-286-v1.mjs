// 농업 토양시험소: the original's open diorama: floor slab, back wall, two full-depth side walls, a flat roof slab over
// the back strip with the raised clerestory lantern (glass band under an ivory cap), no front wall and no roof over the
// front. Its long table stays in place with the pin board and the three clay sample drums on it, and the three sieve
// trays in front now sit on a sample reception counter at the opening. Refined as a warm brick soil lab with a cream
// inside: jar shelves, a bench with a monitor and a sieve shaker, the butter signboard on the roof edge, drums and
// sacks outside.
import {
  P, finish, box, cylinder, transform, place, bar, win, plate, plateCrop, smallCrop, noteCrop, sticker, crop, cellCrop, decal, signboard,
  acUnit, pipe, waterTank, vent, pot, bench, awning,
  WALL, WALL2, CONC, GLASS, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, PEACH, SAND, INNER,
} from './_bundle-bld004.mjs';
import { openShell, doorBay, innerWindow, tube, labBench, shelfUnit, chair, boxes, bigPlant, notice, sill } from './_bundle-bld004-open.mjs';

export default async function make(row) {
  const X0 = -3.5, X1 = 3.5, Z0 = -2.89, Z1 = 2.61, H = 3.12, ZR = -0.25, t = 0.18, cx = 0;
  const S = openShell({ X0, X1, Z0, Z1, H, coping: IVORY, dado: BUTTER });

  // ---- the roof slab over the back strip (overhanging, as the original), a ceiling and tube lights under it
  box(TEAL, cx, H + 0.075, (Z0 + ZR) / 2, 7.18, 0.15, ZR - Z0 + 0.0, { res: 1.2 });
  box(TRIM, cx, H + 0.01, (Z0 + ZR) / 2, 7.18, 0.04, ZR - Z0 + 0.02);
  box(TRIM, cx, H + 0.075, ZR, 7.18, 0.15, 0.04);
  box(INNER, cx, H - 0.03, (Z0 + t + ZR) / 2, 7 - 2 * t, 0.04, ZR - Z0 - t);
  box(IVORY, cx, 2.92, ZR - 0.07, 7 - 2 * t, 0.36, 0.14);
  box(WALL2, cx, 2.73, ZR - 0.07, 7 - 2 * t, 0.04, 0.18);
  for (const x of [-2.2, -0.75, 0.75, 2.2]) tube(x, H - 0.05, -1.5, 1.0);
  for (const x of [-2.0, -0.6, 0.8, 2.2]) box(BUTTER, x, 2.77, ZR - 0.005, 0.5, 0.04, 0.04);

  // ---- the clerestory lantern: a glazed band between posts under the overhanging ivory cap
  const LX = 1.58, LZ0 = -2.57, LZ1 = -0.58, LY0 = H + 0.15, LY1 = 3.72;
  box(MINT, cx, (LY0 + LY1) / 2, (LZ0 + LZ1) / 2, LX * 2 - 0.04, LY1 - LY0, LZ1 - LZ0 - 0.04);
  for (const [z, f] of [[LZ1, '+z'], [LZ0, '-z']]) for (let i = 0; i < 4; i++) {
    const x = -LX + 0.06 + ((2 * LX - 0.12) * (i + 0.5)) / 4;
    crop(decal(GLASS, x, (LY0 + LY1) / 2 + 0.03, z + (f === '+z' ? 0.003 : -0.003), (2 * LX - 0.12) / 4 - 0.08, LY1 - LY0 - 0.12, f), cellCrop(i % 2 ? 'soil' : 'grow'), 256, 256);
  }
  for (const [x, f] of [[LX, '+x'], [-LX, '-x']]) crop(decal(GLASS, x + (f === '+x' ? 0.003 : -0.003), (LY0 + LY1) / 2 + 0.03, (LZ0 + LZ1) / 2, LZ1 - LZ0 - 0.16, LY1 - LY0 - 0.12, f), cellCrop('soil'), 256, 256);
  for (const x of [-LX, -LX / 2, 0, LX / 2, LX]) for (const z of [LZ0, LZ1]) box(TEAL, x, (LY0 + LY1) / 2, z, 0.07, LY1 - LY0, 0.07);
  box(TRIM, cx, LY0 + 0.04, (LZ0 + LZ1) / 2, LX * 2 + 0.06, 0.08, LZ1 - LZ0 + 0.06);
  box(IVORY, cx, 3.78, (-2.7 + -0.45) / 2, 3.5, 0.12, 2.25);
  box(TRIM, cx, 3.715, (-2.7 + -0.45) / 2, 3.42, 0.03, 2.17);
  // on the slab: a squat water tank, a vent, the AC unit
  waterTank(2.62, H + 0.15, -1.7, 0.36, 0.22, SKY);
  vent(-2.0, H + 0.15, -2.2, 0.28);
  acUnit(-2.55, H + 0.15, -1.2, '+z', true);

  // ---- the signboard standing on the slab's front edge
  signboard(3, 0.0, 3.53, ZR + 0.03, 3.4, 0.46, '+z', NAVY);
  for (const x of [-1.3, 1.3]) bar(STEEL, [x, 3.35, ZR + 0.03], [x, 3.6, ZR - 0.35], 0.04);

  // ---- the door bay (front left), plate; railed sills either side of the counter
  const DOORX = row.entrance.x;
  const bay = doorBay(S, DOORX, { w: 0.9, h: 2.0, color: NAVY, canopy: ACCENT, canopyDepth: 0.5, cell: 'soil' });
  plate(plateCrop(3), DOORX + 0.68, 1.7, Z1, 0.24, 0.12);
  sill(bay.fr + 0.02, -1.62, Z1 - 0.08, { h: 0.42 });
  sill(1.62, X1 - t, Z1 - 0.08, { h: 0.42 });

  // ---- the original's long table with the pin board and three clay sample drums
  box(WHITE, 0, 1.16, 1.34, 3.88, 0.06, 1.05);
  box(TRIM, 0, 1.115, 1.34, 3.82, 0.04, 0.99);
  for (const x of [-1.55, 1.55]) { box(IVORY, x, 0.62, 1.34, 0.11, 1.0, 0.84); box(STEEL, x, 0.35, 1.34, 0.08, 0.04, 0.84); }
  box(STEEL, 0, 0.35, 1.34, 3.0, 0.04, 0.06);
  box(WOOD, 0, 1.74, 0.95, 1.09, 0.93, 0.06);
  sticker(SIGN, 0, 1.84, 0.982, 0.9, 0.45, '+z', noteCrop(3));
  for (const [x, y, m] of [[-0.3, 1.5, BLUSH], [0.3, 1.5, MINT]]) box(m, x, y, 0.983, 0.3, 0.2, 0.01);
  for (const x of [-1.08, 0, 1.08]) {
    cylinder(CLAY, x, 1.58, 1.34, 0.27, 0.77, { seg: 10, res: 1 });
    cylinder(DARK, x, 1.36, 1.34, 0.275, 0.04, { seg: 10, res: 10, caps: false });
    cylinder(DARK, x, 1.8, 1.34, 0.275, 0.04, { seg: 10, res: 10, caps: false });
    box(WHITE, x, 1.58, 1.612, 0.2, 0.12, 0.01);
  }
  // the reception counter at the opening with the three sieve trays (the original's trays), a bell and forms
  box(IVORY, 0, 1.16, 2.3, 3.2, 0.06, 0.62);
  for (const x of [-1.5, 1.5]) box(WALL2, x, 0.6, 2.3, 0.14, 1.08, 0.5);
  box(WOOD, 0, 0.42, 2.3, 2.9, 0.04, 0.5);
  for (const x of [-0.9, 0.1, 1.0]) box(SAND, x, 0.53, 2.3, 0.5, 0.18, 0.36);
  for (const x of [-1.08, 0, 1.08]) { box(WOOD, x, 1.23, 2.3, 0.62, 0.08, 0.5); box(CLAY, x, 1.27, 2.3, 0.54, 0.02, 0.42); box(STEEL, x, 1.283, 2.3, 0.54, 0.005, 0.42); }
  box(SAND, 0, 1.0, 2.62, 3.2, 0.28, 0.02);
  sticker(SIGN, 0, 1.0, 2.632, 0.56, 0.28, '+z', noteCrop(3));

  // ---- the back room: jar shelves, a bench with a monitor and jars, sieve shaker, chair, boxes, plant, notices
  for (const x of [-1.61, 0, 1.61]) innerWindow(x, 2.02, Z0 + t + 0.012, 0.74, 0.62, '+z', x === 0 ? 'soil' : 'lab');
  labBench(-0.8, Z0 + t + 0.33, 2.6, '+z', ['jars', 'monitor', 'scope'], { door: TEAL });
  chair(-0.6, -1.55, Math.PI * 1.1, ACCENT);
  shelfUnit(X0 + t + 0.21, -1.6, 1.4, 1.9, '+x', { rows: 3, fill: ['jar', 'box'] });
  // sieve shaker on its stand
  const SX = 1.75, SZ = -2.15;
  box(STEEL, SX, 0.4, SZ, 0.6, 0.56, 0.5); box(NAVY, SX, 0.74, SZ, 0.66, 0.12, 0.56);
  for (let k = 0; k < 4; k++) cylinder(k % 2 ? WHITE : STEEL, SX, 0.85 + k * 0.1, SZ, 0.22, 0.09, { seg: 10, res: 10, caps: k === 3 });
  box(STEEL, SX, 1.0, SZ - 0.24, 0.5, 0.04, 0.04); for (const s of [-1, 1]) box(STEEL, SX + s * 0.25, 0.95, SZ, 0.04, 0.5, 0.04);
  box(BUTTER, SX + 0.2, 0.62, SZ + 0.255, 0.08, 0.06, 0.02);
  boxes(2.9, -0.9, 0.2);
  bigPlant(-2.9, 0.4, 1.05);
  notice(X1 - t - 0.012, 1.8, -1.5, '-x', 3);
  notice(X0 + t + 0.012, 1.7, 1.0, '+x', 6, 0.36);
  pot(2.95, 1.6, { y: 0.12, kind: 'tall', r: 0.15 });

  // ---- outside: the original's clay drums, a pallet of soil sacks, bench, pots
  for (const [x, z] of [[-0.9, 2.9], [-0.42, 2.94]]) {
    cylinder(CLAY, x, 0.33, z, 0.2, 0.66, { seg: 10, res: 1 });
    cylinder(DARK, x, 0.54, z, 0.205, 0.04, { seg: 10, res: 10, caps: false });
  }
  box(WOOD, 0.4, 0.06, 2.9, 0.9, 0.12, 0.38);
  for (const [x, y] of [[0.2, 0.2], [0.6, 0.2], [0.4, 0.34]]) box(SAND, x, y, 2.9, 0.36, 0.16, 0.32);
  sticker(SIGN, 0.2, 0.2, 3.061, 0.24, 0.1, '+z', smallCrop(1));
  bench(2.45, 2.88, '+z', 1.3);
  pot(DOORX + 0.78, 2.9, { kind: 'flower', flower: BLUSH });

  // ---- sides and back: windows with shutters and awnings, pipes, plate
  for (const x of [-1.6, 0, 1.6]) win(x, 2.02, Z0, 0.74, 0.62, '-z', { cell: x === 0 ? 'soil' : 'lab', shutters: x !== 0 ? ACCENT : null, flowers: x === 0, sill: 0.1 });
  win(X1, 1.6, -1.5, 0.9, 0.8, '+x', { cell: 'lab', sill: 0.07 });
  win(X0, 1.6, -1.5, 0.9, 0.8, '-x', { cell: 'lab', shutters: ACCENT, sill: 0.07 });
  win(X1, 1.6, 1.2, 0.9, 0.8, '+x', { cell: 'soil', shutters: ACCENT, sill: 0.07 });
  win(X0, 1.6, 1.2, 0.9, 0.8, '-x', { cell: 'soil', sill: 0.07 });
  pipe(X0 + 0.1, Z0, H + 0.1, '-z');
  pipe(X1 - 0.1, Z0, H + 0.1, '-z');
  plate(noteCrop(3), -2.75, 1.3, Z0, 0.4, 0.2, '-z', IVORY);

  return { ...(await finish({ wall: [232, 168, 138], wall2: [246, 238, 220], roof: [214, 206, 192], accent: [96, 150, 148], trim: P.navy, roofKind: 'brick', wallKind: 'brick', conc: P.sand, inner: [252, 244, 228], floor: [226, 212, 190] })), bake: { rays: 48, far: 1.2, strength: 0.5 } };
}
