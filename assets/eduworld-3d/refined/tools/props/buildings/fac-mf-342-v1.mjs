// 초음속 풍동 실험동 (supersonic wind tunnel hall): the open hall of bundle bld011 with the original's pieces refined
// in place: the teal sting column with a cone model (left), the three-shelf rack of nozzle and model parts on the
// left wall, and the glazed control booth on the right (glass side panel, back panel, desk with monitors). Added:
// two tall high-pressure air tanks at the back right (a blow-down tunnel's air supply).
import {
  finish, shell, P, box, roundedBox, cylinder, transform, cylZ, cylX, bar, place, win, innerWindow, acUnit, pipe, desk, chair, boxes, bigPlant, notice,
  bins, bench, bikeRack, extinguisher, sticker, smallCrop, noteCrop, crop, decal, cellCrop, pot,
  WALL, WALL2, CONC, GLASS, IVORY, TEAL, NAVY, MINT, SAGE, CLAY, STEEL, DARK, BUTTER, ACCENT, LEAF, BLUSH, PEACH, SKY, LILAC, WHITE, SAND, TRIM, SIGN, RED, ACCENT2, WOOD,
} from './_bundle-bld011.mjs';

export default async function make(row) {
  const look = { wall: [250, 234, 222], wall2: [190, 176, 222], roof: [104, 140, 176], accent: P.lilac, accent2: [176, 160, 214], trim: [104, 112, 160], floor: [218, 216, 230], conc: [228, 216, 204] };
  const out = await finish(look);
  const S = shell(row, { cx: 0.13, sign: 1, cell: 'ctrl', doorColor: LILAC, canopy: NAVY, flower: BLUSH, tankMat: LILAC, lanternCore: SKY, stripe: LILAC });
  const { X0, X1, Z0, Z1, zi, xl, xr } = S;

  // ---- the sting column with a cone-nosed model (as the original's teal column at x -2.48)
  const px = -2.48, pz = 0.06;
  box(STEEL, px, 0.15, pz, 0.6, 0.06, 0.6);
  box(TEAL, px, 1.05, pz, 0.19, 1.8, 0.19);
  box(TRIM, px, 1.97, pz, 0.26, 0.06, 0.26);
  bar(STEEL, [px, 1.98, pz], [px, 2.12, pz + 0.35], 0.04);
  cylZ(WHITE, px, 2.15, pz + 0.55, 0.08, 0.5, { seg: 10, res: 3 });
  transform(cylinder(LILAC, 0, 0, 0, 0.08, 0.26, { seg: 10, res: 3 }), { rotX: 90, move: [px, 2.15, pz + 0.92] });
  box(NAVY, px, 2.15, pz + 1.07, 0.04, 0.04, 0.06);
  for (const s of [-1, 1]) transform(box(WHITE, 0, 0, 0, 0.16, 0.02, 0.12), { rotZ: s * 30, move: [px + s * 0.12, 2.15 + 0.06, pz + 0.4] });
  // a nozzle section on a cradle in front of the column (a converging-diverging steel duct)
  box(TEAL, px, 0.3, 1.1, 0.6, 0.36, 0.8);
  box(STEEL, px, 0.62, 1.1, 0.5, 0.28, 0.9); box(STEEL, px, 0.62, 1.58, 0.62, 0.38, 0.06); box(STEEL, px, 0.62, 0.62, 0.62, 0.38, 0.06);
  crop(decal(GLASS, px - 0.252, 0.62, 1.1, 0.5, 0.2, '-x'), cellCrop('flow'), 256, 256);

  // ---- the three-shelf rack on the left wall (as the original, at y 0.70 / 1.16 / 1.63)
  const rx = (xl + -1.63) / 2, rw = -1.63 - xl, rz = 0.26;
  for (const x of [xl + 0.04, -1.67]) for (const z of [rz - 0.68, rz + 0.68]) box(STEEL, x, 0.95, z, 0.04, 1.66, 0.04);
  [0.7, 1.16, 1.63].forEach((y, r) => {
    box(IVORY, rx, y, rz, rw, 0.05, 1.42);
    box(TRIM, rx + rw / 2 - 0.01, y, rz, 0.02, 0.07, 1.42);
    if (r === 0) { cylX(STEEL, rx, y + 0.13, rz - 0.35, 0.1, 0.9, { seg: 8, res: 1 }); box(SAND, rx, y + 0.13, rz + 0.35, 0.8, 0.22, 0.4); box(WHITE, rx + 0.4, y + 0.14, rz + 0.35, 0.01, 0.08, 0.2); }
    if (r === 1) for (let k = 0; k < 4; k++) box([SKY, LILAC, BUTTER, MINT][k], rx - 0.2 + (k % 2) * 0.3, y + 0.11, rz - 0.5 + k * 0.33, 0.24, 0.18, 0.24);
    if (r === 2) for (let k = 0; k < 3; k++) { cylZ(WHITE, rx - 0.1, y + 0.09, rz - 0.45 + k * 0.45, 0.06, 0.32, { seg: 8, res: 3 }); transform(cylinder([LILAC, BLUSH, SKY][k], 0, 0, 0, 0.06, 0.12, { seg: 8, res: 3 }), { rotX: 90, move: [rx - 0.1, y + 0.09, rz - 0.23 + k * 0.45] }); }
  });

  // ---- the control booth on the right (as the original: base plate, glass side panel, back panel, desk, monitor)
  const bx0 = 1.35, bx1 = xr, bz0 = -0.44, bz1 = 1.42, bcx = (bx0 + bx1) / 2;
  box(TEAL, bcx, 0.15, (bz0 + bz1) / 2, bx1 - bx0, 0.06, bz1 - bz0);
  box(BUTTER, bcx, 0.181, bz1 - 0.06, bx1 - bx0, 0.004, 0.08);
  box(WALL2, bcx, 1.08, bz0, bx1 - bx0, 1.86, 0.12, { uv: 1.5 });
  box(IVORY, bcx, 2.02, bz0, bx1 - bx0 + 0.04, 0.05, 0.16);
  // the glass side panel in a navy frame, glazed on both faces
  box(NAVY, bx0, 1.08, (bz0 + bz1) / 2, 0.1, 1.86, bz1 - bz0);
  crop(decal(GLASS, bx0 - 0.052, 1.12, (bz0 + bz1) / 2, bz1 - bz0 - 0.16, 1.5, '-x'), cellCrop('ctrl'), 256, 256);
  crop(decal(GLASS, bx0 + 0.052, 1.12, (bz0 + bz1) / 2, bz1 - bz0 - 0.16, 1.5, '+x'), cellCrop('flow'), 256, 256);
  box(IVORY, bx0, 2.03, (bz0 + bz1) / 2, 0.14, 0.05, bz1 - bz0 + 0.04);
  box(IVORY, bx0, 1.12, (bz0 + bz1) / 2, 0.12, 0.04, bz1 - bz0);
  // desk (as the original's table on navy legs) with monitors, a chair
  box(WHITE, 2.51, 1.19, 0.49, 1.39, 0.06, 1.05);
  for (const x of [1.96, 3.07]) box(NAVY, x, 0.66, 0.49, 0.11, 1.0, 0.84);
  box(NAVY, 2.51, 1.62, 0.21, 1.16, 0.62, 0.08);
  crop(decal(GLASS, 2.51, 1.62, 0.252, 1.06, 0.52, '+z'), cellCrop('flow'), 256, 256);
  box(STEEL, 2.51, 1.27, 0.2, 0.1, 0.12, 0.08);
  box(WHITE, 2.51, 1.23, 0.7, 0.5, 0.02, 0.16); box(LILAC, 2.95, 1.27, 0.75, 0.08, 0.08, 0.08);
  chair(2.45, 1.3, 180, LILAC, 0.18);
  notice(2.0, 1.55, bz0 + 0.065, '+z', 1, 0.4);
  // ---- two high-pressure air tanks at the back right, piped to the floor
  for (const [x, z] of [[2.95, -2.15], [2.95, -1.3]]) {
    box(STEEL, x, 0.17, z, 0.6, 0.1, 0.6);
    cylinder(LILAC, x, 1.3, z, 0.32, 2.2, { seg: 12, res: 3, bevel: 0.12 });
    cylinder(WHITE, x, 1.9, z, 0.33, 0.05, { seg: 12, res: 10, caps: false });
    box(DARK, x - 0.3, 1.1, z, 0.04, 0.16, 0.16);
  }
  bar(STEEL, [2.55, 0.5, -2.15], [2.55, 0.5, -0.6], 0.06);
  bar(STEEL, [2.55, 0.5, -0.6], [2.55, 0.25, -0.5], 0.06);
  sticker(SIGN, 2.62, 1.4, -1.72, 0.36, 0.18, '-x', smallCrop(1));

  // ---- back wall: a small desk, chart, boxes, plant, extinguisher
  desk(-0.25, zi + 0.32, 1.4, '+z', { cell: 'ctrl', monitors: 1 });
  chair(-0.2, -1.8, 160, NAVY);
  notice(1.0, 1.5, zi + 0.012, '+z', 1, 0.5);
  boxes(-1.6, -2.25, -12);
  bigPlant(xl + 0.35, -2.3, 1.0);
  extinguisher(xr - 0.25, 1.95);

  // ---- outside: side windows, AC unit and drainpipe on the left (reaching the plot edge), street life
  win(X1, 1.9, -1.4, 0.8, 0.7, '+x', { cell: 'ctrl', frame: NAVY, sill: 0.07 });
  innerWindow(xr, 2.45, -1.0, 0.6, 0.5, '-x', 'flow');
  win(X0, 2.05, -1.6, 0.8, 0.7, '-x', { cell: 'flow', frame: NAVY, sill: 0.12 });
  innerWindow(xl, 2.05, -1.6, 0.8, 0.7, '+x', 'ctrl');
  acUnit(X0, 0, 1.5, '-x');
  pipe(X0, -0.3, 3.2, '-x');
  bins(-0.1, Z1 + 0.26, '+z');
  pot(1.2, Z1 + 0.3, { r: 0.2, flower: LILAC }); pot(1.75, Z1 + 0.3, { r: 0.16, flower: BUTTER });
  bench(3.0, Z1 + 0.25, '+z', 0.9);
  return out;
}
