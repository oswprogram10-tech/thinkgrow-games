// 작물 병리 연구동: the original's open diorama: floor slab, back wall, two full-depth side walls, a gabled roof (ridge
// along x) over the back strip only, no front wall. Its lab island stays where it was: the green mat, the table on
// two legs with the navy incubator and the round sample dish, the white cabinet on the right, the long equipment
// cabinet outside the left wall on its green pad. Refined in peach render with a lighter cream inside: a fume hood
// whose stack rises through the roof, a bench under the back windows, plant quarantine shelves, a front rail.
import {
  P, finish, box, cylinder, transform, place, bar, poly, win, plate, plateCrop, smallCrop, noteCrop, sticker, crop, cellCrop, decal,
  acUnit, pipe, pot, bins, bench, awning, signboard,
  WALL, WALL2, CONC, GLASS, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, PEACH, SAND, INNER,
} from './_bundle-bld004.mjs';
import { openShell, doorBay, innerWindow, tube, labBench, shelfUnit, chair, boxes, bigPlant, notice, sill } from './_bundle-bld004-open.mjs';
import { prism } from '../../kit.mjs';

export default async function make(row) {
  const X0 = -2.73, X1 = 3.27, Z0 = -2.44, Z1 = 2.15, ZR = -0.24, H = 2.67, EAVE = 2.62, t = 0.18;
  const S = openShell({ X0, X1, Z0, Z1, H, dado: MINT });
  const cx = S.cx, W = S.W;

  // ---- gabled roof over the back strip, gable ends, ridge cap, ceiling and tube lights inside
  const zc = (Z0 + ZR) / 2, run = (ZR - Z0) / 2 + 0.2, rise = 0.68;
  prism(ROOF, null, cx, EAVE, zc, W + 0.18, run * 2, rise, { ridge: 'x', slab: 0.09, uv: 1, res: 0.8 });
  const tri = [[Z0, H], [ZR, H], [zc, EAVE + (rise * ((ZR - Z0) / 2)) / run - 0.02]];
  poly(WALL, tri, X0 - 0.001, -1, 1.5, 'x');
  poly(WALL, tri, X1 + 0.001, 1, 1.5, 'x');
  box(TRIM, cx, EAVE + rise + 0.02, zc, W + 0.24, 0.1, 0.16);
  for (const s of [-1, 1]) box(TRIM, cx, EAVE - 0.06, zc + s * (run - 0.02), W + 0.2, 0.1, 0.12);
  for (const [x, f] of [[X0, '-x'], [X1, '+x']]) place([box(IVORY, 0, 0, 0.01, 0.4, 0.28, 0.04), box(NAVY, 0, 0, 0.03, 0.32, 0.2, 0.02)], x, EAVE + 0.24, zc, f);
  box(INNER, cx, EAVE - 0.03, (Z0 + t + ZR) / 2, W - 2 * t, 0.04, ZR - Z0 - t);
  box(WALL, cx, 2.38, ZR - 0.07, W - 2 * t, 0.5, 0.14, { uv: 1.5 });
  box(IVORY, cx, 2.12, ZR - 0.07, W - 2 * t, 0.04, 0.18);
  for (const x of [-1.3, 0.3, 1.9]) box(BUTTER, x, 2.16, ZR - 0.005, 0.5, 0.04, 0.04);
  for (const x of [-1.0, 1.3]) tube(x, EAVE - 0.05, -1.35, 1.1);
  // the signboard on the roof's front edge
  signboard(2, 0.55, 2.9, ZR + 0.02, 2.6, 0.4, '+z', IVORY);
  for (const x of [-0.6, 1.7]) bar(STEEL, [x, 2.78, ZR + 0.02], [x, 2.98, ZR - 0.3], 0.04);
  sticker(SIGN, -2.0, 2.38, ZR + 0.002, 0.48, 0.24, '+z', smallCrop(1));

  // ---- the door bay at the entrance, number plate, a railed sill along the rest of the front
  const DOORX = row.entrance.x;
  const bay = doorBay(S, DOORX, { w: 0.9, h: 1.85, color: ACCENT, canopy: BLUSH, canopyDepth: 0.5, cell: 'lab' });
  plate(plateCrop(2), DOORX + 0.68, 1.55, Z1, 0.24, 0.12);
  sill(bay.fr + 0.02, X1 - t, Z1 - 0.08, { h: 0.42 });
  sticker(SIGN, 1.2, 0.24, Z1 + 0.002, 0.4, 0.2, '+z', noteCrop(2));

  // ---- the original's lab island: green mat (and its pad running out under the left wall), the table on two legs,
  // the incubator and the sample dish on it, the white cabinet on the right; a chair
  box(SAGE, -1.65, 0.135, 0.03, 1.8, 0.02, 2.17);
  box(SAGE, -3.045, 0.07, 0.03, 0.63, 0.14, 2.17); box(LEAF, -3.045, 0.145, 0.03, 0.59, 0.012, 2.1);
  box(WHITE, -1.96, 1.17, 0.03, 1.39, 0.06, 1.05);
  box(TRIM, -1.96, 1.125, 0.03, 1.33, 0.04, 0.99);
  for (const x of [-2.52, -1.41]) box(IVORY, x, 0.64, 0.03, 0.11, 1.04, 0.84);
  box(STEEL, -1.96, 0.45, 0.03, 1.0, 0.03, 0.7);
  box(SAND, -1.8, 0.52, 0.03, 0.4, 0.12, 0.3);
  // incubator (navy, glass door, a light) and the sample dish
  box(NAVY, -2.36, 1.51, -0.02, 0.47, 0.62, 0.46);
  box(WHITE, -2.36, 1.51, 0.215, 0.38, 0.5, 0.02);
  crop(decal(GLASS, -2.36, 1.51, 0.226, 0.32, 0.42, '+z'), cellCrop('green'), 256, 256);
  box(BUTTER, -2.2, 1.79, 0.23, 0.05, 0.04, 0.02);
  cylinder(WHITE, -1.55, 1.24, 0.1, 0.31, 0.06, { seg: 12, res: 10 });
  cylinder(BUTTER, -1.55, 1.275, 0.1, 0.27, 0.02, { seg: 12, res: 10 });
  for (const [dx, dz] of [[-0.1, 0], [0.08, 0.1], [0.05, -0.1]]) box(LEAF, -1.55 + dx, 1.3, 0.1 + dz, 0.07, 0.02, 0.07);
  box(WHITE, -1.55, 1.24, -0.38, 0.22, 0.14, 0.16); box(SKY, -1.55, 1.33, -0.38, 0.06, 0.08, 0.06);
  // the white cabinet (the original's), its doors and handles
  box(WHITE, -0.88, 0.62, 0.03, 0.28, 0.98, 1.7);
  for (const z of [-0.4, 0.45]) { box(ACCENT, -0.73, 0.62, z, 0.02, 0.8, 0.78); box(STEEL, -0.71, 0.75, z + 0.3, 0.02, 0.14, 0.03); }
  pot(-0.88, -0.3, { y: 1.11, r: 0.1, kind: 'bush' });
  chair(-1.95, 0.9, Math.PI, ACCENT);

  // ---- the back room: bench under the windows (inside faces), the fume hood on the right wall with its stack
  for (const x of [-1.11, 0.27, 1.65]) innerWindow(x, 1.77, Z0 + t + 0.012, 0.72, 0.62, '+z', x > 1 ? 'green' : 'lab');
  labBench(-0.4, Z0 + t + 0.33, 2.4, '+z', ['scope', 'monitor', 'flasks', 'jars']);
  chair(0.0, -1.3, Math.PI * 0.85, NAVY);
  const FX = X1 - t - 0.42, FZ = -1.55;
  box(WHITE, FX, 0.52, FZ, 0.8, 0.8, 1.3);
  box(ACCENT, FX - 0.405, 0.52, FZ, 0.02, 0.6, 1.18);
  box(WHITE, FX + 0.08, 1.55, FZ, 0.64, 1.26, 1.3);
  box(DARK, FX - 0.26, 1.35, FZ, 0.02, 0.62, 1.1);
  crop(decal(GLASS, FX - 0.275, 1.35, FZ, 1.1, 0.62, '-x'), cellCrop('lab'), 256, 256);
  box(BLUSH, FX - 0.29, 1.68, FZ, 0.04, 0.04, 1.1);
  box(WHITE, FX - 0.2, 0.94, FZ, 0.4, 0.04, 1.26);
  box(STEEL, FX + 0.1, (2.18 + EAVE) / 2, FZ, 0.3, EAVE - 2.18, 0.3);
  sticker(SIGN, FX - 0.24, 1.98, FZ, 0.5, 0.25, '-x', smallCrop(1));
  // the stack above the roof (and a second, smaller one)
  for (const [x, z, r, h] of [[FX + 0.1, FZ, 0.11, 0.48], [0.6, -1.85, 0.08, 0.4]]) {
    cylinder(STEEL, x, 3.08 + h / 2 - 0.2, z, r, h, { seg: 8, res: 10, caps: false });
    cylinder(STEEL, x, 3.08 + h - 0.18, z, r + 0.07, 0.05, { seg: 8, res: 10 });
  }
  // ---- the open front half: plant quarantine shelves on the right wall, a sample bench, boxes, a plant, notices
  shelfUnit(X1 - t - 0.21, 0.8, 1.5, 1.7, '-x', { rows: 4, fill: ['plant', 'plant', 'jar'] });
  labBench(1.2, 0.35, 1.3, '-z', ['incubator', 'pots'], { door: SKY });
  boxes(0.2, 1.6, -0.2);
  bigPlant(X1 - t - 0.3, 1.85, 0.9);
  notice(X0 + t + 0.012, 1.7, -1.4, '+x', 2);
  notice(-2.2, 1.85, Z0 + t + 0.012, '+z', 6, 0.36);

  // ---- outside: the long equipment cabinet on the left (the original's), bins, sides and back
  box(WHITE, -3.05, 0.66, 0.03, 0.28, 0.94, 1.7);
  box(TEAL, -3.05, 1.15, 0.03, 0.34, 0.06, 1.76);
  for (const z of [-0.45, 0.45]) { box(IVORY, -3.192, 0.72, z, 0.01, 0.6, 0.66); for (let k = 0; k < 3; k++) box(STEEL, -3.2, 0.55 + k * 0.15, z, 0.012, 0.04, 0.56); }
  sticker(SIGN, -3.196, 0.98, 0.0, 0.3, 0.15, '-x', smallCrop(1));
  bar(STEEL, [-3.0, 1.0, -0.82], [-2.76, 2.0, -0.82], 0.04);
  bins(-3.04, 1.68, '-x');
  win(X0, 1.85, -1.5, 0.8, 0.6, '-x', { cell: 'lab', shutters: ACCENT });
  acUnit(X0, 0.55, -1.5, '-x');
  for (const x of [-1.11, 0.27, 1.65]) win(x, 1.77, Z0, 0.72, 0.62, '-z', { cell: x > 1 ? 'green' : 'lab', flowers: x === 0.27, shutters: x !== 0.27 ? ACCENT : null });
  win(X1, 1.6, -1.35, 0.8, 0.6, '+x', { cell: 'green' });
  win(X1, 1.45, 1.0, 0.9, 0.7, '+x', { cell: 'lab', sill: 0.08 });
  pipe(X1 - 0.08, Z1 - 0.1, H, '+x');
  pipe(X1 - 0.1, Z0, EAVE, '-z');
  pipe(X0 + 0.1, Z0, EAVE, '-z');
  plate(noteCrop(2), 2.55, 1.1, Z0, 0.4, 0.2, '-z', IVORY);

  // street front: bench and pots beside the opening
  bench(1.3, 2.46, '+z', 1.1);
  pot(DOORX - 0.72, 2.42, { kind: 'flower', flower: PEACH, r: 0.15 });
  pot(2.75, 2.42, { kind: 'tall', r: 0.15 });

  return { ...(await finish({ wall: P.peach, wall2: P.clay, roof: [104, 166, 164], accent: [208, 128, 118], trim: [96, 150, 148], roofKind: 'roof', inner: [252, 246, 232], floor: [214, 226, 222] })), bake: { rays: 48, far: 1.2, strength: 0.5 } };
}
