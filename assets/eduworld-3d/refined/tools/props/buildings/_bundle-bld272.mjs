import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld272-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Same measured plan rule as the reviewed bld202 shops, with each row's own size.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.3225;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.145);
  return { B, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    backDoor: cx - .29 * bw, sideZ: [cz - .27 * bd, cz + .22 * bd],
    room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}

function face(material, vertices, repeat = 1.6) {
  const u = vertices[1].map((v, i) => v - vertices[0][i]);
  const v = vertices[2].map((n, i) => n - vertices[0][i]);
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
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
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
    box(M.slate, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.slate, x + s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.slate, x, H - .016, z, hw, .032, .065);
  // A short vent is seated in the original slope, below the ridge.
  const vz = z - .85, vy = e + (H - e) * (1 - .85 / hd);
  cylinder(M.steel, x + f.bw * .25, vy + .08, vz, .075, .24, { seg: 8, res: 8 });
  cylinder(M.slate, x + f.bw * .25, vy + .205, vz, .13, .04, { seg: 8, res: 8 });
}

function terrace(M, f, H) {
  box(M.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  // Original thin cream parapet: 10 cm thick, 28 cm high.
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
    box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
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
  const tx = f.cx + f.bw * .27, tz = f.cz - .48;
  for (const dx of [-.16, .16]) box(M.dark, tx + dx, 4.3, tz, .055, .08, .39);
  cylinder(M.steel, tx, 4.61, tz, .24, .54, { seg: 10, res: 8 });
  for (const yy of [4.38, 4.84]) cylinder(M.pipe, tx, yy, tz, .252, .025, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 4.91, tz, .26, .06, { seg: 10, res: 8 });
  box(M.pipe, tx + .27, 4.45, tz, .08, .04, .04);
  box(M.pipe, tx + .3, 4.36, tz, .04, .2, .04);
}

function goods(M, width, electronics, alternate) {
  for (const y of [-.31, .12]) box(M.wood, 0, y, .084, width, .035, .04);
  if (electronics) {
    for (let i = 0; i < 2; i++) {
      const x = (i - .5) * width * .48;
      box(M.dark, x, -.135, .078, width * .36, .28, .026);
      box(i ? M.sky : M.mint, x, -.115, .096, width * .29, .19, .012);
      box(M.brass, x + width * .12, -.25, .107, .02, .018, .008);
      box(M.dark, x, -.285, .084, .05, .045, .03);
    }
    if (alternate) {
      for (const s of [-1, 1]) {
        box(M.cream, s * width * .27, .29, .078, .23, .3, .028);
        cylinder(M.dark, s * width * .27, .27, .1, .071, .014, { axis: 'z', seg: 10, res: 8 });
        cylinder(M.steel, s * width * .27, .27, .11, .045, .008, { axis: 'z', seg: 8, res: 8 });
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * width * .29;
        box(i % 2 ? M.clay : M.steel, x, .27, .078, width * .21, .25, .027);
        cylinder(M.dark, x, .27, .097, .065, .018, { axis: 'z', seg: 8, res: 8 });
        box(M.brass, x + width * .05, .36, .108, .021, .02, .01);
      }
    }
  } else {
    const colors = [M.mint, M.lilac, M.clay, M.sky, M.butter];
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * width * .18;
      box(colors[(i + (alternate ? 2 : 0)) % 5], x, -.15 + i % 2 * .02, .081, width * .14, .27 + i % 2 * .04, .028);
      box(M.cream, x, -.09, .101, width * .1, .017, .009);
    }
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * width * .28;
      if (alternate) {
        box(colors[i + 1], x, .22, .08, width * .22, .14, .03);
        box(M.cream, x, .31, .08, width * .23, .035, .03);
        box(colors[i], x, .36, .08, width * .2, .055, .03);
      } else {
        cylinder(colors[i + 1], x, .25, .08, .085, .2, { seg: 8, res: 8 });
        box(M.brass, x, .373, .08, .07, .045, .03);
      }
    }
  }
}

function window(M, x, y, z, w, h, facing, display) {
  const angle = facing === '+x' ? 90 : facing === '-x' ? -90 : 0;
  local(x, y, z, angle, () => {
    // Clean opaque jade pane, with its original 6.5 cm frame and 3.5 cm bars.
    box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
    }
    if (display) display(w - .2);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .12), .015, .072, .065, h - .17, .012);
      box(M.pot, w * .22, -h / 2 + .13, .076, .14, .13, .025);
      box(M.leaf, w * .22, -h / 2 + .25, .08, .11, .15, .025);
    }
    box(M.trim, 0, 0, .124, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .124, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
  });
}

function canopy(M, f, electronics) {
  const B = f.B, y = B ? 2.215 : 2.015, d = B ? 1.35 : .9;
  const w = f.bw + (B ? .45 : .2), z = f.front - (B ? .025 : .02) + d / 2;
  box(M.canopy, f.cx, y, z, w, .13, d);
  const edge = z + d / 2;
  // Cloth hangs below the solid slab; its stripes stand 6 mm clear of the face.
  const clothFront = edge + (B ? 0 : .015);
  box(M.canopy, f.cx, y - .1, clothFront - .018, w, .07, .024);
  const count = Math.floor(w / .4);
  for (let i = 0; i < count; i += 2) {
    box(M.trim, f.cx - w / 2 + (i + .5) * w / count, y - .1, clothFront - .004, w / count * .55, .062, .008);
  }
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, edge - .1, .1, 2.15, .1);
    box(M.canopy, f.right + .2, y, f.cz, .65, .13, f.bd + .25);
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + .395;
  const bottom = y + .04, top = sy - .255;
  for (const s of [-1, 1]) box(M.post, f.cx + s * .55, (bottom + top) / 2, sz - .015, .04, top - bottom, .04);
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .02, soft);
  label(M.sign, [0, electronics ? 128 : 0, 512, 128], f.cx, sy, sz + .05, 1.57, .66, '+z', 512, 256);
}

function entrance(M, f, row, electronics) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('Unexpected C23 entrance normal');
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
  box(M.dark, lx, 1.64, f.front + .061, .15, .2, .122);
  box(M.lamp, lx, 1.63, f.front + .13, .105, .12, .018);
  box(M.dark, lx, 1.755, f.front + .08, .2, .03, .17);
  const u = f.B ? 128 : 0, v = electronics ? 32 : 0;
  box(M.door, x - .6, 1.7, f.front + .018, .31, .12, .036);
  label(M.labels, [u, v, 128, 32], x - .6, 1.7, f.front + .041, .29, .095);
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

function plant(M, x, z, size = 1, floor = 0) {
  cylinder(M.pot, x, floor + .12 * size, z, .13 * size, .24 * size, { seg: 8, res: 8 });
  cylinder(M.trim, x, floor + .235 * size, z, .142 * size, .035 * size, { seg: 8, res: 8 });
  box(M.wood, x, floor + .36 * size, z, .025, .27 * size, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4, y = floor + (.38 + i % 2 * .1) * size;
    const p = roundedBox(i % 2 ? M.leaf : M.leafLight,
      x + Math.cos(a) * .07 * size, y, z + Math.sin(a) * .07 * size,
      .2 * size, .16 * size, .14 * size, .045 * size, soft);
    transform(p, { rotY: i * 53, about: [x, y, z] });
  }
}

function bench(M, x, z, width = .94) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .19, z, .055, .38, .28);
    box(M.dark, x + s * width * .36, .54, z - .115, .035, .42, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .1 + i * .095, width, .05, .08);
  for (let i = 0; i < 2; i++) box(M.wood, x, .59 + i * .1, z - .115, width, .075, .035);
}

function pavementCabinet(M, f, electronics) {
  const x = f.cx - .32 * f.bw, z = f.front + .58;
  // Retain the original one metre brown shop cabinet at the left window.
  for (const s of [-1, 1]) box(M.dark, x + s * .37, .065, z, .07, .13, .32);
  box(M.wood, x, .43, z, 1, .66, .45);
  box(M.post, x, .77, z, 1.025, .035, .47);
  for (const s of [-1, 1]) box(M.post, x + s * .465, .43, z + .233, .035, .59, .02);
  box(M.post, x, .43, z + .233, .025, .59, .02);
  label(M.labels, [electronics ? 128 : 0, 130, 128, 60], x, .49, z + .249, .77, .32);
  if (electronics) {
    roundedBox(M.dark, x - .15, .96, z, .46, .33, .25, .025, soft);
    box(M.sky, x - .15, .97, z + .133, .35, .225, .016);
    box(M.dark, x - .15, .785, z, .06, .035, .18);
    box(M.cream, x + .33, .905, z, .2, .23, .22);
    cylinder(M.dark, x + .33, .905, z + .118, .067, .018, { axis: 'z', seg: 10, res: 8 });
    // The service tray is fixed to the cabinet, rather than hovering by the shop.
    box(M.steel, x, .29, z + .272, .69, .035, .11);
    for (const s of [-1, 1]) box(M.steel, x + s * .337, .34, z + .272, .016, .1, .11);
    label(M.labels, [128, 224, 128, 32], x, .195, z + .24, .56, .075);
  } else {
    for (let i = 0; i < 3; i++) {
      box([M.lilac, M.clay, M.mint][i], x - .25 + i * .015, .805 + i * .047, z, .36, .045, .28);
      box(M.trim, x - .25 + i * .015, .805 + i * .047, z + .144, .3, .012, .009);
    }
    box(M.mint, x + .27, .87, z, .28, .17, .27);
    box(M.cream, x + .27, .96, z, .3, .025, .29);
    box(M.dark, x, .235, z + .247, .58, .052, .014);
    box(M.brass, x, .267, z + .258, .64, .015, .045);
    label(M.labels, [0, 224, 128, 32], x, .165, z + .25, .51, .067);
  }
}

function finishing(M, f, electronics) {
  // Notices are mounted on the blank side, inside the original roof overhang.
  const z = f.cz + .12;
  box(M.post, f.left - .026, 1.38, z, .052, .61, .52);
  label(M.labels, [electronics ? 128 : 0, 130, 128, 60],
    f.left - .058, 1.46, z, .46, .27, '-x');
  label(M.labels, [0, 65, 256, 35], f.left - .059, 1.19, z, .46, .075, '-x');
  if (!f.B) return;
  // B's second floor has shallow, supported flower boxes under the outer windows.
  for (let index = 0; index < 2; index++) {
    const x = f.wx[index], width = Math.min(.78, f.ww * .55), y = 3.07, zz = f.front + .18;
    for (const s of [-1, 1]) {
      box(M.dark, x + s * width * .34, y - .065, f.front + .105, .035, .035, .21);
      box(M.dark, x + s * width * .34, y - .025, f.front + .025, .035, .13, .05);
    }
    box(index ? M.pot : M.door, x, y + .02, zz, width, .15, .23);
    box(M.dark, x, y + .103, zz, width - .045, .016, .18);
    for (let i = -1; i <= 1; i++) {
      const xx = x + i * width * .29;
      box(M.leaf, xx, y + .18, zz, .018, .16, .018);
      const leaf = box(M.leafLight, xx, y + .18, zz, .13, .065, .1);
      transform(leaf, { rotZ: i * 22, about: [xx, y + .18, zz] });
      roundedBox(electronics ? M.butter : M.lilac, xx, y + .28, zz,
        .085, .06, .08, .018, soft);
    }
  }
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
    roundedBox(i ? M.sage : M.door, bx, .23, bz, .29, .46, .19, .02, soft);
    box(M.dark, bx, .475, bz, .32, .04, .21);
    label(M.labels, [i * 128, 192, 128, 32], bx, .3, bz - .103, .21, .08, '-z');
  }
}

export default async function make(row) {
  const electronics = row.short.includes('-07-'), B = row.h > 4, f = form(row, B);
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.887, .807, .659, 1] : [.8632, .7758, .6038, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('brick', [1, 1, 1, 1], { texture: 3 });
  add('slate', [.1221, .1779, .2016, 1]); add('roof', [.1221, .1779, .2016, 1], { texture: 2 });
  add('glass', [.3467, .624, .5583, 1]);
  add('door', electronics ? (B ? [.105, .14, .235, 1] : [.10, .205, .28, 1]) : (B ? [.105, .23, .145, 1] : [.1384, .2623, .227, 1]));
  add('canopy', B ? [.4851, .159, .0887, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]); add('brass', [.6584, .4397, .147, 1]);
  add('wood', [1, 1, 1, 1], { texture: 4 });
  add('dark', rgba(P.charcoal, .37)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('cream', rgba(P.cream)); add('curtain', rgba(B ? P.lilac : P.peach)); add('lamp', rgba(P.butter));
  add('pot', rgba(P.clay, .72)); add('leaf', rgba(P.sage, .38)); add('leafLight', rgba(P.mint, .52));
  for (const c of ['sage', 'mint', 'sky', 'lilac', 'clay', 'butter']) add(c, rgba(P[c], .85));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  const top = B ? 4.13 : 2.63;
  box(M.wall, f.cx, (.18 + top) / 2, f.cz, f.bw, top - .18, f.bd);
  box(M.brick, f.cx, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.4 });
  if (B) terrace(M, f, row.h); else hipRoof(M, f, row.h);
  canopy(M, f, electronics);
  for (let i = 0; i < 2; i++) {
    window(M, f.wx[i], 1.155, f.front + .012, f.ww, 1.21, '+z', w => goods(M, w, electronics, i === 1));
  }
  for (const z of f.sideZ) window(M, f.right + .012, 1.14, z, .78, .98, '+x');
  if (B) for (const x of [f.wx[0], f.cx, f.wx[1]]) window(M, x, 3.555, f.front + .012, .2 * f.bw + .13, .75, '+z');
  entrance(M, f, row, electronics); rearDoor(M, f); utilities(M, f);
  pavementCabinet(M, f, electronics);
  finishing(M, f, electronics);
  bench(M, f.wx[1], f.front + .37, Math.min(.95, f.ww * .8));
  plant(M, f.right - .22, f.front + .66, B ? .95 : .8);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
