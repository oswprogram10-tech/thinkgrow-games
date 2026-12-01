// 우주 열진공 챔버동 (space thermal-vacuum chamber hall): the original's open diorama: floor slab, back wall, two
// full-depth side walls, a shallow barrel-vault roof over the back strip (crown in the middle, eaves on the side walls),
// no front wall. Its landmarks stay in place: the tall round tank by the left wall (pushing out through it) with its
// two bands and teal lid, the smaller pump drum beside it, and the big horizontal chamber on its plinth by the right
// wall with the teal door ring facing the street. Refined: lilac render, standing-seam vault with an ivory edge and
// gables, the chamber's round door with a porthole and bolts, gauges and pipes, the signboard hanging from the vault
// edge, a bench and shelf in the back room, windows with shutters, pipes, vents, bins, AC unit and plants.
import {
  P, finish, box, cylinder, cylZ, transform, place, bar, win, plate, plateCrop, smallCrop, noteCrop, sticker, crop, cellCrop, decal, signboard,
  acUnit, awning, pipe, vent, pot, bins, vault, poly,
  WALL, WALL2, CONC, GLASS, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, SAND, INNER, PEACH, LILAC,
} from './_bundle-bld013.mjs';
import { openShell, doorBay, innerWindow, tube, labBench, chair, boxes, bigPlant, notice, shelfUnit } from './_bundle-bld013-open.mjs';

export default async function make(row) {
  const X0 = -3.66, X1 = 3.74, Z0 = -2.64, Z1 = 2.36, H = 2.32, ZR = -0.24, t = 0.18, cx = 0.04;
  const S = openShell({ X0, X1, Z0, Z1, H, dado: SKY, rail: false });

  // ---- the barrel vault over the back strip (the original's): seamed slabs, an ivory front edge, gables
  const V = vault(ROOF, cx, 2.95, 3.7, 0.75, Z0, ZR, { n: 12, slab: 0.1, uv: 1.2 });
  vault(IVORY, cx, 2.95, 3.7, 0.75, ZR - 0.05, ZR + 0.02, { n: 12, slab: 0.13 });
  for (const i of [1, 2, 3, 5, 6, 7]) { const x = cx - 3.0 + i * 0.75, y = V.yAt(x); box(TRIM, x, y - 0.005, (Z0 + ZR) / 2, 0.03, 0.03, ZR - Z0); }
  const arc = []; for (let i = 0; i <= 16; i++) { const x = X0 + 0.2 + ((X1 - X0 - 0.4) * i) / 16, y = V.yAt(x) - 0.1; if (y > H + 0.01) arc.push([x, y]); }
  const gx0 = arc[0][0], gx1 = arc[arc.length - 1][0];
  poly(WALL, [[gx0, H], [gx1, H], ...arc.slice().reverse()], Z0 - 0.001, -1);
  poly(INNER, [[gx0, H], [gx1, H], ...arc.slice().reverse()], Z0 + t + 0.013, 1);
  box(WALL, cx, H + 0.06, Z0 + t / 2, gx1 - gx0, 0.12, t);
  for (const x of [-1.2, 1.3]) tube(x, V.yAt(x) - 0.1, -1.4, 1.0, 'z');
  for (const x of [-2.4, 2.5]) vent(x, V.yAt(x) - 0.04, -1.5, 0.2);

  // the signboard hanging from the vault's front edge on two rods
  for (const x of [cx - 1.2, cx + 1.2]) box(STEEL, x, (V.yAt(x) + 2.62) / 2, ZR - 0.01, 0.03, V.yAt(x) - 2.62, 0.03);
  signboard(2, cx, 2.42, ZR - 0.02, 2.9, 0.38, '+z', NAVY);

  // ---- the tall round tank by the left wall (the original's): concrete plinth, ivory body, two teal bands, lid,
  // gauge, ladder rungs and the frost-blue label band
  const AX = -2.71, AZ = 0.04;
  cylinder(CONC, AX, 0.095, AZ, 1.145, 0.19, { seg: 18, res: 10 });
  cylinder(IVORY, AX, 1.35, AZ, 1.025, 2.32, { seg: 18, res: 0.8 });
  for (const y of [0.7, 1.7]) cylinder(TEAL, AX, y, AZ, 1.05, 0.08, { seg: 18, res: 10, caps: false });
  cylinder(SKY, AX, 1.2, AZ, 1.035, 0.3, { seg: 18, res: 10, caps: false });
  cylinder(TEAL, AX, 2.565, AZ, 0.94, 0.11, { seg: 18, res: 10 });
  cylinder(STEEL, AX + 0.3, 2.65, AZ + 0.2, 0.12, 0.06, { seg: 8, res: 10 });
  sticker(SIGN, AX + 0.36, 1.2, AZ + 1.04, 0.44, 0.22, '+z', noteCrop(3));
  box(NAVY, AX + 0.62, 2.05, AZ + 0.83, 0.2, 0.2, 0.04); box(WHITE, AX + 0.62, 2.05, AZ + 0.853, 0.15, 0.15, 0.005);
  // the pump drum beside it (the original's): base, body, band, lid, a pipe over to the chamber
  const BX = -1.39, BZ = 0.51;
  cylinder(CONC, BX, 0.095, BZ, 0.59, 0.19, { seg: 12, res: 10 });
  cylinder(PEACH, BX, 0.965, BZ, 0.465, 1.55, { seg: 12, res: 0.8 });
  cylinder(TEAL, BX, 0.7, BZ, 0.49, 0.08, { seg: 12, res: 10, caps: false });
  cylinder(TEAL, BX, 1.795, BZ, 0.43, 0.11, { seg: 12, res: 10 });
  box(NAVY, BX, 1.25, BZ + 0.47, 0.3, 0.24, 0.03); box(BUTTER, BX - 0.07, 1.25, BZ + 0.488, 0.06, 0.06, 0.01); box(LEAF, BX + 0.07, 1.25, BZ + 0.488, 0.06, 0.06, 0.01);
  bar(STEEL, [BX, 1.85, BZ], [BX, 2.05, BZ], 0.07);
  bar(STEEL, [BX, 2.05, BZ], [1.6, 2.05, BZ], 0.07);
  bar(STEEL, [AX + 0.6, 2.2, AZ], [BX - 0.3, 1.5, BZ], 0.06);

  // ---- the horizontal chamber on its plinth by the right wall (the original's): ivory shell along z with seams, the
  // teal door ring facing the street, the round door with a porthole and bolts, a hinge, gauges on top
  const CX = 2.57, CY = 1.55, CR = 1.24, CZ0 = -0.5, CZ1 = 1.36;
  box(CONC, CX, 0.195, 0.43, 2.17, 0.39, 2.01, { uv: 1.2 });
  box(BUTTER, CX, 0.38, 1.435, 2.17, 0.02, 0.01);
  for (const z of [0.0, 0.9]) { box(TEAL, CX - 0.75, 0.55, z, 0.2, 0.34, 0.24); box(TEAL, CX + 0.75, 0.55, z, 0.2, 0.34, 0.24); }
  cylZ(IVORY, CX, CY, (CZ0 + CZ1) / 2, CR, CZ1 - CZ0, { seg: 20, res: 3 });
  for (const z of [CZ0 + 0.5, CZ0 + 1.1]) cylZ(WHITE, CX, CY, z, CR + 0.015, 0.05, { seg: 20, res: 3, caps: false });
  cylZ(TEAL, CX, CY, CZ1 + 0.0, 1.285, 0.15, { seg: 20, res: 3, caps: false });
  cylZ(LILAC, CX, CY, CZ1 + 0.06, 1.1, 0.1, { seg: 20, res: 3 });
  cylZ(NAVY, CX, CY + 0.1, CZ1 + 0.12, 0.36, 0.04, { seg: 12, res: 10 });
  crop(decal(GLASS, CX, CY + 0.1, CZ1 + 0.142, 0.52, 0.52, '+z'), cellCrop('space'), 256, 256);
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; box(STEEL, CX + Math.cos(a) * 0.98, CY + Math.sin(a) * 0.98, CZ1 + 0.12, 0.07, 0.07, 0.04); }
  box(STEEL, CX - 1.12, CY, CZ1 + 0.1, 0.14, 0.5, 0.12);
  box(STEEL, CX + 0.55, CY - 0.45, CZ1 + 0.13, 0.32, 0.06, 0.06);
  sticker(SIGN, CX, CY - 0.62, CZ1 + 0.112, 0.4, 0.2, '+z', noteCrop(3));
  for (const [dz, m] of [[0.1, SKY], [0.6, BUTTER]]) { cylinder(STEEL, CX - 0.3, CY + CR + 0.0, dz, 0.035, 0.12, { seg: 6, res: 10 }); cylZ(m, CX - 0.3, CY + CR + 0.07, dz, 0.07, 0.04, { seg: 10, res: 10 }); }

  // ---- the door bay at the entrance (front left): plate, notice
  const DOORX = row.entrance.x;
  doorBay(S, DOORX, { w: 0.9, h: 1.75, color: NAVY, canopy: ACCENT, canopyDepth: 0.45, cell: 'space' });
  plate(plateCrop(2), DOORX + 0.62, 1.4, Z1, 0.2, 0.1);

  // ---- the back room: bench under the windows, shelf, chair, notices, plant, boxes
  for (const [x, c] of [[-1.66, 'space'], [0.04, 'lab'], [1.75, 'space']]) innerWindow(x, 1.57, Z0 + t + 0.012, 0.7, 0.6, '+z', c);
  labBench(-0.5, Z0 + t + 0.33, 2.3, '+z', ['monitor', 'flasks'], { door: TEAL, h: 0.86 });
  chair(-0.6, -1.65, Math.PI * 1.1, ACCENT);
  shelfUnit(2.75, Z0 + t + 0.22, 1.0, 1.6, '+z', { rows: 4, fill: ['box', 'binder', 'jar'] });
  notice(X0 + t + 0.012, 1.6, -1.6, '+x', 0, 0.4);
  bigPlant(0.6, 1.75, 0.9);
  boxes(0.75, 0.6, 0.5);

  // ---- outside: back windows, pipes, side window, bins, AC, plants
  for (const [x, c] of [[-1.66, 'space'], [0.04, 'lab'], [1.75, 'space']]) win(x, 1.57, Z0, 0.7, 0.6, '-z', { cell: c, shutters: x !== 0.04 ? ACCENT : null, sill: 0.1 });
  awning(0.04, 1.57 + 0.36, Z0, 0.9, 0.19, '-z', [ACCENT, WHITE], 24);
  plate(plateCrop(2), -2.8, 1.6, Z0, 0.24, 0.12, '-z');
  plate(noteCrop(0), 0.9, 1.0, Z0, 0.4, 0.2, '-z', IVORY);
  win(X1, 1.6, -1.6, 0.6, 0.6, '+x', { cell: 'lab', shutters: ACCENT, sill: 0.08 });
  pipe(X0 + 0.32, Z0, H, '-z');
  pipe(X1 - 0.32, Z0, H, '-z');
  for (const q of bins(3.0, 1.95, '+z').flat()) transform(q, { move: [0, 0.12, 0] });
  acUnit(0.3, 0, 2.5, '+z', true);
  pot(DOORX - 0.7, 2.62, { kind: 'flower', flower: BLUSH, r: 0.14 });
  pot(DOORX + 0.7, 2.62, { kind: 'bush', r: 0.13 });
  pot(1.15, 2.62, { kind: 'tall', r: 0.13 });

  return { ...(await finish({ wall: [204, 188, 234], wall2: [98, 108, 160], roof: [84, 136, 172], accent: [236, 140, 110], trim: P.navy, roofKind: 'siding', inner: [250, 248, 240], floor: [214, 216, 228], conc: [214, 206, 190] })), bake: { rays: 48, far: 1.2, strength: 0.42 } };
}
