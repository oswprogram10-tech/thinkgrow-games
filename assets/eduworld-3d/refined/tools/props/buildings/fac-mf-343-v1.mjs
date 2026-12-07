// 화재 내화 시험동 (fire-resistance test hall): the open hall of bundle bld011 with the original's landmark refined in
// place: the big test furnace standing in the open bay, its specimen wall facing the street in a clamped frame, the
// slab on top and the tall chimney (the building's height). Added: a burner control cabinet, thermocouple leads,
// a hose reel, extinguishers, hazard stripes and a red beacon.
import {
  finish, shell, P, box, roundedBox, cylinder, transform, cylZ, cylX, bar, place, win, innerWindow, acUnit, pipe, desk, chair, boxes, bigPlant, notice,
  bins, bench, bikeRack, extinguisher, sticker, smallCrop, noteCrop, crop, decal, cellCrop,
  WALL, WALL2, CONC, GLASS, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, PEACH, SKY, LILAC, WHITE, SAND, TRIM, SIGN, RED, ACCENT2, WOOD,
} from './_bundle-bld011.mjs';

export default async function make(row) {
  const look = { wall: [252, 234, 214], wall2: [236, 168, 140], roof: [96, 150, 166], accent: P.peach, accent2: [240, 170, 140], trim: [178, 112, 92], floor: [222, 214, 204], conc: [212, 198, 182] };
  const out = await finish(look);
  const S = shell(row, { cx: 0, sign: 2, cell: 'fire', doorColor: CLAY, canopy: TEAL, flower: BUTTER, stripe: BUTTER, tankX: -2.55 });
  const { X0, X1, Z0, Z1, zi, xl, xr } = S;

  // ---- the furnace (as the original: 3.88 x 3.10 x 1.55 block at z 0.57..2.12, specimen face at z 2.19)
  const fz0 = 0.57, fz1 = 2.12, fy0 = 0.16, fy1 = 3.26, fcz = (fz0 + fz1) / 2;
  box(CONC, 0, 0.14, fcz, 4.0, 0.04, 1.67);
  box(CONC, 0, (fy0 + fy1) / 2, fcz, 3.88, fy1 - fy0, 1.55, { uv: 1, res: 1.2 });
  // steel ribs (buckstays) around the furnace body and a top band
  for (const x of [-1.95, -0.65, 0.65, 1.95]) box(STEEL, x, (fy0 + fy1) / 2, fz0 - 0.02, 0.1, fy1 - fy0, 0.06);
  for (const x of [-1.97, 1.97]) for (const z of [fz0 + 0.35, fz1 - 0.35]) box(STEEL, x, (fy0 + fy1) / 2, z, 0.06, fy1 - fy0, 0.1);
  box(CLAY, 0, fy1 - 0.12, fcz, 3.92, 0.12, 1.59);
  box(CLAY, 0, fy0 + 0.25, fcz, 3.92, 0.1, 1.59);
  // the specimen wall in its clamping frame (the original's orange panel), a peep hole and its clamps
  box(CLAY, 0, 1.7, 2.15, 2.95, 2.33, 0.06);
  box(PEACH, 0, 1.7, 2.19, 2.79, 2.17, 0.06, { res: 0.8 });
  for (const y of [1.0, 1.7, 2.4]) box(ACCENT2, 0, y, 2.224, 2.7, 0.03, 0.01);
  for (const x of [-0.9, 0, 0.9]) box(ACCENT2, x, 1.7, 2.224, 0.03, 2.1, 0.01);
  for (const s of [-1, 1]) for (const y of [0.85, 1.7, 2.55]) { box(DARK, s * 1.42, y, 2.22, 0.14, 0.18, 0.1); box(STEEL, s * 1.42, y, 2.28, 0.05, 0.05, 0.08); }
  cylZ(DARK, 0.6, 2.25, 2.23, 0.09, 0.04, { seg: 10, res: 3 }); cylZ(BUTTER, 0.6, 2.25, 2.25, 0.06, 0.01, { seg: 10, res: 3 });
  // thermocouple leads clipped across the face, running to the control cabinet
  for (const y of [1.25, 1.95]) bar(BUTTER, [-0.9, y, 2.235], [1.5, y, 2.235], 0.015);
  bar(BUTTER, [1.5, 1.95, 2.235], [2.15, 1.25, 2.2], 0.02);
  sticker(SIGN, -0.75, 2.62, 2.225, 0.5, 0.25, '+z', smallCrop(0));
  // burners on the sides with gas lines
  for (const s of [-1, 1]) { cylX(STEEL, s * 2.04, 1.1, fcz, 0.11, 0.18, { seg: 8, res: 3 }); cylX(DARK, s * 2.13, 1.1, fcz, 0.06, 0.06, { seg: 8, res: 3 }); }
  bar(BUTTER, [2.13, 1.1, fcz], [2.4, 0.4, fcz], 0.04); bar(BUTTER, [2.4, 0.4, fcz], [2.4, 0.4, -0.8], 0.04);
  // the slab on top and the chimney (as the original: 2.02 x 0.31 x 1.86 slab, 0.68 chimney to the full height)
  box(IVORY, 0, 3.41, 1.34, 2.02, 0.31, 1.86);
  box(TRIM, 0, 3.27, 1.34, 2.08, 0.04, 1.92);
  const ch = row.h;
  cylinder(IVORY, 0, (3.565 + ch - 0.08) / 2, 1.34, 0.34, ch - 0.08 - 3.565, { seg: 14, res: 0.6 });
  for (const y of [3.75, 4.55]) cylinder(CLAY, 0, y, 1.34, 0.352, 0.12, { seg: 14, res: 10, caps: false });
  cylinder(STEEL, 0, ch - 0.04, 1.34, 0.38, 0.08, { seg: 14, res: 10 });
  cylinder(DARK, 0, ch - 0.005, 1.34, 0.26, 0.012, { seg: 14, res: 10 });
  for (let k = 0; k < 5; k++) box(STEEL, 0, 3.72 + k * 0.24, 1.34 + 0.37, 0.24, 0.025, 0.04);
  for (const s of [-1, 1]) box(STEEL, s * 0.13, 4.2, 1.34 + 0.37, 0.025, 1.1, 0.04);
  // a red beacon on the slab
  box(DARK, 0.75, 3.6, 1.95, 0.12, 0.06, 0.12); cylinder(RED, 0.75, 3.7, 1.95, 0.07, 0.14, { seg: 8, res: 3, bevel: 0.03 });

  // ---- hazard stripes on the floor in front of the furnace
  for (let k = 0; k < 9; k++) box(k % 2 ? DARK : BUTTER, -1.6 + k * 0.4, 0.135, 2.4, 0.4, 0.006, 0.12);
  // ---- the burner control cabinet with a temperature screen (right of the furnace)
  box(IVORY, 2.6, 0.95, 1.6, 0.9, 1.65, 0.55);
  box(NAVY, 2.6, 1.35, 1.88, 0.66, 0.46, 0.02);
  crop(decal(GLASS, 2.6, 1.35, 1.895, 0.6, 0.4, '+z'), cellCrop('fire'), 256, 256);
  for (let k = 0; k < 4; k++) box([RED, BUTTER, MINT, RED][k], 2.36 + k * 0.16, 0.95, 1.885, 0.08, 0.08, 0.02);
  box(STEEL, 2.6, 0.5, 1.885, 0.7, 0.4, 0.01);
  box(TRIM, 2.6, 1.8, 1.6, 0.94, 0.05, 0.59);
  chair(2.6, 2.25, 0, CLAY);
  // ---- back of the hall: specimen panels leaning on the wall, a desk, chart, hose reel, extinguishers
  for (let k = 0; k < 3; k++) transform(box([SAND, PEACH, IVORY][k], 0, 0, 0, 1.0, 1.6, 0.08), { rotX: -8, move: [-2.4, 0.93, -2.45 + k * 0.14] });
  desk(0.2, zi + 0.32, 1.4, '+z', { cell: 'fire', monitors: 1 });
  chair(0.25, -1.8, 170, CLAY);
  notice(1.5, 1.45, zi + 0.012, '+z', 2, 0.44);
  // a red hose reel cabinet on the right inner wall
  box(RED, xr - 0.1, 1.2, -0.9, 0.18, 0.8, 0.6); box(WHITE, xr - 0.195, 1.35, -0.9, 0.01, 0.2, 0.44);
  cylX(DARK, xr - 0.2, 1.05, -0.9, 0.2, 0.06, { seg: 12, res: 3 });
  extinguisher(xr - 0.25, -0.35); extinguisher(xr - 0.25, -0.15);
  extinguisher(-1.4, 2.4);
  bigPlant(xr - 0.4, -2.35, 0.9);
  boxes(-0.9, -1.0, 15);

  // ---- outside: side windows, drainpipes, AC unit on the back, street life
  win(X1, 2.0, -1.6, 0.8, 0.7, '+x', { cell: 'fire', frame: NAVY, sill: 0.07 });
  win(X0, 2.0, -1.6, 0.8, 0.7, '-x', { cell: 'ctrl', frame: NAVY, sill: 0.07 });
  innerWindow(xl, 2.0, -1.6, 0.8, 0.7, '+x', 'fire');
  acUnit(2.4, 3.27, -0.75, '+z', true);
  bench(3.0, Z1 + 0.25, '+z', 0.9);
  bins(-0.8, Z1 + 0.26, '+z');
  return out;
}
