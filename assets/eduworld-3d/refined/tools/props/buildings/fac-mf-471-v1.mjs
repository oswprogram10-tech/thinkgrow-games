// 실물 철도차륜 시험동 (full-scale railway wheel test hall): the original's open diorama: floor slab, back wall, two
// full-depth side walls, a flat roof slab over the back strip with a raised clerestory lantern, no front wall. Its
// pieces stay in place: the raised track bed on two legs by the left wall (running out through it), the test bench
// with three sample wheels and its back panel on the right, the outdoor wheel rig in front (base, column, housing and
// the big teal wheel facing the street), the crate rack on its concrete apron at the front right and the bench.
// Refined: peach render, rails and sleepers with a wheelset on the track, a flanged wheel with hub and bolts on the
// rig, a load actuator, hazard stripes, crates of parts, the signboard hung from the roof edge, door bay with canopy,
// back windows with shutters, pipes, vents, AC unit, bins, bicycle rack and plants.
import {
  P, finish, box, cylinder, cylZ, transform, bar, win, plate, plateCrop, smallCrop, noteCrop, sticker, crop, cellCrop, decal, signboard,
  acUnit, pipe, vent, fanBox, pot, bins, bench, bikeRack,
  CONC, GLASS, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, SAND, HAZARD, WALL,
} from './_bundle-bld016.mjs';
import { openShell, doorBay, innerWindow, tube, labBench, chair, boxes, bigPlant, notice, shelfUnit, lantern } from './_bundle-bld016-open.mjs';

export default async function make(row) {
  const X0 = -3.16, X1 = 3.84, Z0 = -3.61, Z1 = 1.89, H = 3.12, ZR = -0.97, t = 0.18, cx = 0.34;
  const S = openShell({ X0, X1, Z0, Z1, H, dado: SKY, rail: false });

  // ---- the flat roof slab over the back strip (the original's) with an ivory edge, and the clerestory lantern
  box(ROOF, cx, 3.195, (Z0 + ZR) / 2, 7.18, 0.15, ZR - Z0, { uv: 1.2, res: 1.5 });
  box(IVORY, cx, 3.2, ZR + 0.02, 7.22, 0.17, 0.05);
  box(IVORY, cx, 3.2, Z0 - 0.02, 7.22, 0.17, 0.05);
  lantern({ cx, LX: 1.575, LZ0: -3.28, LZ1: -1.3, LY0: 3.27, LY1: 3.72, capW: 3.5, capD: 2.24, capZ: -2.29, capT: 0.12, core: MINT, post: TEAL, cells: ['scope', 'lab'] });
  fanBox(-2.2, 3.27, -2.6, 0.45);
  vent(2.75, 3.27, -2.0, 0.3);
  vent(-2.4, 3.27, -1.55, 0.25);
  for (const x of [-1.5, 2.1]) tube(x, 3.12, -2.2, 1.0, 'z');
  // the signboard hung from the roof's front edge on two rods
  for (const x of [cx - 1.3, cx + 1.3]) box(STEEL, x, 2.98, ZR + 0.06, 0.03, 0.28, 0.03);
  signboard(0, cx, 2.66, ZR + 0.06, 3.1, 0.42, '+z', NAVY);

  // ---- the raised track bed by the left wall (the original's), running out through it: teal beam on two legs,
  // sleepers, two rails and a wheelset standing on them; a portal frame where it leaves the wall
  const TZ = -0.65;
  for (const x of [-3.63, -0.9]) { box(TEAL, x, 0.5, TZ, 0.14, 1.0, 0.99); box(CONC, x, 0.03, TZ, 0.3, 0.06, 1.1); }
  box(TEAL, -2.26, 1.1, TZ, 3.41, 0.19, 0.96);
  box(HAZARD, -2.26, 1.02, TZ + 0.485, 3.41, 0.05, 0.01);
  for (let i = 0; i < 7; i++) box(WOOD, -3.73 + i * 0.49, 1.225, TZ, 0.15, 0.06, 0.93);
  for (const s of [-1, 1]) { box(STEEL, -2.26, 1.3, TZ + s * 0.3, 3.41, 0.09, 0.06); box(STEEL, -2.26, 1.265, TZ + s * 0.3, 3.41, 0.02, 0.14); }
  const WX = -1.75;
  for (const s of [-1, 1]) {
    cylZ(STEEL, WX, 1.66, TZ + s * 0.33, 0.33, 0.06, { seg: 12, res: 10 });
    cylZ(ACCENT, WX, 1.66, TZ + s * 0.36, 0.27, 0.04, { seg: 12, res: 10 });
    cylZ(DARK, WX, 1.66, TZ + s * 0.44, 0.08, 0.12, { seg: 8, res: 10 });
  }
  cylZ(STEEL, WX, 1.66, TZ, 0.05, 0.9, { seg: 8, res: 10 });
  box(IVORY, X0 - 0.03, 1.2, TZ, 0.06, 0.62, 1.2);
  box(DARK, X0 - 0.035, 1.2, TZ, 0.05, 0.46, 1.02);

  // ---- the test bench on the right (the original's): ivory top on teal legs, the back panel with a screen and
  // lamps, the three sample wheels on stands (mint)
  box(IVORY, 2.73, 1.19, -0.22, 2.33, 0.14, 1.05);
  for (const x of [1.8, 3.66]) box(TEAL, x, 0.56, -0.22, 0.11, 1.0, 0.84);
  box(TEAL, 2.73, 0.4, -0.22, 1.8, 0.06, 0.7);
  box(TEAL, 2.73, 1.74, -0.61, 1.09, 0.93, 0.09);
  crop(decal(GLASS, 2.73, 1.82, -0.563, 0.86, 0.56, '+z'), cellCrop('scope'), 256, 256);
  for (let k = 0; k < 4; k++) box([LEAF, BUTTER, LEAF, ACCENT][k], 2.43 + k * 0.2, 1.42, -0.56, 0.08, 0.08, 0.02);
  for (const x of [2.03, 2.73, 3.43]) {
    box(STEEL, x, 1.29, -0.22, 0.24, 0.06, 0.2);
    cylZ(MINT, x, 1.5, -0.22, 0.2, 0.08, { seg: 14, res: 10 });
    cylZ(STEEL, x, 1.5, -0.22, 0.06, 0.14, { seg: 8, res: 10 });
  }
  sticker(SIGN, 2.73, 0.85, 0.31, 0.5, 0.25, '+z', smallCrop(0));

  // ---- the back room: bench under the windows, shelf, notices, plant
  for (const [x, c] of [[-1.27, 'scope'], [0.34, 'lab'], [1.95, 'coil']]) innerWindow(x, 2.02, Z0 + t + 0.012, 0.7, 0.6, '+z', c);
  labBench(0.0, Z0 + t + 0.33, 2.0, '+z', ['monitor', 'flasks'], { door: TEAL, h: 0.86 });
  chair(0.1, -2.5, Math.PI * 1.05, ACCENT);
  shelfUnit(2.9, Z0 + t + 0.22, 1.1, 1.7, '+z', { rows: 3, fill: ['binder', 'box'] });
  notice(X0 + t + 0.012, 1.85, -2.4, '+x', 1, 0.44);
  notice(X1 - t - 0.012, 1.85, -2.6, '-x', 0, 0.4);
  bigPlant(-2.6, -2.9, 0.9);

  // ---- the outdoor wheel rig in front (the original's): teal base with hazard stripe, ivory column with the load
  // actuator, the cream housing and the big teal flanged wheel facing the street, a roller drum under it
  const RZ = 2.59;
  box(TEAL, cx, 0.31, RZ, 2.17, 0.62, 1.7, { uv: 1.2 });
  box(HAZARD, cx, 0.5, RZ + 0.855, 2.17, 0.12, 0.01);
  for (let k = 0; k < 6; k++) box(DARK, cx - 0.9 + k * 0.36, 0.5, RZ + 0.857, 0.12, 0.12, 0.01);
  box(IVORY, -0.36, 1.47, RZ, 0.46, 1.71, 1.24);
  box(TEAL, -0.36, 2.36, RZ, 0.56, 0.08, 1.32);
  sticker(SIGN, -0.36, 1.6, RZ + 0.625, 0.36, 0.18, '+z', smallCrop(1));
  bar(STEEL, [-0.13, 2.05, RZ], [0.6, 1.72, RZ], 0.12);
  cylinder(NAVY, 0.6, 1.72 - 0.05, RZ, 0.1, 0.18, { seg: 8, res: 10 });
  box(SAND, 0.81, 1.12, RZ - 0.06, 1.09, 1.01, 0.9);
  box(DARK, 0.81, 0.66, RZ + 0.2, 0.8, 0.12, 0.5);
  cylZ(STEEL, 0.81, 0.85, RZ + 0.35, 0.22, 0.5, { seg: 12, res: 10 });
  cylZ(TEAL, 0.81, 1.24, 3.11, 0.42, 0.1, { seg: 14, res: 10 });
  cylZ(STEEL, 0.81, 1.24, 3.04, 0.36, 0.1, { seg: 14, res: 10 });
  cylZ(MINT, 0.81, 1.24, 3.17, 0.3, 0.03, { seg: 14, res: 10 });
  cylZ(NAVY, 0.81, 1.24, 3.2, 0.1, 0.08, { seg: 10, res: 10 });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; box(STEEL, 0.81 + Math.cos(a) * 0.18, 1.24 + Math.sin(a) * 0.18, 3.19, 0.04, 0.04, 0.03); }
  box(NAVY, 1.15, 1.95, RZ, 0.3, 0.6, 0.3);
  box(BUTTER, 1.15, 2.3, RZ, 0.12, 0.1, 0.12);

  // ---- the crate rack on its concrete apron at the front right (the original's)
  box(CONC, 2.73, 0.06, 2.59, 2.48, 0.12, 2.02, { uv: 1 });
  box(HAZARD, 2.73, 0.121, 3.58, 2.48, 0.01, 0.06);
  for (const x of [1.64, 3.81]) box(TEAL, x, 1.34, 2.05, 0.11, 2.44, 0.93);
  for (const y of [0.29, 1.22, 2.15]) box(IVORY, 2.73, y, 2.05, 2.17, 0.08, 0.93);
  box(TEAL, 2.73, 2.53, 2.05, 2.3, 0.06, 1.0);
  for (const y of [0.33, 1.26, 2.19]) for (const x of [2.12, 2.73, 3.34]) {
    box(WOOD, x, y + 0.25, 2.05, 0.54, 0.46, 0.65);
    box(SAND, x, y + 0.25, 2.381, 0.42, 0.04, 0.01);
  }
  sticker(SIGN, 2.73, 2.38, 2.53, 0.5, 0.25, '+z', smallCrop(0));
  bench(2.73, 3.5, '+z', 1.6);

  // ---- the door bay at the entrance (front left): plate, notice, plants
  const DX = row.entrance.x;
  doorBay(S, DX, { w: 0.9, h: 1.9, color: NAVY, canopy: ACCENT, canopyDepth: 0.5, cell: 'lab' });
  plate(plateCrop(0), DX + 0.66, 1.45, Z1, 0.22, 0.11);
  plate(noteCrop(0), DX - 0.72, 1.3, Z1, 0.28, 0.14, '+z', IVORY);
  pot(DX - 0.75, 2.2, { kind: 'flower', flower: BLUSH, r: 0.14 });
  pot(DX + 0.75, 2.2, { kind: 'tall', r: 0.13 });

  // ---- outside: back windows with shutters, plates, pipes, side windows, AC, bins
  for (const [x, c] of [[-1.27, 'scope'], [0.34, 'lab'], [1.95, 'coil']]) win(x, 2.02, Z0, 0.7, 0.6, '-z', { cell: c, shutters: x !== 0.34 ? ACCENT : null, sill: 0.12 });
  plate(plateCrop(0), -2.6, 1.6, Z0, 0.24, 0.12, '-z');
  plate(noteCrop(1), 1.1, 1.0, Z0, 0.4, 0.2, '-z', IVORY);
  win(X1, 2.0, -2.4, 0.6, 0.6, '+x', { cell: 'lab', shutters: ACCENT, sill: 0.08 });
  win(X0, 2.0, -2.4, 0.6, 0.6, '-x', { cell: 'coil', shutters: ACCENT, sill: 0.08 });
  pipe(X0 + 0.3, Z0, H + 0.1, '-z');
  pipe(X1 - 0.3, Z0, H + 0.1, '-z');
  acUnit(-0.4, 0, Z0, '-z', true);
  bins(X0 - 0.36, 0.9, '-x');
  pot(2.5, Z0 - 0.3, { kind: 'bush', r: 0.15 });

  return { ...(await finish({ wall: [244, 192, 164], wall2: [96, 112, 150], roof: [92, 146, 160], accent: [228, 120, 96], trim: P.teal, roofKind: 'siding', inner: [252, 246, 236], floor: [210, 214, 206], conc: [214, 206, 190] })), bake: { rays: 48, far: 1.2, strength: 0.42 } };
}
