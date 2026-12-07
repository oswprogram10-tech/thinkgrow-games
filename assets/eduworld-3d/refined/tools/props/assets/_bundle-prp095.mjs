import { allParts, decal } from '../../kit.mjs';
import { sourceElements } from './_bundle-prp095-source.mjs';
import { M, A, materialsFor } from './_bundle-prp095-materials.mjs';
import { soft, flat, tube, originalTube, print, screw } from './_bundle-prp095-geometry.mjs';

const frontPrint = (key, x, y, z, w, h) => print(M.PRINT, A[key], x, y, z, w, h);
const topPrint = (key, x, y, z, w, d) => print(M.PRINT, A[key], x, y, z, w, d, 'up');

function nameplate(key, x, y, z, w, h) {
  soft(M.IVORY, x, y, z, w, h, .005, .002);
  frontPrint(key, x, y, z + .0027, w - .008, h - .007);
}

function parcel(x, bottom, z, w = .17, h = .105, d = .13, ribbon = M.PEACH) {
  soft(M.KRAFT, x, bottom + h / 2, z, w, h, d, .007);
  decal(ribbon, x, bottom + h / 2, z + d / 2 + .0007, w * .13, h - .007, '+z');
  decal(ribbon, x, bottom + h + .0007, z, w * .13, d - .008, 'up');
  decal(ribbon, x, bottom + h + .0009, z, w - .008, d * .12, 'up');
  decal(M.WOODSEAM, x, bottom + h + .0005, z, w - .016, .0012, 'up');
  topPrint('thanks', x - w * .23, bottom + h + .0016, z, w * .35, d * .4);
  // Two little folded ribbon loops read as a tied gift at room scale.
  soft(ribbon, x - .012, bottom + h + .005, z, .023, .008, .014, .003);
  soft(ribbon, x + .012, bottom + h + .005, z, .023, .008, .014, .003);
}

function stationery(x, y, z, colour, type = 0) {
  const heights = [.135, .105, .12, .095], h = heights[type % 4], w = type === 3 ? .125 : .1;
  soft(colour, x, y + h / 2, z, w, h, .075, .005);
  frontPrint('product' + type, x, y + h * .56, z + .0379, w * .88, h * .53);
  decal(M.IVORYSEAM, x, y + h - .008, z + .038, w - .012, .0012, '+z');
  // Folded carton closure, a short packaging seam, and a tiny thumb tab.
  decal(M.PAPER, x, y + h + .0004, z, w - .012, .055, 'up');
  decal(colour, x, y + h + .001, z + .02, .024, .014, 'up');
}

function display(row, elements) {
  const wood = elements.filter(e => e.run % 2 === 0), caps = elements.filter(e => e.run % 2 === 1);
  const n = caps.length;
  for (const [i, body] of wood.entries()) {
    soft(M.WOOD, ...body.center, body.size[0], body.size[1], body.size[2], .012, { seg: 1, res: .5, compact: false, uv: .65 });
    const cap = caps[i];
    soft(M.IVORY, ...cap.center, cap.size[0], cap.size[1], cap.size[2], .014, { seg: 2, res: .55, compact: false, uv: .5 });
    const faceZ = body.max[2] + .003, labelY = body.max[1] - .036;
    nameplate('category' + (i % 4), -row.w * .19, labelY, faceZ, .22, .038);
    nameplate(i === n - 1 ? 'fresh' : 'price' + (i % 3), row.w * .19, labelY, faceZ, .19, .038);
    for (const side of [-1, 1]) {
      screw(M, side * (body.size[0] / 2 - .055), body.max[1] - .065, body.max[2] + .001, '+z');
      // End-panel joinery follows the original step blocks; it is not a new door.
      decal(M.WOODSEAM, side * (body.size[0] / 2 + .0005), body.size[1] * .47, body.center[2], .0015, Math.max(.07, body.size[1] - .12), side > 0 ? '+x' : '-x');
    }
    // Fine, same-colour laminate edge band on the long customer-facing edge.
    decal(M.IVORYSEAM, 0, cap.min[1] + .01, cap.max[2] - .00005, cap.size[0] - .055, .0012, '+z');
    if (i < n - 1) {
      const bottom = cap.max[1] + .0004, z = cap.center[2] + .015;
      soft(M.IVORY, -row.w * .24, bottom + .0045, z - .003, row.w * .16 + .13, .009, .116, .003);
      stationery(-row.w * .32, bottom + .009, z, [M.SKY, M.SAGE, M.BLUSH, M.BUTTER][i % 4], i % 4);
      stationery(-row.w * .16, bottom + .009, z - .007, [M.BLUSH, M.BUTTER, M.SKY, M.SAGE][i % 4], (i + 1) % 4);
      const nx = row.w * .065;
      soft(M.PAPER, nx, bottom + .018, z, .17, .036, .13, .004);
      soft([M.SAGE, M.SKY, M.BUTTER][i % 3], nx, bottom + .04, z, .177, .008, .137, .003);
      topPrint('product3', nx, bottom + .0447, z, .13, .07);
      decal(M.TEAL, nx + .055, bottom + .0452, z, .012, .12, 'up');
      decal(M.TEAL, nx + .055, bottom + .024, z + .069, .012, .035, '+z');
      for (let line = 0; line < 3; line++) decal(M.IVORYSEAM, nx, bottom + .009 + line * .008, z + .0652, .15, .001, '+z');
      parcel(row.w * .31, bottom, z, .14, .09 + (i % 2) * .014, .12, [M.PEACH, M.TEAL, M.BLUSH][i % 3]);
    }
  }
  const first = wood[0];
  nameplate('shop', 0, .115, first.max[2] + .003, .42, .067);
  decal(M.WOODSEAM, 0, .033, first.max[2] + .0004, first.size[0] - .09, .0016, '+z');
  const last = wood.at(-1), back = last.min[2] - .0006;
  print(M.PRINT, A.service, 0, .15, back, .2, .05, '-z');
  for (const side of [-1, 1]) {
    for (const y of [.065, last.max[1] - .065]) screw(M, side * (last.size[0] / 2 - .06), y, back, '-z');
    decal(M.WOODSEAM, side * row.w * .27, last.max[1] / 2, back, .0014, last.max[1] - .09, '-z');
    // Routed finger grips on the sides of the rear module, in the same tan wood.
    soft(M.WOODSEAM, side * (last.size[0] / 2 + .0006), last.max[1] * .58,
      last.center[2], .002, .026, .13, .0008);
    soft(M.WOOD, side * (last.size[0] / 2 + .0013), last.max[1] * .58 - .01,
      last.center[2], .002, .005, .116, .0008);
  }
}

function tapeDispenser(x, bottom, z, accent) {
  soft(accent, x, bottom + .025, z, .085, .05, .16, .008);
  tube(M.BUTTER, x, bottom + .071, z - .023, .039, .05, 'x', 12);
  for (const side of [-1, 1]) tube(M.PAPER, x + side * .0255, bottom + .071, z - .023, .019, .0015, 'x', 10);
  flat(M.PAPER, x, bottom + .073, z + .03, .043, .002, .065);
  soft(M.METAL, x, bottom + .054, z + .067, .066, .008, .023, .003);
  for (let i = 0; i < 5; i++) flat(M.INK, x - .023 + i * .0115, bottom + .0583, z + .076, .002, .001, .006);
}

function toolCup(x, bottom, z, colour) {
  soft(colour, x, bottom + .036, z, .094, .072, .09, .008);
  decal(M.FRAMESEAM, x, bottom + .0724, z, .073, .069, 'up');
  for (const [i, mat] of [M.BUTTER, M.SKY].entries()) {
    const mx = x - .022 + i * .023;
    tube(mat, mx, bottom + .1 + i * .01, z - .012, .0045, .12, 'y', 8);
    tube(M.PAPER, mx, bottom + .159 + i * .01, z - .012, .0048, .009, 'y', 8);
  }
  soft(M.METAL, x + .025, bottom + .1, z - .012, .013, .13, .003, .001);
  for (let i = 0; i < 6; i++) decal(M.INK, x + .026, bottom + .085 + i * .013, z - .0103, .007, .001, '+z');
  // Rounded scissor finger loops with small recessed centres, tucked into the cup.
  for (const side of [-1, 1]) {
    tube(M.PEACH, x + side * .013, bottom + .134, z + .018, .013, .007, 'z', 10);
    tube(M.INK, x + side * .013, bottom + .134, z + .022, .006, .001, 'z', 8);
    soft(M.METAL, x + side * .006, bottom + .105, z + .018, .005, .05, .003, .001);
  }
}

function packing(row, elements) {
  const sx = row.w / 1.8, sz = row.d / .78;
  const solids = elements.filter(e => e.material === 0), round = elements.filter(e => e.material === 1);
  for (const e of solids) {
    const mat = [M.IVORY, M.FRAME, M.WOOD, M.IVORY, M.ACCENT][e.run];
    soft(mat, ...e.center, e.size[0], e.size[1], e.size[2], e.run === 0 ? .016 : .006,
      { seg: e.run === 0 ? 2 : 1, res: e.run === 0 ? .55 : .8, compact: e.run !== 0, uv: .6 });
  }
  for (const e of round) originalTube(M.FRAME, e, row.h);
  const top = solids[0], cabinet = solids.find(e => e.run === 2);
  const fronts = solids.filter(e => e.run === 4).sort((a, b) => b.center[1] - a.center[1]);
  for (const [i, e] of fronts.entries()) {
    const y = e.center[1] + Math.min(.043, e.size[1] * .28), z = e.max[2] + .001;
    frontPrint('drawer' + i, e.center[0], y, z, Math.min(.135, e.size[0] * .4), .029);
    for (const side of [-1, 1]) screw(M, e.center[0] + side * .075 * sx, e.center[1], e.max[2] + .002, '+z', .004);
    // Tiny drawer-edge reveals retain the blue, pink or green on the full face.
    decal(M.FRAMESEAM, e.center[0], e.min[1] + .006, e.max[2] + .0003, e.size[0] - .02, .0012, '+z');
  }
  const topDrawer = fronts[0];
  tube(M.METAL, topDrawer.max[0] - .032, topDrawer.max[1] - .027, topDrawer.max[2] + .0013, .006, .002, 'z', 10);
  decal(M.INK, topDrawer.max[0] - .032, topDrawer.max[1] - .027, topDrawer.max[2] + .0025, .0014, .005, '+z');
  const rightWall = solids.filter(e => e.run === 2 && e.size[0] < .1).at(-1);
  for (const y of [.08, .53]) for (const end of [-1, 1]) {
    screw(M, rightWall.max[0] + .001, y, rightWall.center[2] + end * rightWall.size[2] * .37, '+x', .004);
  }
  // Original leg or end-panel footprints with soft, replaceable floor caps.
  for (const e of solids.filter(e => e.run === 1 && e.min[1] < .001)) {
    soft(M.RUBBER, e.center[0], .01, e.center[2], e.size[0] + .001, .02, e.size[2] + .001, .004);
    if (e.size[2] > .2) for (const side of [-1, 1]) screw(M, e.max[0] + .001, .09, side * e.size[2] * .34, '+x');
    else screw(M, e.center[0], .69, e.max[2] + .001, '+z', .004);
  }
  // Edge banding stays ivory, including the short edges of the work surface.
  decal(M.IVORYSEAM, 0, .752, top.max[2] - .00005, row.w - .06, .0013, '+z');
  const workY = .8007;
  topPrint('mat', .18 * row.w, workY, .07 * sz, row.w * .43, .32 * sz);
  soft(M.IVORY, .18 * row.w, workY + .003, .205 * sz, .43, .006, .033, .002);
  topPrint('ruler', .18 * row.w, workY + .0063, .205 * sz, .416, .028);
  soft(M.KRAFT, .17 * row.w, workY + .066, -.012, .28, .13, .21, .007);
  flat(M.BUTTER, .17 * row.w, workY + .131, -.012, .034, .0015, .2);
  flat(M.BUTTER, .17 * row.w, workY + .064, .0938, .034, .126, .001);
  topPrint('shipping', .17 * row.w - .064, workY + .132, -.012, .075, .09);
  frontPrint('thanks', .17 * row.w, workY + .075, .0946, .16, .035);
  tapeDispenser(-.12 * row.w, workY, .13 * sz, fronts.length === 4 ? M.BLUSH : fronts.length === 3 ? M.SAGE : M.SKY);
  // Flat kraft envelopes, paper folds and a short Korean stock label.
  for (let i = 0; i < 3; i++) soft(M.KRAFT, cabinet.center[0] + .01 * i, workY + .005 + .009 * i, -.015 * sz, .225, .009, .15, .003);
  topPrint('drawer2', cabinet.center[0] + .015, workY + .028, -.015 * sz, .12, .04);
  toolCup(-.36 * row.w, workY, .2 * sz, fronts.length === 4 ? M.BLUSH : fronts.length === 3 ? M.SAGE : M.SKY);
  // The original high rail becomes a useful suspended wrapping-paper holder.
  const rail = round.at(-1), railY = 1.25, shaftY = 1.15, railZ = rail.center[2];
  for (const side of [-1, 1]) {
    soft(M.FRAME, side * rail.size[0] * .46, (railY + shaftY) / 2, railZ, .012, railY - shaftY, .018, .004);
    screw(M, side * rail.size[0] * .46, shaftY + .018, railZ + .011, '+z', .004);
  }
  tube(M.METAL, 0, shaftY, railZ, .007, rail.size[0] * .96, 'x', 10);
  tube(M.KRAFT, -.15 * row.w, shaftY, railZ, .055, .36 * row.w, 'x', 16);
  for (const side of [-1, 1]) tube(M.PAPER, -.15 * row.w + side * .182 * row.w, shaftY, railZ, .025, .009, 'x', 10);
  for (const side of [-1, 1]) tube(M.FRAMESEAM, -.15 * row.w + side * .185 * row.w, shaftY, railZ, .014, .0015, 'x', 8);
  // A short free edge makes the roll's purpose visible without hiding the frame.
  soft(M.KRAFT, -.15 * row.w, shaftY - .069, railZ + .047, .34 * row.w, .075, .004, .001);
  frontPrint('wrap', -.15 * row.w, shaftY - .07, railZ + .0492, .26, .038);
  for (const [i, colour] of [M.BLUSH, M.SAGE, M.BUTTER].entries()) {
    const x = (.11 + .083 * i) * row.w;
    tube(colour, x, shaftY, railZ, .035, .055 * sx, 'x', 12);
    for (const side of [-1, 1]) tube(M.PAPER, x + side * .029 * sx, shaftY, railZ, .04, .004, 'x', 12);
    soft(colour, x, shaftY - .081 - i * .012, railZ + .033, .018, .115 + i * .024, .002, .0008);
  }
  frontPrint('station', .15 * row.w, .771, top.max[2] - .00005, .35, .025);
  const backWood = solids.find(e => e.run === 2 && e.size[0] > .2);
  print(M.PRINT, A.service, backWood.center[0], .52, backWood.min[2] - .0008, .18, .043, '-z');
}

export default async function make(row) {
  const packingStation = row.short.includes('packing-station');
  const elements = sourceElements(row.short);
  const result = await materialsFor(elements, packingStation);
  if (packingStation) packing(row, elements); else display(row, elements);
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds the 6000 point limit`);
  return { ...result, bake: { strength: .32, far: .18 } };
}
