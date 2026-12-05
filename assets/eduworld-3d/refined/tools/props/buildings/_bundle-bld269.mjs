import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { REGIONS, bundleTextures } from './_bundle-bld269-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const srgb = c => [...c.map(v => { const t = v / 255; return t <= .04045 ? t / 12.92 : ((t + .055) / 1.055) ** 2.4; }), 1];
const soft = { seg: 1, res: 5 };

// Start with the reviewed bld202 form(row,B), measured again for C16:
// these originals have a shallower body at z=-.625 and a second deep door canopy.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = -.625;
  const bw = row.w - (B ? .775 : .5), bd = row.d - 1.75;
  return { cx, cz, bw, bd, B, W: row.w, D: row.d, H: row.h,
    left: cx - bw / 2, right: cx + bw / 2, front: cz + bd / 2, back: cz - bd / 2,
    wx: [cx - .31 * bw, cx + .3 * bw], ww: .24 * bw,
    room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}

function face(material, points, uv = 1) {
  const [a, b, c] = points, u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), normal = n.map(q => q / length), axis = normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs)));
  const axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1], indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: points.flat(), normals: points.flatMap(() => normal),
    uvs: points.flatMap(p => [p[axes[0]] / uv, p[axes[1]] / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } };
  allParts().push(p); return p;
}

function atlas(mat, key, x, y, z, w, h, facing = '+z', large = false) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = REGIONS[key];
  const dim = large ? 512 : 256;
  p.uvs = [u / dim, (v + rh) / dim, (u + rw) / dim, (v + rh) / dim, (u + rw) / dim, v / dim, u / dim, v / dim];
  return p;
}

function leaf(mat, x, y, z, rx, ry, rz) {
  const p = [[x, y + ry, z], [x, y - ry, z], [x - rx, y, z], [x, y, z + rz], [x + rx, y, z], [x, y, z - rz]];
  for (let i = 0; i < 4; i++) {
    face(mat, [p[0], p[2 + i], p[2 + (i + 1) % 4]]);
    face(mat, [p[1], p[2 + (i + 1) % 4], p[2 + i]]);
  }
}

function tunnel(M, x, z) {
  const y = .18, outer = .18, inner = .135, depth = .34, count = 12;
  for (let i = 0; i < count; i++) {
    const a = i / count * Math.PI * 2, b = (i + 1) / count * Math.PI * 2;
    const at = (r, angle, zz) => [x + Math.cos(angle) * r, y + Math.sin(angle) * r, zz];
    const f = z + depth / 2, back = z - depth / 2;
    face(M.sky, [at(outer, a, back), at(outer, b, back), at(outer, b, f), at(outer, a, f)]);
    face(M.door, [at(inner, a, f), at(inner, b, f), at(inner, b, back), at(inner, a, back)]);
    face(M.butter, [at(outer, a, f), at(outer, b, f), at(inner, b, f), at(inner, a, f)]);
    face(M.butter, [at(outer, b, back), at(outer, a, back), at(inner, a, back), at(inner, b, back)]);
  }
}

// Openings retain separate 6.5 cm frames and clean, flat mint glazing.
function wall(mat, axis, fixed, lo, hi, y0, y1, holes) {
  const levels = [...new Set([y0, y1, ...holes.flatMap(h => [h.y0, h.y1])])].sort((a, b) => a - b);
  for (let i = 1; i < levels.length; i++) {
    const a = levels[i - 1], b = levels[i]; if (a < y0 || b > y1) continue;
    const cuts = holes.filter(h => h.y0 < b && h.y1 > a).sort((a, b) => a.lo - b.lo);
    let from = lo;
    for (const cut of [...cuts, { lo: hi, hi }]) {
      if (cut.lo > from + .001) {
        const c = (from + cut.lo) / 2, span = cut.lo - from;
        if (axis === 'z') box(mat, c, (a + b) / 2, fixed, span, b - a, .16);
        else box(mat, fixed, (a + b) / 2, c, .16, b - a, span);
      }
      from = Math.max(from, cut.hi);
    }
  }
}

function hipRoof(M, f) {
  const hw = (f.bw + .5) / 2, hd = (f.bd + .5) / 2, e = 2.63;
  const fl = [f.cx - hw, e, f.cz + hd], fr = [f.cx + hw, e, f.cz + hd];
  const bl = [f.cx - hw, e, f.cz - hd], br = [f.cx + hw, e, f.cz - hd];
  const rl = [f.cx - hw / 2, f.H - .018, f.cz], rr = [f.cx + hw / 2, f.H - .018, f.cz];
  face(M.roof, [fl, fr, rr, rl], 1.6); face(M.roof, [br, bl, rl, rr], 1.6);
  face(M.roof, [bl, fl, rl], 1.6); face(M.roof, [fr, br, rr], 1.6);
  for (const s of [-1, 1]) {
    box(M.slate, f.cx, e, f.cz + s * (hd - .025), hw * 2, .12, .05);
    box(M.slate, f.cx + s * (hw - .025), e, f.cz, .05, .12, hd * 2 - .1);
  }
  box(M.slate, f.cx, f.H - .025, f.cz, hw, .05, .07);
  const z = f.cz - hd * .64, roofY = e + (f.H - e) * .36;
  cylinder(M.steel, f.cx + .72, roofY + .08, z, .075, .2, { seg: 8, res: 5 });
  cylinder(M.slate, f.cx + .72, roofY + .2, z, .12, .04, { seg: 8, res: 5 });
}

function terrace(M, f) {
  box(M.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .5);
    box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .3, .28, .1);
  }
  const [x, z, w, d] = f.room, rw = w + .4, rd = d + .4, e = 4.95, ridge = 5.65;
  box(M.plinth, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  const xl = x - rw / 2, xr = x + rw / 2, zb = z - rd / 2, zf = z + rd / 2;
  face(M.roof, [[xl, e, zf], [xr, e, zf], [xr, ridge, z], [xl, ridge, z]], 1.6);
  face(M.roof, [[xr, e, zb], [xl, e, zb], [xl, ridge, z], [xr, ridge, z]], 1.6);
  face(M.slate, [[xl, e, zb], [xl, e - .11, zb], [xl, e - .11, zf], [xl, e, zf], [xl, ridge, z]]);
  face(M.slate, [[xr, e, zf], [xr, e - .11, zf], [xr, e - .11, zb], [xr, e, zb], [xr, ridge, z]]);
  for (const s of [-1, 1]) box(M.slate, x, 4.9, z + s * rd / 2, rw, .12, .09);
  cylinder(M.slate, x, ridge, z, f.H - ridge, rw, { axis: 'x', seg: 8, res: 5 });
  box(M.door, x, 4.6, z + d / 2 + .014, .46, .42, .028);
  for (let i = 0; i < 4; i++) box(M.trim, x, 4.47 + i * .08, z + d / 2 + .036, .37, .026, .014);
  const tx = f.right - .7, tz = f.cz - .32;
  for (const s of [-1, 1]) box(M.dark, tx + s * .18, 4.32, tz, .055, .12, .4);
  cylinder(M.steel, tx, 4.67, tz, .255, .58, { seg: 10, res: 5 });
  for (const y of [4.42, 4.91]) cylinder(M.pipe, tx, y, tz, .263, .035, { seg: 10, res: 5 });
  cylinder(M.slate, tx, 4.985, tz, .27, .05, { seg: 10, res: 5 });
  box(M.pipe, tx - .3, 4.53, tz, .11, .045, .045);
  box(M.pipe, tx - .35, 4.42, tz, .045, .32, .045);
}

function display(M, width, dog, alternate) {
  box(M.wood, 0, -.34, -.024, width, .04, .11);
  if (dog) {
    roundedBox(alternate ? M.sky : M.blush, -.09, -.24, -.015, width * .75, .14, .09, .022, soft);
    atlas(M.goods, alternate ? 'schedule' : 'dog', width * (alternate ? .23 : -.23), .22, .031, Math.min(.38, width * .43), .38);
    if (alternate) {
      cylinder(M.butter, -width * .22, -.12, .006, .08, .022, { axis: 'z', seg: 10, res: 5 });
      box(M.door, -width * .22, -.12, .024, .065, .018, .008);
    } else {
      box(M.wood, width * .22, .17, -.014, .27, .035, .06);
      for (let i = 0; i < 2; i++) {
        box(i ? M.mint : M.butter, width * .22 + (i - .5) * .12, .27, -.002, .1, .16, .04);
        box(M.trim, width * .22 + (i - .5) * .12, .27, .024, .065, .025, .009);
      }
    }
  } else {
    atlas(M.goods, alternate ? 'cleaning' : 'basket', -width * .22, -.15, .036, Math.min(.41, width * .43), .38);
    box(M.wood, width * .23, .08, -.016, width * .4, .035, .08);
    for (let i = 0; i < 3; i++) {
      box([M.blush, M.sky, M.trim][i], width * .22, .135 + i * .055, -.002, width * .32, .045, .055);
    }
    box(M.dark, -width * .23, .28, -.006, .29, .21, .045);
    box(M.sky, -width * .23, .28, .022, .235, .15, .008);
    box(M.steel, -width * .23, .155, -.006, .03, .05, .05);
    box(M.wood, -width * .23, .12, -.014, .34, .03, .07);
  }
}

function window(M, v, dog) {
  const { x, y, z, w, h, facing, alternate, upper } = v, start = allParts().length;
  box(M.glass, 0, 0, -.045, w, h, .024);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 + .0325), 0, .048, .065, h + .13, .075);
    box(M.trim, 0, s * (h / 2 + .0325), .048, w, .065, .075);
  }
  box(M.trim, 0, 0, .103, .035, h, .024);
  box(M.trim, 0, -.0475, .103, w, .035, .024);
  box(M.trim, 0, -h / 2 - .075, .11, w + .22, .07, .18);
  if (upper) {
    for (const s of [-1, 1]) box(alternate ? M.blush : M.curtain, s * (w / 2 - .075), .01, -.014, .12, h - .06, .02);
    box(M.pot, w * .2, -h / 2 + .08, -.005, .11, .14, .025);
    leaf(M.leaf, w * .2, -h / 2 + .22, .014, .11, .13, .025);
  } else {
    const begin = allParts().length;
    display(M, w - .12, dog, alternate);
    if (h !== 1.08) for (const p of allParts().slice(begin)) {
      const sy = h / 1.08;
      for (let i = 0; i < p.positions.length; i += 3) {
        p.positions[i + 1] *= sy;
        const n = [p.normals[i], p.normals[i + 1] / sy, p.normals[i + 2]], length = Math.hypot(...n);
        for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / length;
      }
      p.box.min[1] *= sy; p.box.max[1] *= sy;
    }
  }
  for (const p of allParts().slice(start)) transform(p, { rotY: facing === '+x' ? 90 : 0, move: [x, y, z] });
}

function canopies(M, f, dog) {
  const y = f.B ? 2.215 : 2.015, d = f.B ? 1.35 : .9, w = f.bw + (f.B ? .45 : .2), z = f.front - .025 + d / 2;
  box(M.canopy, f.cx, y, z, w, .13, d);
  if (f.B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, z + d / 2 - .1, .1, 2.15, .1);
    // The L-shaped canopy is split at the corner to avoid coincident top faces.
    box(M.canopy, f.right + .2, y, f.cz - .075, .65, .13, f.bd + .1);
    box(M.canopy, f.right + .375, y, f.front + .05, .3, .13, .15);
  }
  for (let i = 0; i < Math.floor(w / .4); i++) box(M.trim, f.cx - w / 2 + .15 + i * .4, y - .01, z + d / 2 + .005, .06, .075, .01);
  // Both originals include a separate solid green door canopy, 1.4m deep.
  box(M.green, f.cx, 1.965, f.front + .8, 1.35, .13, 1.4);
  for (const s of [-1, 1]) box(M.door, f.cx + s * .48, 1.85, f.front + .48, .045, .1, .74);
  const sy = f.B ? 2.705 : 2.545, sz = f.front + .395;
  for (const s of [-1, 1]) box(M.brass, f.cx + s * .53, sy - .21, sz - .035, .035, .59, .035);
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .022, soft);
  atlas(M.sign, dog ? f.B ? 'dogB' : 'dogA' : f.B ? 'homeB' : 'homeA', f.cx, sy, sz + .051, 1.57, .66, '+z', true);
  // Original small cream triangle and gold disc on the right of the fascia.
  const x = f.cx + f.bw * .3, ez = f.front + .22;
  face(M.trim, [[x - .21, 1.84, ez], [x + .21, 1.84, ez], [x, 2.22, ez]]);
  cylinder(M.brass, x + .15, 2.16, ez + .04, .09, .035, { axis: 'z', seg: 12, res: 5 });
  box(M.brass, x, 1.82, f.front + .12, .045, .045, .24);
}

function entry(M, f, row, dog) {
  const { x, z: interactionZ, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C16 entrance must face +z');
  // The interaction marker is .10m beyond the catalog's physical footprint.
  const outer = interactionZ - .1, z = outer - .06, base = .14, height = 1.54, yc = base + height / 2, length = z - f.front;
  for (const s of [-1, 1]) {
    // Slim open porch returns preserve the view of the original storefront.
    // The outer leaf aligns with the interaction marker beneath its old canopy.
    box(M.trim, x + s * .42, yc, f.front + .04, .08, height, .08);
    box(M.trim, x + s * .42, yc, z - .005, .08, height, .09);
    box(M.door, x + s * .42, .69, f.front + length / 2, .035, .055, length);
  }
  box(M.trim, x, 1.655, f.front + length / 2, .92, .07, length + .08);
  box(M.door, x, yc - .025, z - .025, .76, height - .11, .05);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .18, 1.13, z + .009, .23, .63, .018);
    box(M.brass, x + s * .29, .93, z + .016, .018, 1.21, .014);
  }
  box(M.brass, x + .28, .89, z + .038, .025, .24, .025);
  for (const y of [.8, .98]) box(M.brass, x + .28, y, z + .024, .025, .022, .04);
  // A narrow continuous threshold supports the porch, with two shallow outer steps.
  const threshold = outer - f.front;
  box(M.tile, x, .04, (outer + f.front) / 2, .98, .08, threshold);
  box(M.trim, x, .105, (outer + f.front - .09) / 2, .89, .05, threshold - .09);
  box(M.trim, x, .15, (outer + f.front - .2) / 2, .8, .04, threshold - .2);
  box(M.dark, x, .134, outer - .16, .65, .008, .15);
  atlas(M.labels, 'open', x - .08, .61, z + .007, .4, .065);
  box(M.dark, x, 1.775, outer - .17, .21, .15, .15);
  box(M.lamp, x, 1.765, outer - .087, .15, .09, .018);
  box(M.dark, x, 1.86, outer - .17, .25, .035, .19);
  box(M.dark, x, 1.85, outer - .17, .035, .1, .035);
  const key = `address${(dog ? 0 : 2) + (f.B ? 1 : 0)}`;
  box(M.door, x + .58, 1.55, f.front + .025, .32, .16, .05);
  atlas(M.labels, key, x + .58, 1.55, f.front + .056, .29, .115);
  box(M.door, x + .62, 1.13, f.front + .04, .23, .29, .08);
  box(M.brass, x + .62, 1.24, f.front + .086, .16, .024, .012);
  atlas(M.labels, dog ? 'dogMail' : 'homeMail', x + .62, 1.07, f.front + .087, .19, .09);
}

function rearDoor(M, f) {
  const x = f.cx - .29 * f.bw, z = f.back;
  for (const s of [-1, 1]) box(M.trim, x + s * .365, .94, z - .04, .08, 1.52, .08);
  box(M.trim, x, 1.675, z - .04, .81, .07, .08);
  box(M.door, x, .905, z - .105, .65, 1.45, .06);
  for (const dx of [-.21, 0, .21]) box(M.post, x + dx, .905, z - .143, .018, 1.25, .012);
  box(M.brass, x - .2, .93, z - .173, .026, .18, .04);
  box(M.tile, x, .04, z - .12, .86, .08, .23);
  box(M.trim, x, .13, z - .1, .76, .1, .17);
  atlas(M.labels, 'staff', x, 1.86, z - .006, .59, .14, '-z');
  box(M.dark, x + .58, 1.65, z - .05, .15, .22, .1);
  box(M.lamp, x + .58, 1.65, z - .109, .1, .14, .018);
  box(M.dark, x + .58, 1.78, z - .055, .2, .035, .13);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 5 });
  cylinder(M.trim, x, .235 * scale, z, .14 * scale, .04 * scale, { seg: 8, res: 5 });
  cylinder(M.soil, x, .258 * scale, z, .115 * scale, .008, { seg: 8, res: 5 });
  box(M.wood, x, .37 * scale, z, .024, .25 * scale, .024);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    leaf(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .08 * scale, (.4 + i % 2 * .1) * scale,
      z + Math.sin(a) * .065 * scale, .13 * scale, .13 * scale, .08 * scale);
  }
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .35, .19, z, .055, .38, .29);
    box(M.dark, x + s * width * .35, .5, z - .11, .045, .4, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .1 + i * .1, width, .05, .08);
  for (const y of [.56, .67]) box(M.wood, x, y, z - .12, width, .075, .035);
}

function windowBoxes(M, f, dog) {
  if (!f.B) return;
  for (const [index, x] of f.wx.entries()) {
    const w = f.bw * .13, z = f.front + .19, c = index ? M.blush : M.sky;
    for (const s of [-1, 1]) box(M.steel, x + s * w * .3, 3.04, f.front + .08, .04, .12, .16);
    box(M.wood, x, 3.085, z, w, .05, .23);
    box(c, x, 3.15, z + .1, w, .13, .03);
    for (const s of [-1, 1]) box(c, x + s * (w / 2 - .015), 3.15, z, .03, .13, .2);
    box(M.soil, x, 3.135, z, w - .06, .05, .16);
    for (let i = -1; i <= 1; i++) {
      const px = x + i * w * .28;
      box(M.leaf, px, 3.225, z, .016, .13, .016);
      leaf(M.leafLight, px + .025, 3.23, z, .075, .05, .045);
      cylinder(dog ? M.butter : M.blush, px, 3.305, z, .043, .045, { seg: 6, res: 5 });
    }
  }
}

function utilities(M, f) {
  const top = f.B ? 4.13 : 2.6;
  for (const s of [-1, 1]) {
    const x = f.cx + s * (f.bw / 2 - .14), z = f.back - .068;
    cylinder(M.pipe, x, (top + .12) / 2, z, .033, top - .12, { seg: 8, res: 5 });
    for (let y = .45; y < top; y += 1.12) box(M.steel, x, y, f.back - .035, .085, .035, .09);
    cylinder(M.pipe, x, .12, f.back - .1, .033, .12, { axis: 'z', seg: 8, res: 5 });
  }
  const acy = f.B ? 2.93 : 1.83, acz = f.cz + .12;
  for (const s of [-1, 1]) box(M.steel, f.left - .1, acy - .25, acz + s * .22, .2, .045, .05);
  roundedBox(M.trim, f.left - .12, acy, acz, .2, .46, .66, .025, soft);
  cylinder(M.dark, f.left - .228, acy, acz - .1, .15, .016, { axis: 'x', seg: 12, res: 5 });
  cylinder(M.steel, f.left - .241, acy, acz - .1, .058, .012, { axis: 'x', seg: 8, res: 5 });
  for (let i = 0; i < 5; i++) box(M.steel, f.left - .229, acy - .14 + i * .07, acz + .21, .014, .02, .14);
  box(M.pipe, f.left - .035, acy - .42, acz + .25, .035, .42, .04);
  for (let i = 0; i < 2; i++) {
    const x = f.cx + .17 * f.bw + i * .35;
    box(i ? M.green : M.door, x, .23, f.back - .115, .27, .46, .18);
    box(M.dark, x, .475, f.back - .115, .29, .035, .2);
    box(M.trim, x, .29, f.back - .213, .1, .07, .012);
  }
  const vx = f.cx + f.bw * .27, vy = f.B ? 3.1 : 2.13;
  box(M.trim, vx, vy, f.back - .018, .61, .31, .036);
  box(M.dark, vx, vy, f.back - .044, .51, .23, .016);
  for (let i = 0; i < 4; i++) box(M.steel, vx, vy - .084 + i * .056, f.back - .061, .47, .021, .018);
}

function street(M, f, dog) {
  const z = f.front + .46;
  bench(M, f.wx[1], z, Math.min(1.12, f.ww * .82));
  plant(M, f.left + .25, z + .07, f.B ? 1 : .88);
  plant(M, f.right - .24, z + .24, 1.02);
  const bx = f.wx[0], bz = z + .15, by = .35 * Math.cos(Math.PI / 15) + .0175 * Math.sin(Math.PI / 15);
  for (const s of [-1, 1]) {
    const p = box(M.wood, bx, by, bz + s * .08, .46, .7, .035);
    transform(p, { rotX: -s * 12, about: [bx, by, bz + s * .08] });
  }
  box(M.brass, bx, .11, bz, .37, .025, .29);
  const label = atlas(M.labels, dog ? 'dogMenu' : 'homeMenu', bx, by + .03, bz + .103, .39, .25);
  transform(label, { rotX: -12, about: [bx, by, bz + .08] });
  if (dog) {
    // An actual hollow play tunnel is beside the window, clear of the entrance.
    const x = f.wx[0] + f.ww * .37, zz = f.front + .31;
    tunnel(M, x, zz);
    for (let i = 0; i < 2; i++) {
      const xx = f.cx - .76 - i * .22, bowlZ = f.front + .92;
      cylinder(i ? M.sky : M.steel, xx, .04, bowlZ, .09, .08, { seg: 10, res: 5 });
      cylinder(i ? M.glass : M.dark, xx, .084, bowlZ, .068, .008, { seg: 10, res: 5 });
    }
  } else {
    // A low supplies cart and folded towels identify the reception service.
    const x = f.wx[0] + f.ww * .38, zz = f.front + .29;
    for (const s of [-1, 1]) box(M.steel, x + s * .16, .28, zz, .025, .43, .22);
    box(M.wood, x, .15, zz, .37, .045, .28);
    box(M.wood, x, .46, zz, .4, .045, .29);
    for (let i = 0; i < 3; i++) box([M.sky, M.blush, M.trim][i], x, .505 + i * .045, zz, .31, .04, .23);
    for (const s of [-1, 1]) cylinder(M.dark, x + s * .145, .055, zz, .055, .035, { axis: 'z', seg: 8, res: 5 });
  }
  if (f.B) {
    const x = f.left + .22, zz = f.front + .04;
    if (dog) {
      box(M.wood, x, 1.14, zz, .26, .09, .08);
      for (const s of [-1, 1]) {
        cylinder(M.brass, x + s * .075, 1.14, zz + .065, .025, .07, { axis: 'z', seg: 8, res: 5 });
        box(s < 0 ? M.blush : M.sky, x + s * .075, .96, zz + .06, .022, .34, .025);
      }
    } else {
      // A bracketed cleaning brush rests on the ground beside the reception cart.
      box(M.steel, x, .61, zz + .045, .025, 1.05, .025);
      box(M.door, x, 1.14, zz, .14, .08, .08);
      box(M.wood, x, .075, zz + .045, .27, .07, .13);
      for (let i = 0; i < 5; i++) box(M.butter, x - .105 + i * .0525, .0275, zz + .045, .035, .055, .11);
    }
  }
}

export default async function make(row) {
  const B = row.h > 4, dog = row.short.includes('-09-'), f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.947307, .871367, .708376, 1]); add('plinth', [.57758, .520996, .412543, 1]);
  add('roof', [.122139, .177888, .201556, 1], { texture: 3 }); add('slate', [.122139, .177888, .201556, 1]);
  add('canopy', B ? [.48515, .158961, .088656, 1] : [.283149, .366253, .181164, 1]);
  add('green', [.283149, .366253, .181164, 1]); add('post', [.617207, .401978, .165132, 1]);
  add('door', dog ? B ? [.085, .235, .27, 1] : [.138432, .262251, .19, 1] : B ? [.235, .12, .205, 1] : [.10, .19, .29, 1]);
  add('glass', [.346704, .62396, .55834, 1]);
  add('brass', [.658375, .439657, .147027, 1]); add('steel', rgb(P.steel, .48));
  add('pipe', rgb(P.teal, .52)); add('dark', rgb(P.charcoal, .4));
  add('wood', [1, 1, 1, 1], { texture: 4 }); add('tile', [1, 1, 1, 1], { texture: 5 });
  add('pot', srgb(P.clay)); add('soil', rgb(WOODS.walnut.base, .3));
  add('leaf', rgb(P.sage, .43)); add('leafLight', rgb(P.mint, .62));
  add('curtain', srgb(B ? P.lilac : P.peach)); add('lamp', rgb(P.butter));
  for (const name of ['mint', 'sky', 'blush', 'butter']) add(name, srgb(P[name]));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 }); add('goods', [1, 1, 1, 1], { texture: 2 });

  const top = B ? 4.13 : 2.63;
  const wins = f.wx.map((x, i) => ({ x, y: 1.155, z: f.front, w: f.ww, h: 1.08, facing: '+z', alternate: !!i }));
  if (B) for (const [i, x] of [f.wx[0], f.cx, f.wx[1]].entries()) wins.push({ x, y: 3.555, z: f.front, w: f.bw * .2, h: .62, facing: '+z', alternate: !!(i % 2), upper: true });
  for (const [i, z] of [f.cz - .27 * f.bd, f.cz + .22 * f.bd].entries()) wins.push({ x: f.right, y: 1.14, z, w: .65, h: .85, facing: '+x', alternate: !!i });
  const hole = (c, y, w, h) => ({ lo: c - w / 2, hi: c + w / 2, y0: y - h / 2, y1: y + h / 2 });
  const frontHoles = wins.filter(v => v.facing === '+z').map(v => hole(v.x, v.y, v.w, v.h));
  frontHoles.push({ lo: row.entrance.x - .38, hi: row.entrance.x + .38, y0: .18, y1: 1.68 });
  const sideHoles = wins.filter(v => v.facing === '+x').map(v => hole(v.z, v.y, v.w, v.h));
  box(M.plinth, f.cx, .09, f.cz, f.bw + .15, .18, f.bd + .15);
  wall(M.wall, 'z', f.front - .08, f.left, f.right, .18, top, frontHoles);
  wall(M.wall, 'z', f.back + .08, f.left, f.right, .18, top,
    [{ lo: f.cx - .29 * f.bw - .325, hi: f.cx - .29 * f.bw + .325, y0: .18, y1: 1.63 }]);
  wall(M.wall, 'x', f.left + .08, f.back + .16, f.front - .16, .18, top, []);
  wall(M.wall, 'x', f.right - .08, f.back + .16, f.front - .16, .18, top, sideHoles);
  box(M.wall, f.cx, top - .05, f.cz, f.bw - .32, .1, f.bd - .32);
  // Tile only the low skirt, leaving the broad cream walls completely flat.
  box(M.tile, f.cx, .275, f.cz, f.bw + .012, .19, f.bd + .012, { uv: 1.4 });
  if (B) terrace(M, f); else hipRoof(M, f);
  for (const v of wins) window(M, v, dog);
  canopies(M, f, dog); entry(M, f, row, dog); rearDoor(M, f);
  utilities(M, f); street(M, f, dog); windowBoxes(M, f, dog);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
