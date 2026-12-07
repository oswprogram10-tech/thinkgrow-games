import { roundedBox, box, cylinder, transform, allParts } from '../../kit.mjs';
import { M, A, print, screw, mapTop } from './_bundle-prp046-materials.mjs';

const soft = (m, x, y, z, w, h, d, r = .006, opt = {}) =>
  roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 1, uv: .6, ...opt });
const cyl = (m, x, y, z, r, length, axis = 'y', seg = 10) =>
  cylinder(m, x, y, z, r, length, { axis, seg, res: 1 });
const bookColors = [M.teal, M.blush, M.butter, M.sky, M.lilac, M.clay];

function upright(x, H, t, D, outer, offset) {
  const p = soft(M.wood, x, H / 2, 0, t, H, D, outer ? .008 : .006, { seg: outer ? 2 : 1, res: .5 });
  // Grain follows the length of real upright boards, on both side and end faces.
  for (let i = 0; i < p.positions.length / 3; i++) {
    p.uvs[i * 2] = p.positions[i * 3 + 1] / .75;
    p.uvs[i * 2 + 1] = offset + (Math.abs(p.normals[i * 3]) > .5 ? p.positions[i * 3 + 2] : p.positions[i * 3]) / .75;
  }
  return p;
}

function book(x, base, z, w, h, d, color, lean = 0) {
  const start = allParts().length, m = bookColors[color % 6];
  soft(m, x, base + h / 2, z, w, h, d, .003);
  print(A.spines[color % 6], x, base + h / 2, z + d / 2 + .0005, w * .87, h * .96);
  print(A.pages, x, base + h / 2, z - d / 2 - .0005, w - .007, h - .014, '-z');
  print(A.pages, x, base + h + .0003, z - .004, w - .007, d - .014, 'up');
  if (lean) for (const p of allParts().slice(start)) transform(p, { rotZ: lean, about: [x - Math.sign(lean) * w / 2, base, z] });
}
function books(cx, floor, cw, D, seed, count = 3) {
  const bw = Math.min(.047, cw * .16), total = count * (bw + .007), start = cx - total / 2 + bw / 2;
  for (let j = 0; j < count; j++) book(start + j * (bw + .007), floor, .014 + (j % 2) * .008, bw, .24 + ((seed + j * 2) % 5) * .024, Math.min(.245, D - .1), seed + j, j === count - 1 && seed % 2 ? -2 : 0);
  const end = start + (count - 1) * (bw + .007) + bw / 2 + .012;
  soft(M.accent, end, floor + .08, .01, .012, .16, .2, .004);
  box(M.accent, end - .021, floor + .003, .01, .055, .006, .2);
}
function flatBooks(cx, floor, D, seed) {
  for (let j = 0; j < 2; j++) {
    const w = .205 - j * .018, h = .034 + j * .008, z = .016;
    const y = floor + (j ? .034 : 0) + h / 2;
    soft(bookColors[(seed + j) % 6], cx + j * .008, y, z, w, h, Math.min(D - .11, .25), .003);
    print(A.pages, cx + j * .008, y, z + Math.min(D - .11, .25) / 2 + .0005, w * .93, h * .67);
  }
}
function basket(cx, floor, w, D, second = false) {
  const d = Math.min(.29, D - .09), h = .19, z = .002;
  soft(M.fabric, cx, floor + h / 2, z, w, h, d, .015);
  soft(M.edge, cx, floor + h - .005, z, w + .012, .021, d + .012, .006);
  for (const sign of [-1, 1]) {
    print(second ? A.case : A.basket, cx, floor + h / 2, z + sign * (d / 2 + .0005), w * .95, h * .91, sign > 0 ? '+z' : '-z');
    soft(M.navy, cx, floor + h * .7, z + sign * (d / 2 + .001), .064, .018, .003, .005);
  }
}
function plant(cx, floor, z = 0) {
  cyl(M.clay, cx, floor + .045, z, .051, .09, 'y', 10);
  cyl(M.clay, cx, floor + .086, z, .057, .018, 'y', 10);
  cyl(M.wood, cx, floor + .096, z, .047, .004, 'y', 10);
  cyl(M.leaf, cx, floor + .145, z, .006, .1, 'y', 6);
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2, y = floor + .16 + (i % 2) * .038;
    const p = soft(M.leaf, cx + Math.sin(angle) * .035, y, z + Math.cos(angle) * .035, .05, .075, .018, .009);
    transform(p, { rotY: i * 90, rotZ: i % 2 ? -30 : 30, about: [cx, y, z] });
  }
}

export function bookshelf({ w: W, d: D, h: H }, variant) {
  const columns = [3, 4, 5][variant - 1], t = .045, pitch = W / columns;
  // The full-height oak dividers and all four birch boards retain the original open grid.
  for (const sign of [-1, 1]) upright(sign * (W / 2 - t / 2 - .0008), H, t - .0016, D - .002, true, sign * .21);
  for (let i = 1; i < columns; i++) upright(-W / 2 + i * pitch, H, t, D - .008, false, i * .23);
  const floors = [];
  for (let j = 0; j < 4; j++) {
    const cy = t / 2 + j * (H - t) / 3;
    soft(M.edge, 0, cy, 0, W, t, j === 3 ? D : D - .004, .008, { seg: j === 3 ? 2 : 1, res: .5 });
    if (j < 3) floors.push(cy + t / 2);
    if (j < 3) for (const sign of [-1, 1]) {
      // Recessed colour strips and small fasteners live inside the original depth envelope.
      box(M.accent, 0, cy - .016, sign * (D / 2 - .0015), W - .04, .008, .002);
      const labelX = -W / 2 + pitch * (.5 + (j % columns));
      print(A.labels[j], labelX, cy + .003, sign * (D / 2 - .0002), Math.min(.17, pitch - .055), .029, sign > 0 ? '+z' : '-z');
      for (const sx of [-1, 1]) screw(sx * (W / 2 - .0225), cy, sign * (D / 2 - .0001), sign > 0 ? '+z' : '-z');
    }
  }
  const cell = c => -W / 2 + pitch * (c + .5), cw = pitch - t * 1.5;
  books(cell(0), floors[0], cw, D, variant, 3);
  books(cell(columns - 1), floors[1], cw, D, variant + 2, 3);
  books(cell(0), floors[2], cw, D, variant + 4, 3);
  books(cell(columns - 1), floors[2], cw, D, variant + 1, 2);
  basket(cell(columns - 1), floors[0], Math.min(cw - .035, .29), D);
  flatBooks(cell(1), floors[1], D, variant + 2);
  plant(cell(1), floors[2], -.005);
  if (columns > 3) basket(cell(1), floors[0], Math.min(cw - .035, .245), D, true);
  if (columns > 4) flatBooks(cell(2), floors[1], D, variant);
  for (const sign of [-1, 1]) {
    // Flush side medallions, visible from either side of the room divider.
    print(A.library, sign * (W / 2 - .0012), H * .43, 0, D * .62, .15, sign > 0 ? '+x' : '-x');
    for (const z of [-1, 1]) box(M.rubber, sign * (W / 2 - .028), .004, z * (D / 2 - .035), .045, .008, .05);
  }
}

function cableLoop(cx, cy, cz, radius, facing = 'z') {
  const P = [], N = [], U = [], I = [], segments = 12, ring = 4, tube = .004;
  for (let i = 0; i <= segments; i++) for (let j = 0; j < ring; j++) {
    const a = i * Math.PI * 2 / segments, b = j * Math.PI * 2 / ring;
    const x = (radius + tube * Math.cos(b)) * Math.cos(a), y = (radius + tube * Math.cos(b)) * Math.sin(a), z = tube * Math.sin(b);
    const n = [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)];
    P.push(cx + x, cy + (facing === 'up' ? z : y), cz + (facing === 'up' ? y : z));
    N.push(n[0], facing === 'up' ? n[2] : n[1], facing === 'up' ? n[1] : n[2]); U.push(i / segments, j / ring);
  }
  for (let i = 0; i < segments; i++) for (let j = 0; j < ring; j++) {
    const a = i * ring + j, b = i * ring + (j + 1) % ring, c = b + ring, d = a + ring;
    I.push(a, b, c, a, c, d);
  }
  allParts().push({ material: M.rubber, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [cx - radius - tube, cy - (facing === 'up' ? tube : radius + tube), cz - (facing === 'up' ? radius + tube : tube)],
      max: [cx + radius + tube, cy + (facing === 'up' ? tube : radius + tube), cz + (facing === 'up' ? radius + tube : tube)] } });
}
function projector(cx, floor, D) {
  const z = .018, w = .335, d = Math.min(.255, D - .15), h = .116;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.rubber, cx + sx * .126, floor + .007, z + sz * d * .31, .026, .014, .026);
  soft(M.ivory, cx, floor + .014 + h / 2, z, w, h, d, .019, { seg: 2 });
  box(M.navy, cx, floor + .038, z + d / 2 - .003, w - .027, .004, .009);
  const front = z + d / 2;
  cyl(M.navy, cx + .096, floor + .079, front + .007, .039, .02, 'z', 12);
  cyl(M.steel, cx + .096, floor + .079, front + .019, .032, .009, 'z', 12);
  cyl(M.navy, cx + .096, floor + .079, front + .024, .025, .005, 'z', 12);
  print(A.lens, cx + .096, floor + .079, front + .0267, .034, .034);
  print(A.vents, cx - .064, floor + .07, front + .0007, .145, .045);
  print(A.ports, cx, floor + .069, z - d / 2 - .0005, .147, .075, '-z');
  print(A.projector, cx - .025, floor + .1305, z, .19, .075, 'up');
  print(A.controls, cx + .1, floor + .1305, z - .06, .09, .036, 'up');
}
function equipmentCase(cx, floor, z = -.005, w = .23) {
  soft(M.fabric, cx, floor + .055, z, w, .11, .195, .014);
  soft(M.accent, cx, floor + .112, z, w + .004, .018, .199, .007);
  print(A.case, cx, floor + .058, z + .098, w - .014, .083);
  print(A.case, cx, floor + .058, z - .098, w - .014, .083, '-z');
  for (const sign of [-1, 1]) print(A.latch, cx + sign * w * .32, floor + .095, z + .0982, .013, .031);
  soft(M.navy, cx, floor + .076, z + .102, .064, .016, .008, .005);
}

export function cart({ w: W, d: D, h: H }, variant) {
  const sx = W / .8, sz = D / .5, cx = .065 * sx, shelfW = .65 * sx, shelfD = .48 * sz;
  const levels = [2, 3, 4][variant - 1], bottom = H - .8825, upper = H - .1625;
  const floors = [];
  // The offset decks, four teal uprights, left-hand pull and 2/3/4 levels match the original.
  for (const x of [-.21 * sx, .34 * sx]) for (const z of [-.19 * sz, .19 * sz]) {
    cylinder(M.tube, x, H - .51, z, .016, .83, { axis: 'y', seg: 10, caps: true, res: .35 });
    const wx = x + (x < 0 ? .01 : -.01) * sx, wz = z * (.18 / .19);
    cyl(M.rubber, wx, .045, wz, .045, .035, 'x', 12);
    cyl(M.steel, wx + .018, .045, wz, .021, .004, 'x', 10);
    soft(M.steel, wx, .093, wz, .05, .055, .021, .005);
    cyl(M.steel, wx, .137, wz, .01, .044, 'y', 8);
    if (z > 0) soft(M.accent, wx + .014, .079, wz + .023, .044, .012, .03, .004);
  }
  for (let j = 0; j < levels; j++) {
    const y = bottom + (upper - bottom) * j / (levels - 1);
    soft(M.edge, cx, y + .0175, 0, shelfW, .035, shelfD, .013, { res: .5 });
    floors.push(y + .035);
    for (const side of [-1, 1]) {
      soft(M.accent, cx, y + .0575, side * (shelfD / 2 - .012), shelfW, .045, .018, .005);
      for (const x of [-1, 1]) screw(cx + x * (shelfW / 2 - .026), y + .058, side * (shelfD / 2 - .0025), side > 0 ? '+z' : '-z');
    }
  }
  // Keep the top height exact: the inset rubber mat fills the final 3 mm of the original deck.
  soft(M.edge, cx, H - .0265, 0, .67 * sx, .047, D, .012, { seg: 2, res: .5 });
  const matW = .43 * sx, matD = .33 * sz;
  const mat = soft(M.print, cx, H - .0015, 0, matW, .003, matD, .0014);
  mapTop(mat, A.mat, cx, 0, matW, matD);
  for (const x of [-.175 * sx, .305 * sx]) soft(M.steel, x, H - .071, 0, .022, .09, .024, .005);
  // Original left pull projects to x = -W/2, keeping the entire prop centred.
  cyl(M.tube, -.33 * sx, H - .095, 0, .018, .14 * sx, 'x', 10);
  cyl(M.rubber, -.36 * sx, H - .095, 0, .019, .08 * sx, 'x', 10);
  for (const sign of [-1, 1]) print(A.cart, cx, upper + .059, sign * (shelfD / 2 - .002), .171, .035, sign > 0 ? '+z' : '-z');
  projector(cx - .065 * sx, floors[0], D);
  equipmentCase(cx + .206 * sx, floors[0], -.012, .145);
  if (levels > 2) equipmentCase(cx - .1, floors[1], -.015, .26);
  if (levels > 3) {
    flatBooks(cx - .115, floors[2], D, variant);
    equipmentCase(cx + .17, floors[2], -.014, .17);
  }
  const remoteZ = .07, remoteX = cx + .16;
  soft(M.rubber, remoteX, floors[levels - 1] + .009, remoteZ, .045, .018, .115, .008);
  print(A.remote, remoteX, floors[levels - 1] + .0185, remoteZ, .039, .106, 'up');
  soft(M.ivory, cx - .12, floors[levels - 1] + .016, -.03, .25, .032, .055, .009);
  print(A.power, cx - .12, floors[levels - 1] + .0325, -.03, .235, .047, 'up');
  // A clipped school AV checklist hangs from the rear edge of the existing upper tray.
  const cardZ = -.19 * sz, cardY = H - .236;
  box(M.paper, cx - .09, cardY, cardZ, .16, .13, .003);
  print(A.notes, cx - .09, cardY, cardZ - .0017, .157, .126, '-z');
  print(A.notes, cx - .09, cardY, cardZ + .0017, .157, .126);
  soft(M.steel, cx - .09, H - .168, cardZ, .045, .024, .013, .004);
  // A coiled lead and strap attach to the rear upright instead of floating behind the trolley.
  cableLoop(.28 * sx, H - .34, -.205 * sz, .069);
  soft(M.accent, .34 * sx, H - .34, -.205 * sz, .025, .022, .03, .005);
  soft(M.steel, .34 * sx, H - .34, -.199 * sz, .024, .021, .03, .004);
}
