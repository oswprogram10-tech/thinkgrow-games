// 암석 고압 실험실 (rock high-pressure lab): the original's open diorama: floor slab, back wall, two low full-depth
// side walls, a shallow barrel vault (curved across x) over the back strip, no front wall. Its pieces stay in place:
// the big pressure-vessel drum lying along z by the left wall (pushing out through the wall, teal ring at its front),
// the triaxial cell with its round porthole and the tall gauge panel on the teal base by the right wall. Refined: warm
// brick walls, a teal standing-seam vault with a water tank on its crown, the signboard on the arched front end of the
// vault, a four-column rock press under the vault, rock-core trays on a table in the open half, gas bottles.
import {
  P, finish, box, cylinder, cylZ, transform, place, bar, poly, vault, win, plate, plateCrop, smallCrop, noteCrop, sticker, crop, cellCrop, decal, signboard,
  acUnit, pipe, waterTank, vent, pot, bench,
  WALL, WALL2, CONC, GLASS, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, SAND, PEACH, INNER,
} from './_bundle-bld007.mjs';
import { openShell, doorBay, innerWindow, lamp, labBench, shelfUnit, chair, boxes, bigPlant, notice, gasBottles } from './_bundle-bld007-open.mjs';

export default async function make(row) {
  const X0 = -3.53, X1 = 3.87, Z0 = -2.64, Z1 = 2.36, H = 2.32, ZV = -0.24, t = 0.18, cx = 0.17;
  const S = openShell({ X0, X1, Z0, Z1, H, dado: MINT, rail: false });
  const W = S.W;

  // ---- the barrel vault over the back strip, its back end closed, the front end an arched panel with the sign
  const v = vault(ROOF, cx, 2.95, W / 2 + 0.04, 0.7, Z0 - 0.1, ZV, { n: 14, uv: 1 });
  const arc = (x0, x1, n = 12) => { const a = []; for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; a.push([x, v.yAt(x) - 0.1]); } return a; };
  poly(WALL, [[X0, H], [X1, H], ...arc(X0, X1).reverse()], Z0 - 0.001, -1);
  poly(INNER, [[X0, H], [X1, H], ...arc(X0, X1).reverse()], Z0 + t + 0.02, 1);
  const FX0 = -1.2;
  poly(WALL, [[FX0, H - 0.1], [X1, H - 0.1], ...arc(FX0, X1).reverse()], ZV + 0.001, 1);
  poly(INNER, [[FX0, H - 0.1], [X1, H - 0.1], ...arc(FX0, X1).reverse()], ZV - 0.06, -1);
  box(TRIM, (FX0 + X1) / 2, H - 0.16, ZV - 0.03, X1 - FX0, 0.14, 0.1);
  for (const z of [Z0 - 0.11, ZV + 0.01]) for (let i = 0; i < 5; i++) {
    const t0 = X0 - 0.03 + ((W + 0.06) * i) / 5, t1 = t0 + (W + 0.06) / 5;
    bar(TRIM, [t0, v.yAt(t0) + 0.02, z], [t1, v.yAt(t1) + 0.02, z], 0.07);
  }
  for (const x of [X0 - 0.02, X1 + 0.02]) box(TRIM, x, H, (Z0 + ZV) / 2, 0.06, 0.1, ZV - Z0 + 0.2);
  signboard(2, 1.15, 2.56, ZV + 0.01, 2.5, 0.34, '+z', NAVY);
  // lamps under the vault
  for (const x of [-0.4, 1.9]) lamp(x, v.yAt(x) - 0.12, -1.45, 0.4, ACCENT);
  // two mint roof lights laid on the vault (it is the roof's top: nothing taller may stand on it)
  for (const x of [-0.9, 1.3]) transform(box(MINT, 0, 0, 0, 0.8, 0.04, 1.3), { rotZ: -((x - cx) / v.R) * 57.3, move: [x, v.yAt(x) + 0.01, (Z0 + ZV) / 2] });

  // ---- the pressure-vessel drum by the left wall (the original's): plinth, ribbed body, bolted teal front ring with
  // a porthole, a pressure gauge and a pipe to the wall
  const DX = -2.58, DY = 1.55, DR = 1.24, DZ0 = -0.89, DZ1 = 0.97, DZ = (DZ0 + DZ1) / 2;
  box(WALL2, DX, 0.2, DZ, 2.17, 0.39, 2.01, { uv: 1.5 });
  box(IVORY, DX, 0.41, DZ, 2.21, 0.04, 2.05);
  cylZ(WHITE, DX, DY, DZ, DR, DZ1 - DZ0, { seg: 20, res: 4 });
  for (const z of [-0.35, 0.35]) cylZ(STEEL, DX, DY, z, DR + 0.025, 0.1, { seg: 20, res: 3, caps: false });
  cylZ(TEAL, DX, DY, DZ1 + 0.02, 1.285, 0.15, { seg: 20, res: 3, caps: false });
  cylZ(TEAL, DX, DY, DZ1 + 0.01, 0.75, 0.1, { seg: 16, res: 3 });
  cylZ(NAVY, DX, DY, DZ1 + 0.07, 0.36, 0.04, { seg: 14, res: 3 });
  crop(decal(GLASS, DX, DY, DZ1 + 0.092, 0.48, 0.48, '+z'), cellCrop('rock'), 256, 256);
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.78; box(STEEL, DX + Math.cos(a) * 0.62, DY + Math.sin(a) * 0.62, DZ1 + 0.08, 0.08, 0.08, 0.04); }
  cylZ(IVORY, DX + 0.95, DY - 0.55, DZ1 + 0.06, 0.14, 0.05, { seg: 10, res: 3 });
  box(ACCENT, DX + 0.95, DY - 0.52, DZ1 + 0.09, 0.02, 0.1, 0.01);
  sticker(SIGN, DX - 0.75, DY - 0.55, DZ1 + 0.03, 0.34, 0.17, '+z', smallCrop(1));
  bar(STEEL, [DX + 0.6, DY + 1.0, DZ0 + 0.3], [-1.1, 2.05, Z0 + t + 0.1], 0.06);

  // ---- the triaxial cell unit by the right wall (the original's): teal base, white cell with the porthole, the tall
  // gauge panel; a hose to the press
  box(TEAL, 2.69, 0.31, 0.43, 2.17, 0.62, 1.71, { uv: 1.5 });
  box(IVORY, 2.69, 0.63, 0.43, 2.21, 0.04, 1.75);
  box(WHITE, 3.16, 1.13, 0.43, 1.09, 1.0, 1.01);
  box(TRIM, 3.16, 1.645, 0.43, 1.13, 0.05, 1.05);
  cylZ(NAVY, 3.16, 1.2, 0.95, 0.34, 0.06, { seg: 16, res: 3 });
  crop(decal(GLASS, 3.16, 1.2, 0.982, 0.48, 0.48, '+z'), cellCrop('rock'), 256, 256);
  box(STEEL, 3.44, 1.2, 1.0, 0.04, 0.2, 0.04);
  box(IVORY, 2.0, 1.47, 0.43, 0.47, 1.71, 1.24);
  for (const [y, m] of [[1.95, BUTTER], [1.62, LEAF], [1.29, ACCENT]]) cylZ(m, 2.0, y, 1.06, 0.1, 0.03, { seg: 10, res: 3 });
  sticker(SIGN, 2.0, 0.98, 1.052, 0.36, 0.18, '+z', smallCrop(1));
  bar(DARK, [2.0, 0.7, -0.15], [0.9, 0.2, -1.2], 0.05);

  // ---- the four-column rock press under the vault: base, columns, crosshead, ram, the rock core between platens
  const PX = 0.4, PZ = -1.55;
  box(NAVY, PX, 0.3, PZ, 0.9, 0.36, 0.7);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cylinder(STEEL, PX + sx * 0.32, 1.15, PZ + sz * 0.22, 0.04, 1.4, { seg: 8, res: 2 });
  box(NAVY, PX, 1.9, PZ, 0.9, 0.22, 0.7);
  cylinder(WHITE, PX, 1.62, PZ, 0.16, 0.34, { seg: 10, res: 1 });
  cylinder(STEEL, PX, 1.4, PZ, 0.13, 0.08, { seg: 10, res: 1 });
  cylinder(SAND, PX, 1.18, PZ, 0.09, 0.36, { seg: 10, res: 1 });
  cylinder(STEEL, PX, 0.95, PZ, 0.13, 0.1, { seg: 10, res: 1 });
  box(BUTTER, PX, 0.3, PZ + 0.355, 0.5, 0.1, 0.01);
  for (const s of [-1, 1]) box(ACCENT, PX + s * 0.58, 1.0, PZ + 0.4, 0.04, 1.1, 0.04);
  box(ACCENT, PX, 1.55, PZ + 0.4, 1.2, 0.04, 0.04);
  gasBottles(-0.75, Z0 + t, '+z', [SKY, PEACH, SAGE]);

  // ---- the open half: rock-core table with trays of cores and a loupe, a chair, boxes, a plant
  const TX = 0.45, TZ = 1.05;
  box(WOOD, TX, 0.86, TZ, 1.7, 0.06, 0.8);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(STEEL, TX + sx * 0.78, 0.48, TZ + sz * 0.33, 0.05, 0.74, 0.05);
  for (const dz of [-0.2, 0.2]) {
    box(SAND, TX - 0.25, 0.92, TZ + dz, 1.0, 0.06, 0.32);
    for (let i = 0; i < 2; i++) cylinder([STEEL, CLAY, SAND][(i + (dz > 0 ? 1 : 0)) % 3], TX - 0.25, 0.99, TZ + dz + (i - 0.5) * 0.14, 0.05, 0.9, { axis: 'x', seg: 8, res: 1 });
  }
  box(NAVY, TX + 0.55, 0.95, TZ, 0.3, 0.12, 0.3); box(SKY, TX + 0.55, 1.04, TZ, 0.18, 0.06, 0.18);
  chair(TX + 0.2, TZ + 0.75, Math.PI, ACCENT);
  boxes(-0.85, 0.95, 0.2);

  // ---- the door bay at the entrance (front left), plate and notices
  const DOORX = row.entrance.x;
  doorBay(S, DOORX, { w: 0.9, h: 1.95, color: NAVY, canopy: TEAL, canopyDepth: 0.48, cell: 'rock' });
  plate(plateCrop(2), DOORX + 0.66, 1.65, Z1, 0.24, 0.12);

  // ---- the back strip: a bench with jars and a microscope under the windows, a core shelf, notices
  for (const x of [-1.53, 0.17, 1.87]) innerWindow(x, 1.57, Z0 + t + 0.012, 0.7, 0.6, '+z', x > 1 ? 'rock' : 'lab');
  labBench(2.05, Z0 + t + 0.33, 2.2, '+z', ['scope', 'jars', 'flasks'], { door: TEAL });
  chair(1.6, -1.6, Math.PI * 0.9, NAVY);
  shelfUnit(X1 - t - 0.21, -1.15, 1.0, 1.8, '-x', { rows: 3, fill: ['jar', 'box'] });
  notice(X0 + t + 0.012, 1.55, -1.9, '+x', 2);
  notice(X1 - t - 0.012, 1.45, 1.85, '-x', 4, 0.36);
  bigPlant(X1 - t - 0.3, 1.95, 0.95);

  // ---- outside: windows, pipes, AC at the front right, bench and plants
  for (const x of [-1.53, 0.17, 1.87]) win(x, 1.57, Z0, 0.7, 0.6, '-z', { cell: x === 0.17 ? 'rock' : 'lab', flowers: x === 0.17, shutters: x !== 0.17 ? ACCENT : null, sill: 0.1 });
  plate(noteCrop(2), -2.8, 1.3, Z0, 0.44, 0.22, '-z', IVORY);
  win(X1, 1.55, -1.5, 0.8, 0.6, '+x', { cell: 'lab', shutters: ACCENT, sill: 0.04 });
  win(X0, 1.55, -1.9, 0.8, 0.6, '-x', { cell: 'rock', sill: 0.04 });
  pipe(X0 + 0.1, Z0, H, '-z');
  pipe(X1 - 0.1, Z0, H, '-z');
  acUnit(3.3, 0, Z1, '+z', true);
  bench(1.2, 2.62, '+z', 1.3);
  pot(DOORX + 0.8, 2.62, { kind: 'flower', flower: BUTTER, r: 0.15 });
  pot(-0.2, 2.62, { kind: 'tall', r: 0.14 });

  return { ...(await finish({ wall: [240, 180, 142], wall2: [246, 236, 214], roof: [104, 178, 174], accent: [232, 124, 104], trim: P.navy, roofKind: 'siding', wallKind: 'brick', conc: P.sand, inner: [244, 250, 240], floor: [222, 214, 196] })), bake: { rays: 48, far: 1.2, strength: 0.5 } };
}
