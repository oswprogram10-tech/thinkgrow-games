// Charging cabinets and presentation podiums: original closed/open sides and variant layouts retained.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { M, A, print, screw, materials } from './_bundle-prp043-materials.mjs';

const small = { seg: 1, res: 10, uv: .6 };
const round = (m, x, y, z, w, h, d, r = .006, seg = 1) => roundedBox(m, x, y, z, w, h, d, r, { ...small, seg });
const flat = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: .7 });
function fit(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = min.map(() => -Infinity);
  for (const p of parts) for (let i = 0; i < p.positions.length; i++) {
    const k = i % 3; min[k] = Math.min(min[k], p.positions[i]); max[k] = Math.max(max[k], p.positions[i]);
  }
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (max[k] - min[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i++) {
      const k = i % 3;
      p.positions[i] = (p.positions[i] - min[k]) * scale[k] - (k === 1 ? 0 : target[k] / 2);
    }
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]);
      const l = Math.hypot(...n) || 1;
      n.forEach((v, k) => { p.normals[i + k] = v / l; });
    }
    p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  }
}

function cabinet(row, variant) {
  const { w: W, d: D, h: H } = row, count = [4, 5, 6][variant - 1];
  const back = -D / 2, front = D / 2 - .037;
  const innerBack = back + .027, innerFront = front - .024;
  const innerD = innerFront - innerBack, innerZ = (innerBack + innerFront) / 2;
  // Original full-height enclosure, four internal storage levels and tall vertical doors.
  round(M.top, 0, H - .017, -.018, W, .034, D - .036, .01, 2);
  round(M.wood, 0, .039, -.018, W, .042, D - .036);
  for (const s of [-1, 1]) round(M.wood, s * (W / 2 - .02), (H + .03) / 2, -.018, .032, H - .068, D - .036);
  round(M.wood, 0, H / 2, back + .014, W - .03, H - .064, .024);
  const cell = (W - .044) / count;
  for (let i = 1; i < count; i++) flat(M.top, -W / 2 + .022 + cell * i, .79, innerZ, .015, 1.45, innerD);
  for (let i = 1; i < 4; i++) flat(M.top, 0, .048 + i * .37625, innerZ, W - .05, .019, innerD);
  round(M.trim, 0, .083, front - .003, W - .048, .035, .027);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    round(M.rubber, sx * (W / 2 - .075), .012, sz * (D / 2 - .068) - .009, .07, .024, .065);
  }
  const doorY = .795, doorH = H - .132;
  for (let i = 0; i < count; i++) {
    const x = -W / 2 + .022 + cell * (i + .5), dw = cell - .009;
    round(M.paint, x, doorY, front - .011, dw, doorH, .024, .008, 2);
    // Visible original small upper plate becomes an assigned-device badge.
    flat(M.steel, x, 1.321, front + .002, .093, .102, .005);
    print(A.numbers[i], x, 1.321, front + .0051, .083, .092);
    flat(i === count - 1 ? M.accent : M.trim, x + .032, 1.245, front + .003, .014, .009, .005);
    // Shallow vent cuts and their upper metal lips use quads, leaving room for real hinge barrels.
    for (const y of [1.437, .231]) for (let v = 0; v < 3; v++) {
      decal(M.dark, x, y - v * .016, front + .0015, dw * .51, .005, '+z');
      decal(M.steel, x, y - v * .016 + .0022, front + .0017, dw * .51, .0012, '+z');
    }
    const hx = x + dw * .27;
    for (const sy of [-1, 1]) flat(M.steel, hx, .78 + sy * .047, front + .01, .017, .016, .023);
    round(M.trim, hx, .78, D / 2 - .006, .015, .109, .012, .005);
    const lock = cylinder(M.steel, hx - .04, .854, front + .004, .01, .006, { axis: 'z', seg: 8, res: 10 });
    print(A.lock, hx - .04, .854, lock.box.max[2] + .0003, .016, .016);
    for (const y of [.435, 1.113]) {
      flat(M.steel, x - dw / 2 + .008, y, front + .003, .018, .046, .008);
      cylinder(M.steel, x - dw / 2 + .001, y, front + .008, .003, .046, { seg: 6, res: 10 });
      screw(x - dw / 2 + .008, y + .012, front + .0072, '+z', .009);
      screw(x - dw / 2 + .008, y - .012, front + .0072, '+z', .009);
    }
  }
  // The rear stays closed, with original horizontal construction rails and useful service fittings.
  for (let i = 1; i < 4; i++) flat(M.top, 0, .048 + i * .37625, back + .0032, W - .054, .015, .004);
  round(M.steel, 0, 1.289, back + .006, .35, .175, .008);
  print(A.vent, 0, 1.289, back + .0018, .328, .153, '-z');
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) screw(sx * .163, 1.289 + sy * .077, back + .0016, '-z', .009);
  print(A.service, -.17, .688, back + .0018, .28, .1225, '-z');
  round(M.steel, W * .28, .282, back + .005, .19, .095, .006);
  print(A.power, W * .28, .282, back + .0017, .18, .09, '-z');
  // Short secured lead stays inside the cabinet's nominal silhouette.
  for (const [y, len] of [[.16, .14], [.068, .05]]) cylinder(M.rubber, W * .28 - .052, y, back + .007, .006, len, { seg: 6, res: 10 });
  flat(M.steel, W * .28 - .052, .12, back + .01, .025, .012, .015);
  print(A.cabinet, W / 2 - .0033, 1.388, -.025, .28, .07, '+x');
  for (const sx of [-1, 1]) for (let i = 1; i < 4; i++) for (const z of [-.155, .135]) {
    screw(sx * (W / 2 - .0033), .048 + i * .37625, z, sx > 0 ? '+x' : '-x', .012);
  }
  // The reinforced variant retains its five doors, with small flush corner brackets.
  if (variant === 2) for (const sx of [-1, 1]) for (const y of [.115, H - .10]) {
    const x = sx * (W / 2 - .0031), facing = sx > 0 ? '+x' : '-x';
    decal(M.steel, x, y, -.17, .064, .017, facing);
    decal(M.steel, x, y + .017, -.1935, .017, .051, facing);
    screw(x + sx * .0002, y, -.15, facing, .009);
    screw(x + sx * .0002, y + .033, -.1935, facing, .009);
  }
}

function book(x, y, z, w, h, d, index = 0, laying = false) {
  const mat = index % 2 ? M.accent : M.trim;
  if (laying) {
    flat(mat, x, y + h / 2, z, w, h, d);
    flat(M.paper, x, y + h / 2, z + d / 2 + .0004, w - .009, h - .005, .002);
    print(A.pages, x, y + h / 2, z + d / 2 + .0015, w - .012, h - .008);
    print(A.book, x, y + h + .0005, z, w * .84, d * .62, 'up');
  } else {
    round(M.paper, x, y + h / 2, z - .003, w - .007, h - .012, d - .012, .002);
    for (const sx of [-1, 1]) flat(mat, x + sx * (w / 2 - .002), y + h / 2, z, .004, h, d);
    round(mat, x, y + h / 2, z + d / 2 - .004, w, h, .008, .003);
    print(A.pages, x, y + h - .0057, z - .003, w - .009, d - .016, 'up');
    print(A.spines[index % 4], x, y + h / 2, z + d / 2 + .0005, w * .88, h * .96);
  }
}

function podium(row, variant) {
  const { w: W, d: D } = row, count = [2, 3, 4][variant - 1];
  const BW = W * .85, BD = D * .867, side = .025, shelf = .045;
  // Original carcass: closed audience side (-z), open presenter shelving (+z).
  round(M.wood, 0, .5, -BD / 2 + .017, BW, 1, .034, .007, 2);
  for (const sx of [-1, 1]) round(M.wood, sx * (BW / 2 - side / 2), .5, 0, side, 1, BD, .005, 2);
  for (let i = 0; i <= count; i++) {
    const y = shelf / 2 + (1 - shelf) * i / count;
    round(M.top, 0, y, .002, BW - .026, shelf, BD - .02, .007, 2);
    if (i > 0 && i < count) {
      // Thin solid-timber lipping protects each plywood shelf's front edge.
      flat(M.wood, 0, y - .013, BD / 2 - .0062, BW - .071, .006, .004);
      print(A.shelf[(i - 1) % 4], -.1, y, BD / 2 - .0038, .135, .032);
      for (const sx of [-1, 1]) screw(sx * (BW / 2 - .042), y, BD / 2 - .0036, '+z', .011);
    }
  }
  // Concealed floor pads and small front corner protectors.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) round(M.rubber, sx * (BW / 2 - .04), .008, sz * (BD / 2 - .045), .047, .016, .05, .005);
  for (const sx of [-1, 1]) {
    flat(M.trim, sx * (BW / 2 - .019), .052, BD / 2 - .005, .022, .095, .01);
    screw(sx * (BW / 2 - .019), .075, BD / 2 + .0003, '+z', .01);
  }
  // Match the original 12/16/20 degree sloping worktop, overhang and 6cm edge.
  const angle = [12, 16, 20][variant - 1];
  const topD = .6 * [1, 1.05, .97][variant - 1], topY = 1.05;
  const onTop = p => transform(p, { rotX: angle, about: [0, topY, 0] });
  onTop(round(M.top, 0, topY, 0, W, .06, topD, .009, 2));
  onTop(round(M.wood, 0, topY - .009, topD / 2 - .001, W - .034, .008, .004, .001));
  onTop(round(M.trim, 0, topY + .034, topD / 2 - .026, W * .76, .012, .014, .005));
  // Presentation notes rest on the sloped surface, fixed by a brushed clip.
  const noteX = -.065, noteZ = -.025;
  onTop(round(M.paper, noteX, topY + .032, noteZ, .3, .003, .23, .002));
  onTop(print(A.notes, noteX, topY + .034, noteZ, .291, .218, 'up'));
  onTop(round(M.steel, noteX, topY + .038, noteZ - .106, .066, .009, .022, .003));
  // Pencil, eraser and a short remote sit beside the page, below the high back edge.
  const px = W * .31;
  onTop(round(M.accent, px, topY + .037, .015, .012, .012, .16, .004));
  onTop(flat(M.wood, px, topY + .037, -.072, .01, .01, .016));
  onTop(round(M.paint, px, topY + .038, .138, .039, .014, .027, .004));
  const remoteX = W * .19, remoteZ = -.10;
  onTop(round(M.rubber, remoteX, topY + .040, remoteZ, .046, .016, .086, .006));
  onTop(print(A.remote, remoteX, topY + .0483, remoteZ, .039, .078, 'up'));
  // Materials on shelves never change the catalog's open arrangement.
  const clearW = BW - .08, cellH = (1 - shelf) / count;
  if (variant === 1) {
    book(-clearW * .29, .045, .025, .055, .30, .22, 0);
    book(-clearW * .19, .045, .023, .045, .26, .22, 1);
    book(-clearW * .105, .045, .025, .04, .285, .22, 2);
    book(.105, .5225, .025, .27, .03, .20, 0, true);
    book(.12, .5525, .025, .245, .024, .19, 1, true);
  } else {
    book(-clearW * .30, .045, .02, .047, cellH * .73, .19, 0);
    book(-clearW * .21, .045, .02, .04, cellH * .66, .19, 1);
    book(-.065, .045 + cellH, .02, .27, .025, .19, variant, true);
  }
  const binY = .045 + cellH * (variant === 1 ? 0 : count - 1), bx = variant === 1 ? .13 : .10;
  const binH = Math.min(.145, cellH - .06), binW = .23, binD = .18, bz = .043;
  round(M.accent, bx, binY + binH / 2, bz, binW, binH, binD, .01);
  round(M.top, bx, binY + binH, bz, binW + .009, .015, binD + .008, .006);
  print(A.basket, bx, binY + binH / 2, bz + binD / 2 + .001, binW - .009, binH - .011);
  flat(M.dark, bx, binY + binH - .025, bz + binD / 2 + .0016, .057, .012, .003);
  if (variant === 3) {
    const cardY = .045 + 2 * cellH;
    round(M.paint, .105, cardY + .012, .025, .225, .024, .15, .007);
    flat(M.paper, .105, cardY + .028, .025, .19, .008, .12);
    print(A.cueCards, .105, cardY + .0323, .025, .184, .112, 'up');
  }
  // Audience plaque and discreet removable back-panel fittings.
  const rear = -BD / 2 - .0008;
  round(M.trim, 0, .668, rear, BW * .65, .205, .009, .009, 2);
  print(A.podium, 0, .668, rear - .0048, BW * .61, .184, '-z');
  for (const sx of [-1, 1]) for (const y of [.13, .895]) screw(sx * (BW / 2 - .041), y, -BD / 2 - .0003, '-z', .012);
  flat(M.top, 0, .089, -BD / 2 - .0002, BW - .07, .018, .005);
}

export default async function make(row) {
  const match = row.short.match(/-(00[123])-v1$/);
  if (!match) throw new Error(`Unexpected prp043 variant: ${row.short}`);
  const variant = Number(match[1]);
  const isCabinet = row.short.includes('charging-cabinet');
  const paint = [P.sky, P.sage, P.blush][variant - 1];
  const look = { paint, wood: isCabinet ? 'oak' : ['pine', 'pine', 'oak'][variant - 1],
    trim: isCabinet ? P.teal : [P.teal, P.sage, P.blush][variant - 1], accent: [P.butter, P.sage, P.blush][variant - 1] };
  if (isCabinet) cabinet(row, variant); else podium(row, variant);
  // Grain follows the tall panels instead of reading as closely spaced horizontal stripes.
  for (const part of allParts()) if (part.material === M.wood || part.material === M.top) {
    for (let i = 0; i < part.uvs.length; i += 2) {
      [part.uvs[i], part.uvs[i + 1]] = [part.uvs[i + 1], part.uvs[i]];
    }
  }
  fit(row);
  return materials(look);
}
