// 대형 지진 진동대 실험동 (large shake-table lab): the original's open diorama: floor slab, back wall, two full-depth
// side walls, a flat roof slab over the back strip with the raised clerestory lantern, no front wall. Its pieces stay
// in place: the hydraulic unit with the round porthole on its teal base by the left wall (its tall panel and base
// pushing out through the wall), the box shelf on its plinth by the right wall with the teal step in front. Refined:
// peach render with a blue base, the shake table itself in the open middle (pit, teal platform, a three-storey scale
// model with braces and sensors, hoses to the hydraulic unit, a camera on a tripod), the signboard on the fascia over
// the back room, a seismograph desk and drum recorder inside.
import {
  P, finish, box, cylinder, cylZ, transform, place, bar, win, plate, plateCrop, smallCrop, noteCrop, sticker, crop, cellCrop, decal, signboard,
  acUnit, pipe, waterTank, vent, pot, bench, planter,
  WALL, WALL2, CONC, GLASS, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, SAND, PEACH, INNER,
} from './_bundle-bld007.mjs';
import { openShell, doorBay, innerWindow, tube, labBench, chair, boxes, bigPlant, notice, lantern } from './_bundle-bld007-open.mjs';

export default async function make(row) {
  const X0 = -3.47, X1 = 3.53, Z0 = -2.89, Z1 = 2.61, H = 3.12, ZR = -0.25, t = 0.18, cx = 0.03;
  const S = openShell({ X0, X1, Z0, Z1, H, dado: PEACH });
  const W = S.W;

  // ---- the roof slab over the back strip, ceiling, fascia with the signboard, tube lights
  box(ROOF, cx, H + 0.075, (Z0 + ZR) / 2, 7.18, 0.15, ZR - Z0 + 0.02, { res: 1.2 });
  box(TRIM, cx, H + 0.075, ZR + 0.01, 7.2, 0.15, 0.04);
  box(INNER, cx, H - 0.03, (Z0 + t + ZR) / 2, W - 2 * t, 0.04, ZR - Z0 - t);
  box(WALL, cx, 2.86, ZR - 0.07, W - 2 * t, 0.48, 0.14, { uv: 1.5 });
  box(IVORY, cx, 2.6, ZR - 0.07, W - 2 * t, 0.04, 0.18);
  signboard(1, 0.35, 2.86, ZR, 3.3, 0.4, '+z', NAVY);
  for (const x of [-2.6, 2.75]) box(BUTTER, x, 2.86, ZR + 0.02, 0.14, 0.14, 0.04);
  for (const x of [-2.2, -0.6, 1.0, 2.5]) box(BUTTER, x, 2.565, ZR - 0.07, 0.5, 0.03, 0.06);
  for (const x of [-1.9, 0.0, 1.9]) tube(x, H - 0.05, -1.55, 1.0);

  // the clerestory lantern, water tank, AC unit and a vent on the slab
  lantern({ cx, LX: 1.575, LZ0: -2.55, LZ1: -0.61, LY0: H + 0.15, LY1: 3.72, capW: 3.5, capD: 2.24, capZ: -1.58, capT: 0.12, cells: ['quake', 'lab'], core: PEACH });
  waterTank(2.7, H + 0.15, -1.55, 0.34, 0.2, SKY);
  acUnit(-2.6, H + 0.15, -1.5, '+z', true);
  vent(-2.0, H + 0.15, -2.5, 0.24);

  // ---- the hydraulic unit by the left wall (the original's): teal base pushing out through the wall, the white
  // cabinet with its round porthole, the tall gauge panel, hoses to the shake table
  box(TEAL, -2.57, 0.31, 0.06, 2.17, 0.62, 1.7, { uv: 1.5 });
  box(IVORY, -2.57, 0.63, 0.06, 2.21, 0.04, 1.74);
  box(WHITE, -2.11, 1.13, 0.06, 1.09, 1.0, 1.01);
  box(TRIM, -2.11, 1.645, 0.06, 1.13, 0.05, 1.05);
  cylZ(NAVY, -2.11, 1.2, 0.58, 0.34, 0.06, { seg: 16, res: 3 });
  crop(decal(GLASS, -2.11, 1.2, 0.612, 0.48, 0.48, '+z'), cellCrop('lab'), 256, 256);
  box(STEEL, -1.83, 1.2, 0.63, 0.04, 0.2, 0.04);
  box(IVORY, -3.27, 1.47, 0.06, 0.46, 1.71, 1.24);
  for (const [y, m] of [[1.95, BUTTER], [1.65, LEAF]]) cylZ(m, -3.08, y, 0.69, 0.1, 0.03, { seg: 10, res: 3 });
  sticker(SIGN, -3.12, 1.25, 0.682, 0.36, 0.18, '+z', smallCrop(1));
  box(ACCENT, -3.04, 0.95, 0.685, 0.08, 0.08, 0.02);
  for (const dz of [-0.2, 0.2]) { bar(DARK, [-1.62, 0.5, 0.06 + dz], [-1.1, 0.16, 0.6 + dz], 0.05); bar(DARK, [-1.1, 0.16, 0.6 + dz], [-0.78, 0.2, 0.75 + dz], 0.05); }

  // ---- the shake table in the open middle: pit with a safety border, actuators, teal platform, scale model
  const TX = 0.15, TZ = 1.05, TW = 1.9, TD = 1.6;
  box(DARK, TX, 0.125, TZ, TW + 0.24, 0.01, TD + 0.24);
  for (const s of [-1, 1]) { box(BUTTER, TX, 0.128, TZ + s * (TD / 2 + 0.2), TW + 0.56, 0.01, 0.1); box(BUTTER, TX + s * (TW / 2 + 0.2), 0.128, TZ, 0.1, 0.01, TD + 0.5); }
  for (const s of [-1, 1]) { box(STEEL, TX + s * 0.6, 0.19, TZ, 0.3, 0.12, TD - 0.3); cylinder(STEEL, TX + s * (TW / 2 + 0.08), 0.24, TZ, 0.08, 0.2, { seg: 8, res: 10 }); }
  box(TEAL, TX, 0.3, TZ, TW, 0.16, TD);
  box(STEEL, TX, 0.385, TZ, TW - 0.1, 0.01, TD - 0.1);
  for (let i = 0; i < 4; i++) box(TRIM, TX - TW / 2 + 0.24 + i * 0.47, 0.392, TZ, 0.03, 0.005, TD - 0.14);
  // the three-storey scale model: columns, slabs with weights and sensors, cross braces on the lower storey, a flag
  const MX = TX - 0.1, MZ = TZ - 0.05, MW = 1.0, MD = 0.8, FL = [0.42, 0.9, 1.38, 1.86];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(IVORY, MX + sx * (MW / 2 - 0.04), 1.15, MZ + sz * (MD / 2 - 0.04), 0.07, 1.48, 0.07);
  FL.forEach((y, i) => {
    box(i === 0 ? NAVY : WHITE, MX, y, MZ, MW, 0.05, MD);
    if (i > 0) { box(SAND, MX - 0.2, y + 0.08, MZ, 0.24, 0.12, 0.24); box(SAND, MX + 0.22, y + 0.08, MZ + 0.1, 0.24, 0.12, 0.24); box(BUTTER, MX + MW / 2 - 0.08, y + 0.04, MZ + MD / 2 - 0.06, 0.06, 0.04, 0.06); }
  });
  for (const s of [-1, 1]) bar(ACCENT, [MX - MW / 2 + 0.05, 0.45, MZ + s * (MD / 2 - 0.02)], [MX + MW / 2 - 0.05, 0.88, MZ + s * (MD / 2 - 0.02)], 0.035);
  bar(ACCENT, [MX - MW / 2 + 0.02, 0.45, MZ + MD / 2 - 0.05], [MX - MW / 2 + 0.02, 0.88, MZ - MD / 2 + 0.05], 0.035);
  box(STEEL, MX + 0.3, 2.06, MZ, 0.02, 0.35, 0.02); box(ACCENT, MX + 0.39, 2.17, MZ, 0.18, 0.12, 0.01);
  sticker(SIGN, TX + 0.55, 0.3, TZ + TD / 2 + 0.002, 0.5, 0.12, '+z', smallCrop(1));
  // a camera on a tripod watching the model, a cable reel
  const CX = 1.65, CZ = 2.05;
  for (let k = 0; k < 3; k++) { const a = (k * 2 * Math.PI) / 3 + 0.4; bar(STEEL, [CX + Math.cos(a) * 0.3, 0.12, CZ + Math.sin(a) * 0.3], [CX, 1.25, CZ], 0.03); }
  box(NAVY, CX, 1.36, CZ, 0.26, 0.2, 0.34); cylZ(DARK, CX - 0.02, 1.36, CZ - 0.22, 0.08, 0.12, { seg: 8, res: 1 });
  box(ACCENT, CX + 0.08, 1.49, CZ + 0.06, 0.06, 0.04, 0.06);

  // ---- the box shelf on its plinth by the right wall (the original's) with the teal step in front
  box(CONC, 2.42, 0.195, 0.49, 2.48, 0.39, 2.01, { uv: 1 });
  box(IVORY, 2.42, 0.4, 0.49, 2.5, 0.03, 2.03);
  box(TEAL, 2.42, 0.5, 1.42, 1.7, 0.2, 0.62);
  box(BUTTER, 2.42, 0.605, 1.72, 1.7, 0.012, 0.05);
  const SX0 = 1.33, SX1 = 3.3, SZ = -0.05;
  for (const x of [SX0, SX1]) box(TEAL, x, 0.4 + 1.2, SZ, 0.08, 2.4, 0.93);
  [0.48, 1.32, 2.16].forEach((y, r) => {
    box(IVORY, (SX0 + SX1) / 2, y, SZ, SX1 - SX0, 0.06, 0.93);
    [1.75, 2.33, 2.9].forEach((x, i) => {
      if ((r + i) % 3 === 2 && r > 0) { cylinder(SKY, x, y + 0.2, SZ, 0.16, 0.34, { seg: 8, res: 10 }); return; }
      box(SAND, x, y + 0.27, SZ, 0.5, 0.48, 0.62); box(TEAL, x, y + 0.27, SZ + 0.312, 0.5, 0.05, 0.005);
    });
  });
  box(IVORY, (SX0 + SX1) / 2, 2.62, SZ, SX1 - SX0, 0.06, 0.93);

  // ---- the door bay at the entrance (front left), its plate and a notice
  const DOORX = row.entrance.x;
  doorBay(S, DOORX, { w: 0.9, h: 2.0, color: TEAL, canopy: ACCENT, canopyDepth: 0.48, cell: 'quake' });
  plate(plateCrop(1), DOORX + 0.66, 1.7, Z1, 0.24, 0.12);

  // ---- the back room: seismograph bench under the windows, the drum recorder, chair, notices, a plant
  for (const x of [-1.58, 0.03, 1.64]) innerWindow(x, 2.02, Z0 + t + 0.012, 0.7, 0.6, '+z', x > 1 ? 'quake' : 'lab');
  labBench(-0.75, Z0 + t + 0.33, 2.6, '+z', ['monitor', 'jars', 'monitor'], { door: ACCENT });
  chair(-1.2, -1.65, Math.PI * 1.1, NAVY);
  const RX = 1.6, RZ = -2.25;
  box(IVORY, RX, 0.5, RZ, 1.0, 0.76, 0.55); box(WHITE, RX, 0.9, RZ, 1.04, 0.04, 0.6);
  cylinder(WHITE, RX, 1.06, RZ, 0.13, 0.7, { axis: 'x', seg: 12, res: 1 });
  box(DARK, RX, 1.06, RZ + 0.13, 0.62, 0.05, 0.01);
  bar(STEEL, [RX + 0.1, 0.92, RZ + 0.2], [RX + 0.1, 1.08, RZ + 0.14], 0.02);
  notice(-2.6, 1.7, Z0 + t + 0.012, '+z', 1);
  notice(X1 - t - 0.012, 1.7, -1.4, '-x', 4, 0.36);
  bigPlant(X0 + t + 0.35, -2.25, 1.0);
  boxes(-0.35, -0.75, 0.25);

  // ---- outside: windows, pipes, the AC on the right wall, the bench and plants at the front
  for (const x of [-1.58, 0.03, 1.64]) win(x, 2.02, Z0, 0.7, 0.6, '-z', { cell: x === 0.03 ? 'quake' : 'lab', flowers: x === 0.03, shutters: x !== 0.03 ? ACCENT : null, sill: 0.1 });
  plate(noteCrop(1), -2.7, 1.3, Z0, 0.44, 0.22, '-z', IVORY);
  win(X1, 1.9, -1.55, 0.9, 0.7, '+x', { cell: 'lab', shutters: ACCENT, sill: 0.08 });
  win(X1, 1.9, 1.8, 0.8, 0.7, '+x', { cell: 'quake', sill: 0.08 });
  win(X0, 1.9, -1.55, 0.9, 0.7, '-x', { cell: 'lab', sill: 0.08 });
  win(X0, 2.0, 1.75, 0.8, 0.6, '-x', { cell: 'quake', shutters: ACCENT, sill: 0.08 });
  pipe(X0 + 0.1, Z0, H + 0.1, '-z');
  pipe(X1 - 0.1, Z0, H + 0.1, '-z');
  bench(1.55, 2.85, '+z', 1.3);
  planter(0.0, 2.88, 1.1, { d: 0.36 });
  pot(DOORX + 0.8, 2.85, { kind: 'flower', flower: BLUSH, r: 0.15 });
  pot(3.1, 2.85, { kind: 'tall', r: 0.14 });

  return { ...(await finish({ wall: [240, 182, 152], wall2: [100, 134, 178], roof: [96, 140, 184], accent: [232, 176, 84], trim: P.navy, roofKind: 'roof', inner: [252, 240, 230], floor: [212, 220, 230] })), bake: { rays: 48, far: 1.2, strength: 0.5 } };
}
