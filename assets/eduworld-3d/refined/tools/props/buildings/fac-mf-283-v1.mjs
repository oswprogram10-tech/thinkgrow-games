// 식물 생장조절 실험동: the original's open diorama: floor slab, back wall, two full-depth side walls, a shallow barrel
// vault over the back strip, no front wall and no roof over the front. Its landmarks stay where they were: the round
// growth-chamber drum lying along z by the left wall (pushing out of the wall and above it, teal ring at its front),
// the tall portal gantry over the right half with the mint grow-light panel hanging in it, the seedling rack on its
// loading platform at the front, the cabinet outside the right wall. Refined: cream render, pale mint inside, the
// signboard hanging from the gantry, a bench and lamps under the vault, a potting bench in the open half.
import {
  P, finish, box, cylinder, cylZ, transform, place, bar, poly, vault, win, plate, plateCrop, smallCrop, noteCrop, sticker, crop, cellCrop, decal, signboard,
  acUnit, pipe, waterTank, vent, pot, bins, bench, bikeRack,
  WALL, WALL2, CONC, GLASS, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, LILAC, SKY, INNER,
} from './_bundle-bld004.mjs';
import { openShell, doorBay, innerWindow, lamp, labBench, shelfUnit, chair, boxes, bigPlant, notice } from './_bundle-bld004-open.mjs';

export default async function make(row) {
  const X0 = -3.91, X1 = 3.49, Z0 = -3.32, Z1 = 1.68, H = 2.32, ZV = -0.92, t = 0.18;
  const S = openShell({ X0, X1, Z0, Z1, H, dado: MINT });
  const cx = S.cx, W = S.W;

  // ---- the shallow barrel vault over the back strip (curved across x), its back end closed, the front end open
  const v = vault(ROOF, cx, 2.95, W / 2 + 0.14, 0.66, Z0 - 0.16, ZV + 0.06, { n: 14, uv: 1 });
  const arc = [];
  for (let i = 0; i <= 12; i++) { const x = X0 + (W * i) / 12; arc.push([x, v.yAt(x) - 0.1]); }
  poly(WALL, [[X0, H], [X1, H], ...arc.slice().reverse()], Z0 - 0.001, -1);
  poly(INNER, [[X0, H], [X1, H], ...arc.slice().reverse()], Z0 + t + 0.02, 1);
  for (const z of [Z0 - 0.17, ZV + 0.07]) for (let i = 0; i < 5; i++) {
    const t0 = X0 - 0.14 + ((W + 0.28) * i) / 5, t1 = t0 + (W + 0.28) / 5;
    bar(TRIM, [t0, v.yAt(t0) + 0.02, z], [t1, v.yAt(t1) + 0.02, z], 0.07);
  }
  for (const x of [X0 - 0.12, X1 + 0.12]) box(TRIM, x, H, (Z0 + ZV) / 2, 0.12, 0.1, ZV - Z0 + 0.22);
  for (const x of [-1.0, 1.4]) transform(box(MINT, x, 0, 0, 0.9, 0.04, 1.6), { rotZ: -((x - cx) / v.R) * 57.3, move: [0, v.yAt(x) + 0.02, (Z0 + ZV) / 2] });
  // a tie beam under the vault's open front, lamps hanging under the vault
  box(TRIM, (-1.7 + X1 - t) / 2, H - 0.08, ZV + 0.02, X1 - t + 1.7, 0.16, 0.12);
  for (const x of [-0.6, 1.7]) lamp(x, v.yAt(x) - 0.08, -2.1, 0.55, ACCENT);
  // the water tank on the vault's crown, a vent
  box(STEEL, cx, 2.93, -2.55, 0.9, 0.06, 0.9);
  waterTank(cx, 2.95, -2.55, 0.36, 0.42, SKY);

  // ---- the growth-chamber drum by the left wall (the original's), on its plinth, ribbed, teal ring at the front,
  // a round porthole with the grow-lit trays behind it, a control panel
  const DX = -2.96, DY = 1.55, DR = 1.22, DZ0 = -1.57, DZ1 = 0.29, DZ = (DZ0 + DZ1) / 2;
  box(WALL2, DX, 0.2, DZ, 2.17, 0.39, 2.01, { uv: 1.5 });
  box(IVORY, DX, 0.41, DZ, 2.21, 0.04, 2.05);
  cylZ(WHITE, DX, DY, DZ, DR, DZ1 - DZ0, { seg: 24, res: 4 });
  for (const z of [-0.8]) cylZ(ACCENT, DX, DY, z, DR + 0.025, 0.12, { seg: 24, res: 3, caps: false });
  cylZ(TEAL, DX, DY, DZ1 + 0.02, 1.29, 0.16, { seg: 24, res: 3, caps: false });
  cylZ(NAVY, DX + 0.15, DY + 0.1, DZ1 + 0.03, 0.46, 0.06, { seg: 14, res: 3 });
  crop(decal(GLASS, DX + 0.15, DY + 0.1, DZ1 + 0.062, 0.6, 0.6, '+z'), cellCrop('grow'), 256, 256);
  for (const k of [-1, 1]) box(LILAC, DX + 0.15, DY + 0.1 + k * 0.2, DZ1 + 0.07, 0.5, 0.03, 0.02);
  box(STEEL, DX + 0.68, DY + 0.1, DZ1 + 0.08, 0.05, 0.3, 0.06);
  box(IVORY, DX - 0.65, DY - 0.45, DZ1 + 0.04, 0.4, 0.5, 0.06);
  sticker(SIGN, DX - 0.65, DY - 0.35, DZ1 + 0.072, 0.32, 0.16, '+z', smallCrop(0));
  box(BUTTER, DX - 0.72, DY - 0.6, DZ1 + 0.075, 0.06, 0.06, 0.02); box(LEAF, DX - 0.58, DY - 0.6, DZ1 + 0.075, 0.06, 0.06, 0.02);
  bar(STEEL, [DX + 0.9, DY + 0.9, DZ0 + 0.3], [DX + 0.9, H + 0.6, -2.2], 0.06);

  // ---- the portal gantry over the right half: one leg on the floor, one outside the right wall, the beam, hoists,
  // the hanging signboard and the mint grow-light panel
  const GZ = -0.25;
  box(IVORY, 0.84, (0.12 + 3.41) / 2, GZ, 0.28, 3.41 - 0.12, 0.46);
  box(TEAL, 0.84, 0.2, GZ, 0.4, 0.16, 0.58);
  box(IVORY, 3.785, 3.41 / 2, GZ, 0.27, 3.41, 0.46);
  box(CONC, 3.785, 0.08, GZ, 0.4, 0.16, 0.58);
  box(TEAL, 2.315, 3.565, GZ, 3.25, 0.31, 0.54);
  for (const s of [-1, 1]) bar(STEEL, [3.785, 2.9, GZ + s * 0.2], [3.4, 3.4, GZ + s * 0.2], 0.05);
  for (const x of [1.25, 3.38]) box(STEEL, x, 3.36, GZ + 0.1, 0.03, 0.1, 0.03);
  signboard(0, 2.315, 3.07, GZ + 0.07, 2.6, 0.4, '+z', IVORY);
  // grow-light panel hanging from the beam (both faces glazed), LED bars, two rods
  const PX = 2.2, PW = 2.1;
  for (const x of [PX - 0.8, PX + 0.8]) box(STEEL, x, 2.72, GZ - 0.05, 0.03, 0.4, 0.03);
  box(TEAL, PX, 1.6, GZ - 0.05, PW + 0.08, 1.9, 0.08);
  box(MINT, PX, 1.6, GZ - 0.05, PW - 0.06, 1.78, 0.1);
  crop(decal(GLASS, PX, 1.6, GZ + 0.002, PW - 0.16, 1.66, '+z'), cellCrop('grow'), 256, 256);
  crop(decal(GLASS, PX, 1.6, GZ - 0.102, PW - 0.16, 1.66, '-z'), cellCrop('green'), 256, 256);
  for (const y of [1.05, 1.6, 2.15]) box(LILAC, PX, y, GZ + 0.02, PW - 0.2, 0.04, 0.03);
  box(BUTTER, PX, 0.68, GZ + 0.02, PW - 0.2, 0.04, 0.03);

  // ---- the door bay at the entrance (front left), number plate
  const DOORX = row.entrance.x;
  doorBay(S, DOORX, { w: 0.9, h: 1.72, color: ACCENT, canopy: TEAL, canopyDepth: 0.45, cell: 'lab' });
  plate(plateCrop(0), DOORX + 0.7, 1.45, Z1, 0.24, 0.12);

  // ---- the seedling rack on its loading platform at the front (the original's), grow lights, the teal trough
  box(CONC, -0.21, 0.195, 2.35, 2.48, 0.39, 2.1, { uv: 1 });
  box(IVORY, -0.21, 0.4, 3.39, 2.5, 0.03, 0.06);
  box(TEAL, -0.21, 0.5, 3.24, 1.71, 0.23, 0.62);
  box(LEAF, -0.21, 0.63, 3.24, 1.6, 0.06, 0.5);
  for (const x of [-0.75, -0.21, 0.33]) box(BLUSH, x, 0.69, 3.24, 0.14, 0.06, 0.14);
  for (const x of [-1.295, 0.875]) for (const z of [1.4, 2.14]) box(TEAL, x, 0.39 + 1.13, z, 0.07, 2.26, 0.07);
  transform(box(TEAL, -0.21, 0, 0, 2.4, 0.05, 0.9), { rotX: 8, move: [-0.21, 2.66, 1.77] });
  [0.62, 1.42, 2.15].forEach((y, k) => {
    box(IVORY, -0.21, y, 1.77, 2.2, 0.05, 0.7);
    if (k > 0) box(LILAC, -0.21, y - 0.05, 1.77, 2.0, 0.03, 0.08);
    box(WOOD, -0.21, y + 0.07, 1.77, 2.1, 0.1, 0.56);
    for (let i = 0; i < 3; i++) box(k === 1 ? SAGE : LEAF, -0.92 + i * 0.72, y + 0.16, 1.77, 0.6, 0.1 + ((i + k) % 2) * 0.08, 0.48);
  });
  sticker(SIGN, -0.21, 0.24, 3.402, 0.5, 0.25, '+z', noteCrop(0));

  // ---- inside: the back strip under the vault (bench under the windows, shelves, a chair), the open half (a potting
  // bench, boxes, a plant), notices
  for (const x of [-1.91, -0.21, 1.49]) innerWindow(x, 1.58, Z0 + t + 0.012, 0.72, 0.62, '+z', x > 0 ? 'grow' : 'lab');
  labBench(-0.5, Z0 + t + 0.33, 2.4, '+z', ['trays', 'monitor', 'flasks']);
  chair(-0.4, -2.2, Math.PI * 0.9, NAVY);
  shelfUnit(X1 - t - 0.21, -2.3, 1.0, 1.85, '-x', { rows: 3, fill: ['plant', 'box'] });
  labBench(2.15, 0.62, 1.7, '+z', ['pots', 'trays'], { door: SKY });
  boxes(1.35, 1.35, 0.25);
  bigPlant(X1 - t - 0.3, 1.35, 0.95);
  notice(X0 + t + 0.012, 1.55, 1.0, '+x', 0);
  notice(X1 - t - 0.012, 1.55, -1.3, '-x', 4, 0.36);

  // ---- outside: the cabinet beside the gantry leg (the original's), AC, pipes, windows on the sides and back
  box(IVORY, 4.02, 0.385, -0.85, 0.47, 0.77, 0.6);
  box(TEAL, 4.0, 0.8, -0.85, 0.47, 0.06, 0.64);
  sticker(SIGN, 4.256, 0.5, -0.85, 0.4, 0.2, '+x', smallCrop(1));
  acUnit(X1, 0.7, -2.45, '+x');
  win(X1, 1.45, 0.85, 0.9, 0.7, '+x', { cell: 'lab', shutters: ACCENT });
  pipe(X1 + 0.12, -3.1, H, '+x');
  pipe(X0 - 0.12, -3.1, H, '-x');
  for (const x of [-1.91, -0.21, 1.49]) win(x, 1.58, Z0, 0.72, 0.62, '-z', { cell: x < 0 ? 'lab' : 'grow', flowers: x === -0.21 });
  plate(noteCrop(0), 0.65, 1.1, Z0, 0.4, 0.2, '-z', IVORY);
  win(X0, 1.4, -2.55, 0.9, 0.7, '-x', { cell: 'lab', shutters: ACCENT });
  for (const z of [0.95]) { box(IVORY, X0 - 0.015, 0.95, z, 0.03, 0.42, 0.6); for (let k = 0; k < 3; k++) box(TEAL, X0 - 0.035, 0.83 + k * 0.12, z, 0.02, 0.04, 0.5); }

  // street front: a bench, bins, the bike rack, plants
  bench(2.3, 2.02, '+z', 1.3);
  bins(1.55, 3.1, '+z');
  pot(-1.75, 2.05, { kind: 'flower', flower: BLUSH });

  return { ...(await finish({ wall: [246, 238, 218], wall2: [150, 200, 186], roof: [112, 172, 172], accent: [118, 190, 168], trim: P.teal, roofKind: 'siding', inner: [232, 246, 238], floor: [208, 224, 212] })), bake: { rays: 48, far: 1.2, strength: 0.5 } };
}
