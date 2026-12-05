import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld333-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Start from the reviewed bld202 plan, retaining C22's measured silo extension.
function form(row, rice, B) {
  const cx = rice ? -.225 : B ? -.1375 : 0, cz = B ? -.5375 : -.315;
  const bw = row.w - (rice ? .95 : B ? .775 : .5);
  const bd = row.d - (B ? 1.575 : 1.13);
  return { B, rice, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    backDoor: cx - .29 * bw, sideZ: [cz - .27 * bd, cz + .22 * bd],
    room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}

function face(material, vertices) {
  const u = vertices[1].map((n, i) => n - vertices[0][i]);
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
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const part = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = part.uvs.map((n, i) => i % 2 ? (v + n * rh) / th : (u + n * rw) / tw);
  return part;
}

function ellipsoid(material, x, y, z, rx, ry, rz) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [], seg = 6;
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const nn = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...nn);
      normals.push(...nn.map(v => v / len)); uvs.push(j / seg, ring / 4);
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
    const k = 1 + 2 * (seg + 1) + j; indices.push(k, top, k + 1);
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
  const vz = z - .75, vy = e + (H - e) * (1 - .75 / hd);
  cylinder(M.steel, x + f.bw * .23, vy + .07, vz, .07, .22, { seg: 8, res: 8 });
  cylinder(M.slate, x + f.bw * .23, vy + .19, vz, .115, .04, { seg: 8, res: 8 });
}

function terrace(M, f, H) {
  box(M.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  // The original cream parapet is only 10 cm thick and 28 cm high.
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
  box(M.door, x, 4.61, z + d / 2 + .016, .48, .45, .032);
  for (let i = 0; i < 4; i++) box(M.trim, x, 4.49 + i * .075, z + d / 2 + .038, .39, .025, .016);
  const tx = f.right - .6, tz = f.cz - .3;
  for (const dx of [-.16, .16]) box(M.dark, tx + dx, 4.3, tz, .045, .08, .37);
  cylinder(M.steel, tx, 4.6, tz, .23, .52, { seg: 10, res: 8 });
  for (const yy of [4.38, 4.83]) cylinder(M.pipe, tx, yy, tz, .242, .025, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 4.895, tz, .25, .05, { seg: 10, res: 8 });
  box(M.pipe, tx + .26, 4.45, tz, .08, .04, .04);
  box(M.pipe, tx + .29, 4.35, tz, .04, .22, .04);
}

function window(M, x, y, z, w, h, angle, display) {
  local(x, y, z, angle, () => {
    // Original opaque flat jade glass, 65 mm frames, and 35 mm bars.
    box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
    }
    if (display) display(w - .21);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .12), .015, .074, .065, h - .17, .012);
      box(M.pot, w * .22, -h / 2 + .13, .078, .13, .13, .024);
      ellipsoid(M.leaf, w * .22, -h / 2 + .255, .085, .095, .1, .018);
    }
    box(M.trim, 0, 0, .129, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .129, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
  });
}

function goods(M, width, rice, alternate) {
  for (const yy of [-.32, .14]) box(M.wood, 0, yy, .085, width, .035, .04);
  if (rice) {
    for (let row = 0; row < 2; row++) for (let i = 0; i < 3; i++) {
      const x = (i - 1) * width * .29, y = -.19 + row * .44;
      ellipsoid(i === 1 ? M.sack : M.cream, x, y, .085, width * .115, .115, .023);
      box(alternate ? M.door : M.post, x, y, .115, width * .14, .06, .012);
      box(M.post, x, y + .12, .086, width * .09, .016, .028);
    }
  } else {
    const fruit = alternate ? [M.orange, M.pear, M.apple] : [M.apple, M.orange, M.pear];
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * width * .22, y = -.216 + row * .46;
        ellipsoid(fruit[(i + row) % 3], x, y, .087, .077, .087, .027);
        box(M.leaf, x, y + .092, .09, .024, .03, .015);
      }
    }
  }
}

function canopy(M, f) {
  const y = f.B ? 2.215 : 2.015, d = f.B ? 1.35 : .9;
  const w = f.bw + (f.B ? .45 : .2), z = f.front - (f.B ? .025 : .02) + d / 2;
  box(M.canopy, f.cx, y, z, w, .13, d);
  const edge = z + d / 2;
  box(M.canopy, f.cx, y - .1, edge - .012, w, .07, .012);
  for (let i = 0, count = Math.floor(w / .4); i < count; i += 2) {
    box(M.trim, f.cx - w / 2 + (i + .5) * w / count, y - .1, edge - .002, w / count * .5, .06, .004);
  }
  if (f.B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, edge - .1, .1, 2.15, .1);
    // Disjoint top faces preserve the original corner wrap without z fighting.
    box(M.canopy, f.right + .2, y, f.cz - .075, .65, .13, f.bd + .1);
    box(M.canopy, f.right + .375, y, f.front + .05, .3, .13, .15);
  }
  const sy = f.B ? 2.705 : 2.545, sz = f.front + .395, bottom = y + .065, top = sy - .375;
  for (const s of [-1, 1]) box(M.dark, f.cx + s * .55, (bottom + top) / 2, sz, .04, top - bottom, .04);
  roundedBox(M.signEdge, f.cx, sy, sz, 1.65, .75, .09, .02, soft);
  label(M.sign, [f.rice ? 256 : 0, f.B ? 128 : 0, 256, 128], f.cx, sy, sz + .05, 1.57, .66, '+z', 512, 256);
}

function entry(M, f, row) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C22 entrance must face +z');
  const bottom = .18, top = 1.87, height = top - bottom, depth = z - f.front;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .425, bottom + height / 2, f.front + depth / 2, .07, height, depth);
    box(M.trim, x + s * .425, bottom + height / 2, z - .01, .07, height, .08);
  }
  box(M.trim, x, top - .035, f.front + depth / 2, .92, .07, depth + .06);
  // Front of the dark leaf lies exactly on the catalog entrance plane.
  box(M.door, x, bottom + (height - .09) / 2, z - .03, .78, height - .09, .06);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * .235, .97, z + .012, .018, 1.3, .016);
  box(M.brass, x + .265, .96, z + .043, .03, .23, .03);
  for (const yy of [.86, 1.06]) box(M.brass, x + .265, yy, z + .025, .03, .018, .05);
  box(M.stone, x, .04, z - .02, 1.01, .08, .4);
  box(M.trim, x, .12, z - .06, .93, .08, .28);
  box(M.dark, x, .166, z - .025, .66, .012, .17);
  box(M.trim, x, .175, z - .04, .8, .01, .09);
  label(M.labels, [0, 65, 256, 34], x, 1.42, z + .026, .52, .08);
  const lx = x + .57;
  box(M.dark, lx, 1.63, f.front + .059, .14, .2, .118);
  box(M.lamp, lx, 1.63, f.front + .126, .09, .13, .016);
  box(M.dark, lx, 1.745, f.front + .08, .19, .03, .16);
  box(M.signEdge, x - .59, 1.72, f.front + .018, .31, .13, .036);
  label(M.labels, [f.B ? 128 : 0, f.rice ? 32 : 0, 128, 32], x - .59, 1.72, f.front + .042, .29, .1);
}

function rearDoor(M, f) {
  local(f.backDoor, 0, f.back, 180, () => {
    box(M.door, 0, .905, .105, .65, 1.45, .06);
    for (const s of [-1, 1]) box(M.trim, s * .37, .965, .04, .08, 1.57, .1);
    box(M.trim, 0, 1.71, .04, .82, .08, .1);
    for (const dx of [-.2, 0, .2]) box(M.brass, dx, .905, .145, .016, 1.25, .016);
    box(M.brass, .2, .94, .176, .03, .16, .04);
    box(M.stone, 0, .045, .12, .89, .09, .24);
    box(M.trim, 0, .135, .07, .77, .09, .14);
    label(M.labels, [0, 99, 256, 31], 0, 1.92, .009, .58, .13);
    box(M.dark, -.58, 1.65, .06, .16, .23, .12);
    box(M.lamp, -.58, 1.65, .129, .1, .15, .018);
  });
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.pot, x, floor + .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 8 });
  cylinder(M.trim, x, floor + .235 * scale, z, .142 * scale, .035 * scale, { seg: 8, res: 8 });
  box(M.wood, x, floor + .36 * scale, z, .025, .27 * scale, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4;
    ellipsoid(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .065 * scale,
      floor + (.4 + i % 2 * .1) * scale, z + Math.sin(a) * .06 * scale, .12 * scale, .13 * scale, .09 * scale);
  }
}

function bench(M, x, z, w = .98) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .36, .19, z, .055, .38, .28);
    box(M.dark, x + s * w * .36, .54, z - .115, .035, .42, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .1 + i * .095, w, .05, .08);
  for (let i = 0; i < 2; i++) box(M.wood, x, .59 + i * .1, z - .115, w, .075, .035);
}

function counter(M, f) {
  const x = f.cx - .32 * f.bw, z = f.front + .58;
  // Original 1.05 m produce counter, with feet, slats and a divided display.
  for (const s of [-1, 1]) box(M.dark, x + s * .39, .05, z, .065, .1, .33);
  box(M.wood, x, .375, z, 1.05, .55, .45);
  for (const yy of [.2, .4, .6]) box(M.post, x, yy, z + .235, 1.05, .032, .02);
  for (const s of [-1, 1]) box(M.post, x + s * .49, .375, z + .238, .035, .55, .025);
  box(M.post, x, .665, z, 1.07, .03, .47);
  label(M.labels, [f.rice ? 128 : 0, 224, 128, 32], x, .49, z + .255, .7, .12);
  if (f.rice) {
    for (let i = 0; i < 3; i++) {
      const xx = x + (i - 1) * .29;
      ellipsoid(i % 2 ? M.sack : M.cream, xx, .79, z, .12, .11, .15);
      box(M.door, xx, .79, z + .143, .115, .065, .018);
      box(M.post, xx, .9, z, .08, .018, .1);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const xx = x - .36 + i * .23;
      box(M.post, xx, .695, z, .21, .03, .34);
      for (const dz of [-.075, .075]) {
        ellipsoid([M.apple, M.pear, M.orange][i], xx, .775, z + dz, .078, .075, .074);
      }
    }
    // A's dial scale and B's digital scale both stand on the retained produce counter.
    const sx = x + .36;
    box(M.door, sx, .715, z, .24, .07, .28);
    box(M.steel, sx, .763, z, .27, .025, .31);
    box(M.steel, sx, .82, z - .105, .025, .16, .025);
    if (f.B) {
      box(M.dark, sx, .91, z - .1, .23, .12, .045);
      box(M.glass, sx, .917, z - .072, .185, .075, .012);
      for (let i = 0; i < 3; i++) box(M.cream, sx - .055 + i * .052, .917, z - .062, .024, .035, .008);
    } else {
      cylinder(M.brass, sx, .9, z - .1, .105, .04, { axis: 'z', seg: 12, res: 8 });
      cylinder(M.cream, sx, .9, z - .075, .087, .014, { axis: 'z', seg: 12, res: 8 });
      const needle = box(M.dark, sx, .927, z - .062, .012, .065, .008);
      transform(needle, { rotZ: -25, about: [sx, .9, z - .062] });
    }
  }
}

function finishing(M, f) {
  // A compact notice cabinet is attached to the previously plain side wall.
  local(f.left, 1.36, f.cz + .1, -90, () => {
    box(M.wood, 0, 0, .0275, .48, .5, .055);
    label(M.labels, [f.rice ? 128 : 0, 130, 128, 60], 0, .07, .062, .42, .21);
    label(M.labels, [0, 65, 256, 34], 0, -.13, .063, .42, .07);
    box(M.dark, .18, -.13, .075, .018, .07, .018);
  });
  if (!f.B) return;
  for (const [index, x] of f.wx.entries()) {
    const w = .68, z = f.front + .14;
    for (const s of [-1, 1]) {
      box(M.dark, x + s * .22, 3.04, f.front + .09, .03, .04, .18);
      box(M.dark, x + s * .22, 3.095, f.front + .025, .03, .14, .05);
    }
    box(index ? M.pot : M.door, x, 3.13, z, w, .16, .21);
    box(M.soil, x, 3.215, z, w - .045, .01, .165);
    for (let i = -1; i <= 1; i++) {
      const xx = x + i * .185;
      ellipsoid(M.leaf, xx, 3.265, z, .09, .08, .07);
      box(M.leaf, xx, 3.31, z, .014, .11, .014);
      cylinder(f.rice ? M.pear : M.flower, xx, 3.37, z, .042, .035, { seg: 6, res: 8 });
    }
  }
}

function utilities(M, f) {
  const y = f.B ? 2.8 : 1.9, x = f.cx + .12 * f.bw, back = f.back, top = f.B ? 4.13 : 2.63;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .27, y - .25, back - .1, .035, .04, .2);
    box(M.dark, x + s * .27, y - .17, back - .025, .035, .18, .05);
  }
  roundedBox(M.trim, x, y, back - .105, .77, .46, .18, .025, soft);
  cylinder(M.dark, x - .15, y, back - .205, .15, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .15, y, back - .22, .055, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .05, back - .223, .255, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .21, y - .13 + i * .064, back - .202, .15, .015, .012);
  box(M.trim, x + .43, y - .29, back - .03, .04, .5, .06);
  box(M.pipe, f.cx, top - .055, back - .05, f.bw, .07, .09);
  for (const xx of [f.left + .12, f.right - .12]) {
    cylinder(M.pipe, xx, (top + .12) / 2, back - .075, .033, top - .12, { seg: 8, res: 8 });
    for (let yy = .4; yy < top; yy += 1.1) box(M.dark, xx, yy, back - .04, .085, .035, .08);
    box(M.pipe, xx, .115, back - .11, .066, .07, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .4 - i * .37, bz = back - .13;
    box(i ? M.leafLight : M.door, bx, .23, bz, .28, .46, .19);
    box(M.dark, bx, .475, bz, .31, .04, .21);
    label(M.labels, [i * 128, 190, 128, 34], bx, .3, bz - .103, .21, .08, '-z');
  }
}

function silo(M, f) {
  const x = f.right + .2, z = f.cz - .2 * f.bd;
  // Original radius .50 m, barrel .45..2.25 m, separate .40 m conical cap to 2.70 m.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.stone, x + sx * .25, .225, z + sz * .25, .07, .45, .07);
  cylinder(M.wall, x, 1.35, z, .497, 1.8, { seg: 12, res: 8 });
  for (const yy of [.48, 2.21]) cylinder(M.trim, x, yy, z, .5, .06, { seg: 12, res: 8 });
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, b = (i + 1) / 12 * Math.PI * 2;
    face(M.slate, [[x + .4 * Math.cos(a), 2.25, z + .4 * Math.sin(a)], [x, 2.7, z], [x + .4 * Math.cos(b), 2.25, z + .4 * Math.sin(b)]]);
  }
  const bz = f.cz + .1 * f.bd, bx = x - .1;
  for (const sx of [-1, 1]) box(M.dark, bx + sx * .15, .075, bz, .06, .15, .45);
  box(M.wood, bx, .475, bz, .45, .65, .65);
  box(M.post, bx, .81, bz, .48, .035, .68);
  const dz = bz - z, cy = 1.1, cz = (bz + z) / 2;
  const chute = box(M.steel, x - .05, cy, cz, .28, .19, Math.hypot(.6, dz));
  transform(chute, { rotX: Math.atan2(.6, dz) * 180 / Math.PI, about: [x - .05, cy, cz] });
  label(M.labels, [128, 130, 128, 60], x, 1.5, z + .501, .38, .2);
}

function exactBounds(row) {
  const parts = allParts().filter(p => !p.decal), target = [row.w, row.h, row.d];
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  for (let k = 0; k < 3; k++) if (Math.abs(max[k] - min[k] - target[k]) > 1e-6) {
    throw Error(`C22 exact bounds axis ${k}: ${min[k]} .. ${max[k]}, expected ${target[k]}`);
  }
  if (Math.abs(min[1]) > 1e-6 || Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6) {
    throw Error('C22 must stand on zero and be centred');
  }
}

export default async function make(row) {
  const rice = row.short.includes('-09-'), B = row.h > 4, f = form(row, rice, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('brick', [1, 1, 1, 1], { texture: 3 });
  add('slate', [.12214, .17789, .20156, 1]); add('glass', [.346704, .62396, .55834, 1]);
  add('canopy', B ? [.48515, .15896, .08866, 1] : [.28315, .36625, .18116, 1]);
  add('door', B ? (rice ? [.105, .18, .29, 1] : [.1, .245, .24, 1]) : [.13843, .26225, .22697, 1]);
  add('signEdge', B ? [.1, .22, .23, 1] : [.13843, .26225, .22697, 1]);
  add('post', [.6172, .402, .1651, 1]); add('brass', [.65837, .43966, .14703, 1]);
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('dark', rgba(P.charcoal, .37)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('cream', rgba(P.cream)); add('sack', rgba(P.sand)); add('curtain', rgba(B ? P.lilac : P.peach));
  add('lamp', rgba(P.butter)); add('pot', rgba(P.clay, .72)); add('soil', rgba(WOODS.walnut.base, .27));
  add('leaf', rgba(P.sage, .38)); add('leafLight', rgba(P.mint, .52));
  add('apple', [P.blush[0] / 255 * .72, P.blush[1] / 255 * .19, P.blush[2] / 255 * .12, 1]);
  add('orange', [P.butter[0] / 255 * .9, P.butter[1] / 255 * .47, P.butter[2] / 255 * .12, 1]);
  add('pear', rgba(P.butter, .83));
  add('flower', rgba(P.blush, .84));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  const top = B ? 4.13 : 2.63;
  box(M.wall, f.cx, (top + .18) / 2, f.cz, f.bw, top - .18, f.bd);
  box(M.brick, f.cx, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.4 });
  if (B) terrace(M, f, row.h); else hipRoof(M, f, row.h);
  canopy(M, f);
  for (let i = 0; i < 2; i++) window(M, f.wx[i], 1.155, f.front + .012, f.ww, 1.21, 0, w => goods(M, w, rice, i === 1));
  for (const z of f.sideZ) window(M, f.right + .012, 1.14, z, .78, .98, 90);
  if (B) for (const x of [f.wx[0], f.cx, f.wx[1]]) window(M, x, 3.555, f.front + .012, .2 * f.bw + .13, .75, 0);
  entry(M, f, row); rearDoor(M, f); utilities(M, f); counter(M, f);
  finishing(M, f);
  if (rice) silo(M, f);
  bench(M, f.wx[1], f.front + .38, Math.min(.98, f.ww * .82));
  plant(M, f.right - .22, f.front + .71, B ? .93 : .78);
  exactBounds(row);
  // The first original/refined comparison showed nested walls and roof slopes darkening at .55.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
