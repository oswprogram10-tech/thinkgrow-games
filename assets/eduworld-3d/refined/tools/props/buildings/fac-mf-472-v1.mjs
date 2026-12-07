// 재료 피로시험동 (material fatigue test hall): the original's open diorama: floor slab, back wall, two full-depth side
// walls, a flat roof slab over the back strip with a raised clerestory lantern, no front wall. Its pieces stay in
// place: the tall four-post fatigue frame by the left wall (posts through the wall line, the ivory crosshead on top,
// the teal actuator and the two ivory side frames), the crate rack on the right and the mint specimen rack out in
// front. Refined: mint render, grips and a specimen bar with a load cell in the frame, hydraulic hoses and a control
// cabinet, light-curtain bars in the side frames, coupons on the specimen rack, crates of samples, the signboard hung
// from the roof edge, door bay, windows with shutters, pipes, vents, AC unit, bins and plants.
import {
  P, finish, box, cylinder, cylZ, transform, bar, win, plate, plateCrop, smallCrop, noteCrop, sticker, crop, cellCrop, decal, signboard,
  acUnit, pipe, vent, fanBox, pot, bins,
  CONC, GLASS, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, SAND, HAZARD,
} from './_bundle-bld016.mjs';
import { openShell, doorBay, innerWindow, tube, labBench, chair, bigPlant, notice } from './_bundle-bld016-open.mjs';

export default async function make(row) {
  const X0 = -3.36, X1 = 3.64, Z0 = -3.22, Z1 = 2.28, H = 3.12, ZR = -0.58, t = 0.18, cx = 0.14;
  const S = openShell({ X0, X1, Z0, Z1, H, dado: BUTTER, rail: false });

  // ---- the flat roof slab over the back strip (the original's) with ivory edges, and the clerestory lantern
  box(ROOF, cx, 3.195, (Z0 + ZR) / 2, 7.18, 0.15, ZR - Z0, { uv: 1.2, res: 1.5 });
  box(IVORY, cx, 3.2, ZR + 0.02, 7.22, 0.17, 0.05);
  box(IVORY, cx, 3.2, Z0 - 0.02, 7.22, 0.17, 0.05);
  lantern(cx, -1.9);
  fanBox(2.6, 3.27, -2.4, 0.45);
  vent(-2.9, 3.27, -2.7, 0.3);
  for (const x of [-0.4, 2.2]) tube(x, 3.12, -1.9, 1.0, 'z');
  for (const x of [cx - 1.0, cx + 1.6]) box(STEEL, x, 2.98, ZR + 0.06, 0.03, 0.28, 0.03);
  signboard(1, cx + 0.3, 2.66, ZR + 0.06, 2.9, 0.42, '+z', NAVY);

  // ---- the four-post fatigue frame by the left wall (the original's): teal posts, ivory crosshead, teal actuator
  // base, grips and a specimen with a load cell, the two ivory side frames with light-curtain bars
  const FX = -2.46, FZ = -0.26;
  for (const x of [-3.63, -1.3]) for (const z of [-1.19, 0.67]) { box(TEAL, x, 1.63, z, 0.14, 3.26, 0.14); box(STEEL, x, 0.15, z, 0.26, 0.06, 0.26); }
  box(IVORY, FX, 3.35, FZ, 2.56, 0.19, 2.09);
  box(TEAL, FX, 3.25, FZ, 2.4, 0.03, 1.95);
  box(TEAL, FX, 1.24, FZ, 1.39, 0.62, 0.93);
  box(HAZARD, FX, 1.48, FZ + 0.47, 1.39, 0.08, 0.01);
  box(NAVY, FX, 0.5, FZ, 1.2, 0.76, 0.8);
  cylinder(STEEL, FX, 1.68, FZ, 0.16, 0.26, { seg: 10, res: 10 });
  box(DARK, FX, 1.9, FZ, 0.22, 0.18, 0.22);
  cylinder(STEEL, FX, 2.25, FZ, 0.035, 0.56, { seg: 8, res: 10 });
  box(DARK, FX, 2.6, FZ, 0.22, 0.18, 0.22);
  cylinder(BUTTER, FX, 2.83, FZ, 0.13, 0.22, { seg: 10, res: 10 });
  cylinder(STEEL, FX, 3.05, FZ, 0.09, 0.22, { seg: 8, res: 10 });
  for (const z of [-1.19, 0.67]) {
    box(IVORY, FX, 0.31, z, 2.38, 0.06, 0.08); box(IVORY, FX, 3.02, z, 2.38, 0.06, 0.08);
    for (const s of [-1, 1]) box(IVORY, FX + s * 1.16, 1.67, z, 0.06, 2.76, 0.08);
    box(z > 0 ? HAZARD : STEEL, FX, 0.9, z, 2.26, 0.03, 0.03);
  }
  for (const s of [-1, 1]) bar(DARK, [FX + s * 0.6, 1.0, FZ + 0.4], [FX + s * 1.0, 0.13, FZ + 0.9], 0.05);
  sticker(SIGN, -1.3, 1.9, 0.745, 0.3, 0.15, '+z', smallCrop(0));

  // the control cabinet with a screen beside the frame
  box(IVORY, -0.75, 0.82, -1.8, 0.7, 1.4, 0.5);
  crop(decal(GLASS, -0.75, 1.2, -1.548, 0.52, 0.4, '+z'), cellCrop('scope'), 256, 256);
  for (let k = 0; k < 3; k++) box([LEAF, BUTTER, ACCENT][k], -0.93 + k * 0.18, 0.86, -1.548, 0.08, 0.08, 0.02);
  box(TEAL, -0.75, 1.56, -1.8, 0.76, 0.06, 0.56);
  chair(-0.6, -1.15, Math.PI, ACCENT);

  // ---- the crate rack on the right (the original's): teal sides, ivory shelves, crates of samples
  for (const x of [1.36, 3.69]) box(TEAL, x, 1.4, 0.16, 0.11, 2.79, 0.93);
  for (const y of [0.29, 1.22, 2.15]) box(IVORY, 2.53, y, 0.16, 2.32, 0.08, 0.93);
  box(TEAL, 2.53, 2.79, 0.16, 2.45, 0.06, 1.0);
  for (const y of [0.33, 1.26, 2.19]) for (const x of [1.88, 2.53, 3.18]) {
    box(WOOD, x, y + 0.25, 0.16, 0.54, 0.46, 0.65);
    box(SAND, x, y + 0.25, 0.491, 0.42, 0.04, 0.01);
  }
  sticker(SIGN, 2.53, 2.45, 0.63, 0.5, 0.25, '+z', noteCrop(2));

  // ---- the back room: bench under the windows, notices, plant
  for (const [x, c] of [[-1.47, 'scope'], [0.14, 'lab'], [1.75, 'coil']]) innerWindow(x, 2.02, Z0 + t + 0.012, 0.7, 0.6, '+z', c);
  labBench(0.9, Z0 + t + 0.33, 2.2, '+z', ['monitor', 'flasks', 'jars'], { door: TEAL, h: 0.86 });
  chair(0.4, -2.05, Math.PI * 1.05, NAVY);
  notice(X1 - t - 0.012, 1.85, -2.2, '-x', 1, 0.44);
  bigPlant(3.1, -2.6, 0.9);

  // ---- the specimen rack out in front (the original's): teal sides, ivory shelves, mint coupons standing in rows
  const RZ = 2.98;
  box(CONC, cx, 0.03, RZ, 2.6, 0.06, 1.1);
  for (const x of [-1.02, 1.3]) box(TEAL, x, 1.42, RZ, 0.11, 2.79, 0.93);
  for (const y of [0.29, 1.22, 2.15]) box(IVORY, cx, y, RZ, 2.33, 0.08, 0.93);
  box(TEAL, cx, 2.8, RZ, 2.45, 0.06, 1.0);
  for (const y of [0.64, 1.57, 2.5]) for (const x of [-0.51, 0.14, 0.79]) for (const z of [2.76, 3.19]) {
    box(MINT, x, y, z, 0.51, 0.62, 0.05);
    box(WHITE, x, y + 0.1, z + 0.03, 0.3, 0.08, 0.01);
  }
  sticker(SIGN, cx, 0.12 + 0.05, RZ + 0.47, 0.5, 0.25, '+z', smallCrop(0));

  // ---- the door bay at the entrance (front left): plate, notice, plants
  const DX = row.entrance.x;
  doorBay(S, DX, { left: 0.16, w: 0.9, h: 1.9, color: TEAL, canopy: ACCENT, canopyDepth: 0.5, cell: 'lab' });
  plate(plateCrop(1), DX + 0.66, 1.45, Z1, 0.22, 0.11);
  pot(DX - 0.72, 2.6, { kind: 'flower', flower: BUTTER, r: 0.14 });
  pot(DX + 0.75, 2.6, { kind: 'bush', r: 0.13 });

  // ---- outside: back windows, plates, pipes, side windows, AC, bins, plants
  for (const [x, c] of [[-1.47, 'scope'], [0.14, 'lab'], [1.75, 'coil']]) win(x, 2.02, Z0, 0.7, 0.6, '-z', { cell: c, shutters: x !== 0.14 ? ACCENT : null, sill: 0.12 });
  plate(plateCrop(1), -2.7, 1.6, Z0, 0.24, 0.12, '-z');
  plate(noteCrop(0), 0.95, 1.0, Z0, 0.4, 0.2, '-z', IVORY);
  win(X1, 2.0, -2.0, 0.6, 0.6, '+x', { cell: 'lab', shutters: ACCENT, sill: 0.08 });
  win(X0, 2.0, -2.3, 0.6, 0.6, '-x', { cell: 'coil', shutters: ACCENT, sill: 0.08 });
  pipe(X0 + 0.3, Z0, H + 0.1, '-z');
  pipe(X1 - 0.3, Z0, H + 0.1, '-z');
  acUnit(-0.5, 0, Z0, '-z', true);
  bins(2.6, 2.8, '+z');
  pot(2.4, Z0 - 0.25, { kind: 'tall', r: 0.14 });

  return { ...(await finish({ wall: [172, 220, 198], wall2: [84, 120, 150], roof: [88, 126, 166], accent: [238, 150, 86], trim: P.navy, roofKind: 'siding', inner: [252, 248, 238], floor: [214, 212, 200], conc: [214, 206, 190] })), bake: { rays: 48, far: 1.2, strength: 0.42 } };
}

// the clerestory lantern on the roof slab (the original's: mint core, ivory cap)
function lantern(cx, cz) {
  return lanternOpen({ cx, LX: 1.575, LZ0: cz - 0.99, LZ1: cz + 0.99, LY0: 3.27, LY1: 3.72, capW: 3.5, capD: 2.24, capZ: cz, capT: 0.12, core: MINT, post: NAVY, cells: ['lab', 'scope'] });
}
import { lantern as lanternOpen } from './_bundle-bld016-open.mjs';
