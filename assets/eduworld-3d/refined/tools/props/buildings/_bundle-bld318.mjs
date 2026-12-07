import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld318-art.mjs';

const rgba = (color, k = 1) => [...color.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Start from the reviewed bld202 plan. These offsets match the C12 originals,
// including the asymmetrical B canopy and the centred overall catalog bounds.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.13);
  return { B, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    backDoor: cx - .29 * bw, sideZ: [cz - .27 * bd, cz + .22 * bd],
    room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}

function face(material, vertices) {
  const a = vertices[1].map((v, i) => v - vertices[0][i]);
  const b = vertices[2].map((v, i) => v - vertices[0][i]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(c => c / len)),
    uvs: vertices.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function leaf(material, x, y, z, rx, ry, rz) {
  // Three rings are sufficient for a small soft leaf, without rounded-box costs.
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let r = 1; r < 4; r++) {
    const a = -Math.PI / 2 + r * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const nn = [n[0] / rx, n[1] / ry, n[2] / rz], length = Math.hypot(...nn);
      normals.push(...nn.map(v => v / length)); uvs.push(j / seg, r / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, j + 1, j + 2);
    for (let r = 0; r < 2; r++) {
      const k = 1 + r * (seg + 1) + j;
      indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
    }
    const k = 1 + 2 * (seg + 1) + j;
    indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function hipRoof(M, f, H) {
  const x = f.cx, z = f.cz, hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, e = 2.63;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd];
  const bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, H, z], rr = [x + hw / 2, H, z];
  face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
  face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.slate, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.slate, x + s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.slate, x, H - .016, z, hw, .032, .065);
  const vz = z - .85, vy = e + (H - e) * (1 - .85 / hd);
  cylinder(M.steel, x + f.bw * .25, vy + .08, vz, .075, .24, { seg: 8, res: 8 });
  cylinder(M.slate, x + f.bw * .25, vy + .205, vz, .13, .04, { seg: 8, res: 8 });
}

function terrace(M, f, H) {
  box(M.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
    box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const [x, z, w, d] = f.room;
  box(M.stone, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  prism(M.slate, M.slate, x, 4.95, z, w + .4, d + .4, .7,
    { ridge: 'x', slab: .11, res: 0 });
  for (const s of [-1, 1]) box(M.slate, x, 4.895, z + s * (d / 2 + .2), w + .4, .11, .09);
  cylinder(M.slate, x, 5.65, z, H - 5.65, w + .4, { axis: 'x', seg: 8, res: 8 });
  box(M.door, x, 4.615, z + d / 2 + .015, .48, .43, .03);
  for (let i = 0; i < 4; i++) box(M.trim, x, 4.49 + i * .075, z + d / 2 + .038, .39, .023, .016);
  const tx = f.cx + f.bw * .27, tz = f.cz - .48;
  for (const dx of [-.16, .16]) box(M.metal, tx + dx, 4.3, tz, .055, .08, .39);
  cylinder(M.steel, tx, 4.61, tz, .24, .54, { seg: 10, res: 8 });
  for (const yy of [4.38, 4.84]) cylinder(M.pipe, tx, yy, tz, .252, .025, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 4.91, tz, .26, .06, { seg: 10, res: 8 });
  box(M.pipe, tx + .27, 4.45, tz, .08, .04, .04);
  box(M.pipe, tx + .3, 4.36, tz, .04, .2, .04);
}

function fish(M, x, y, color, direction = 1, scale = 1) {
  const z = .09;
  face(color, Array.from({ length: 10 }, (_, i) => {
    const a = i / 10 * Math.PI * 2;
    return [x + Math.cos(a) * .105 * scale, y + Math.sin(a) * .055 * scale, z];
  }));
  const tail = [[x - direction * .08 * scale, y, z],
    [x - direction * .18 * scale, y + .07 * scale, z],
    [x - direction * .18 * scale, y - .07 * scale, z]];
  face(color, direction > 0 ? tail : tail.toReversed());
  box(M.dark, x + direction * .062 * scale, y + .015 * scale, z + .006, .012, .012, .006);
}

function fishDisplay(M, width, B, alternate) {
  // Shallow display silhouettes sit inside the frame, on the single flat jade pane.
  // This retains the original opaque glazing without transparency or reflection noise.
  for (const yy of [-.31, .2]) {
    box(M.wood, 0, yy - .17, .082, width, .035, .045);
    box(M.tank, 0, yy + .185, .078, width - .04, .025, .023);
    for (const s of [-1, 1]) box(M.tank, s * (width / 2 - .045), yy + .015, .078, .025, .34, .023);
    for (let i = 0; i < 2; i++) {
      const x = (i - .5) * width * .44;
      fish(M, x, yy + .02 + (i ? .045 : 0), i ? M.gold : (B ? M.coral : M.orange), alternate ? -1 : 1, .9);
    }
    for (let i = 0; i < 3; i++) {
      const x = -width * .38 + i * .045;
      const p = box(M.leaf, x, yy - .07, .087, .022, .17 + i % 2 * .05, .009);
      transform(p, { rotZ: (i - 1) * 13, about: [x, yy - .15, .087] });
    }
    box(M.sand, width * .27, yy - .125, .088, width * .31, .055, .012);
  }
}

function supplyDisplay(M, width, B, alternate) {
  for (const y of [-.31, .16]) box(M.wood, 0, y, .08, width, .035, .045);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * width * .23;
    box([M.coral, M.door, M.gold, M.sky][(i + (B ? 1 : 0)) % 4], x, -.155, .081, width * .17, .27, .025);
    box(M.cream, x, -.1, .101, width * .13, .065, .009);
    box(M.gold, x, -.017, .083, width * .17, .026, .03);
  }
  if (alternate) {
    for (let i = 0; i < 2; i++) {
      const x = (i - .5) * width * .48;
      box(M.door, x, .32, .08, width * .29, .28, .03);
      cylinder(M.steel, x, .325, .105, .066, .018, { axis: 'z', seg: 8, res: 8 });
      box(M.pipe, x + .04, .477, .08, .045, .04, .03);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * width * .29;
      cylinder([M.sky, M.coral, M.gold][i], x, .3, .078, .075, .22, { seg: 8, res: 8 });
      box(M.cream, x, .32, .151, .09, .055, .01);
      cylinder(M.cream, x, .424, .078, .08, .026, { seg: 8, res: 8 });
    }
  }
}

function window(M, x, y, z, w, h, angle = 0, display) {
  local(x, y, z, angle, () => {
    box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
    }
    if (display) display(w - .2);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .12), .015, .072, .065, h - .17, .012);
      box(M.pot, w * .23, -h / 2 + .13, .076, .13, .13, .025);
      leaf(M.leaf, w * .23, -h / 2 + .25, .08, .085, .12, .012);
    }
    box(M.trim, 0, 0, .124, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .124, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
  });
}

function canopy(M, f, kind) {
  const B = f.B, y = B ? 2.215 : 2.015, d = B ? 1.35 : .9;
  const w = f.bw + (B ? .45 : .2), z = f.front - (B ? .025 : .02) + d / 2;
  box(M.canopy, f.cx, y, z, w, .13, d);
  // Thin front valance stays inside the measured full-depth solid canopy.
  const count = Math.floor(w / .38), edge = z + d / 2;
  box(M.canopy, f.cx, y - .093, edge - .016, w, .07, .018);
  for (let i = 0; i < count; i += 2) {
    decal(M.trim, f.cx - w / 2 + (i + .5) * w / count, y - .093, edge - .006, .065, .062, '+z');
  }
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, edge - .1, .1, 2.15, .1);
    // Disjoint rectangles reproduce the original wrap without coplanar top faces.
    box(M.canopy, f.right + .2, y, f.cz - .075, .65, .13, f.bd + .1);
    box(M.canopy, f.right + .375, y, f.front + .05, .3, .13, .15);
    box(M.post, f.right + .25, 1.075, f.back + .1, .1, 2.15, .1);
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + .395;
  for (const s of [-1, 1]) {
    box(M.metal, f.cx + s * .57, (y + .065 + sy - .27) / 2, sz, .04, sy - .27 - y - .065, .04);
    box(M.metal, f.cx + s * .57, sy - .24, (f.front + sz) / 2, .035, .035, sz - f.front + .04);
  }
  roundedBox(M.signEdge, f.cx, sy, sz, 1.65, .75, .09, .02, soft);
  label(M.sign, [kind * 256, B ? 128 : 0, 256, 128], f.cx, sy, sz + .051, 1.57, .67, '+z', 512, 256);
}

function entrance(M, f, row, kind) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C12 entrance must face +z');
  const bottom = .18, top = f.B ? 2.07 : 1.9, height = top - bottom, depth = z - f.front;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .425, bottom + height / 2, f.front + depth / 2, .07, height, depth);
    box(M.trim, x + s * .425, bottom + height / 2, z - .01, .07, height, .08);
  }
  box(M.trim, x, top - .035, f.front + depth / 2, .92, .07, depth + .06);
  box(M.door, x, bottom + (height - .09) / 2, z - .03, .78, height - .09, .06);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .18, bottom + height * .66, z + .009, .23, height * .34, .018);
    box(M.brass, x + s * .285, bottom + height / 2, z + .02, .016, height - .28, .016);
  }
  box(M.brass, x + .285, .98, z + .049, .03, .23, .027);
  for (const y of [.88, 1.08]) box(M.brass, x + .285, y, z + .03, .03, .018, .05);
  box(M.stone, x, .04, z - .01, 1.01, .08, .42);
  box(M.trim, x, .115, z - .06, .93, .07, .29);
  box(M.dark, x, .155, z - .015, .66, .012, .17);
  box(M.trim, x, .171, z - .025, .8, .018, .09);
  label(M.labels, [0, 65, 256, 35], x - .055, .63, z + .004, .46, .08);
  const lx = x + .59;
  box(M.metal, lx, 1.64, f.front + .061, .15, .2, .122);
  box(M.lamp, lx, 1.63, f.front + .13, .105, .12, .018);
  box(M.metal, lx, 1.755, f.front + .08, .2, .03, .17);
  box(M.signEdge, x - .59, 1.7, f.front + .018, .31, .12, .036);
  label(M.labels, [f.B ? 128 : 0, kind * 32, 128, 32], x - .59, 1.7, f.front + .041, .29, .095);
}

function rearDoor(M, f) {
  local(f.backDoor, 0, f.back, 180, () => {
    box(M.door, 0, .905, .105, .65, 1.45, .06);
    for (const s of [-1, 1]) box(M.trim, s * .37, .965, .04, .08, 1.57, .08);
    box(M.trim, 0, 1.71, .04, .82, .08, .08);
    for (const dx of [-.2, 0, .2]) box(M.brass, dx, .905, .144, .016, 1.25, .018);
    box(M.brass, .21, .94, .173, .03, .16, .04);
    box(M.stone, 0, .045, .12, .89, .09, .24);
    box(M.trim, 0, .135, .07, .77, .09, .14);
    label(M.labels, [0, 100, 256, 30], 0, 1.92, .007, .62, .13);
    box(M.metal, -.6, 1.65, .06, .17, .23, .12);
    box(M.lamp, -.6, 1.65, .13, .11, .15, .02);
  });
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, .24 * scale, z, .145 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, .262 * scale, z, .12 * scale, .008, { seg: 8, res: 8 });
  box(M.wood, x, .37 * scale, z, .025, .24 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    leaf(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .065 * scale,
      (.42 + i * .065) * scale, z + Math.sin(a) * .05 * scale, .135 * scale, .145 * scale, .11 * scale);
  }
}

function bench(M, x, z, width = 1) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .36, .19, z, .055, .38, .28);
    box(M.metal, x + s * width * .36, .54, z - .115, .035, .42, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .1 + i * .095, width, .05, .08);
  for (let i = 0; i < 2; i++) box(M.wood, x, .59 + i * .1, z - .115, width, .075, .035);
}

function finishing(M, f, kind) {
  // A small hinged care board fits between the original three pots and the door.
  const x = f.cx - .9, z = f.front + (f.B ? .93 : .64), tilt = 12 * Math.PI / 180;
  const y = .35 * Math.cos(tilt) + .0175 * Math.sin(tilt);
  for (const s of [-1, 1]) {
    const p = box(M.wood, x, y, z + s * .075, .48, .7, .035);
    transform(p, { rotX: -s * 12, about: [x, y, z + s * .075] });
  }
  box(M.brass, x, .1, z, .39, .025, .27);
  cylinder(M.brass, x, y + .35 * Math.cos(tilt), z, .015, .5, { axis: 'x', seg: 8, res: 8 });
  for (const [rect, yy, h] of [
    [[kind * 128, 130, 128, 60], y + .07, .29],
    [[kind * 128, 224, 128, 32], y - .17, .09],
  ]) {
    const p = label(M.labels, rect, x, yy, z + .097, .41, h);
    transform(p, { rotX: -12, about: [x, y, z + .075] });
  }

  // A wall-mounted care notice occupies the blank left wall, under the eaves.
  box(M.wood, f.left - .026, 1.43, f.cz + .1, .052, .57, .47);
  label(M.labels, [kind * 128, 130, 128, 60], f.left - .058, 1.49, f.cz + .1, .42, .24, '-x');
  label(M.labels, [kind * 128, 224, 128, 32], f.left - .058, 1.26, f.cz + .1, .42, .08, '-x');
  if (!f.B) return;

  // Separate brackets carry the boxes; they touch the wall and each planter.
  for (let index = 0; index < 2; index++) {
    const xx = f.wx[index], width = .7, yy = 3.075, zz = f.front + .17;
    for (const s of [-1, 1]) {
      box(M.metal, xx + s * .23, yy - .04, f.front + .105, .035, .035, .21);
      box(M.metal, xx + s * .23, yy + .005, f.front + .025, .035, .13, .05);
    }
    box(index ? M.pot : M.door, xx, yy + .04, zz, width, .15, .22);
    box(M.soil, xx, yy + .121, zz, width - .045, .012, .17);
    for (let i = -1; i <= 1; i++) {
      leaf(M.leaf, xx + i * .19, yy + .18, zz, .095, .085, .075);
      cylinder(index === kind ? M.gold : M.coral, xx + i * .19, yy + .275, zz,
        .042, .04, { seg: 6, res: 8 });
    }
  }
}

function utilities(M, f) {
  const top = f.B ? 4.13 : 2.63, y = f.B ? 2.85 : 1.9, x = f.cx + .16 * f.bw, back = f.back;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .28, y - .255, back - .1, .035, .035, .2);
    box(M.metal, x + s * .28, y - .17, back - .025, .035, .18, .04);
  }
  roundedBox(M.trim, x, y, back - .105, .79, .47, .18, .028, soft);
  cylinder(M.dark, x - .15, y, back - .205, .155, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .15, y, back - .219, .055, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .05, back - .221, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .22, y - .13 + i * .064, back - .202, .17, .015, .012);
  box(M.trim, x + .45, y - .28, back - .03, .04, .54, .06);
  box(M.pipe, f.cx, top - .055, back - .05, f.bw, .07, .09);
  for (const px of [f.left + .12, f.right - .12]) {
    cylinder(M.pipe, px, (top + .12) / 2, back - .075, .033, top - .12, { seg: 8, res: 8 });
    for (let yy = .4; yy < top; yy += 1.1) box(M.metal, px, yy, back - .04, .085, .035, .08);
    box(M.pipe, px, .115, back - .11, .066, .07, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .42 - i * .38, bz = back - .12;
    roundedBox(i ? M.leafLight : M.signEdge, bx, .23, bz, .29, .46, .19, .02, soft);
    box(M.metal, bx, .475, bz, .32, .04, .21);
    label(M.labels, [i * 128, 193, 128, 30], bx, .3, bz - .103, .21, .08, '-z');
  }
}

export async function makeShop(row, kind = 0) {
  const B = row.h > 4, f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]); add('stone', [.57758, .521, .41254, 1]);
  add('brick', [1, 1, 1, 1], { texture: 2 }); add('wood', [1, 1, 1, 1], { texture: 3 });
  add('slate', [.12214, .17789, .20156, 1]);
  add('glass', [.3467, .62396, .55834, 1]);
  add('canopy', B ? [.48515, .15896, .08866, 1] : [.28315, .36625, .18116, 1]);
  add('post', [.61721, .40198, .16513, 1]); add('brass', [.65837, .43966, .14703, 1]);
  add('door', kind ? (B ? [.075, .23, .23, 1] : [.075, .18, .245, 1]) : (B ? [.095, .23, .135, 1] : [.13843, .26225, .22697, 1]));
  add('signEdge', kind ? [.08, .22, .21, 1] : [.13843, .26225, .22697, 1]);
  add('tank', [.14, .31, .29, 1]); add('metal', rgba(P.charcoal, .43));
  add('dark', rgba(P.charcoal, .27)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('pot', rgba(P.clay, .72)); add('soil', rgba(WOODS.walnut.base, .27));
  // Preserve the originals' clear olive foliage rather than grey mint leaves.
  add('leaf', [.23074, .31399, .10946, 1]); add('leafLight', [.28315, .36625, .18116, 1]);
  add('curtain', rgba(B ? P.lilac : P.peach)); add('cream', rgba(P.cream)); add('lamp', rgba(P.butter));
  add('gold', rgba(P.butter, .84)); add('orange', rgba(P.clay, .9)); add('coral', rgba(P.peach, .87));
  add('sky', rgba(P.sky, .8)); add('sand', rgba(P.sand, .8));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  const top = B ? 4.13 : 2.63;
  box(M.wall, f.cx, (.18 + top) / 2, f.cz, f.bw, top - .18, f.bd);
  box(M.brick, f.cx, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.5 });
  if (B) terrace(M, f, row.h); else hipRoof(M, f, row.h);
  canopy(M, f, kind);
  for (let i = 0; i < 2; i++) {
    window(M, f.wx[i], 1.155, f.front + .012, f.ww, 1.21, 0,
      width => kind ? supplyDisplay(M, width, B, i === 1) : fishDisplay(M, width, B, i === 1));
  }
  for (const z of f.sideZ) window(M, f.right + .012, 1.14, z, .78, .98, 90);
  if (B) for (const x of [f.wx[0], f.cx, f.wx[1]]) {
    window(M, x, 3.555, f.front + .012, .2 * f.bw + .13, .75);
  }
  entrance(M, f, row, kind); rearDoor(M, f); utilities(M, f);
  bench(M, f.wx[1], f.front + .43, Math.min(1.05, f.ww * .8));
  for (let i = 0; i < 3; i++) plant(M, f.wx[0] - .48 + i * .36, f.front + .58, [1, .86, 1.04][i]);
  finishing(M, f, kind);

  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...bounds.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...bounds.map(b => b.max[k])));
  for (const [axis, expected] of [row.w, row.h, row.d].entries()) {
    if (Math.abs(max[axis] - min[axis] - expected) > 1e-6) {
      throw Error(`C12 bounds axis ${axis}: ${min[axis]} .. ${max[axis]} (expected ${expected})`);
    }
  }
  if (Math.abs(min[1]) > 1e-8 || Math.abs(max[0] + min[0]) > 1e-6 || Math.abs(max[2] + min[2]) > 1e-6) {
    throw Error('C12 must stand at y=0 and be centred on x/z');
  }
  // The first comparison showed the default .55 bake darkening the nested
  // cream walls and slate roofs. Keep their measured colours and reduce shade.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
