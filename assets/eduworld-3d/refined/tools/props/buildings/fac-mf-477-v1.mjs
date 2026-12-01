// 지하 암반 연구갱도 입구동 (underground rock research tunnel entrance): the original's open diorama kept open: floor
// slab, back wall with three windows, two full-depth side walls, a flat roof slab over the back strip with a raised
// skylight, no front wall, and its landmark: the big concrete tunnel portal (two piers and a lintel standing above the
// roof) with the dark tunnel mouth and the rail track running out of it to the street. Refined: board-marked concrete
// portal with the signboard on the lintel, hazard stripes, an arched mouth with lights strung inside and a ventilation
// duct, rails on sleepers with a buffer stop and an ore cart, the original's cabinet by the right pier. Added: helmet
// rack and lockers, core sample trays, a control desk at the back, door bay with canopy, back windows with shutters,
// rooftop water tank, AC unit and vent, pipes, bins, bench and plants.
import {
  P, finish, box, cylinder, cylZ, transform, bar, crop, cellCrop, decal, sticker, smallCrop, noteCrop, signboard,
  pot, bins, bench, vent,
  CONC, GLASS, SIGN, WOOD, WALL2, IVORY, TEAL, NAVY, MINT, SAGE, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, WHITE, TRIM, SKY, SAND, HAZARD, PEACH, CLAY,
} from './_bundle-bld017.mjs';
import { chair, boxes, notice, lantern, shelfUnit } from './_bundle-bld017-open.mjs';
import { shell, roofTank, roofAC, hazardBand, wallVent, gutter } from './_bundle-bld017-lab.mjs';

export default async function make(row) {
  const { materials, textures } = await finish({ wall: [246, 214, 150], wall2: [200, 150, 112], roof: [96, 152, 140], accent: [228, 130, 98], trim: [92, 140, 128], inner: [252, 246, 232], floor: [222, 212, 190], conc: [218, 202, 176] });
  const S = shell(row, {
    X0: -3.0, X1: 3.0, Z0: -2.82, Z1: 1.78, H: 3.02, ZR: -0.615, roof: 'slab', roofTop: 3.175, sign: 2, signOn: false,
    winX: [-1.38, 0, 1.38], winY: 1.96, cells: ['rock', 'water'], dado: SAND, awningAt: 1, backNote: 0, doorH: 2.0, canopyDepth: 0.55,
    door: { color: TEAL, canopy: ACCENT, cell: 'rock' }, tubes: [-2.3, 2.3],
  });
  const { X0, X1, Z0, Z1, H } = S;

  // ---- the skylight on the roof slab (the original's raised glass box with its cap), tank, AC and vent
  lantern({ cx: 0, LX: 1.35, LZ0: -2.55, LZ1: -0.89, LY0: 3.175, LY1: 3.62, capW: 3.0, capD: 1.88, capZ: -1.72, capT: 0.12, core: MINT, post: TRIM, cells: ['rock', 'water'] });
  roofTank(2.3, 3.175, -1.3, 0.3, 0.32, SKY);
  roofAC(-2.3, 3.175, -2.1, '-z');
  vent(-2.35, 3.175, -1.1, 0.25);

  // ---- the portal (the original's landmark): two board-marked concrete piers, the lintel above the roof with the
  // signboard, hazard stripes, haunches making the mouth an arch, the dark tunnel with lights and a duct inside
  for (const s of [-1, 1]) {
    box(CONC, s * 1.55, 1.71, 0.72, 0.93, 3.1, 1.86, { uv: 1, res: 1 });
    box(WALL2, s * 1.55, 0.3, 0.72, 0.97, 0.36, 1.9, { uv: 1 });
    hazardBand(s * 1.55, 0.62, 1.66, 0.93, 0.14, 3);
    box(IVORY, s * 1.55, 3.2, 1.665, 0.97, 0.06, 0.04);
  }
  box(CONC, 0, 3.61, 0.72, 4.03, 0.72, 2.02, { uv: 1, res: 1 });
  box(IVORY, 0, 4.0, 0.72, 4.09, 0.06, 2.08);
  box(WALL2, 0, 3.27, 1.73, 4.03, 0.06, 0.03);
  signboard(2, 0, 3.62, 1.73, 3.5, 0.41, '+z', NAVY);
  // the mouth: dark tunnel walls inside the piers, the far end, the haunches
  box(DARK, 0, 1.55, -0.52, 1.86, 2.79, 0.15);
  for (const s of [-1, 1]) {
    box(DARK, s * 1.07, 1.65, 0.72, 0.04, 3.0, 1.86);
    transform(box(CONC, 0, 0, 0, 0.6, 0.6, 1.84), { rotZ: 45, move: [s * 1.085, 3.25, 0.73] });
  }
  box(DARK, 0, 3.24, 0.72, 2.1, 0.02, 1.86);
  // rock face at the far end of the tunnel (strata bands), the duct and a string of lights
  for (const [y, m] of [[0.55, SAND], [1.15, CLAY], [1.75, WALL2], [2.3, SAND]]) box(m, 0, y, -0.43, 1.7, 0.42, 0.03);
  cylZ(BUTTER, 0.7, 2.75, 0.5, 0.17, 2.0, { seg: 10, res: 10, caps: false });
  for (const z of [-0.4, 0.3, 1.0]) cylZ(DARK, 0.7, 2.75, z, 0.18, 0.04, { seg: 10, res: 10, caps: false });
  for (const z of [-0.2, 0.4, 1.0, 1.55]) { box(BUTTER, -0.85, 2.7, z, 0.08, 0.08, 0.08); box(DARK, -0.85, 2.75, z, 0.02, 0.02, 0.62); }

  // ---- the rail track (the original's): sleepers, two teal rails out to the street, a buffer stop, an ore cart
  for (let i = 0; i < 7; i++) box(WOOD, 0, 0.06, -0.52 + i * 0.568, 1.71, 0.12, 0.15);
  box(CONC, 0, 0.02, 1.2, 1.9, 0.04, 3.7);
  for (const s of [-1, 1]) { box(TEAL, s * 0.59, 0.2, 1.19, 0.09, 0.15, 3.72); box(STEEL, s * 0.59, 0.285, 1.19, 0.12, 0.02, 3.72); }
  box(HAZARD, 0, 0.42, 2.98, 1.5, 0.2, 0.12);
  for (const s of [-1, 1]) { box(DARK, s * 0.59, 0.27, 2.95, 0.12, 0.38, 0.18); box(ACCENT, s * 0.5, 0.42, 3.05, 0.2, 0.2, 0.02); }
  // the ore cart on the rails in the mouth: wheels, a butter tub, rock pieces
  for (const z of [0.25, 0.85]) for (const s of [-1, 1]) cylinder(DARK, s * 0.59, 0.42, z, 0.12, 0.06, { axis: 'x', seg: 8, res: 10 });
  box(DARK, 0, 0.5, 0.55, 1.0, 0.08, 0.9);
  box(BUTTER, 0, 0.78, 0.55, 1.1, 0.5, 0.92);
  box(DARK, 0, 1.02, 0.55, 0.96, 0.02, 0.78);
  for (const [x, z, r] of [[-0.2, 0.4, 20], [0.2, 0.6, -30], [0, 0.75, 45]]) transform(box(SAND, 0, 0, 0, 0.26, 0.2, 0.22), { rotY: r, move: [x, 1.08, z] });
  box(ACCENT, 0, 0.7, 1.015, 0.8, 0.06, 0.02);
  // the original's cabinet by the right pier: an electrical box with stickers
  box(IVORY, 0.88, 0.43, 1.19, 0.39, 0.54, 0.93);
  box(STEEL, 0.68, 0.5, 1.19, 0.02, 0.3, 0.7);
  sticker(SIGN, 0.672, 0.55, 1.19, 0.4, 0.2, '-x', smallCrop(1));

  // ---- the side strips: helmet rack and lockers at the right, core trays at the back left, a control desk at the
  // back, notices by the door
  for (let i = 0; i < 3; i++) {
    box([TEAL, ACCENT, TEAL][i], X1 - 0.38, 0.97, -2.2 + i * 0.42, 0.36, 1.7, 0.4);
    box(STEEL, X1 - 0.555, 1.4, -2.2 + i * 0.42, 0.01, 0.04, 0.14);
  }
  box(WOOD, X1 - 0.3, 1.75, 0.6, 0.12, 0.04, 1.2);
  [[BUTTER, 0.2], [WHITE, 0.6], [ACCENT, 1.0]].forEach(([m, z]) => { box(m, X1 - 0.33, 1.9, z, 0.24, 0.12, 0.26); box(m, X1 - 0.33, 1.84, z, 0.3, 0.02, 0.32); });
  sticker(SIGN, X1 - 0.183, 2.25, 0.6, 0.5, 0.25, '-x', smallCrop(1));
  for (let i = 0; i < 3; i++) {
    box(WOOD, X0 + 0.5, 0.35 + i * 0.4, -2.0, 0.5, 0.06, 1.2);
    for (let k = 0; k < 3; k++) box(i % 2 ? SAND : WALL2, X0 + 0.42 + k * 0.08, 0.41 + i * 0.4, -2.0, 0.06, 0.06, 1.1);
  }
  for (const s of [-1, 1]) box(STEEL, X0 + 0.5, 0.65, -2.0 + s * 0.58, 0.5, 1.3, 0.04);
  box(WHITE, -1.6, 0.85, -2.3, 1.0, 0.05, 0.55);
  box(IVORY, -1.95, 0.48, -2.3, 0.3, 0.7, 0.5);
  box(NAVY, -1.5, 1.15, -2.5, 0.6, 0.38, 0.04);
  crop(decal(GLASS, -1.5, 1.15, -2.477, 0.54, 0.32, '+z'), cellCrop('rock'), 256, 256);
  chair(-1.5, -1.75, 180, NAVY);
  notice(X0 + 0.19, 1.6, 0.4, '+x', 2);
  notice(X0 + 0.19, 1.6, -0.6, '+x', 0, 0.36);
  boxes(1.3, -1.5, -12);

  // ---- street life: plants by the door, a bench and bins at the right of the track
  wallVent(X1, 2.5, -1.8, '+x');
  wallVent(X0, 2.5, -1.8, '-x');
  gutter(0, 3.06, Z0 - 0.1, 6.1);
  pot(-1.3, 2.25, { kind: 'flower', flower: BLUSH, r: 0.16 });
  pot(-2.75, 2.2, { kind: 'tall', r: 0.15 });
  bins(2.35, 2.1);
  bench(2.05, 2.8, '+z', 1.2);
  return { materials, textures, bake: { far: 0.8, strength: 0.5 } };
}
