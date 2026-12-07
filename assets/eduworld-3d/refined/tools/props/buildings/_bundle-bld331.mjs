import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld331-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// bld202's measured plan, adjusted to the C22 originals' 1.155 m A frontage.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.3275;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.155);
  return { B, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    sideZ: [cz - .27 * bd, cz + .22 * bd], backDoor: cx - .29 * bw,
    room: { x: cx - .25 * bw, z: cz - .2 * bd, w: .36 * bw, d: .55 * bd } };
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / length)),
    uvs: vertices.flatMap(v => [v[0], v[1] + v[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(p); return p;
}

function local(x, y, z, rotY, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / th : (u + n * rw) / tw);
  return p;
}

function loop(material, x, y, z, radius, tube, { flat = false, bands = null } = {}) {
  // Low-cost round rope / life ring, with a genuinely open centre.
  const positions = [], normals = [], uvs = [], indices = [], seg = 12, sides = 4;
  for (let i = 0; i <= seg; i++) for (let j = 0; j <= sides; j++) {
    const a = i / seg * Math.PI * 2, b = j / sides * Math.PI * 2;
    const r = radius + tube * Math.cos(b), n = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)];
    const p = [r * Math.cos(a), r * Math.sin(a), tube * Math.sin(b)];
    positions.push(x + p[0], y + (flat ? p[2] : p[1]), z + (flat ? p[1] : p[2]));
    normals.push(n[0], flat ? n[2] : n[1], flat ? n[1] : n[2]); uvs.push(i / seg, j / sides);
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) {
    const k = i * (sides + 1) + j;
    indices.push(...(flat ? [k, k + 1, k + sides + 2, k, k + sides + 2, k + sides + 1]
      : [k, k + sides + 2, k + 1, k, k + sides + 1, k + sides + 2]));
  }
  const ext = radius + tube;
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - ext, y - (flat ? tube : ext), z - (flat ? ext : tube)],
      max: [x + ext, y + (flat ? tube : ext), z + (flat ? ext : tube)] } });
  if (bands !== null) for (const s of [-1, 1]) {
    box(bands, x + s * radius, y, z + tube * .85, tube * 1.7, tube * 2.2, tube * .55);
    box(bands, x, y + s * radius, z + tube * .85, tube * 2.2, tube * 1.7, tube * .55);
  }
}

function leaf(material, x, y, z, rx, ry, rz) {
  const v = [[x, y - ry, z], [x - rx, y, z], [x, y, z + rz], [x + rx, y, z], [x, y, z - rz], [x, y + ry, z]];
  for (let i = 0; i < 4; i++) {
    const a = 1 + i, b = 1 + (i + 1) % 4;
    face(material, [v[0], v[b], v[a]]); face(material, [v[5], v[a], v[b]]);
  }
}

function hipRoof(M, f, H) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, x = f.cx, z = f.cz, e = 2.63;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd], bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, H, z], rr = [x + hw / 2, H, z];
  face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
  face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.slate, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.slate, x + s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.slate, x, H - .016, z, hw, .032, .065);
  const vz = z - .8, vy = e + (H - e) * (1 - .8 / hd);
  cylinder(M.steel, x + f.bw * .25, vy + .07, vz, .075, .22, { seg: 8, res: 8 });
  cylinder(M.slate, x + f.bw * .25, vy + .19, vz, .12, .04, { seg: 8, res: 8 });
}

function terrace(M, f, H) {
  box(M.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
    box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const r = f.room;
  box(M.stone, r.x, 4.22, r.z, r.w + .15, .16, r.d + .15);
  box(M.wall, r.x, 4.625, r.z, r.w, .65, r.d);
  prism(M.slate, M.slate, r.x, 4.95, r.z, r.w + .4, r.d + .4, .7,
    { ridge: 'x', slab: .11, res: 0 });
  for (const s of [-1, 1]) box(M.slate, r.x, 4.895, r.z + s * (r.d / 2 + .2), r.w + .4, .11, .09);
  cylinder(M.slate, r.x, 5.65, r.z, H - 5.65, r.w + .4, { axis: 'x', seg: 8, res: 8 });
  box(M.door, r.x, 4.6, r.z + r.d / 2 + .016, .44, .5, .032);
  for (const s of [-1, 1]) box(M.trim, r.x + s * .24, 4.6, r.z + r.d / 2 + .025, .04, .55, .05);
  box(M.brass, r.x + .14, 4.6, r.z + r.d / 2 + .047, .025, .08, .026);
  const tx = f.cx + f.bw * .27, tz = f.cz - .42;
  for (const s of [-1, 1]) box(M.dark, tx + s * .16, 4.31, tz, .05, .1, .4);
  cylinder(M.steel, tx, 4.61, tz, .24, .54, { seg: 10, res: 8 });
  for (const yy of [4.38, 4.84]) cylinder(M.pipe, tx, yy, tz, .252, .025, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 4.91, tz, .26, .06, { seg: 10, res: 8 });
  box(M.pipe, tx + .27, 4.45, tz, .08, .04, .04);
  box(M.pipe, tx + .3, 4.36, tz, .04, .2, .04);
}

function goods(M, width, kind, alternate, B) {
  for (const y of [-.32, .13]) box(M.wood, 0, y, .079, width, .035, .036);
  if (kind === 0 && !alternate) {
    for (let i = -1; i <= 1; i++) {
      const x = i * width * .27;
      cylinder(i % 2 ? M.orange : M.cream, x, -.15, .078, .065, .22, { seg: 8, res: 8 });
      box(M.brass, x, -.015, .079, .028, .05, .018);
      loop(M.rope, x, .3, .082, .083, .014);
    }
  } else if (kind === 0) {
    // A net on its display batten, with little coloured floats above it.
    box(M.rope, -.08, -.09, .085, width * .64, .023, .025);
    for (let i = 0; i < 5; i++) box(M.net, -width * .32 + i * width * .16, -.08, .083, .012, .36, .012);
    for (let i = 0; i < 4; i++) box(M.net, 0, -.25 + i * .1, .086, width * .64, .009, .009);
    for (const s of [-1, 1]) cylinder(B ? M.sky : M.orange, s * width * .24, .29, .079, .072, .2, { seg: 8, res: 8 });
  } else if (!alternate) {
    for (const s of [-1, 1]) {
      const x = s * width * .27;
      box(B ? M.orange : M.navy, x, -.16, .08, .14, .23, .033);
      box(B ? M.orange : M.navy, x + .035, -.265, .087, .21, .065, .045);
      box(M.trim, x, -.04, .102, .14, .025, .008);
      box(M.sky, x, .295, .08, .2, .27, .03);
      box(M.trim, x, .3, .101, .13, .08, .009);
    }
  } else {
    loop(M.cream, -width * .17, .02, .084, .19, .045, { bands: M.orange });
    for (let i = 0; i < 3; i++) {
      const x = width * .2 + i * .075;
      box(M.navy, x, .02, .082, .016, .7 - i * .05, .016);
      box(M.rope, x, -.25, .096, .03, .15, .025);
      cylinder(M.brass, x + .025, -.17, .104, .026, .014, { axis: 'z', seg: 8, res: 8 });
    }
  }
}

function window(M, x, y, z, w, h, angle = 0, display) {
  local(x, y, z, angle, () => {
    // Original opaque jade pane, 65 mm perimeter rails and 35 mm glazing bars.
    box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
    }
    if (display) display(w - .22);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .115), .01, .072, .065, h - .17, .012);
      box(M.pot, w * .23, -h / 2 + .13, .077, .12, .12, .025);
      leaf(M.leaf, w * .23, -h / 2 + .25, .08, .08, .105, .016);
    }
    box(M.trim, 0, 0, .135, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .135, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .105, w + .09, .07, .19);
  });
}

function canopy(M, f, kind) {
  const B = f.B, y = B ? 2.215 : 2.015, depth = B ? 1.35 : .9;
  const w = f.bw + (B ? .45 : .2), z = f.front - (B ? .025 : .02) + depth / 2;
  box(M.canopy, f.cx, y, z, w, .13, depth);
  const count = Math.floor(w / .38);
  for (let i = 0; i < count; i += 2) {
    decal(M.trim, f.cx - w / 2 + (i + .5) * w / count,
      B ? y + .069 : y - .005, z + depth / 2 - (B ? .07 : -.004), .065, .08, B ? 'up' : '+z');
  }
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, z + depth / 2 - .1, .1, 2.15, .1);
    // Preserve the original wrap; disjoint top faces eliminate overlap streaks.
    box(M.canopy, f.right + .2, y, f.cz - .075, .65, .13, f.bd + .1);
    box(M.canopy, f.right + .375, y, f.front + .05, .3, .13, .15);
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + .395;
  const bottom = y + .065, top = sy - .25;
  for (const s of [-1, 1]) box(M.dark, f.cx + s * .56, (bottom + top) / 2, sz, .035, top - bottom, .035);
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .02, soft);
  label(M.sign, [kind * 256, B ? 128 : 0, 256, 128], f.cx, sy, sz + .051, 1.57, .67, '+z', 512, 256);
  // Flush housings seat the warm downlights in the underside of the canopy.
  for (const x of f.wx) {
    box(M.dark, x, y - .07, f.front + .33, .21, .025, .14);
    box(M.lamp, x, y - .085, f.front + .33, .14, .012, .085);
  }
}

function entrance(M, f, row, kind) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C22 entrance must face +z');
  const bottom = .18, top = f.B ? 1.99 : 1.88, height = top - bottom, depth = z - f.front;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .425, bottom + height / 2, f.front + depth / 2, .07, height, depth);
    box(M.trim, x + s * .425, bottom + height / 2, z - .015, .07, height, .08);
  }
  box(M.trim, x, top - .035, f.front + depth / 2, .92, .07, depth + .05);
  box(M.door, x, bottom + (height - .08) / 2, z - .03, .78, height - .08, .06);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .18, bottom + height * .68, z + .009, .23, height * .32, .018);
    box(M.brass, x + s * .285, bottom + height / 2, z + .02, .016, height - .27, .016);
  }
  box(M.brass, x + .285, .98, z + .051, .03, .23, .026);
  for (const y of [.88, 1.08]) box(M.brass, x + .285, y, z + .029, .03, .018, .05);
  box(M.stone, x, .04, z, 1.01, .08, .42);
  box(M.trim, x, .115, z - .06, .93, .07, .3);
  box(M.dark, x, .156, z - .025, .66, .012, .17);
  box(M.trim, x, .172, z - .025, .8, .02, .09);
  label(M.labels, [0, 64, 256, 36], x - .04, .62, z + .005, .46, .08);
  const lx = x + .495;
  box(M.dark, lx, 1.62, z - .045, .13, .2, .14);
  box(M.lamp, lx, 1.62, z + .032, .09, .13, .014);
  box(M.dark, lx, 1.735, z - .015, .17, .03, .2);
  roundedBox(M.door, x - .495, 1.14, z - .035, .13, .25, .13, .015, soft);
  box(M.brass, x - .495, 1.205, z + .035, .09, .015, .015);
  box(M.trim, x - .495, 1.095, z + .035, .07, .035, .012);
  box(M.door, x - .61, 1.71, f.front + .018, .31, .12, .036);
  label(M.labels, [(f.B ? 1 : 0) * 128, kind * 32, 128, 32], x - .61, 1.71, f.front + .041, .29, .095);
}

function rearDoor(M, f) {
  local(f.backDoor, 0, f.back, 180, () => {
    box(M.door, 0, .905, .105, .65, 1.45, .06);
    for (const s of [-1, 1]) box(M.trim, s * .37, .965, .04, .08, 1.57, .08);
    box(M.trim, 0, 1.71, .04, .82, .08, .08);
    for (const s of [-1, 0, 1]) box(M.post, s * .2, .905, .145, .018, 1.25, .014);
    box(M.brass, .2, .94, .173, .03, .16, .04);
    box(M.stone, 0, .045, .12, .89, .09, .24);
    box(M.trim, 0, .135, .075, .77, .09, .15);
    label(M.labels, [0, 100, 256, 30], 0, 1.91, .008, .62, .13);
    box(M.dark, -.58, 1.65, .06, .17, .23, .12);
    box(M.lamp, -.58, 1.65, .13, .11, .15, .02);
  });
}

function plant(M, x, z, size = 1) {
  cylinder(M.pot, x, .12 * size, z, .13 * size, .24 * size, { seg: 8, res: 8 });
  cylinder(M.trim, x, .24 * size, z, .142 * size, .035 * size, { seg: 8, res: 8 });
  box(M.wood, x, .37 * size, z, .022, .28 * size, .022);
  for (let i = 0; i < 3; i++) leaf(i % 2 ? M.leafLight : M.leaf,
    x + Math.cos(i * 2.4) * .055 * size, (.41 + i * .065) * size, z + Math.sin(i * 2.4) * .055 * size,
    .14 * size, .14 * size, .12 * size);
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .19, z, .055, .38, .28);
    box(M.dark, x + s * width * .36, .54, z - .115, .035, .42, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .1 + i * .095, width, .05, .08);
  for (const y of [.59, .69]) box(M.wood, x, y, z - .115, width, .075, .035);
}

function cabinet(M, f, kind) {
  const x = f.cx - .32 * f.bw, z = f.front + .58;
  // Original brown counter and pale fish landmark, now supported and detailed.
  for (const s of [-1, 1]) box(M.dark, x + s * .4, .065, z, .07, .13, .32);
  box(M.wood, x, .375, z, 1.05, .55, .45);
  box(M.post, x, .67, z, 1.075, .04, .47);
  box(M.post, x, .37, z + .237, .025, .48, .024);
  label(M.labels, [kind * 128, 130, 128, 60], x, .39, z + .254, .86, .31);
  for (const s of [-1, 1]) box(M.brass, x + s * .12, .76, z + .16, .025, .18, .025);
  box(M.brass, x, .84, z + .225, .27, .025, .15);
  const fz = f.front + .865, fy = .89;
  face(M.cream, [[x - .28, fy - .1, fz], [x - .28, fy + .1, fz], [x - .13, fy + .045, fz],
    [x + .06, fy + .15, fz], [x + .29, fy + .075, fz], [x + .37, fy, fz],
    [x + .29, fy - .075, fz], [x + .06, fy - .15, fz], [x - .13, fy - .045, fz]].reverse());
  cylinder(M.door, x + .25, fy + .025, fz + .02, .021, .04, { axis: 'z', seg: 8, res: 8 });
  loop(M.rope, x - .25, .715, z - .04, .125, .023, { flat: true });
  box(kind ? M.orange : M.sky, x + .28, .755, z - .05, .21, .13, .22);
  box(M.trim, x + .28, .83, z - .05, .23, .025, .24);
}

function utilities(M, f, kind) {
  const top = f.B ? 4.13 : 2.63, y = f.B ? 2.76 : 1.91, x = f.cx + .16 * f.bw;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .28, y - .255, f.back - .1, .035, .035, .2);
    box(M.dark, x + s * .28, y - .17, f.back - .025, .035, .18, .05);
  }
  roundedBox(M.trim, x, y, f.back - .105, .79, .47, .18, .025, soft);
  cylinder(M.dark, x - .15, y, f.back - .205, .155, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .15, y, f.back - .219, .055, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .05, f.back - .229, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .22, y - .13 + i * .064, f.back - .202, .17, .015, .012);
  box(M.trim, x + .45, y - .28, f.back - .03, .04, .54, .06);
  box(M.slate, f.cx, top - .055, f.back - .16, f.bw + .2, .07, .08);
  for (const px of [f.left + .13, f.right - .13]) {
    cylinder(M.pipe, px, (top + .12) / 2, f.back - .075, .033, top - .12, { seg: 8, res: 8 });
    box(M.pipe, px, top - .055, f.back - .12, .066, .066, .16);
    for (let yy = .4; yy < top; yy += 1.1) box(M.dark, px, yy, f.back - .04, .085, .035, .08);
    box(M.pipe, px, .115, f.back - .11, .066, .07, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .42 - i * .38, bz = f.back - .13;
    box(i ? M.sage : M.door, bx, .23, bz, .29, .46, .19);
    box(M.dark, bx, .475, bz, .32, .04, .21);
    label(M.labels, [i * 128, 190, 128, 32], bx, .3, bz - .103, .21, .08, '-z');
  }
  const pz = f.cz + .1;
  box(M.post, f.left - .025, 1.38, pz, .05, .55, .52);
  label(M.labels, [kind * 128, 130, 128, 60], f.left - .056, 1.4, pz, .47, .32, '-x');
}

function flowerBoxes(M, f, kind) {
  f.wx.forEach((x, index) => {
    for (const s of [-1, 1]) {
      box(M.dark, x + s * .23, 3.065, f.front + .085, .035, .15, .17);
    }
    box(index ? M.pot : M.door, x, 3.15, f.front + .17, .69, .16, .22);
    box(M.dark, x, 3.236, f.front + .17, .64, .012, .17);
    for (let i = -1; i <= 1; i++) {
      const xx = x + i * .19;
      box(M.leaf, xx, 3.29, f.front + .17, .018, .12, .018);
      leaf(M.leafLight, xx, 3.3, f.front + .17, .11, .075, .09);
      cylinder(kind ? M.orange : M.lamp, xx, 3.38, f.front + .17, .045, .045, { seg: 6, res: 8 });
    }
  });
}

function tradeMarker(M, f, kind) {
  // A short peg physically fixes each rope coil / life ring to the wall between
  // the original side windows. All pieces fit under the existing roof overhang.
  local(f.right, 1.27, f.cz - .025, 90, () => {
    box(M.post, 0, .19, .025, .12, .12, .05);
    box(M.brass, 0, .19, .088, .025, .025, .126);
    box(M.brass, 0, .225, .14, .025, .075, .025);
    if (kind) loop(M.cream, 0, 0, .117, .175, .042, { bands: M.orange });
    else {
      loop(M.rope, 0, 0, .107, .165, .025);
      loop(M.rope, 0, 0, .139, .165, .025);
      box(M.rope, .085, -.22, .132, .025, .18, .025);
    }
    box(M.door, 0, -.37, .018, .36, .15, .036);
    label(M.labels, [kind * 128, 224, 128, 32], 0, -.37, .041, .33, .1);
  });
}

export default async function make(row) {
  const kind = row.short.includes('-05-') ? 1 : 0, B = row.h > 4, f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('brick', [1, 1, 1, 1], { texture: 3 }); add('wood', [1, 1, 1, 1], { texture: 2 });
  add('slate', [.12214, .17789, .20156, 1]); add('glass', [.3467, .62396, .55834, 1]);
  add('door', B ? (kind ? [.1, .17, .27, 1] : [.09, .19, .25, 1]) : (kind ? [.1, .245, .25, 1] : [.13843, .26225, .22697, 1]));
  add('canopy', B ? [.48515, .15896, .08866, 1] : [.28315, .36625, .18116, 1]);
  add('post', [.61721, .40198, .16513, 1]); add('brass', [.65837, .43966, .14703, 1]);
  add('dark', rgba(P.charcoal, .37)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('cream', rgba(P.cream)); add('rope', rgba(WOODS.pine.base, .7)); add('net', rgba(P.teal, .42));
  add('curtain', rgba(B ? P.lilac : P.peach)); add('lamp', rgba(P.butter));
  add('pot', rgba(P.clay, .72)); add('leaf', rgba(P.sage, .38)); add('leafLight', rgba(P.mint, .52));
  add('orange', [.8, .24, .08, 1]);
  for (const c of ['sage', 'sky', 'navy']) add(c, rgba(P[c], .8));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  const top = B ? 4.13 : 2.63;
  box(M.wall, f.cx, (.18 + top) / 2, f.cz, f.bw, top - .18, f.bd);
  // Only the low skirt has masonry texture; all large walls and roofs stay flat.
  box(M.brick, f.cx, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.4 });
  if (B) terrace(M, f, row.h); else hipRoof(M, f, row.h);
  canopy(M, f, kind);
  f.wx.forEach((x, i) => window(M, x, 1.155, f.front + .012, f.ww, 1.21, 0, w => goods(M, w, kind, i === 1, B)));
  for (const z of f.sideZ) window(M, f.right + .012, 1.14, z, .78, .98, 90);
  if (B) {
    for (const x of [f.wx[0], f.cx, f.wx[1]]) window(M, x, 3.555, f.front + .012, .2 * f.bw + .13, .75);
    flowerBoxes(M, f, kind);
  }
  entrance(M, f, row, kind); rearDoor(M, f); utilities(M, f, kind); cabinet(M, f, kind);
  tradeMarker(M, f, kind);
  bench(M, f.wx[1], f.front + .39, Math.min(1.05, f.ww * .8));
  plant(M, f.right - .22, f.front + .67, B ? .94 : .82);

  const bounds = allParts().map(p => p.box), min = [0, 1, 2].map(k => Math.min(...bounds.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...bounds.map(b => b.max[k]))), target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) if (Math.abs(max[k] - min[k] - target[k]) > 1e-6) {
    throw Error(`C22 exact bounds axis ${k}: ${min[k]} .. ${max[k]} (expected ${target[k]})`);
  }
  if (Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6 || Math.abs(min[1]) > 1e-6) {
    throw Error('C22 must be centred and stand on y = 0');
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`C22 point budget: ${points}`);
  // The first original/refined comparison showed the default bake darkening
  // the nested cream walls and hip slopes. Preserve their colour with a light bake.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
