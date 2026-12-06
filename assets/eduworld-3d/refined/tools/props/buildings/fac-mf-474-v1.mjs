// 폭풍해일 수문 실험동 (storm-surge floodgate test hall): the original's long, low open diorama: floor slab, back wall,
// two full-depth side walls, a flat roof slab over the back strip, no front wall. Its pieces stay in place: the wave
// tank on the left (concrete base, water, ivory rim walls, the teal carriage beam across it) and the tall floodgate
// on the right (two ivory posts, the teal lintel that is the building's highest point, the mint gate leaf, the teal
// motor box outside the right wall). Refined: sky-blue render, waves and a wave paddle in the tank with a beach, a
// model seawall and houses, a glass front with the waves; the gate leaf with ribs and seals in a water channel, a
// hoist drum with cables, a water-level scale and a warning lamp; a rooftop signboard and water tank, door bay,
// windows with shutters, pipes, AC unit, bins, bench and plants.
import {
  P, finish, box, cylinder, cylZ, transform, bar, win, plate, plateCrop, signCrop, smallCrop, noteCrop, sticker, crop, cellCrop, decal, signboard,
  acUnit, pipe, vent, pot, bins, bench, waterTank,
  CONC, GLASS, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, SAND, HAZARD, PEACH,
} from './_bundle-bld016.mjs';
import { openShell, doorBay, innerWindow, tube, labBench, chair, notice, shelfUnit } from './_bundle-bld016-open.mjs';

export default async function make(row) {
  const X0 = -5.09, X1 = 4.91, Z0 = -2.55, Z1 = 2.26, H = 2.02, ZR = -0.24, t = 0.18, cx = -0.09;
  const S = openShell({ X0, X1, Z0, Z1, H, dado: MINT, rail: false });

  // ---- the flat roof slab over the back strip (the original's), ivory edges; a rooftop signboard and water tank
  box(ROOF, cx, 2.1, (Z0 + ZR) / 2, 10.18, 0.16, ZR - Z0, { uv: 1.2, res: 1.5 });
  box(IVORY, cx, 2.1, ZR + 0.02, 10.22, 0.18, 0.05);
  box(IVORY, cx, 2.1, Z0 - 0.02, 10.22, 0.18, 0.05);
  for (const x of [-3.4, -0.6]) { box(STEEL, x, 2.36, -0.45, 0.06, 0.36, 0.06); bar(STEEL, [x, 2.3, -0.45], [x, 2.19, -1.0], 0.04); }
  signboard(3, -2.0, 2.72, -0.42, 3.4, 0.46, '+z', NAVY);
  sticker(SIGN, -2.0, 2.72, -0.42 - 0.002, 3.4, 0.46, '-z', signCrop(3));
  waterTank(-4.2, 2.18, -1.5, 0.38, 0.6, SKY);
  vent(0.9, 2.18, -1.6, 0.3);
  vent(2.4, 2.18, -2.0, 0.24);
  for (const x of [-3.9, -1.5, 0.9, 3.3]) tube(x, 2.02, -1.4, 0.9, 'z');

  // ---- the wave tank on the left (the original's): concrete base, ivory rim walls, water with wave crests, the
  // wave paddle at the far end, a beach with a model seawall and houses at the near end, the teal carriage beam
  const TX = -3.81, TZ = 0.04;
  box(CONC, TX, 0.11, TZ, 2.91, 0.22, 2.29, { uv: 1 });
  box(TEAL, TX, 0.5, TZ, 2.63, 0.48, 2.02);
  box(SKY, TX, 0.745, TZ, 2.5, 0.01, 1.86);
  for (let i = 0; i < 4; i++) { box(WHITE, TX - 0.95 + i * 0.5, 0.765, TZ, 0.07, 0.04, 1.84); box(TEAL, TX - 0.8 + i * 0.5, 0.755, TZ, 0.18, 0.02, 1.84); }
  for (const x of [-5.12, -2.49]) box(IVORY, x, 0.49, TZ - 0.01, 0.19, 0.54, 2.02);
  box(IVORY, TX, 0.49, -0.97, 2.63, 0.54, 0.19);
  box(IVORY, TX, 0.49, 1.04, 2.63, 0.54, 0.19);
  crop(decal(GLASS, TX, 0.48, 1.137, 2.4, 0.4, '+z'), cellCrop('wave'), 256, 256);
  for (const x of [-4.4, -3.8, -3.2]) box(IVORY, x, 0.48, 1.14, 0.05, 0.46, 0.02);
  box(NAVY, -4.95, 0.86, TZ, 0.08, 0.3, 1.86);
  for (const z of [-0.6, 0.6]) bar(STEEL, [-4.92, 0.95, TZ + z], [-4.6, 0.77, TZ + z], 0.03);
  const beach = box(SAND, 0, 0, 0, 0.7, 0.06, 1.86); transform(beach, { rotZ: -14, move: [-2.95, 0.8, TZ] });
  box(IVORY, -2.72, 0.92, TZ, 0.08, 0.16, 1.86);
  for (const [z, m] of [[-0.55, PEACH], [0.0, BUTTER], [0.55, BLUSH]]) { box(m, -2.62, 0.84 + 0.12, TZ + z, 0.12, 0.1, 0.14); box(ACCENT, -2.62, 1.04, TZ + z, 0.14, 0.05, 0.16); }
  box(TEAL, TX, 0.91, TZ, 2.79, 0.12, 0.26);
  box(HAZARD, TX, 0.91, TZ + 0.135, 2.79, 0.06, 0.01);
  box(NAVY, -3.3, 0.8, TZ, 0.24, 0.12, 0.3);
  cylinder(STEEL, -3.3, 0.7, TZ, 0.02, 0.2, { seg: 6, res: 10 });
  for (const x of [-5.12, -2.49]) box(TEAL, x, 0.86, TZ, 0.2, 0.16, 0.3);
  sticker(SIGN, -2.49, 0.45, 0.6, 0.44, 0.22, '+x', noteCrop(3));

  // ---- the floodgate on the right (the original's): ivory posts with a ladder and a level scale, the teal lintel
  // with a hoist drum, cables and a warning lamp, the mint gate leaf with ribs and seals, a water channel under it,
  // the teal motor box outside the right wall
  const GX = 3.32, GZ = 0.41;
  box(CONC, GX, 0.16, GZ, 2.6, 0.08, 1.9);
  box(SKY, GX, 0.205, GZ, 2.4, 0.02, 1.7);
  for (const s of [-1, 1]) box(IVORY, GX + s * 1.3, 0.24, GZ, 0.12, 0.2, 1.9);
  for (const x of [1.85, 4.8]) { box(IVORY, x, 1.705, GZ, 0.28, 3.41, 0.47); box(STEEL, x + (x < GX ? 0.16 : -0.16), 1.6, GZ, 0.04, 2.6, 0.12); }
  box(TEAL, GX, 3.57, GZ, 3.25, 0.31, 0.54);
  box(IVORY, GX, 3.415, GZ, 3.15, 0.04, 0.58);
  box(MINT, GX, 1.55, GZ, 2.48, 2.01, 0.16);
  for (const y of [0.85, 1.35, 1.85, 2.35]) box(TEAL, GX, y, GZ + 0.1, 2.44, 0.07, 0.05);
  for (const x of [-0.8, 0, 0.8]) box(TEAL, GX + x, 1.55, GZ + 0.1, 0.07, 1.95, 0.05);
  box(DARK, GX, 0.56, GZ, 2.48, 0.04, 0.18);
  cylinder(STEEL, GX, 3.2, GZ - 0.05, 0.14, 1.6, { seg: 10, res: 10, axis: 'x' });
  for (const s of [-1, 1]) { box(NAVY, GX + s * 0.9, 3.2, GZ - 0.05, 0.05, 0.36, 0.36); box(DARK, GX + s * 0.55, 2.88, GZ - 0.05, 0.02, 0.62, 0.02); }
  box(NAVY, GX + 1.05, 3.04, GZ - 0.05, 0.35, 0.26, 0.3);
  cylinder(ACCENT, 1.85, 3.5, GZ + 0.2, 0.07, 0.1, { seg: 8, res: 10 });
  box(BUTTER, 1.85, 3.6, GZ + 0.2, 0.09, 0.08, 0.09);
  // the water-level scale on the left post and the ladder rungs on the right post
  box(WHITE, 1.85, 1.3, GZ + 0.24, 0.16, 1.8, 0.01);
  for (let i = 0; i < 9; i++) box(i % 2 ? NAVY : ACCENT, 1.82, 0.5 + i * 0.2, GZ + 0.25, i % 2 ? 0.06 : 0.1, 0.03, 0.01);
  for (const s of [-1, 1]) box(STEEL, 4.8 + s * 0.12, 1.7, GZ + 0.32, 0.03, 2.9, 0.03);
  for (let i = 0; i < 9; i++) box(STEEL, 4.8, 0.5 + i * 0.32, GZ + 0.32, 0.24, 0.03, 0.03);
  sticker(SIGN, GX, 3.57, GZ + 0.272, 0.5, 0.25, '+z', smallCrop(0));
  // the motor box outside the right wall (the original's) with a vent grille and a conduit
  box(TEAL, 5.03, 0.39, GZ, 0.47, 0.77, 0.47);
  box(DARK, 5.03, 0.5, GZ + 0.236, 0.3, 0.3, 0.01);
  box(BUTTER, 5.15, 0.68, GZ + 0.236, 0.06, 0.06, 0.01);
  bar(STEEL, [4.95, 0.78, GZ], [4.95, 1.8, GZ], 0.06);

  // sandbags by the gate, a hazard line round the test area, a pump with its hose to the tank
  for (const [x, y, z] of [[1.0, 0.2, 1.75], [1.42, 0.2, 1.75], [0.58, 0.2, 1.75], [0.8, 0.36, 1.75], [1.22, 0.36, 1.75], [1.0, 0.52, 1.75]]) box(SAND, x, y, z, 0.4, 0.16, 0.3);
  box(HAZARD, GX, 0.125, GZ + 1.1, 3.0, 0.01, 0.06);
  box(HAZARD, 1.75 - 0.3, 0.125, GZ + 0.2, 0.06, 0.01, 1.8);
  box(NAVY, -1.75, 0.35, 0.6, 0.5, 0.46, 0.4);
  cylinder(SKY, -1.75, 0.82, 0.6, 0.18, 0.5, { seg: 10, res: 10 });
  box(BUTTER, -1.55, 0.45, 0.805, 0.06, 0.06, 0.01);
  bar(DARK, [-1.95, 0.4, 0.6], [-2.4, 0.72, 0.6], 0.06);
  sticker(SIGN, -1.75, 0.35, 0.802, 0.36, 0.18, '+z', smallCrop(0));

  // ---- the back room under the roof: inside windows, control desk, shelf, notice
  for (const [x, c] of [[-2.39, 'wave'], [-0.09, 'lab'], [2.21, 'wave']]) innerWindow(x, 1.41, Z0 + t + 0.012, 0.7, 0.6, '+z', c);
  labBench(-0.6, Z0 + t + 0.33, 2.0, '+z', ['monitor', 'flasks'], { door: TEAL, h: 0.8 });
  chair(-0.7, -1.4, Math.PI * 1.05, ACCENT);
  shelfUnit(1.1, Z0 + t + 0.22, 1.0, 1.4, '+z', { rows: 3, fill: ['binder', 'box'] });
  notice(X1 - t - 0.012, 1.3, -1.6, '-x', 3, 0.4);
  notice(X0 + t + 0.012, 1.4, -1.9, '+x', 1, 0.4);

  // ---- the door bay at the entrance (front left): plate, plants; a bench and bins along the front
  const DX = row.entrance.x;
  doorBay(S, DX, { w: 0.9, h: 1.6, color: NAVY, canopy: ACCENT, canopyDepth: 0.45, cell: 'wave' });
  plate(plateCrop(3), DX + 0.66, 1.3, Z1, 0.22, 0.11);
  pot(DX - 0.72, 2.55, { kind: 'flower', flower: BLUSH, r: 0.14 });
  pot(DX + 0.75, 2.55, { kind: 'tall', r: 0.13 });
  bench(0.2, 2.45, '+z', 1.4);
  bins(-1.5, 2.45, '+z');

  // ---- outside: back windows with shutters, plates, pipes, side window, AC, plants
  for (const [x, c] of [[-2.39, 'wave'], [-0.09, 'lab'], [2.21, 'wave']]) win(x, 1.41, Z0, 0.7, 0.6, '-z', { cell: c, shutters: x !== -0.09 ? ACCENT : null, sill: 0.12 });
  plate(plateCrop(3), -4.0, 1.4, Z0, 0.24, 0.12, '-z');
  plate(noteCrop(3), 1.1, 0.8, Z0, 0.4, 0.2, '-z', IVORY);
  win(X0, 1.4, -1.5, 0.6, 0.5, '-x', { cell: 'coil', shutters: ACCENT, sill: 0.08 });
  pipe(X0 + 0.3, Z0, H + 0.1, '-z');
  pipe(X1 - 0.3, Z0, H + 0.1, '-z');
  pipe(-1.2, Z0, H + 0.1, '-z');
  acUnit(3.6, 0, Z0, '-z', true);
  pot(-3.2, Z0 - 0.25, { kind: 'bush', r: 0.15 });

  return { ...(await finish({ wall: [168, 204, 232], wall2: [84, 108, 150], roof: [82, 118, 156], accent: [236, 126, 100], trim: P.navy, roofKind: 'siding', inner: [250, 250, 242], floor: [212, 214, 206], conc: [214, 206, 190] })), bake: { rays: 48, far: 1.2, strength: 0.42 } };
}
