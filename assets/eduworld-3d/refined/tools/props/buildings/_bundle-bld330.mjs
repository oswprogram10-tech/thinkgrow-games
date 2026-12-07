import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld330-art.mjs';

const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 8 };

// Start from the reviewed bld202 plan; C22 uses the same measured offsets.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.13);
  return { B, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    sideZ: [cz - .27 * bd, cz + .22 * bd], backDoor: cx - .29 * bw,
    room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}

function face(material, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(x => x / length)),
    uvs: vertices.flatMap(p => [p[0], p[2] + p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function local(x, y, z, rotY, make) {
  const first = allParts().length;
  make();
  for (const part of allParts().slice(first)) transform(part, { rotY, move: [x, y, z] });
}

function foliage(material, x, y, z, rx, ry, rz) {
  const vertices = [[x, y - ry, z], [x - rx, y, z], [x, y, z + rz],
    [x + rx, y, z], [x, y, z - rz], [x, y + ry, z]];
  for (let i = 0; i < 4; i++) {
    const a = 1 + i, b = 1 + (i + 1) % 4;
    face(material, [vertices[0], vertices[b], vertices[a]]);
    face(material, [vertices[5], vertices[a], vertices[b]]);
  }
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
  const vz = z - .8, vy = e + (H - e) * (1 - .8 / hd);
  cylinder(M.steel, x + .8, vy + .06, vz, .07, .21, { seg: 8, res: 8 });
  cylinder(M.slate, x + .8, vy + .18, vz, .12, .04, { seg: 8, res: 8 });
}

function terrace(M, f, H) {
  box(M.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  // Original dark terrace with a thin cream parapet, not a second roof.
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .5);
    box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .3, .28, .1);
  }
  const [x, z, w, d] = f.room;
  box(M.stone, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  prism(M.slate, M.slate, x, 4.95, z, w + .4, d + .4, .7,
    { ridge: 'x', slab: .11, res: 0 });
  for (const s of [-1, 1]) box(M.slate, x, 4.895, z + s * (d / 2 + .2), w + .4, .11, .09);
  cylinder(M.slate, x, 5.65, z, H - 5.65, w + .4, { axis: 'x', seg: 8, res: 8 });
  box(M.door, x, 4.61, z + d / 2 + .015, .46, .44, .03);
  for (let i = 0; i < 4; i++) box(M.trim, x, 4.48 + i * .08, z + d / 2 + .038, .37, .023, .016);
  const tx = f.right - .65, tz = f.cz - .3;
  for (const s of [-1, 1]) box(M.dark, tx + s * .16, 4.3, tz, .05, .08, .38);
  cylinder(M.steel, tx, 4.62, tz, .24, .56, { seg: 10, res: 8 });
  for (const yy of [4.38, 4.86]) cylinder(M.pipe, tx, yy, tz, .252, .025, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 4.93, tz, .26, .06, { seg: 10, res: 8 });
  box(M.pipe, tx + .26, 4.46, tz, .08, .04, .04);
  box(M.pipe, tx + .3, 4.36, tz, .04, .23, .04);
}

function display(M, width, feed, alternate) {
  for (const yy of [-.31, .12]) box(M.wood, 0, yy, .088, width, .035, .04);
  if (feed) {
    const colors = alternate ? [M.clay, M.mint, M.butter] : [M.butter, M.sage, M.cream];
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * width * .29;
      roundedBox(colors[i], x, -.1325, .086, width * .22, .32, .035, .012, soft);
      box(M.cream, x, -.1225, .111, width * .15, .11, .009);
      box(M.leaf, x, -.1225, .12, .014, .075, .008);
      box(M.brass, x + .03, -.1075, .12, .046, .018, .008);
      box(colors[(i + 1) % 3], x, .2725, .085, width * .2, .27, .033);
      box(M.cream, x, .2725, .11, width * .13, .07, .008);
    }
  } else {
    // Shallow room silhouettes retain the original opaque, flat jade glazing.
    box(M.dark, 0, -.11, .086, width * .7, .22, .035);
    box(alternate ? M.clay : M.door, 0, -.07, .112, width * .52, .19, .018);
    for (const s of [-1, 1]) cylinder(M.dark, s * width * .27, -.24, .128, .065, .018,
      { axis: 'z', seg: 8, res: 8 });
    box(M.steel, 0, .2925, .084, width * .82, .31, .028);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * width * .19;
      box(i % 2 ? M.brass : M.dark, x, .31, .105, .022, .21, .012);
      box(i % 2 ? M.brass : M.dark, x, .41, .11, .075, .036, .012);
    }
  }
}

function window(M, x, y, z, w, h, rotY = 0, contents) {
  local(x, y, z, rotY, () => {
    box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
    }
    if (contents) contents(w - .2);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .12), .015, .077, .065, h - .17, .012);
      box(M.pot, w * .22, -h / 2 + .13, .08, .13, .13, .026);
      foliage(M.leaf, w * .22, -h / 2 + .25, .08, .08, .11, .022);
    }
    box(M.trim, 0, 0, .149, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .149, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
  });
}

function canopy(M, f, feed) {
  const y = f.B ? 2.215 : 2.015, d = f.B ? 1.35 : .9;
  const w = f.bw + (f.B ? .45 : .2), z = f.front - (f.B ? .025 : .02) + d / 2;
  box(M.canopy, f.cx, y, z, w, .13, d);
  // Painted edge stripes sit 3 mm above the slab, within its original footprint.
  const n = Math.floor(w / .38);
  for (let i = 0; i < n; i += 2) decal(M.trim, f.cx - w / 2 + (i + .5) * w / n,
    y + .068, z + d / 2 - .1, .07, .12, 'up');
  if (f.B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, z + d / 2 - .1, .1, 2.15, .1);
    // Nonoverlapping rectangles retain the original full-depth wraparound canopy.
    box(M.canopy, f.right + .2, y, f.cz - .075, .65, .13, f.bd + .1);
    box(M.canopy, f.right + .375, y, f.front + .05, .3, .13, .15);
  }
  const sy = f.B ? 2.705 : 2.545, sz = f.front + .395;
  const bottom = y + .065, top = sy - .3;
  for (const s of [-1, 1]) {
    box(M.dark, f.cx + s * .55, (bottom + top) / 2, sz, .035, top - bottom, .035);
    box(M.dark, f.cx + s * .55, sy - .27, (f.front + sz) / 2, .035, .035, sz - f.front + .035);
  }
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .02, soft);
  label(M.sign, [feed ? 256 : 0, f.B ? 128 : 0, 256, 128],
    f.cx, sy, sz + .051, 1.57, .66, '+z', 512, 256);
}

function entrance(M, f, row, feed) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C22 entrance must face +z');
  const bottom = .18, top = f.B ? 2.07 : 1.9, h = top - bottom, depth = z - f.front;
  // Returned jambs reach the catalog door position under the existing canopy.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .425, bottom + h / 2, f.front + depth / 2, .07, h, depth);
    box(M.trim, x + s * .425, bottom + h / 2, z - .01, .07, h, .08);
  }
  box(M.trim, x, top - .035, f.front + depth / 2, .92, .07, depth + .06);
  box(M.door, x, bottom + (h - .09) / 2, z - .03, .78, h - .09, .06);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .18, bottom + h * .67, z + .009, .23, h * .34, .018);
    box(M.brass, x + s * .285, bottom + h / 2, z + .02, .016, h - .28, .016);
  }
  box(M.brass, x + .285, .98, z + .049, .03, .23, .027);
  for (const yy of [.88, 1.08]) box(M.brass, x + .285, yy, z + .03, .03, .018, .05);
  box(M.stone, x, .04, z - .01, 1.01, .08, .42);
  box(M.trim, x, .115, z - .06, .93, .07, .29);
  box(M.dark, x, .155, z - .015, .66, .012, .17);
  box(M.trim, x, .17, z - .025, .8, .02, .09);
  label(M.labels, [0, 64, 256, 36], x - .055, .63, z + .004, .46, .08);
  box(M.dark, x + .58, 1.67, f.front + .06, .14, .2, .12);
  box(M.lamp, x + .58, 1.67, f.front + .129, .1, .12, .018);
  box(M.dark, x + .58, 1.785, f.front + .08, .19, .03, .17);
  box(M.door, x - .58, 1.7, f.front + .018, .31, .13, .036);
  label(M.labels, [f.B ? 128 : 0, feed ? 32 : 0, 128, 32], x - .58, 1.7, f.front + .041, .29, .105);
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
    label(M.labels, [0, 100, 256, 30], 0, 1.92, .008, .62, .13);
    box(M.dark, -.59, 1.71, .06, .16, .22, .12);
    box(M.lamp, -.59, 1.71, .129, .1, .14, .018);
  });
}

function plant(M, x, z, size = 1) {
  cylinder(M.pot, x, .12 * size, z, .13 * size, .24 * size, { seg: 8, res: 8 });
  cylinder(M.trim, x, .235 * size, z, .142 * size, .035 * size, { seg: 8, res: 8 });
  box(M.wood, x, .36 * size, z, .025, .27 * size, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .07 * size,
      (.38 + i % 2 * .1) * size, z + Math.sin(a) * .07 * size, .12 * size, .12 * size, .1 * size);
  }
}

function bench(M, x, z, w = 1) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .36, .19, z, .055, .38, .28);
    box(M.dark, x + s * w * .36, .54, z - .115, .035, .42, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .1 + i * .095, w, .05, .08);
  for (let i = 0; i < 2; i++) box(M.wood, x, .59 + i * .1, z - .115, w, .075, .035);
}

function shopCabinet(M, f, feed) {
  const x = f.cx - .32 * f.bw, z = f.front + .58;
  // Preserve the original brown cabinet and its four green/gold sample cans.
  for (const s of [-1, 1]) box(M.dark, x + s * .39, .05, z, .07, .1, .31);
  box(M.wood, x, .375, z, 1.05, .55, .45);
  box(M.post, x, .6675, z, 1.07, .035, .46);
  for (const s of [-1, 1]) box(M.post, x + s * .48, .38, z + .232, .035, .49, .014);
  label(M.labels, [feed ? 128 : 0, 130, 128, 60], x, .405, z + .239, .86, .31);
  for (let i = 0; i < 4; i++) {
    const xx = x - .375 + i * .25;
    cylinder(i % 2 ? M.canopy : M.brass, xx, .75, z, .08, .13, { seg: 8, res: 8 });
    cylinder(M.cream, xx, .826, z, .083, .022, { seg: 8, res: 8 });
    box(M.cream, xx, .748, z + .081, .075, .045, .008);
  }
  if (!feed) {
    box(M.steel, x, .2, z + .25, .72, .035, .055);
    for (const dx of [-.23, .12]) box(M.dark, x + dx, .245, z + .25, .14, .025, .045);
  }
}

function utilities(M, f, feed) {
  const y = f.B ? 2.84 : 1.88, x = f.cx + .13 * f.bw, back = f.back, top = f.B ? 4.13 : 2.63;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .28, y - .255, back - .1, .035, .035, .2);
    box(M.dark, x + s * .28, y - .17, back - .025, .035, .18, .04);
  }
  roundedBox(M.trim, x, y, back - .105, .79, .47, .18, .028, soft);
  cylinder(M.dark, x - .15, y, back - .205, .155, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .15, y, back - .219, .055, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .05, back - .231, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .22, y - .13 + i * .064, back - .202, .17, .015, .012);
  box(M.trim, x + .45, y - .28, back - .03, .04, .54, .06);
  box(M.pipe, f.cx, top - .055, back - .05, f.bw, .07, .09);
  for (const px of [f.left + .12, f.right - .12]) {
    cylinder(M.pipe, px, (top + .12) / 2, back - .075, .033, top - .12, { seg: 8, res: 8 });
    for (let yy = .4; yy < top; yy += 1.1) box(M.dark, px, yy, back - .04, .085, .035, .08);
    box(M.pipe, px, .115, back - .11, .066, .07, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .41 - i * .36, bz = back - .125;
    box(i ? M.sage : M.door, bx, .23, bz, .28, .46, .19);
    box(M.dark, bx, .475, bz, .3, .04, .21);
    label(M.labels, [i * 128, 192, 128, 32], bx, .3, bz - .103, .21, .08, '-z');
  }
  // A wall-mounted service board on the formerly blank left side.
  box(M.post, f.left - .025, 1.42, f.cz + .16, .05, .57, .55);
  label(M.labels, [feed ? 128 : 0, 130, 128, 60], f.left - .057, 1.44, f.cz + .16, .49, .27, '-x');
  if (!feed) {
    // The original repair-shop low rear blocks stay in place as a capped meter box.
    const xx = f.cx - .3172 * f.bw;
    box(M.stone, xx, .1, back - .11, .4, .2, .2);
    box(M.steel, xx, .255, back - .1, .31, .2, .2);
    box(M.dark, xx, .362, back - .1, .35, .025, .21);
  }
}

function flowerBox(M, f, x, alternate) {
  const z = f.front + .13, w = .68;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .23, 3.015, f.front + .09, .035, .035, .18);
    box(M.dark, x + s * .23, 3.06, f.front + .025, .035, .13, .05);
  }
  box(alternate ? M.pot : M.door, x, 3.1, z, w, .15, .23);
  box(M.dark, x, 3.181, z, w - .045, .012, .18);
  for (let i = -1; i <= 1; i++) {
    const xx = x + i * .2;
    box(M.leaf, xx, 3.235, z, .016, .11, .016);
    foliage(M.leafLight, xx, 3.22, z, .095, .06, .065);
    cylinder(alternate ? M.clay : M.butter, xx, 3.3, z, .041, .035, { seg: 6, res: 8 });
  }
}

function tradeDetails(M, f, feed) {
  if (feed) {
    const x = f.cx - .14 * f.bw, z = f.front + .44;
    for (const s of [-1, 1]) box(M.post, x + s * .14, .03, z, .045, .06, .34);
    for (let i = -1; i <= 1; i++) box(M.wood, x, .0725, z + i * .115, .39, .025, .09);
    const sackCount = f.B ? 2 : 1;
    for (let i = 0; i < sackCount; i++) {
      const h = i ? .27 : .35, bottom = .085 + i * .35;
      const xx = x + (i ? .025 : 0);
      roundedBox(i ? M.sage : M.butter, xx, bottom + h / 2, z, .34, h, .29, .045, soft);
      label(M.labels, [128, 130, 128, 60], xx, bottom + h * .52, z + .15, .25, .13);
      box(M.cream, xx, bottom + h - .05, z + .15, .25, .018, .014);
    }
  } else {
    // The tool board occupies the gap between the two original side windows.
    local(f.right + .014, 1.27, f.cz - .1, 90, () => {
      box(M.post, 0, 0, .018, .48, .57, .036);
      box(M.steel, 0, 0, .042, .42, .5, .012);
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * .13;
        box(M.brass, x, .1, .059, .025, .035, .022);
        box(i === 1 ? M.door : M.dark, x, -.035, .067, .024, .25, .018);
        box(i === 1 ? M.door : M.dark, x, .09, .073, .08, .04, .018);
      }
      label(M.labels, [0, 224, 128, 32], 0, -.19, .055, .36, .07);
    });
  }
  plant(M, f.left + .19, f.front + .49, f.B ? .9 : .78);
  if (f.B) {
    flowerBox(M, f, f.wx[0], false);
    flowerBox(M, f, f.wx[1], true);
  }
}

export default async function make(row) {
  const B = row.h > 4, feed = row.short.includes('-03-'), f = form(row, B);
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]); add('stone', [.57758, .521, .41254, 1]);
  add('skirt', [1, 1, 1, 1], { texture: 3 });
  add('slate', [.12214, .17789, .20156, 1]);
  add('canopy', B ? [.48515, .15896, .08866, 1] : [.28315, .36625, .18116, 1]);
  add('post', [.61721, .40198, .16513, 1]); add('brass', [.65837, .43966, .14703, 1]);
  add('door', feed ? (B ? [.23, .14, .085, 1] : [.14, .25, .105, 1])
    : (B ? [.10, .17, .27, 1] : [.13843, .26225, .22697, 1]));
  add('glass', [.3467, .62396, .55834, 1]);
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('dark', rgba(P.charcoal, .37)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('cream', rgba(P.cream)); add('curtain', rgba(B ? P.lilac : P.peach)); add('lamp', rgba(P.butter));
  add('pot', rgba(P.clay, .72)); add('leaf', rgba(P.sage, .38)); add('leafLight', rgba(P.mint, .52));
  for (const c of ['sage', 'mint', 'clay', 'butter']) add(c, rgba(P[c], .85));

  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  const top = B ? 4.13 : 2.63;
  box(M.wall, f.cx, (.18 + top) / 2, f.cz, f.bw, top - .18, f.bd);
  box(M.skirt, f.cx, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.5 });
  if (B) terrace(M, f, row.h); else hipRoof(M, f, row.h);
  canopy(M, f, feed);
  for (let i = 0; i < 2; i++) window(M, f.wx[i], 1.155, f.front + .012, f.ww, 1.21, 0,
    w => display(M, w, feed, i === 1));
  for (const z of f.sideZ) window(M, f.right + .012, 1.14, z, .78, .98, 90);
  if (B) for (const x of [f.wx[0], f.cx, f.wx[1]]) window(M, x, 3.555, f.front + .012, .2 * f.bw + .13, .75);
  entrance(M, f, row, feed); rearDoor(M, f); utilities(M, f, feed);
  shopCabinet(M, f, feed);
  bench(M, f.wx[1], f.front + .4, Math.min(1.06, f.ww * .83));
  plant(M, f.right - .23, f.front + .67, B ? .98 : .83);
  tradeDetails(M, f, feed);

  // Check all actual vertices, including signs and paint, beyond build.mjs's rounded size check.
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of allParts()) for (let i = 0; i < p.positions.length; i++) {
    const k = i % 3;
    min[k] = Math.min(min[k], p.positions[i]); max[k] = Math.max(max[k], p.positions[i]);
  }
  const expectedMin = [-row.w / 2, 0, -row.d / 2], expectedMax = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - expectedMin[k]) > 1e-6 || Math.abs(max[k] - expectedMax[k]) > 1e-6) {
    throw Error(`C22 exact bounds axis ${k}: ${min[k]} .. ${max[k]}, expected ${expectedMin[k]} .. ${expectedMax[k]}`);
  }
  // The first comparison showed the default .55 bake greying the nested walls.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
