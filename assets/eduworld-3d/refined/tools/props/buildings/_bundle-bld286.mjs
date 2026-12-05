import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld286-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// bld202's reviewed plan rule, checked against every C10 original's vertex bounds.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.13);
  return { B, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    sideZ: [cz - .27 * bd, cz + .22 * bd], backDoor: cx - .29 * bw,
    room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}

function face(material, vertices, repeat = 1.6) {
  const u = vertices[1].map((v, i) => v - vertices[0][i]);
  const v = vertices[2].map((v, i) => v - vertices[0][i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(c => c / length)),
    uvs: vertices.flatMap(p => [p[0] / repeat, (p[2] + p[1]) / repeat]), indices,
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

function label(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function hipRoof(M, f, H) {
  const x = f.cx, z = f.cz, hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, e = 2.63;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd];
  const bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, H, z], rr = [x + hw / 2, H, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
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
  // Original 10 cm parapet, 28 cm high, and the full rooftop room with an x ridge.
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .5);
    box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .3, .28, .1);
  }
  const [x, z, w, d] = f.room;
  box(M.stone, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  prism(M.roof, M.slate, x, 4.95, z, w + .4, d + .4, .7,
    { ridge: 'x', slab: .11, uv: 1.6, res: 0 });
  for (const s of [-1, 1]) box(M.slate, x, 4.895, z + s * (d / 2 + .2), w + .4, .11, .09);
  cylinder(M.slate, x, 5.65, z, H - 5.65, w + .4, { axis: 'x', seg: 8, res: 8 });
  box(M.door, x, 4.615, z + d / 2 + .015, .48, .43, .03);
  for (let i = 0; i < 4; i++) box(M.trim, x, 4.49 + i * .075, z + d / 2 + .038, .39, .023, .016);
  const tx = f.right - .65, tz = f.cz - .43;
  for (const s of [-1, 1]) box(M.dark, tx + s * .16, 4.3, tz, .055, .08, .38);
  cylinder(M.steel, tx, 4.61, tz, .24, .54, { seg: 10, res: 8 });
  for (const yy of [4.38, 4.84]) cylinder(M.pipe, tx, yy, tz, .252, .025, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 4.91, tz, .26, .06, { seg: 10, res: 8 });
  box(M.pipe, tx + .27, 4.45, tz, .08, .04, .04);
  box(M.pipe, tx + .3, 4.36, tz, .04, .2, .04);
}

function camera(M, x, y, size = 1, colored = false) {
  roundedBox(colored ? M.clay : M.dark, x, y, .085, .26 * size, .18 * size, .032, .014, soft);
  box(M.steel, x, y + .075 * size, .106, .23 * size, .026 * size, .012);
  box(M.dark, x - .06 * size, y + .12 * size, .085, .085 * size, .06 * size, .03);
  cylinder(M.steel, x + .015 * size, y, .112, .068 * size, .018, { axis: 'z', seg: 10, res: 8 });
  cylinder(M.lens, x + .015 * size, y, .127, .047 * size, .012, { axis: 'z', seg: 10, res: 8 });
  box(M.brass, x + .08 * size, y + .045 * size, .119, .025, .025, .01);
}

function cameraDisplay(M, width, alternate, B) {
  for (const y of [-.33, .12]) box(M.wood, 0, y, .084, width, .035, .055);
  if (!alternate) {
    for (let i = 0; i < 3; i++) camera(M, (i - 1) * width * .29, -.215, B ? 1.08 : .96, i === 1);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * width * .28;
      box([M.sage, M.clay, M.sky][i], x, .27, .08, width * .2, .26, .03);
      cylinder(M.dark, x, .27, .102, .065, .018, { axis: 'z', seg: 8, res: 8 });
      box(M.cream, x, .38, .102, width * .16, .025, .012);
    }
  } else {
    camera(M, -width * .19, -.2, 1.2, B);
    box(M.door, width * .29, -.19, .085, width * .23, .24, .035);
    box(M.brass, width * .29, -.11, .111, .05, .025, .018);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * width * .21;
      box(i % 2 ? M.lilac : M.clay, x, .255, .081, width * .16, .235, .025);
      box(M.cream, x, .27, .101, width * .13, .07, .012);
      box(M.dark, x, .205, .108, width * .09, .025, .01);
    }
  }
}

function speaker(M, x, y, height, width) {
  roundedBox(M.wood, x, y, .082, width, height, .04, .015, soft);
  box(M.dark, x, y, .11, width - .04, height - .035, .013);
  for (const yy of [y - height * .2, y + height * .22]) {
    cylinder(M.steel, x, yy, .125, width * .29, .012, { axis: 'z', seg: 10, res: 8 });
    cylinder(M.lens, x, yy, .135, width * .19, .01, { axis: 'z', seg: 10, res: 8 });
  }
}

function audioDisplay(M, width, alternate, B) {
  box(M.wood, 0, -.43, .085, width, .035, .055);
  box(M.wood, 0, .19, .085, width, .035, .055);
  if (!alternate) {
    for (const s of [-1, 1]) speaker(M, s * width * .27, -.13, .57, width * .3);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * width * .2;
      box([M.clay, M.sky, M.lilac, M.sage][i], x, .34, .083, width * .17, .265, .028);
      cylinder(M.cream, x, .34, .106, .066, .012, { axis: 'z', seg: 8, res: 8 });
      cylinder(M.dark, x, .34, .116, .021, .008, { axis: 'z', seg: 8, res: 8 });
    }
  } else {
    box(M.steel, -width * .12, -.29, .085, width * .65, .245, .035);
    box(M.dark, -width * .12, -.23, .108, width * .55, .055, .012);
    for (let i = 0; i < 4; i++) cylinder(M.brass, -width * .33 + i * width * .13, -.35, .111, .025, .012, { axis: 'z', seg: 8, res: 8 });
    speaker(M, width * .36, -.135, .56, width * .19);
    box(M.door, -width * .12, .265, .085, width * .63, .115, .035);
    box(M.steel, -width * .12, .34, .08, width * .64, .035, .09);
    cylinder(M.dark, -width * .17, .37, .081, .13, .025, { seg: 12, res: 8 });
    box(M.brass, width * .13, .397, .082, .16, .015, .025);
    if (B) box(M.sky, -width * .12, -.24, .119, width * .23, .03, .008);
  }
}

function window(M, x, y, z, w, h, facing, display) {
  const angle = facing === '+x' ? 90 : facing === '-x' ? -90 : 0;
  local(x, y, z, angle, () => {
    // Original opaque jade glazing, 65 mm frame and 35 mm crossbars.
    box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
    }
    if (display) display(w - .2);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .12), .015, .073, .065, h - .17, .012);
      box(M.pot, w * .22, -h / 2 + .13, .077, .14, .13, .024);
      box(M.leaf, w * .22, -h / 2 + .25, .082, .11, .15, .025);
    }
    box(M.trim, 0, 0, .154, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .154, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
  });
}

function canopy(M, f, audio) {
  const B = f.B, y = B ? 2.215 : 2.015, d = B ? 1.35 : .9;
  const w = f.bw + (B ? .45 : .2), z = f.front - (B ? .025 : .02) + d / 2;
  box(M.canopy, f.cx, y, z, w, .13, d);
  // Valance stripes sit six millimetres beyond the solid canopy's front face.
  box(M.canopy, f.cx, y - .1, z + d / 2 - .018, w, .07, .024);
  const count = Math.floor(w / .4);
  for (let i = 0; i < count; i += 2) {
    box(M.trim, f.cx - w / 2 + (i + .5) * w / count, y - .1, z + d / 2 - .004, w / count * .55, .062, .008);
  }
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, z + d / 2 - .1, .1, 2.15, .1);
    // Split the original corner wrap into adjoining slabs, avoiding shared top planes.
    box(M.canopy, f.right + .2, y, f.cz - .075, .65, .13, f.bd + .1);
    box(M.canopy, f.right + .375, y, f.front + .05, .3, .13, .15);
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + .395, bottom = y + .065, top = sy - .335;
  for (const s of [-1, 1]) {
    box(M.dark, f.cx + s * .56, (bottom + top) / 2, sz, .04, top - bottom, .04);
    box(M.dark, f.cx + s * .56, sy, (f.front + sz) / 2, .035, .035, sz - f.front + .04);
  }
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .02, soft);
  label(M.sign, [B ? 256 : 0, audio ? 128 : 0, 256, 128], f.cx, sy, sz + .051, 1.57, .66, '+z', 512, 256);
}

function entrance(M, f, row, audio) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('Unexpected C10 entrance normal');
  const bottom = .18, top = f.B ? 2.07 : 1.88, height = top - bottom, depth = z - f.front;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .425, bottom + height / 2, f.front + depth / 2, .07, height, depth);
    box(M.trim, x + s * .425, bottom + height / 2, z - .01, .07, height, .08);
  }
  box(M.trim, x, top - .035, f.front + depth / 2, .92, .07, depth + .06);
  // The front of the dark leaf is exactly the catalog entrance plane.
  box(M.door, x, bottom + (height - .09) / 2, z - .03, .78, height - .09, .06);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .18, bottom + height * .66, z + .009, .23, height * .34, .018);
    box(M.brass, x + s * .285, bottom + height / 2, z + .02, .016, height - .28, .016);
  }
  box(M.brass, x + .285, .98, z + .049, .03, .23, .027);
  for (const yy of [.88, 1.08]) box(M.brass, x + .285, yy, z + .03, .03, .018, .05);
  box(M.stone, x, .04, z - .01, 1.01, .08, .42);
  box(M.trim, x, .115, z - .06, .93, .07, .29);
  box(M.dark, x, .155, z - .015, .66, .012, .17);
  box(M.trim, x, .171, z - .025, .8, .018, .09);
  label(M.labels, [0, 65, 256, 35], x - .055, .63, z + .006, .46, .08);
  const lx = x + .58;
  box(M.dark, lx, 1.64, f.front + .061, .15, .2, .122);
  box(M.lamp, lx, 1.63, f.front + .13, .105, .12, .018);
  box(M.dark, lx, 1.755, f.front + .08, .2, .03, .17);
  box(M.door, x - .6, 1.7, f.front + .018, .31, .12, .036);
  label(M.labels, [f.B ? 128 : 0, audio ? 32 : 0, 128, 32], x - .6, 1.7, f.front + .041, .29, .095);
}

function rearDoor(M, f) {
  const x = f.backDoor, z = f.back;
  box(M.door, x, .905, z - .105, .65, 1.45, .06);
  for (const s of [-1, 1]) box(M.trim, x + s * .37, .965, z - .04, .08, 1.57, .08);
  box(M.trim, x, 1.71, z - .04, .82, .08, .08);
  for (const dx of [-.2, 0, .2]) box(M.brass, x + dx, .905, z - .144, .016, 1.25, .018);
  box(M.brass, x - .21, .94, z - .173, .03, .16, .04);
  box(M.stone, x, .045, z - .12, .89, .09, .24);
  box(M.trim, x, .135, z - .07, .77, .09, .14);
  label(M.labels, [0, 100, 256, 30], x, 1.92, z - .007, .62, .13, '-z');
  box(M.dark, x + .6, 1.65, z - .06, .17, .23, .12);
  box(M.lamp, x + .6, 1.65, z - .13, .11, .15, .02);
}

function plant(M, x, z, size = 1) {
  cylinder(M.pot, x, .12 * size, z, .13 * size, .24 * size, { seg: 8, res: 8 });
  cylinder(M.trim, x, .235 * size, z, .142 * size, .035 * size, { seg: 8, res: 8 });
  box(M.wood, x, .36 * size, z, .025, .27 * size, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4, y = (.39 + i * .06) * size;
    const p = roundedBox(i % 2 ? M.leaf : M.leafLight,
      x + Math.cos(a) * .055 * size, y, z + Math.sin(a) * .055 * size,
      .2 * size, .17 * size, .15 * size, .04 * size, soft);
    transform(p, { rotY: i * 53, about: [x, y, z] });
  }
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .19, z, .055, .38, .28);
    box(M.dark, x + s * width * .36, .54, z - .115, .035, .42, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .1 + i * .095, width, .05, .08);
  for (let i = 0; i < 2; i++) box(M.wood, x, .59 + i * .1, z - .115, width, .075, .035);
}

function serviceBoard(M, f, audio) {
  const x = f.wx[0], z = f.front + .48, angle = 12, r = angle * Math.PI / 180;
  const y = .35 * Math.cos(r) + .0175 * Math.sin(r);
  for (const s of [-1, 1]) {
    const p = box(M.wood, x, y, z + s * .075, .48, .7, .035);
    transform(p, { rotX: -s * angle, about: [x, y, z + s * .075] });
  }
  box(M.brass, x, .12, z, .39, .025, .27);
  cylinder(M.brass, x, y + .35 * Math.cos(r), z, .015, .5, { axis: 'x', seg: 8, res: 8 });
  const p = label(M.labels, [audio ? 128 : 0, 130, 128, 60], x, y + .05, z + .099, .41, .24);
  transform(p, { rotX: -angle, about: [x, y, z + .075] });
}

function flowerBox(M, x, z, audio) {
  // Short steel brackets connect each shallow upper-storey planter to the wall.
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .23, 3.07, z + .075, .035, .035, .15);
    box(M.dark, x + s * .23, 3.12, z + .022, .035, .13, .045);
  }
  box(M.pot, x, 3.13, z + .13, .68, .16, .22);
  box(M.dark, x, 3.214, z + .13, .63, .008, .17);
  for (let i = -1; i <= 1; i++) {
    box(M.leaf, x + i * .19, 3.28, z + .13, .018, .14, .018);
    const leaf = box(M.leafLight, x + i * .19, 3.27, z + .13, .13, .065, .11);
    transform(leaf, { rotZ: i * 20, about: [x + i * .19, 3.27, z + .13] });
    cylinder(audio ? M.lilac : M.lamp, x + i * .19, 3.37, z + .13,
      .043, .045, { seg: 6, res: 8 });
  }
}

function shopHardware(M, f, audio) {
  for (const x of f.wx) {
    // The shutter housing touches the facade, clear of both canopy and glazing.
    box(M.trim, x, 1.835, f.front + .044, f.ww + .08, .105, .088);
    box(M.pipe, x, 1.79, f.front + .093, f.ww + .025, .015, .012);
  }
  const z = f.cz + .1;
  box(M.wood, f.left - .025, 1.43, z, .05, .61, .49);
  label(M.labels, [audio ? 128 : 0, 130, 128, 60],
    f.left - .056, 1.5, z, .43, .28, '-x');
  label(M.labels, [0, 65, 256, 35],
    f.left - .057, 1.26, z, .43, .075, '-x');
}

function utilities(M, f) {
  const top = f.B ? 4.13 : 2.63, y = f.B ? 2.75 : 1.9, x = f.cx + .16 * f.bw, back = f.back;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .28, y - .255, back - .1, .035, .035, .2);
    box(M.dark, x + s * .28, y - .17, back - .025, .035, .18, .04);
  }
  roundedBox(M.trim, x, y, back - .105, .79, .47, .18, .028, soft);
  cylinder(M.dark, x - .15, y, back - .205, .155, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .15, y, back - .219, .055, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .05, back - .221, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, x + .22, y - .13 + i * .064, back - .202, .17, .015, .012);
  box(M.trim, x + .45, y - .28, back - .03, .04, .54, .06);
  box(M.pipe, f.cx, top - .055, back - .05, f.bw, .07, .09);
  for (const s of [-1, 1]) {
    const px = f.cx + s * (f.bw / 2 - .12);
    cylinder(M.pipe, px, (top + .12) / 2, back - .075, .033, top - .12, { seg: 8, res: 8 });
    for (let yy = .4; yy < top; yy += 1.1) box(M.dark, px, yy, back - .04, .085, .035, .08);
    box(M.pipe, px, .115, back - .11, .066, .07, .14);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .42 - i * .38, bz = back - .13;
    box(i ? M.sage : M.door, bx, .23, bz, .29, .46, .19);
    box(M.dark, bx, .475, bz, .32, .04, .21);
    label(M.labels, [i * 128, 192, 128, 32], bx, .3, bz - .103, .21, .08, '-z');
  }
}

export default async function make(row) {
  const audio = row.short.includes('-05-'), B = row.h > 4, f = form(row, B);
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('brick', [1, 1, 1, 1], { texture: 3 });
  add('slate', [.1221, .1779, .2016, 1]); add('roof', [.1221, .1779, .2016, 1], { texture: 2 });
  add('glass', [.3467, .624, .5583, 1]);
  add('door', audio ? (B ? [.085, .13, .25, 1] : [.25, .095, .19, 1]) : (B ? [.09, .21, .25, 1] : [.1384, .2623, .227, 1]));
  add('canopy', B ? [.4851, .159, .0887, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]); add('brass', [.6584, .4397, .147, 1]);
  add('wood', [1, 1, 1, 1], { texture: 4 });
  add('dark', rgba(P.charcoal, .37)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('lens', [.055, .115, .145, 1]); add('cream', rgba(P.cream));
  add('curtain', rgba(B ? P.lilac : P.peach)); add('lamp', rgba(P.butter));
  add('pot', rgba(P.clay, .72)); add('leaf', rgba(P.sage, .38)); add('leafLight', rgba(P.mint, .52));
  for (const c of ['sage', 'sky', 'lilac', 'clay']) add(c, rgba(P[c], .85));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  const top = B ? 4.13 : 2.63;
  box(M.wall, f.cx, (.18 + top) / 2, f.cz, f.bw, top - .18, f.bd);
  box(M.brick, f.cx, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.4 });
  if (B) terrace(M, f, row.h); else hipRoof(M, f, row.h);
  canopy(M, f, audio);
  for (let i = 0; i < 2; i++) {
    window(M, f.wx[i], 1.155, f.front + .012, f.ww, 1.21, '+z',
      w => audio ? audioDisplay(M, w, i === 1, B) : cameraDisplay(M, w, i === 1, B));
  }
  for (const z of f.sideZ) window(M, f.right + .012, 1.14, z, .78, .98, '+x');
  if (B) for (const x of [f.wx[0], f.cx, f.wx[1]]) {
    window(M, x, 3.555, f.front + .012, .2 * f.bw + .13, .75, '+z');
  }
  if (B) for (const x of f.wx) flowerBox(M, x, f.front, audio);
  entrance(M, f, row, audio); rearDoor(M, f); utilities(M, f);
  shopHardware(M, f, audio);
  bench(M, f.wx[1], f.front + .4, Math.min(1.08, f.ww * .83));
  plant(M, f.left + .21, f.front + .59, B ? 1 : .84);
  plant(M, f.right - .21, f.front + .62, .74);
  serviceBoard(M, f, audio);

  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...bounds.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...bounds.map(b => b.max[k])));
  const target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) if (Math.abs(max[k] - min[k] - target[k]) > 1e-6) {
    throw Error(`C10 exact bounds axis ${k}: ${min[k]} .. ${max[k]} (expected ${target[k]})`);
  }
  if (Math.abs(min[1]) > 1e-6 || Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6) {
    throw Error('C10 must stand on y=0 with its complete footprint centred');
  }
  // Comparison pass 1: the default .55 bake darkened overlapping cream walls.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
