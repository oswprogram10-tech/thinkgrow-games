import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld334-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// The reviewed bld202 form(row, B), adjusted to the C22 originals' exact plan.
// The canopy and the small fish, rather than the door, define the front bounds.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.3275;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.155);
  return { B, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    sideZ: [cz - .27 * bd, cz + .22 * bd], backDoor: cx - .29 * bw,
    room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}

function face(material, vertices) {
  const u = vertices[1].map((v, i) => v - vertices[0][i]);
  const v = vertices[2].map((n, i) => n - vertices[0][i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(c => c / len)),
    uvs: vertices.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function hipRoof(M, f, H) {
  const x = f.cx, z = f.cz, hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, e = 2.63;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd];
  const bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, H, z], rr = [x + hw / 2, H, z];
  face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
  face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.slate, x, e, z + s * hd, hw * 2 - .1, .12, .1);
    box(M.slate, x + s * hw, e, z, .1, .12, hd * 2 + .1);
  }
  box(M.slate, x, H - .016, z, hw, .032, .065);
  const vz = z - .85, vy = e + (H - e) * (1 - .85 / hd);
  cylinder(M.steel, x + f.bw * .25, vy + .08, vz, .075, .24, { seg: 8, res: 8 });
  cylinder(M.slate, x + f.bw * .25, vy + .205, vz, .13, .04, { seg: 8, res: 8 });
}

function terrace(M, f, H) {
  box(M.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  // Original 10 cm cream parapets around the dark flat roof.
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .3);
    box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .5, .28, .1);
  }
  const [x, z, w, d] = f.room;
  box(M.stone, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  prism(M.slate, M.slate, x, 4.95, z, w + .4, d + .4, .7,
    { ridge: 'x', slab: .11, res: 0 });
  for (const s of [-1, 1]) box(M.slate, x, 4.895, z + s * (d / 2 + .2), w + .4, .11, .09);
  cylinder(M.slate, x, 5.65, z, H - 5.65, w + .4, { axis: 'x', seg: 8, res: 8 });
  box(M.door, x, 4.6, z + d / 2 + .016, .48, .5, .032);
  for (const s of [-1, 1]) box(M.trim, x + s * .26, 4.6, z + d / 2 + .024, .04, .55, .048);
  box(M.brass, x + .16, 4.6, z + d / 2 + .049, .025, .075, .025);
  const tx = f.right - .66, tz = f.cz - .3;
  for (const s of [-1, 1]) box(M.dark, tx + s * .17, 4.32, tz, .045, .12, .38);
  cylinder(M.steel, tx, 4.65, tz, .25, .55, { seg: 10, res: 8 });
  for (const yy of [4.42, 4.87]) cylinder(M.pipe, tx, yy, tz, .263, .03, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 4.95, tz, .27, .06, { seg: 10, res: 8 });
  box(M.pipe, tx + .3, 4.5, tz, .12, .04, .04);
  box(M.pipe, tx + .34, 4.39, tz, .04, .24, .04);
}

function windowGoods(M, width, alternate) {
  box(M.wood, 0, -.32, .081, width, .035, .035);
  if (!alternate) {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * width * .28;
      box(i === 1 ? M.brass : M.dark, x, .035, .077, .018, .76, .014);
      box(M.wood, x, -.23, .086, .035, .22, .026);
      cylinder(M.steel, x + .035, -.12, .096, .057, .016, { axis: 'z', seg: 8, res: 8 });
      cylinder(M.dark, x + .035, -.12, .109, .019, .012, { axis: 'z', seg: 8, res: 8 });
      for (const yy of [.1, .31]) box(M.brass, x + .016, yy, .087, .04, .018, .012);
    }
  } else {
    box(M.wood, 0, .11, .081, width, .032, .035);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * width * .28;
      box(i === 1 ? M.sky : M.door, x, -.1925, .082, width * .21, .22, .028);
      box(M.trim, x, -.135, .101, width * .15, .025, .009);
      cylinder(M.brass, x, .211, .082, .066, .17, { seg: 8, res: 8 });
      box(i === 1 ? M.clay : M.trim, x, .342, .087, .035, .11, .025);
    }
  }
}

function window(M, x, y, z, w, h, angle = 0, display = -1) {
  local(x, y, z, angle, () => {
    // Original opaque, flat jade glazing; the rails keep their measured thickness.
    box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
    }
    if (display >= 0) windowGoods(M, w - .2, display === 1);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .115), .015, .073, .065, h - .17, .014);
      box(M.pot, w * .23, -h / 2 + .13, .077, .13, .13, .026);
      box(M.leaf, w * .23, -h / 2 + .25, .078, .105, .14, .025);
    }
    box(M.trim, 0, 0, .132, .035, h - .13, .024);
    for (const s of [-1, 1]) box(M.trim, s * (w - .095) / 4, -.0475, .132, (w - .165) / 2, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
  });
}

function canopy(M, f) {
  const y = f.B ? 2.215 : 2.015, d = f.B ? 1.35 : .9;
  const w = f.bw + (f.B ? .45 : .2), z = f.front - (f.B ? .025 : .02) + d / 2;
  const edge = z + d / 2;
  box(M.canopy, f.cx, y, z, w, .13, d);
  // A narrow cloth valance sits below the original solid canopy slab.
  box(M.canopy, f.cx, y - .1, edge - .017, w, .07, .024);
  const count = Math.floor(w / .38);
  for (let i = 0; i < count; i += 2) {
    box(M.trim, f.cx - w / 2 + (i + .5) * w / count, y - .1, edge - .006, w / count * .58, .06, .008);
  }
  if (f.B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, edge - .1, .1, 2.15, .1);
    // The two full-depth slabs meet without coincident top faces at the corner.
    box(M.canopy, f.right + .2, y, f.cz - .075, .65, .13, f.bd + .1);
    box(M.canopy, f.right + .375, y, f.front + .05, .3, .13, .15);
  }
  const sy = f.B ? 2.705 : 2.545, sz = f.front + .395;
  const bottom = y + .065, top = sy - .25;
  for (const s of [-1, 1]) {
    box(M.dark, f.cx + s * .57, (bottom + top) / 2, sz, .035, top - bottom, .035);
    box(M.dark, f.cx + s * .57, sy - .25, (f.front + sz) / 2, .035, .035, sz - f.front + .04);
  }
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .02, soft);
  label(M.sign, [0, f.B ? 128 : 0, 512, 128], f.cx, sy, sz + .052, 1.57, .66, '+z', 512, 256);
}

function entrance(M, f, row) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C22 entrance must face +z');
  const bottom = .18, top = 1.83, height = top - bottom, depth = z - f.front;
  // Returned jambs connect the old facade to the catalog interaction point.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .425, bottom + height / 2, f.front + depth / 2, .07, height, depth);
    box(M.trim, x + s * .425, bottom + height / 2, z - .025, .07, height, .09);
  }
  box(M.trim, x, top - .035, f.front + depth / 2, .92, .07, depth + .04);
  box(M.door, x, bottom + (height - .09) / 2, z - .03, .78, height - .09, .06);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .18, 1.28, z + .008, .23, .48, .016);
    box(M.brass, x + s * .285, .98, z + .02, .016, 1.32, .016);
  }
  box(M.brass, x + .285, .94, z + .052, .03, .23, .028);
  for (const y of [.84, 1.04]) box(M.brass, x + .285, y, z + .029, .03, .018, .052);
  box(M.stone, x, .04, z - .01, 1.01, .08, .42);
  box(M.trim, x, .115, z - .06, .93, .07, .29);
  box(M.dark, x, .156, z - .015, .66, .012, .17);
  box(M.trim, x, .171, z - .025, .8, .018, .09);
  label(M.labels, [0, 32, 256, 32], x - .035, .63, z + .006, .48, .075);
  // This lamp is attached to the projecting jamb rather than hovering by it.
  box(M.dark, x + .47, 1.59, z - .035, .13, .2, .14);
  box(M.lamp, x + .47, 1.59, z + .043, .09, .13, .016);
  box(M.dark, x + .47, 1.706, z - .013, .17, .03, .18);
  box(M.door, x - .59, 1.73, f.front + .025, .32, .13, .05);
  label(M.labels, [f.B ? 128 : 0, 0, 128, 32], x - .59, 1.73, f.front + .057, .29, .105);
}

function rearDoor(M, f) {
  local(f.backDoor, 0, f.back, 180, () => {
    box(M.door, 0, .905, .105, .65, 1.45, .06);
    for (const s of [-1, 1]) box(M.trim, s * .37, .965, .04, .08, 1.57, .08);
    box(M.trim, 0, 1.71, .04, .82, .08, .08);
    for (const dx of [-.2, 0, .2]) box(M.post, dx, .905, .144, .016, 1.25, .018);
    box(M.brass, .21, .94, .175, .03, .16, .04);
    box(M.stone, 0, .045, .12, .89, .09, .24);
    box(M.trim, 0, .135, .07, .77, .09, .14);
    label(M.labels, [0, 64, 256, 32], 0, 1.92, .009, .62, .13);
    box(M.dark, -.6, 1.65, .06, .17, .23, .12);
    box(M.lamp, -.6, 1.65, .129, .11, .15, .018);
  });
}

function fish(M, x, y, z) {
  // The little cream fish above the original counter is a separate, supported part.
  const outline = [[-.34, -.145], [-.34, .145], [-.17, .04], [-.07, .12], [.15, .12], [.33, .025], [.33, -.025], [.15, -.12], [-.07, -.12], [-.17, -.04]];
  face(M.trim, outline.map(([a, b]) => [x + a, y + b, z + .006]).reverse());
  face(M.trim, outline.map(([a, b]) => [x + a, y + b, z - .006]));
  for (let i = 0; i < outline.length; i++) {
    const [a, b] = outline[i], [c, d] = outline[(i + 1) % outline.length];
    face(M.trim, [[x + a, y + b, z - .006], [x + a, y + b, z + .006],
      [x + c, y + d, z + .006], [x + c, y + d, z - .006]]);
  }
  cylinder(M.door, x + .195, y + .035, z + .023, .021, .034, { axis: 'z', seg: 8, res: 8 });
}

function counter(M, f) {
  const x = f.cx - .32 * f.bw, z = f.front + .58;
  for (const s of [-1, 1]) box(M.dark, x + s * .38, .065, z, .065, .13, .31);
  box(M.wood, x, .375, z, 1.05, .55, .45);
  box(M.post, x, .6675, z, 1.075, .035, .47);
  for (const dx of [-.48, 0, .48]) box(M.post, x + dx, .38, z + .233, .025, .49, .018);
  label(M.labels, [f.B ? 128 : 0, 96, 128, 48], x, .4, z + .249, .8, .28);
  for (const dx of [-.2, .18]) {
    box(M.brass, x + dx, .76, z + .19, .024, .18, .024);
    box(M.brass, x + dx, .845, z + .247, .024, .024, .14);
  }
  fish(M, x - .08, .9, z + .285);
  // Two small bait tubs sit on the counter, clear of its fish marker.
  for (let i = 0; i < 2; i++) {
    box(i ? M.sky : M.door, x + .24, .72 + i * .072, z - .075, .27, .07, .23);
    box(M.trim, x + .24, .759 + i * .072, z - .075, .28, .012, .24);
  }
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .19, z, .055, .38, .28);
    box(M.dark, x + s * width * .36, .54, z - .115, .035, .42, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .1 + i * .095, width, .05, .08);
  for (let i = 0; i < 2; i++) box(M.wood, x, .59 + i * .1, z - .09, width, .075, .035);
}

function plant(M, x, z, size) {
  cylinder(M.pot, x, .12 * size, z, .13 * size, .24 * size, { seg: 8, res: 8 });
  cylinder(M.trim, x, .235 * size, z, .142 * size, .035 * size, { seg: 8, res: 8 });
  box(M.wood, x, .36 * size, z, .025, .27 * size, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4, y = (.39 + i * .055) * size;
    const p = roundedBox(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .06 * size,
      y, z + Math.sin(a) * .06 * size, .22 * size, .2 * size, .16 * size, .05 * size, soft);
    transform(p, { rotY: i * 53, about: [x, y, z] });
  }
}

function utilities(M, f) {
  const top = f.B ? 4.13 : 2.63, y = f.B ? 2.8 : 1.9, x = f.cx + .13 * f.bw;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .28, y - .255, f.back - .1, .035, .035, .2);
    box(M.dark, x + s * .28, y - .17, f.back - .025, .035, .18, .04);
  }
  roundedBox(M.trim, x, y, f.back - .105, .79, .47, .18, .028, soft);
  cylinder(M.dark, x - .15, y, f.back - .205, .155, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .15, y, f.back - .219, .055, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .05, f.back - .221, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .22, y - .13 + i * .064, f.back - .202, .17, .015, .012);
  box(M.trim, x + .45, y - .28, f.back - .03, .04, .54, .06);
  box(M.slate, f.cx, top - .055, f.back - .13, f.bw + .2, .07, .09);
  for (const s of [-1, 1]) {
    const px = f.cx + s * (f.bw / 2 - .12);
    cylinder(M.pipe, px, (top + .12) / 2, f.back - .075, .033, top - .12, { seg: 8, res: 8 });
    box(M.pipe, px, top - .055, f.back - .13, .066, .066, .18);
    for (let yy = .4; yy < top; yy += 1.1) box(M.dark, px, yy, f.back - .04, .085, .035, .08);
    box(M.pipe, px, .115, f.back - .11, .066, .07, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .42 - i * .38, bz = f.back - .13;
    roundedBox(i ? M.leafLight : M.door, bx, .23, bz, .29, .46, .19, .02, soft);
    box(M.dark, bx, .475, bz, .32, .04, .21);
    label(M.labels, [i * 128, 144, 128, 32], bx, .3, bz - .103, .21, .08, '-z');
  }
}

function notice(M, f) {
  const z = f.cz + .15;
  box(M.wood, f.left - .027, 1.36, z, .054, .64, .66);
  label(M.labels, [0, 176, 256, 48], f.left - .06, 1.47, z, .59, .25, '-x');
  label(M.labels, [0, 32, 256, 32], f.left - .061, 1.2, z, .58, .075, '-x');
}

function rodRack(M, f) {
  const x = f.B ? f.right + .29 : f.right - .15;
  const z = f.B ? f.cz - .08 : f.front + .29, count = f.B ? 4 : 3;
  const width = f.B ? .34 : .27;
  local(x, 0, z, f.B ? 90 : 0, () => {
    box(M.wood, 0, .03, 0, width + .04, .06, .19);
    for (const s of [-1, 1]) box(M.post, s * width * .43, .32, -.045, .035, .58, .035);
    for (const y of [.14, .51]) box(M.wood, 0, y, 0, width, .055, .14);
    for (let i = 0; i < count; i++) {
      const xx = (i - (count - 1) / 2) * .082, height = 1.38 + (i % 2) * .15;
      box(M.dark, xx, .1 + height / 2, .035, .017, height, .017);
      box(i % 2 ? M.door : M.wood, xx, .32, .035, .031, .3, .031);
      box(M.brass, xx, .485, .035, .025, .035, .025);
      cylinder(M.steel, xx + .027, .43, .059, .045, .026, { axis: 'z', seg: 6, res: 8 });
      cylinder(M.dark, xx + .027, .43, .078, .018, .012, { axis: 'z', seg: 6, res: 8 });
      for (const y of [.78, 1.1, 1.35]) box(M.brass, xx + .009, y, .041, .028, .015, .012);
    }
  });
}

function flowerBoxes(M, f) {
  for (const x of f.wx) {
    const z = f.front + .15, width = .68;
    for (const s of [-1, 1]) {
      box(M.dark, x + s * .23, 3.025, f.front + .09, .03, .15, .18);
    }
    box(M.pot, x, 3.095, z, width, .13, .21);
    box(M.dark, x, 3.164, z, width - .045, .008, .16);
    for (let i = -1; i <= 1; i++) {
      const xx = x + i * .19;
      box(M.leaf, xx, 3.23, z, .018, .13, .018);
      const leaf = box(M.leafLight, xx, 3.225, z, .14, .065, .09);
      transform(leaf, { rotZ: i * 24, about: [xx, 3.225, z] });
      cylinder(M.flower, xx, 3.315, z, .043, .04, { seg: 6, res: 8 });
    }
  }
}

function exactBounds(row) {
  const parts = allParts().filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const low = [-row.w / 2, 0, -row.d / 2], high = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(min[k] - low[k]) > 1e-6 || Math.abs(max[k] - high[k]) > 1e-6) {
      throw Error(`C22 bounds axis ${k}: ${min[k]} .. ${max[k]}, expected ${low[k]} .. ${high[k]}`);
    }
  }
}

export default async function make(row) {
  const B = row.h > 4, f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('brick', [1, 1, 1, 1], { texture: 3 });
  add('slate', [.1221, .1779, .2016, 1]);
  add('glass', [.346704, .62396, .55834, 1]);
  add('door', B ? [.105, .19, .27, 1] : [.1384, .2623, .227, 1]);
  add('canopy', B ? [.4851, .159, .0887, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]); add('brass', [.6584, .4397, .147, 1]);
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('dark', rgba(P.charcoal, .37)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('curtain', rgba(B ? P.lilac : P.peach)); add('lamp', rgba(P.butter));
  add('pot', rgba(P.clay, .72)); add('leaf', rgba(P.sage, .38)); add('leafLight', rgba(P.mint, .52));
  add('flower', rgba(P.peach));
  add('sky', rgba(P.sky, .85)); add('clay', rgba(P.clay, .85));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  const top = B ? 4.13 : 2.63;
  box(M.wall, f.cx, (.18 + top) / 2, f.cz, f.bw, top - .18, f.bd);
  box(M.brick, f.cx, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.4 });
  if (B) terrace(M, f, row.h); else hipRoof(M, f, row.h);
  canopy(M, f);
  for (let i = 0; i < 2; i++) window(M, f.wx[i], 1.155, f.front + .012, f.ww, 1.21, 0, i);
  for (const z of f.sideZ) window(M, f.right + .012, 1.14, z, .78, .98, 90);
  if (B) for (const x of [f.wx[0], f.cx, f.wx[1]]) window(M, x, 3.555, f.front + .012, .2 * f.bw + .13, .75);
  entrance(M, f, row); rearDoor(M, f); utilities(M, f); counter(M, f); notice(M, f);
  rodRack(M, f);
  if (B) flowerBoxes(M, f);
  bench(M, f.wx[1], f.front + .38, Math.min(.95, f.ww * .8));
  plant(M, f.right - .22, f.front + .69, B ? .95 : .8);
  exactBounds(row);
  // The first comparison showed the default .55 bake greying the nested walls.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
