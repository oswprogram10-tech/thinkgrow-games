import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld338-art.mjs';

const soft = { seg: 1, res: 10 };
const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const norm = v => { const l = Math.hypot(...v); return v.map(c => c / l); };

// Measured from every original: A's elliptical barrel and B's shallow x-ridge gable differ.
function form(row) {
  const B = row.short.includes('-b-'), cx = B ? -.06 : -.0225, cz = B ? -.7525 : -.6375;
  const bw = row.w - (B ? .27 : .345), bd = row.d - (B ? 1.895 : 1.575);
  const front = cz + bd / 2, back = cz - bd / 2, pw = bw * (B ? .6 : .45);
  const px = cx - (B ? bw * .16 : 0), pd = B ? 1.5 : .95, pz = front + .3;
  return { B, cx, cz, bw, bd, front, back, left: cx - bw / 2, right: cx + bw / 2,
    pw, px, pd, pz, pf: pz + pd / 2, pl: px - pw / 2, pr: px + pw / 2,
    eave: B ? 3.98 : 3.53, doorX: row.entrance.x };
}

function face(material, vertices, normals) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = norm([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: normals ? normals.flat() : vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, rotY, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

// Small faceted leaves, blooms and fruit use six vertices each.
function bud(mat, x, y, z, rx, ry = rx, rz = rx) {
  const p = [[x - rx, y, z], [x, y, z + rz], [x + rx, y, z], [x, y, z - rz], [x, y + ry, z], [x, y - ry, z]];
  const normals = [[-1, 0, 0], [0, 0, 1], [1, 0, 0], [0, 0, -1], [0, 1, 0], [0, -1, 0]];
  allParts().push({ material: mat, positions: p.flat(), normals: normals.flat(), uvs: [0, .5, .25, .5, .5, .5, .75, .5, .5, 1, .5, 0],
    indices: [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4, 1, 0, 5, 2, 1, 5, 3, 2, 5, 0, 3, 5],
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function barrelRoof(M, f, h) {
  const rx = (f.bw + .3) / 2, rise = h - f.eave, halfD = (f.bd + .3) / 2;
  const profile = Array.from({ length: 17 }, (_, i) => {
    const a = Math.PI * i / 16;
    return [f.cx + Math.cos(a) * rx, f.eave + Math.sin(a) * rise];
  });
  for (let i = 0; i < 16; i++) {
    const [x0, y0] = profile[i], [x1, y1] = profile[i + 1];
    const n0 = norm([(x0 - f.cx) / (rx * rx), (y0 - f.eave) / (rise * rise), 0]);
    const n1 = norm([(x1 - f.cx) / (rx * rx), (y1 - f.eave) / (rise * rise), 0]);
    face(M.roof, [[x0, y0, f.cz + halfD], [x0, y0, f.cz - halfD], [x1, y1, f.cz - halfD], [x1, y1, f.cz + halfD]], [n0, n0, n1, n1]);
  }
  for (const s of [-1, 1]) {
    const cap = [[f.cx, f.eave, f.cz + s * halfD], ...profile.map(([x, y]) => [x, y, f.cz + s * halfD])];
    face(M.trim, s > 0 ? cap : cap.reverse());
    box(M.roof, f.cx + s * (rx - .0225), f.eave - .045, f.cz, .045, .09, 2 * halfD);
  }
}

function gableRoof(M, f, h) {
  const rw = f.bw + .1, hd = (f.bd + .3) / 2, ridge = 4.83;
  const l = f.cx - rw / 2, r = f.cx + rw / 2, z = f.cz, e = f.eave;
  face(M.roof, [[l, e, z + hd], [r, e, z + hd], [r, ridge, z], [l, ridge, z]]);
  face(M.roof, [[r, e, z - hd], [l, e, z - hd], [l, ridge, z], [r, ridge, z]]);
  face(M.roof, [[l, e - .1, z - hd], [l, e - .1, z + hd], [l, e, z + hd], [l, ridge, z], [l, e, z - hd]]);
  face(M.roof, [[r, e - .1, z + hd], [r, e - .1, z - hd], [r, e, z - hd], [r, ridge, z], [r, e, z + hd]]);
  for (const s of [-1, 1]) box(M.roof, f.cx, e - .045, z + s * hd, rw, .11, .09);
  cylinder(M.roof, f.cx, ridge, z, h - ridge, rw, { axis: 'x', seg: 12, res: 20 });
  // The original small cream vent remains a low roof fitting seated on the back slope.
  const vx = f.cx - f.bw * .32, vz = z - f.bd * .25;
  const slope = (ridge - e) / hd, vy = ridge - slope * Math.abs(vz - z);
  box(M.dark, vx, vy + .035, vz, .72, .11, .34);
  const cap = box(M.trim, vx, vy + .105, vz, .82, .045, .4);
  transform(cap, { rotX: Math.atan(slope) * 180 / Math.PI, about: [vx, vy + .105, vz] });
  for (let i = 0; i < 3; i++) box(M.steel, vx - .22 + i * .22, vy + .033, vz + .175, .11, .025, .012);
}

function lamp(M, x, y, z, facing = '+z') {
  local(x, y, z, facing === '-z' ? 180 : 0, () => {
    box(M.dark, 0, 0, .038, .15, .23, .076);
    box(M.lamp, 0, 0, .084, .105, .15, .018);
    box(M.dark, 0, .13, .052, .2, .035, .105);
  });
}

function door(M, x, z, facing = '+z', rear = false) {
  const h = rear ? 1.72 : 1.8, w = rear ? .82 : .88, bottom = .14;
  local(x, 0, z, facing === '-z' ? 180 : 0, () => {
    box(M.door, 0, bottom + h / 2, .025, w - .12, h - .08, .05);
    for (const s of [-1, 1]) box(M.trim, s * (w / 2 - .035), bottom + h / 2, .04, .07, h, .08);
    box(M.trim, 0, bottom + h - .035, .04, w - .14, .07, .08);
    if (!rear) {
      for (const s of [-1, 1]) {
        box(M.glass, s * .17, 1.29, .056, .24, .64, .012);
        box(M.brass, s * .28, .97, .064, .018, 1.34, .012);
      }
      label(M.labels, [0, 64, 256, 35], -.025, .58, .057, .52, .085);
    } else {
      box(M.glass, 0, 1.39, .056, .5, .29, .012);
      for (let i = 0; i < 3; i++) box(M.steel, 0, .38 + i * .065, .06, .42, .02, .012);
    }
    box(M.brass, .25, .96, .088, .028, .25, .028);
    for (const y of [.85, 1.07]) box(M.brass, .25, y, .068, .028, .025, .07);
    box(M.stone, 0, .035, .01, w + .16, .07, .28);
    box(M.trim, 0, .105, -.005, w + .04, .07, .19);
    box(M.dark, 0, .143, .015, w - .14, .006, .13);
  });
}

function flower(M, x, y, z, color, scale = 1) {
  box(M.leaf, x, y + .15 * scale, z, .018, .3 * scale, .018);
  bud(M.leafLight, x + .045 * scale, y + .13 * scale, z, .08 * scale, .035 * scale, .035 * scale);
  bud(color, x, y + .33 * scale, z, .085 * scale, .055 * scale, .075 * scale);
  bud(M.butter, x, y + .367 * scale, z, .027 * scale, .018 * scale, .027 * scale);
}

function display(M, width, farm, B, alternate) {
  for (const y of [-.31, .15]) box(M.wood, 0, y, .062, width, .035, .055);
  if (farm) {
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * width * .23;
      box(M.post, x, -.21, .065, width * .2, .17, .032);
      bud([M.red, M.lime, M.orange, M.butter][i], x, -.1, .082, width * .07, .075, .025);
      box(B ? M.lilac : M.cream, x, .28, .067, width * .15, .23, .03);
      box(M.brass, x, .3, .086, width * .1, .018, .008);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * width * .29;
      box(alternate ? M.pot : M.cream, x, -.22, .065, width * .18, .15, .035);
      flower(M, x, -.15, .075, [M.petal, M.violet, M.butter][(i + +B) % 3], .7);
    }
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * width * .29;
      box([M.blush, M.sky, M.lilac][i], x, .28, .068, width * .19, .2, .025);
      box(M.cream, x, .26, .087, width * .13, .025, .01);
    }
  }
}

function window(M, x, y, z, w, h, facing = '+z', show) {
  const angle = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  local(x, y, z, angle, () => {
    box(M.glass, 0, 0, .032, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .041, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .041, w - .13, .065, .075);
    }
    if (show) show(w - .2);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .12), 0, .052, .07, h - .18, .012);
      box(M.pot, w * .22, -h / 2 + .135, .058, .14, .13, .02);
      bud(M.leafLight, w * .22, -h / 2 + .26, .066, .105, .105, .017);
    }
    box(M.trim, 0, 0, .115, .035, h - .13, .024);
    box(M.trim, 0, -.025, .115, w - .13, .035, .024);
    // 19.5 cm total projection preserves the original rightmost extent exactly.
    box(M.trim, 0, -h / 2 - .005, .1, w + .09, .07, .19);
  });
}

function storefront(M, f, farm) {
  box(M.stone, f.px, .1, f.pz, f.pw + .15, .16, f.pd + .15);
  box(M.trim, f.px, 1.23, f.pz, f.pw, 2.1, f.pd);
  box(M.roof, f.px, 2.345, f.pz, f.pw + .4, .13, f.pd + .4);
  // Retain the projecting storefront's separate roof and thin, cream parapet.
  for (const s of [-1, 1]) {
    box(M.wall, f.px + s * (f.pw / 2 + .2), 2.42, f.pz, .1, .28, f.pd + .5);
    box(M.wall, f.px, 2.42, f.pz + s * (f.pd / 2 + .2), f.pw + .4, .28, .1);
  }
  const aw = f.bw * .75;
  box(M.canopy, f.cx, 2.365, f.front + .55, aw, .13, 1.1);
  for (const s of [-1, 1]) box(M.post, f.cx + s * (aw / 2 - .1), 1.15, f.front + 1, .1, 2.3, .1);
  box(M.canopy, f.px, 2.115, f.pf + .295, f.pw + .25, .13, .7);
  const stripeCount = Math.ceil((f.pw + .25) / .36);
  for (let i = 0; i < stripeCount; i += 2) {
    box(M.trim, f.px - (f.pw + .25) / 2 + (i + .5) * (f.pw + .25) / stripeCount,
      2.08, f.pf + .647, (f.pw + .25) / stripeCount * .58, .07, .006);
  }
  // Signboards stay at both original positions, including the standing canopy sign.
  box(M.signBacking, f.cx, 2.975, f.front + .12, 2, .75, .09);
  label(M.sign, [0, farm ? 128 : 0, 512, 128], f.cx, 2.975, f.front + .17, 1.94, .68, '+z', 512, 256);
  for (const s of [-1, 1]) box(M.post, f.px + s * .56, 2.34, f.pf + .08, .045, .39, .045);
  roundedBox(M.signBacking, f.px, 2.695, f.pf + .08, 1.8, .75, .09, .018, soft);
  label(M.sign, [0, farm ? 128 : 0, 512, 128], f.px, 2.695, f.pf + .131, 1.73, .67, '+z', 512, 256);

  const dx = f.doorX;
  for (const [left, right, alt] of [[f.pl + .2, dx - .54, false], [dx + .54, f.pr - .2, true]]) {
    const width = right - left;
    if (width > .25) window(M, (left + right) / 2, 1.165, f.pf, width, 1.21, '+z', w => display(M, w, farm, f.B, alt));
  }
  // The catalog interaction z lies 0.30/0.575 m beyond the centered model's maximum z.
  // Keep actual geometry inside the exact catalog box and use its x and +z orientation.
  door(M, dx, f.pf + .085);
  lamp(M, dx + .57, 1.78, f.pf);
  box(M.signBacking, dx - .58, 1.84, f.pf + .02, .36, .13, .04);
  label(M.labels, [f.B ? 128 : 0, farm ? 32 : 0, 128, 32], dx - .58, 1.84, f.pf + .046, .34, .11);
  for (const dz of [-.34, 0, .34]) window(M, f.right, 2.39, f.cz + dz * f.bd, .86, .78, '+x');
}

function crate(M, x, y, z, w, farm, B, index = 0, filled = true) {
  box(M.wood, x, y + .025, z, w, .05, .4);
  for (const s of [-1, 1]) {
    box(M.post, x + s * (w / 2 - .022), y + .135, z, .044, .27, .4);
    for (let j = 0; j < 2; j++) box(M.wood, x, y + .075 + j * .11, z + s * .185, w - .088, .075, .03);
  }
  box(M.dark, x, y + .15, z, w - .1, .06, .3);
  if (!filled) return;
  if (farm) {
    for (let i = 0; i < 6; i++) {
      const xx = x + (i % 3 - 1) * w * .24, zz = z + (Math.floor(i / 3) - .5) * .14;
      bud([M.red, M.orange, M.lime][index % 3], xx, y + .265, zz, .09, .085, .085);
      box(M.leaf, xx, y + .35, zz, .018, .04, .018);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const xx = x + (i - 1) * w * .27;
      cylinder(B ? M.lilac : M.cream, xx, y + .27, z, .09, .18, { seg: 6, res: 10 });
      flower(M, xx, y + .35, z, [M.petal, M.violet, M.butter][(i + +B) % 3], .8);
    }
  }
}

function counter(M, x, z, width, farm, B, side) {
  for (const s of [-1, 1]) box(M.dark, x + s * width * .36, .075, z, .06, .15, .32);
  box(M.wood, x, .47, z, width, .64, .45);
  for (const s of [-1, 1]) box(M.post, x + s * (width / 2 - .025), .47, z + .232, .05, .64, .014);
  for (let i = 0; i < 3; i++) box(M.post, x, .25 + i * .2, z + .234, width - .1, .018, .018);
  box(M.post, x, .805, z, width + .04, .03, .48);
  if (farm && side === 1) {
    crate(M, x - width * .23, .82, z, width * .42, true, B, side);
    scale(M, x + width * .27, .82, z);
  } else crate(M, x, .82, z, width * .85, farm, B, side);
  label(M.labels, [farm ? 128 : 0, 128, 128, 64], x, .5, z + .25, width * .65, .29);
}

function scale(M, x, y, z) {
  box(M.canopy, x, y + .065, z, .32, .13, .25);
  box(M.steel, x, y + .15, z + .015, .36, .04, .29);
  box(M.dark, x, y + .235, z - .11, .035, .37, .035);
  roundedBox(M.canopy, x, y + .38, z - .105, .34, .18, .065, .012, soft);
  box(M.dark, x, y + .38, z - .066, .28, .12, .012);
  // A tiny seven-segment LCD reading, rather than an unlabelled weighing block.
  const patterns = [[1, 2], [0, 1, 6, 4, 3], [0, 5, 6, 2, 3]];
  const segments = [[0, .04, .031, .007], [.019, .021, .006, .034], [.019, -.021, .006, .034],
    [0, -.04, .031, .007], [-.019, -.021, .006, .034], [-.019, .021, .006, .034], [0, 0, .031, .007]];
  for (let i = 0; i < 3; i++) for (const segment of patterns[i]) {
    const [dx, dy, w, h] = segments[segment];
    box(M.lamp, x + (i - 1) * .074 + dx, y + .38 + dy, z - .057, w, h, .006);
  }
  box(M.lamp, x - .036, y + .34, z - .057, .007, .007, .006);
}

function flowerBuckets(M, f) {
  const x = f.B ? f.pl + 1.47 : f.pl - .34, z = f.B ? f.pf + .33 : f.front + .82;
  for (let i = 0; i < 2; i++) {
    const bx = x + (f.B ? 1 : -1) * i * .36;
    cylinder(i ? M.door : M.steel, bx, .19, z, .135, .38, { seg: 8, res: 10 });
    cylinder(M.steel, bx, .37, z, .145, .04, { seg: 8, res: 10 });
    cylinder(M.dark, bx, .365, z, .12, .015, { seg: 8, res: 10 });
    for (let j = 0; j < 5; j++) {
      const a = j * 2.4, s = .85 + j % 2 * .18;
      flower(M, bx + Math.cos(a) * .07, .37, z + Math.sin(a) * .07,
        [M.petal, M.violet, M.butter][(i + +f.B) % 3], s);
    }
  }
}

function handTrolley(M, f) {
  const x = f.pl + 1.55, z = f.pf + .31;
  for (const s of [-1, 1]) {
    cylinder(M.dark, x + s * .24, .105, z - .12, .105, .05, { axis: 'x', seg: 10, res: 10 });
    box(M.pipe, x + s * .22, .61, z - .17, .04, .94, .04);
  }
  box(M.pipe, x, 1.07, z - .17, .48, .045, .045);
  box(M.wood, x, .185, z, .57, .06, .37);
  box(M.pipe, x, .135, z - .12, .5, .045, .045);
  crate(M, x, .215, z, .52, true, true, 2, false);
  crate(M, x, .485, z, .52, true, true, 0);
}

function bench(M, x, z) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .37, .19, z, .055, .38, .3);
    box(M.dark, x + s * .37, .52, z - .13, .035, .42, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .1 + i * .1, 1, .05, .08);
  for (let i = 0; i < 2; i++) box(M.wood, x, .58 + i * .1, z - .13, 1, .075, .035);
}

function plant(M, x, z, s = 1) {
  cylinder(M.pot, x, .15 * s, z, .16 * s, .3 * s, { seg: 8, res: 10 });
  cylinder(M.trim, x, .29 * s, z, .17 * s, .045 * s, { seg: 8, res: 10 });
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4, xx = x + Math.cos(a) * .075 * s, zz = z + Math.sin(a) * .075 * s;
    box(M.leaf, xx, .43 * s, zz, .024, .28 * s, .024);
    bud(i % 2 ? M.leaf : M.leafLight, xx, (.51 + i % 2 * .1) * s, zz, .14 * s, .15 * s, .11 * s);
  }
}

function utilities(M, f, farm) {
  // Everything at the rear fits beneath the original 15/19.5 cm roof overhang.
  const x = f.cx - f.bw * .27, z = f.back;
  door(M, x, z + .006, '-z', true);
  lamp(M, x + .62, 1.77, z, '-z');
  label(M.labels, [0, 99, 256, 29], x, 2.14, z - .009, .78, .13, '-z');
  const ax = f.cx + .13 * f.bw, ay = 2.22;
  for (const s of [-1, 1]) box(M.dark, ax + s * .31, ay - .27, z - .06, .035, .04, .12);
  roundedBox(M.trim, ax, ay, z - .065, .87, .49, .13, .018, soft);
  cylinder(M.dark, ax - .19, ay, z - .132, .16, .012, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.steel, ax - .19, ay, z - .147, .055, .006, { axis: 'z', seg: 8, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.steel, ax - .19, ay + i * .052, z - .14, .26, .013, .008);
  for (let i = 0; i < 5; i++) box(M.pipe, ax + .22, ay - .14 + i * .067, z - .137, .2, .016, .012);
  box(M.trim, ax + .5, ay - .32, z - .027, .045, .62, .054);
  for (const s of [-1, 1]) {
    const px = f.cx + s * (f.bw / 2 - .15);
    cylinder(M.pipe, px, (f.eave + .1) / 2, z - .065, .033, f.eave - .1, { seg: 8, res: 10 });
    for (let yy = .5; yy < f.eave; yy += 1.1) box(M.dark, px, yy, z - .033, .085, .035, .066);
    box(M.pipe, px, .1, z - .08, .065, .07, .12);
  }
  for (const s of [-1, 1]) box(M.pipe, f.cx + s * (f.bw / 2 + (f.B ? .045 : .12)), f.eave - .065, f.cz, .055, .09, f.bd + .22);
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .42 - i * .41;
    roundedBox(i ? M.canopy : M.door, bx, .245, z - .065, .32, .49, .13, .018, soft);
    box(M.dark, bx, .51, z - .065, .35, .04, .15);
    label(M.labels, [i * 128, 193, 128, 31], bx, .31, z - .136, .26, .08, '-z');
  }
  // A low extractor is seated well down the barrel, below the unchanged ridge height.
  if (!f.B) {
    const vx = f.cx - f.bw * .3, vz = f.cz - .6;
    const vy = f.eave + (4.68 - f.eave) * Math.sqrt(1 - (.6 * f.bw / (f.bw + .3)) ** 2);
    cylinder(M.steel, vx, vy + .07, vz, .09, .22, { seg: 8, res: 10 });
    cylinder(M.roof, vx, vy + .19, vz, .15, .035, { seg: 8, res: 10 });
  }
  // A small rear packing shelf, under the eaves and attached to the wall.
  const sx = f.cx - f.bw * .02;
  box(M.wood, sx, .72, z - .067, .65, .05, .13);
  for (const s of [-1, 1]) box(M.dark, sx + s * .24, .3475, z - .058, .04, .695, .04);
  box(farm ? M.cream : M.blush, sx, .84, z - .065, .39, .19, .12);
}

export default async function make(row) {
  const f = form(row), farm = row.short.includes('-08-'), materials = [], M = {}; // flea market (08): crates of mixed goods
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected C19 entrance normal');
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('roof', [.1221, .1779, .2016, 1]); add('glass', [.3467, .624, .5583, 1]);
  add('canopy', f.B ? [.32, .385, .17, 1] : [.2831, .3663, .1812, 1]);
  add('door', f.B ? (farm ? [.115, .19, .28, 1] : [.28, .11, .19, 1]) : [.1384, .2623, .227, 1]);
  add('signBacking', [.1384, .2623, .227, 1]); add('post', [.6172, .402, .1651, 1]);
  add('brass', [.6584, .4397, .147, 1]); add('steel', rgb(P.steel, .43));
  add('pipe', rgb(P.teal, .45)); add('dark', rgb(P.charcoal, .32));
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('pot', rgb(P.clay, .7)); add('leaf', rgb(P.sage, .3)); add('leafLight', rgb(P.mint, .48));
  add('curtain', rgb(f.B ? P.lilac : P.peach)); add('lamp', rgb(P.butter));
  for (const c of ['cream', 'blush', 'lilac', 'butter', 'sky']) add(c, rgb(P[c], .9));
  add('red', [...P.clay.map((v, i) => v / 255 * [.75, .22, .2][i]), 1]);
  add('orange', [...P.peach.map((v, i) => v / 255 * [.8, .4, .13][i]), 1]);
  add('lime', [...P.sage.map((v, i) => v / 255 * [.45, .65, .19][i]), 1]);
  add('petal', [...P.blush.map((v, i) => v / 255 * [.82, .38, .55][i]), 1]);
  add('violet', [...P.lilac.map((v, i) => v / 255 * [.55, .28, .72][i]), 1]);

  box(M.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (.18 + f.eave) / 2, f.cz, f.bw, f.eave - .18, f.bd);
  if (f.B) gableRoof(M, f, row.h); else barrelRoof(M, f, row.h);
  storefront(M, f, farm);
  utilities(M, f, farm);
  const width = f.bw * .105;
  counter(M, f.B ? f.pl + width * .65 : f.cx - f.bw * .38,
    f.B ? f.pf + .27 : f.front + .36, width, farm, f.B, 0);
  counter(M, f.cx + f.bw * .38, f.front + .36, width, farm, f.B, 1);
  if (farm && f.B) handTrolley(M, f);
  bench(M, f.B ? f.cx + f.bw * .22 : f.cx + f.bw * .29, f.front + .81);
  plant(M, f.right - .3, f.front + .99, f.B ? 1.05 : .88);
  plant(M, f.B ? f.pl + .2 : f.left + .35, f.B ? f.pf + .28 : f.front + .53, .72);
  // A hung notice board beside the storefront, with no extra ground slab.
  const nx = f.B ? f.pr + .47 : f.pl - .46;
  box(M.post, nx, 1.48, f.front + .027, .63, .7, .054);
  label(M.labels, [farm ? 128 : 0, 128, 128, 64], nx, 1.51, f.front + .061, .55, .4);
  label(M.labels, [farm ? 128 : 0, 224, 128, 32], nx, 1.25, f.front + .062, .55, .1);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
