// 대형 구조 반력벽 실험동 (large structural reaction-wall test hall): the original's open diorama: floor slab, back
// wall, two full-depth side walls, a flat roof slab over the back strip with a raised clerestory lantern, no front
// wall. Its pieces stay in place: the tall four-post loading frame by the left wall (teal posts, the ivory crosshead
// that is the building's highest point, the two ivory side frames) holding the big round specimen, and the operator
// desk with its teal monitor beside it. Refined: butter render, the specimen as a banded concrete pipe ring with a
// loading shoe and jack, the reaction wall itself (anchored concrete with a horizontal actuator) and a small test frame
// on the strong floor in the empty right half, the signboard hung from the roof edge, door bay, windows with shutters,
// pipes, vents, AC unit, bins, bench and plants.
import {
  P, finish, box, cylinder, cylZ, transform, bar, win, plate, plateCrop, smallCrop, noteCrop, sticker, crop, cellCrop, decal, signboard,
  acUnit, pipe, vent, fanBox, pot, bins, bench,
  CONC, GLASS, SIGN, WOOD, ROOF, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, SAND, HAZARD, PEACH,
} from './_bundle-bld016.mjs';
import { openShell, doorBay, innerWindow, tube, chair, bigPlant, notice, shelfUnit, lantern } from './_bundle-bld016-open.mjs';

export default async function make(row) {
  const X0 = -3.39, X1 = 3.61, Z0 = -2.89, Z1 = 2.61, H = 3.12, ZR = -0.25, t = 0.18, cx = 0.11;
  const S = openShell({ X0, X1, Z0, Z1, H, dado: SKY, rail: false });

  // ---- the flat roof slab over the back strip (the original's) with ivory edges, and the clerestory lantern
  box(ROOF, cx, 3.195, (Z0 + ZR) / 2, 7.18, 0.15, ZR - Z0, { uv: 1.2, res: 1.5 });
  box(IVORY, cx, 3.2, ZR + 0.02, 7.22, 0.17, 0.05);
  box(IVORY, cx, 3.2, Z0 - 0.02, 7.22, 0.17, 0.05);
  lantern({ cx, LX: 1.575, LZ0: -2.57, LZ1: -0.59, LY0: 3.27, LY1: 3.72, capW: 3.5, capD: 2.24, capZ: -1.58, capT: 0.12, core: PEACH, post: TEAL, cells: ['coil', 'lab'] });
  fanBox(2.6, 3.27, -2.1, 0.45);
  vent(2.6, 3.27, -0.8, 0.28);
  for (const x of [-0.6, 1.0]) tube(x, 3.12, -1.6, 1.0, 'z');
  for (const x of [cx - 0.85, cx + 1.75]) box(STEEL, x, 2.98, ZR + 0.06, 0.03, 0.28, 0.03);
  signboard(2, cx + 0.45, 2.66, ZR + 0.06, 3.0, 0.42, '+z', NAVY);

  // ---- the four-post loading frame by the left wall (the original's): teal posts, ivory crosshead, the two ivory
  // side frames; the round specimen (a banded concrete pipe ring) on a saddle, loaded by a jack under the crosshead
  const FX = -2.5, FZ = 0.06;
  for (const x of [-3.58, -1.41]) for (const z of [-0.71, 0.84]) { box(TEAL, x, 1.86, z, 0.14, 3.72, 0.14); box(STEEL, x, 0.15, z, 0.26, 0.06, 0.26); }
  box(IVORY, FX, 3.81, FZ, 2.4, 0.19, 1.78);
  box(TEAL, FX, 3.7, FZ, 2.2, 0.04, 1.6);
  for (const z of [-0.71, 0.84]) {
    box(IVORY, FX, 0.32, z, 2.23, 0.06, 0.08); box(IVORY, FX, 3.48, z, 2.23, 0.06, 0.08);
    for (const s of [-1, 1]) box(IVORY, FX + s * 1.08, 1.9, z, 0.06, 3.22, 0.08);
    box(z > 0 ? HAZARD : STEEL, FX, 1.2, z, 2.1, 0.03, 0.03);
  }
  box(NAVY, FX, 0.24, FZ, 1.6, 0.24, 1.1);
  box(STEEL, FX, 0.5, FZ, 0.9, 0.28, 0.9);
  cylZ(SAND, FX, 1.7, FZ, 0.93, 1.0, { seg: 18, res: 10 });
  cylZ(DARK, FX, 1.7, FZ + 0.006, 0.66, 1.0, { seg: 14, res: 10 });
  for (const z of [FZ - 0.3, FZ + 0.3]) cylZ(TEAL, FX, 1.7, z, 0.95, 0.07, { seg: 18, res: 10, caps: false });
  cylZ(IVORY, FX, 1.7, FZ + 0.5, 0.94, 0.02, { seg: 18, res: 10, caps: false });
  box(STEEL, FX, 2.7, FZ, 0.7, 0.12, 0.7);
  cylinder(BUTTER, FX, 3.05, FZ, 0.2, 0.58, { seg: 10, res: 10 });
  cylinder(STEEL, FX, 2.82, FZ, 0.1, 0.12, { seg: 8, res: 10 });
  for (const s of [-1, 1]) box(WHITE, FX + s * 0.66, 1.7, FZ + 0.52, 0.1, 0.1, 0.02);
  sticker(SIGN, -1.41, 2.4, 0.915, 0.3, 0.15, '+z', smallCrop(0));

  // the operator desk with the teal monitor (the original's)
  box(IVORY, -1.02, 1.19, FZ, 0.93, 0.08, 1.05);
  for (const x of [-1.4, -0.65]) box(TEAL, x, 0.62, FZ, 0.09, 1.08, 0.84);
  box(TEAL, -1.02, 1.62, -0.22, 1.16, 0.7, 0.12);
  crop(decal(GLASS, -1.02, 1.62, -0.158, 0.98, 0.52, '+z'), cellCrop('scope'), 256, 256);
  box(STEEL, -1.02, 1.28, -0.2, 0.08, 0.12, 0.08);
  box(WHITE, -1.02, 1.24, 0.3, 0.5, 0.02, 0.16);
  chair(-0.75, 0.85, Math.PI * 0.9, ACCENT);

  // ---- the reaction wall on the right (this hall's namesake): thick anchored concrete with a horizontal actuator
  // pushing a small two-storey test frame on the strong floor
  const RX = 3.12;
  box(CONC, RX, 1.45, -0.8, 0.6, 2.66, 3.4, { uv: 1, res: 1.2 });
  box(IVORY, RX, 2.8, -0.8, 0.66, 0.06, 3.46);
  for (const y of [0.7, 1.4, 2.1]) for (const z of [-2.1, -1.25, -0.4, 0.45]) box(DARK, RX - 0.305, y, z, 0.01, 0.09, 0.09);
  box(STEEL, RX - 0.36, 1.7, -0.8, 0.12, 0.5, 0.5);
  cylinder(BUTTER, 2.35, 1.7, -0.8, 0.13, 0.75, { seg: 10, res: 10, axis: 'x' });
  cylinder(STEEL, 1.82, 1.7, -0.8, 0.06, 0.4, { seg: 8, res: 10, axis: 'x' });
  for (const s of [-1, 1]) bar(DARK, [2.5, 1.85, -0.8 + s * 0.08], [2.75, 0.9, -0.8 + s * 0.22], 0.04);
  box(NAVY, 1.15, 0.18, -0.8, 1.5, 0.12, 1.4);
  for (const x of [0.6, 1.62]) for (const z of [-1.3, -0.3]) box(PEACH, x, 1.0, z, 0.14, 1.6, 0.14);
  for (const y of [1.0, 1.75]) box(PEACH, 1.11, y + 0.04, -0.8, 1.16, 0.16, 1.14);
  box(HAZARD, 1.15, 0.125, 0.0, 1.8, 0.01, 0.06);
  box(HAZARD, 1.15, 0.125, -1.6, 1.8, 0.01, 0.06);
  for (const z of [-0.3, -1.3]) box(WHITE, 1.62, 1.35, z + (z > -1 ? 0.075 : -0.075), 0.08, 0.12, 0.02);
  sticker(SIGN, RX - 0.305 - 0.001, 2.45, -1.6, 0.4, 0.2, '-x', noteCrop(1));

  // ---- the back room: windows inside, a shelf, notice, plant
  for (const [x, c] of [[-1.5, 'scope'], [0.11, 'lab'], [1.72, 'coil']]) innerWindow(x, 2.02, Z0 + t + 0.012, 0.7, 0.6, '+z', c);
  shelfUnit(-0.4, Z0 + t + 0.22, 1.1, 1.6, '+z', { rows: 3, fill: ['binder', 'box'] });
  notice(X0 + t + 0.012, 1.9, -1.9, '+x', 0, 0.44);
  bigPlant(-1.4, -2.3, 0.85);

  // ---- the door bay at the entrance (front left): plate, plants, a bench and bins along the front
  const DX = row.entrance.x;
  doorBay(S, DX, { w: 0.9, h: 1.9, color: NAVY, canopy: TEAL, canopyDepth: 0.5, cell: 'coil' });
  plate(plateCrop(2), DX + 0.66, 1.45, Z1, 0.22, 0.11);
  pot(DX - 0.72, 2.9, { kind: 'flower', flower: BLUSH, r: 0.14 });
  pot(DX + 0.75, 2.9, { kind: 'tall', r: 0.13 });
  bench(0.6, 2.85, '+z', 1.4);
  bins(2.7, 2.85, '+z');

  // ---- outside: back windows, plates, pipes, side windows, AC
  for (const [x, c] of [[-1.5, 'scope'], [0.11, 'lab'], [1.72, 'coil']]) win(x, 2.02, Z0, 0.7, 0.6, '-z', { cell: c, shutters: x !== 0.11 ? ACCENT : null, sill: 0.12 });
  plate(plateCrop(2), -2.7, 1.6, Z0, 0.24, 0.12, '-z');
  plate(noteCrop(1), 0.9, 1.0, Z0, 0.4, 0.2, '-z', IVORY);
  win(X0, 2.0, -1.9, 0.6, 0.6, '-x', { cell: 'coil', shutters: ACCENT, sill: 0.08 });
  plate(smallCrop(1), X1 + 0.012, 1.6, 0.8, 0.5, 0.25, '+x', IVORY);
  pipe(X0 + 0.3, Z0, H + 0.1, '-z');
  pipe(X1 - 0.3, Z0, H + 0.1, '-z');
  acUnit(-0.4, 0, Z0, '-z', true);
  pot(2.5, Z0 - 0.25, { kind: 'bush', r: 0.15 });

  return { ...(await finish({ wall: [244, 220, 150], wall2: [90, 120, 140], roof: [88, 150, 152], accent: [230, 122, 106], trim: P.teal, roofKind: 'siding', inner: [252, 248, 238], floor: [214, 214, 206], conc: [212, 206, 194] })), bake: { rays: 48, far: 1.2, strength: 0.42 } };
}
