import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { LABELS, bundleTextures } from './_bundle-bld270-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Start with the reviewed bld202 plan. Its offset B body, projecting side
// canopy, and A roof fascia determine the catalog's centred outer bounds.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.13);
  const f = { cx, cz, bw, bd, wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    backDoor: cx - .29 * bw, sideZ: [cz - .27 * bd, cz + .22 * bd] };
  if (B) Object.assign(f, { uw: .2 * bw + .13, room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] });
  return { ...f, front: cz + bd / 2, back: cz - bd / 2, left: cx - bw / 2, right: cx + bw / 2 };
}

function face(material, vertices, uv = 1.6) {
  const a = vertices[0], u = vertices[1].map((v, k) => v - a[k]), v = vertices[2].map((v, k) => v - a[k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n), normal = n.map(v => v / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const axis = normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs)));
  const axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[axes[0]] / uv, p[axes[1]] / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function label(m, key, x, y, z, w, h, facing = '+z') {
  return atlas(m.labels, x, y, z, w, h, facing, LABELS[key]);
}

function local(x, y, z, rotY, make) {
  const start = allParts().length;
  make();
  for (const part of allParts().slice(start)) transform(part, { rotY, move: [x, y, z] });
}

function hipRoof(m, f, h) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, x = f.cx, z = f.cz, e = 2.63;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd], bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, h, z], rr = [x + hw / 2, h, z];
  face(m.roof, [fl, fr, rr, rl]); face(m.roof, [br, bl, rl, rr]);
  face(m.roof, [bl, fl, rl]); face(m.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(m.slate, x, e, z + s * hd, hw * 2, .12, .1);
    box(m.slate, x + s * hw, e, z, .1, .12, hd * 2);
  }
  box(m.slate, x, h - .018, z, hw, .036, .065);
  // This short vent's foot penetrates the rear roof slope; it stays below the ridge.
  const vx = f.cx + f.bw * .22, vz = f.cz - .85;
  const roofY = e + (h - e) * (1 - .85 / hd);
  box(m.slate, vx, roofY + .08, vz, .22, .24, .22);
  box(m.steel, vx, roofY + .215, vz, .3, .04, .28);
}

function terrace(m, f, h) {
  box(m.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  // The original thin cream parapet stays 10 cm wide.
  for (const s of [-1, 1]) {
    box(m.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
    box(m.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const [x, z, w, d] = f.room, rw = w + .4, rd = d + .4, e = 4.95, ridge = 5.65;
  box(m.stone, x, 4.22, z, w + .15, .16, d + .15);
  box(m.wall, x, 4.625, z, w, .65, d);
  face(m.roof, [[x - rw / 2, e, z + rd / 2], [x + rw / 2, e, z + rd / 2], [x + rw / 2, ridge, z], [x - rw / 2, ridge, z]]);
  face(m.roof, [[x + rw / 2, e, z - rd / 2], [x - rw / 2, e, z - rd / 2], [x - rw / 2, ridge, z], [x + rw / 2, ridge, z]]);
  face(m.slate, [[x - rw / 2, e, z - rd / 2], [x - rw / 2, 4.85, z - rd / 2], [x - rw / 2, 4.85, z + rd / 2], [x - rw / 2, e, z + rd / 2], [x - rw / 2, ridge, z]]);
  face(m.slate, [[x + rw / 2, e, z + rd / 2], [x + rw / 2, 4.85, z + rd / 2], [x + rw / 2, 4.85, z - rd / 2], [x + rw / 2, e, z - rd / 2], [x + rw / 2, ridge, z]]);
  for (const s of [-1, 1]) box(m.slate, x, 4.9, z + s * rd / 2, rw, .12, .09);
  box(m.slate, x, h - .05, z, rw, .1, .1);
  // A full, exposed rooftop room, with its own access leaf and louvred vent.
  box(m.door, x - w * .2, 4.58, z + d / 2 + .015, .43, .53, .03);
  for (const s of [-1, 1]) box(m.trim, x - w * .2 + s * .23, 4.59, z + d / 2 + .026, .035, .58, .05);
  box(m.brass, x - w * .2 + .13, 4.57, z + d / 2 + .045, .025, .08, .024);
  box(m.dark, x + w * .24, 4.62, z + d / 2 + .012, .35, .24, .024);
  for (let i = 0; i < 4; i++) box(m.steel, x + w * .24, 4.535 + i * .055, z + d / 2 + .033, .29, .018, .02);

  const tx = f.cx + f.bw * .28, tz = f.cz - .4;
  box(m.dark, tx, 4.315, tz, .62, .11, .59);
  cylinder(m.steel, tx, 4.65, tz, .25, .56, { seg: 10, res: 8 });
  for (const yy of [4.4, 4.87]) cylinder(m.pipe, tx, yy, tz, .26, .035, { seg: 10, res: 8 });
  cylinder(m.steel, tx, 4.96, tz, .27, .05, { seg: 10, res: 8 });
  box(m.pipe, tx + .295, 4.48, tz, .1, .035, .035);
  box(m.pipe, tx + .33, 4.37, tz, .035, .24, .035);
}

function window(m, x, y, z, w, h, rotY = 0, display = null, curtain = m.curtain) {
  local(x, y, z, rotY, () => {
    // Separate 6.5 cm jambs and 3.5 cm mullions retain the original thickness.
    // One clean opaque jade pane: merchandise is drawn behind it, as the
    // original's opaque glazing cannot reveal physical objects inside a wall.
    if (display) atlas(m.display, 0, 0, .065, w - .13, h - .13, '+z', display);
    else decal(m.glass, 0, 0, .065, w - .13, h - .13, '+z');
    for (const s of [-1, 1]) {
      box(m.trim, s * (w / 2 - .0325), 0, .0375, .065, h, .075);
      box(m.trim, 0, s * (h / 2 - .0325), .0375, w - .13, .065, .075);
    }
    box(m.trim, 0, 0, .077, .035, h - .13, .024);
    box(m.trim, 0, -.0475, .077, w - .13, .035, .024);
    box(m.trim, 0, -h / 2 - .005, .095, w + .09, .07, .19);
    if (!display) {
      for (const s of [-1, 1]) box(curtain, s * (w / 2 - .115), 0, .071, .07, h - .17, .012);
      box(m.pot, w * .22, -h / 2 + .14, .075, .15, .14, .02);
      box(m.leaf, w * .22, -h / 2 + .25, .0775, .21, .14, .025);
    }
  });
}

function canopy(m, f, B, clothes) {
  const y = B ? 2.215 : 2.015, d = B ? 1.35 : .9, w = f.bw + (B ? .45 : .2);
  const z = f.front - (B ? .025 : .02) + d / 2;
  box(m.canopy, f.cx, y, z, w, .13, d);
  // A's green awning is a solid slab; B's deep terracotta awning wraps the corner.
  const count = Math.floor(w / .3);
  for (let i = 0; i < count; i += 2) {
    decal(m.trim, f.cx - w / 2 + (i + .5) * w / count, y + .068, z + d / 2 - .075, w / count * .7, .12, 'up');
  }
  if (B) {
    for (const s of [-1, 1]) box(m.post, f.cx + s * (w / 2 - .1), 1.075, z + d / 2 - .1, .1, 2.15, .1);
    box(m.canopy, f.right + .2, y, f.cz, .65, .13, f.bd + .25);
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + .395;
  for (const s of [-1, 1]) box(m.post, f.cx + s * .56, (y + .065 + sy - .15) / 2, sz - .024, .04, sy - .15 - y - .065, .04);
  roundedBox(m.door, f.cx, sy, sz, 1.65, .75, .09, .02, soft);
  const i = (clothes ? 0 : 2) + (B ? 1 : 0);
  atlas(m.signs, f.cx, sy, sz + .05, 1.56, .66, '+z', [i % 2 * 256, Math.floor(i / 2) * 128, 256, 128], 512, 256);
}

function entry(m, f, row, B, clothes) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C23 entrance must face +z');
  const bottom = .14, height = B ? 1.94 : 1.77, cy = bottom + height / 2, depth = z - f.front;
  // Jamb returns meet the facade; the dark leaf's front face is exactly at the catalog entrance.
  for (const s of [-1, 1]) {
    box(m.wall, x + s * .425, cy, f.front + depth / 2, .07, height, depth);
    box(m.trim, x + s * .425, cy, z - .012, .07, height, .08);
  }
  box(m.trim, x, bottom + height - .035, f.front + depth / 2, .92, .07, depth + .05);
  box(m.door, x, cy - .035, z - .03, .78, height - .14, .06);
  for (const s of [-1, 0, 1]) box(m.brass, x + s * .23, cy - .06, z + .01, .018, height - .36, .012);
  box(m.brass, x + .25, .91, z + .038, .025, .24, .025);
  for (const yy of [.8, 1.02]) box(m.brass, x + .25, yy, z + .017, .025, .025, .042);
  label(m, 'open', x - .06, 1.38, z + .02, .34, .106);
  box(m.stone, x, .04, z + .025, 1.02, .08, .38);
  box(m.tiles, x, .105, z - .05, .94, .05, .25, { uv: .6 });
  box(m.trim, x, .151, z - .035, .84, .042, .1);
  box(m.dark, x, .135, z + .045, .64, .008, .13);
  // Lamp bracket, number plate, and return slot all touch their wall.
  box(m.dark, x + .59, 1.64, f.front + .06, .15, .2, .12);
  box(m.lamp, x + .59, 1.64, f.front + .128, .105, .13, .02);
  box(m.dark, x + .59, 1.755, f.front + .085, .19, .035, .19);
  const address = `address${clothes ? '02' : '03'}${B ? 'B' : 'A'}`;
  box(m.door, x - .59, 1.65, f.front + .022, .29, .13, .044);
  label(m, address, x - .59, 1.65, f.front + .047, .27, .105);
  label(m, 'hours', x + .59, 1.34, f.front + .004, .31, .096);
  box(m.door, x + .59, .86, f.front + .045, .28, .32, .09);
  box(m.brass, x + .59, 1.035, f.front + .06, .3, .035, .12);
  box(m.dark, x + .59, .945, f.front + .095, .17, .025, .012);
  label(m, 'return', x + .59, .8, f.front + .094, .25, .075);
}

function rearDoor(m, f) {
  local(f.backDoor, 0, f.back, 180, () => {
    for (const s of [-1, 1]) box(m.trim, s * .38, .965, .04, .05, 1.57, .08);
    box(m.trim, 0, 1.725, .04, .81, .05, .08);
    box(m.door, 0, .905, .106, .65, 1.45, .06);
    for (const s of [-1, 0, 1]) box(m.brass, s * .21, .9, .144, .018, 1.25, .012);
    box(m.brass, .2, .91, .17, .028, .16, .04);
    box(m.stone, 0, .05, .13, .88, .1, .22);
    box(m.trim, 0, .14, .09, .76, .08, .17);
    label(m, 'rear', 0, 1.91, .006, .53, .16);
    box(m.dark, -.61, 1.65, .06, .17, .23, .12);
    box(m.lamp, -.61, 1.65, .128, .11, .15, .02);
  });
}

function utilities(m, f, B) {
  const top = B ? 4.13 : 2.63, acx = f.cx + f.bw * .22, acy = B ? 2.78 : 1.79;
  local(acx, acy, f.back, 180, () => {
    for (const s of [-1, 1]) {
      box(m.dark, s * .29, -.28, .105, .035, .045, .21);
      box(m.dark, s * .29, -.15, .026, .035, .25, .052);
    }
    roundedBox(m.trim, 0, 0, .12, .8, .5, .2, .025, soft);
    cylinder(m.dark, -.17, 0, .228, .17, .016, { axis: 'z', seg: 12, res: 8 });
    cylinder(m.steel, -.17, 0, .239, .052, .014, { axis: 'z', seg: 8, res: 8 });
    for (let i = -2; i <= 2; i++) box(m.steel, -.17, i * .052, .243, .28, .012, .012);
    for (let i = 0; i < 5; i++) box(m.dark, .22, -.145 + i * .07, .227, .18, .017, .015);
    box(m.trim, .445, -.33, .035, .035, .6, .055);
  });
  for (const sx of [-1, 1]) {
    const x = f.cx + sx * (f.bw / 2 - .12), z = f.back - .065;
    cylinder(m.pipe, x, (top + .15) / 2, z, .033, top - .15, { seg: 8, res: 8 });
    for (let y = .4; y < top; y += 1.2) box(m.dark, x, y, f.back - .035, .08, .035, .07);
    cylinder(m.pipe, x, .15, z - .025, .033, .11, { axis: 'z', seg: 8, res: 8 });
  }
  box(m.pipe, f.cx, top - .055, f.back - .04, f.bw, .065, .08);
  for (let i = 0; i < 2; i++) {
    const x = f.right - .45 - i * .37, z = f.back - .115;
    roundedBox(i ? m.sage : m.door, x, .23, z, .29, .46, .2, .02, soft);
    box(m.dark, x, .475, z, .31, .035, .22);
    label(m, 'recycling', x, .29, z - .105, .24, .08, '-z');
  }
}

function plant(m, x, z, scale = 1, floor = 0) {
  cylinder(m.pot, x, floor + .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 8 });
  cylinder(m.pot, x, floor + .235 * scale, z, .145 * scale, .035 * scale, { seg: 8, res: 8 });
  box(m.soil, x, floor + .252 * scale, z, .16 * scale, .01, .16 * scale);
  box(m.wood, x, floor + .355 * scale, z, .022, .23 * scale, .022);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4, px = x + Math.cos(a) * .07 * scale, pz = z + Math.sin(a) * .06 * scale;
    const p = roundedBox(i % 2 ? m.leaf : m.leafLight, px, floor + (.37 + i % 2 * .09) * scale, pz, .19 * scale, .14 * scale, .12 * scale, .04 * scale, soft);
    transform(p, { rotY: a * 180 / Math.PI, about: [px, floor + .4 * scale, pz] });
  }
}

function bench(m, x, z, width = 1) {
  for (const s of [-1, 1]) {
    box(m.dark, x + s * width * .35, .19, z, .055, .38, .29);
    box(m.dark, x + s * width * .35, .53, z - .11, .04, .39, .04);
  }
  for (let i = 0; i < 3; i++) box(m.wood, x, .405, z - .1 + i * .1, width, .05, .08);
  for (const y of [.57, .68]) box(m.wood, x, y, z - .12, width, .075, .035);
}

function flowerBox(m, f, x, alternate) {
  const width = Math.min(.85, f.uw * .68), z = f.front + .11;
  for (const s of [-1, 1]) box(m.dark, x + s * width * .32, 3.005, f.front + .06, .035, .04, .12);
  box(m.wood, x, 3.0525, z, width, .055, .22);
  box(m.curtain, x, 3.115, z + .1, width, .13, .02);
  for (const s of [-1, 1]) box(m.curtain, x + s * (width / 2 - .015), 3.115, z, .03, .13, .2);
  box(m.soil, x, 3.087, z, width - .06, .012, .16);
  for (let i = 0; i < 3; i++) {
    const px = x + (i - 1) * width * .28;
    box(m.leaf, px, 3.17, z, .018, .16, .018);
    roundedBox(m.leafLight, px, 3.18 + i % 2 * .035, z, .17, .13, .13, .04, soft);
    cylinder(alternate ? m.blush : m.lilac, px, 3.27 + i % 2 * .035, z, .05, .045, { seg: 6, res: 8 });
  }
}

function merchandise(m, f, B, clothes) {
  // Preserve the original compact chest in front of the left window, with a
  // refined counter, legs and the shop's equipment in the same place.
  const x = f.cx - f.bw * .32, z = f.front + .58;
  for (const s of [-1, 1]) box(m.dark, x + s * .38, .075, z, .065, .15, .34);
  box(m.walnut, x, .425, z, 1, .65, .45);
  box(m.wood, x, .77, z, 1.04, .06, .48);
  for (const s of [-1, 1]) box(m.brass, x + s * .24, .48, z + .237, .1, .025, .025);
  label(m, clothes ? 'clothes' : 'appliances', x, .47, z + .23, .82, .36);
  if (clothes) {
    for (let i = 0; i < 3; i++) {
      box([m.blush, m.lilac, m.sky][(i + (B ? 1 : 0)) % 3], x - .2 + i * .04, .84 + i * .065, z, .36, .06, .26);
      box(m.trim, x - .2 + i * .04, .84 + i * .065, z + .134, .24, .018, .008);
    }
    cylinder(m.brass, x + .3, 1.01, z, .018, .42, { seg: 6, res: 8 });
    const top = box(m.blush, x + .3, 1.07, z, .27, .33, .07);
    transform(top, { rotZ: -7, about: [x + .3, 1.07, z] });
    box(m.brass, x + .3, 1.25, z, .24, .02, .025);
  } else {
    roundedBox(m.trim, x - .16, .98, z, .46, .36, .33, .025, soft);
    box(m.dark, x - .2, .98, z + .175, .28, .23, .02);
    box(m.sky, x - .2, .98, z + .189, .22, .16, .009);
    cylinder(m.brass, x + .015, 1.03, z + .178, .027, .02, { axis: 'z', seg: 8, res: 8 });
    cylinder(m.sage, x + .32, .94, z, .11, .27, { seg: 10, res: 8 });
    cylinder(m.dark, x + .32, 1.08, z, .115, .025, { seg: 10, res: 8 });
    box(m.brass, x + .44, .96, z, .05, .13, .05);
  }
  bench(m, f.wx[1], f.front + .42, Math.min(1.12, f.ww * .86));
  plant(m, f.left + .25, f.front + .59, B ? .9 : .82);
  plant(m, f.right - .17, f.front + .66, .85);
}

export default async function make(row) {
  const B = row.h > 4, clothes = row.name.includes('의상'), f = form(row, B);
  const materials = [], m = {};
  const add = (name, color, extra = {}) => m[name] = materials.push({ name, color, ...extra }) - 1;
  // Calibrated against the original cream pixels after the 0.15 shade bake.
  add('wall', rgba(B ? [255, 231, 183] : [255, 233, 188]));
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('slate', [.1221, .1779, .2016, 1]);
  // The sRGB shingle image absorbs light; this preserves the original rendered slate.
  add('roof', [.189255, .275745, .31248, 1], { texture: 2 });
  add('canopy', B ? [.4851, .159, .0887, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]);
  add('door', clothes ? (B ? [.19, .13, .29, 1] : [.1384, .2623, .227, 1]) : (B ? [.10, .25, .25, 1] : [.10, .19, .30, 1]));
  add('glass', [.3467, .624, .5583, 1]); add('display', [1, 1, 1, 1], { texture: 4 });
  add('wood', [1, 1, 1, 1], { texture: 3 }); add('walnut', rgba(WOODS.walnut.base, .65));
  add('tiles', [.84, .81, .73, 1], { texture: 5 });
  add('brass', [.6584, .4397, .147, 1]); add('steel', [.29, .33, .35, 1]);
  add('pipe', rgba(P.teal, .48)); add('dark', rgba(P.charcoal, .32));
  add('pot', rgba(P.clay, .68)); add('soil', rgba(WOODS.walnut.base, .24));
  add('leaf', rgba(P.sage, .38)); add('leafLight', rgba(P.mint, .5));
  add('curtain', rgba(clothes ? (B ? P.lilac : P.peach) : (B ? P.mint : P.sky)));
  for (const key of ['blush', 'lilac', 'sky', 'sage']) add(key, rgba(P[key]));
  add('lamp', rgba(P.butter)); add('signs', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  const top = B ? 4.13 : 2.63;
  box(m.stone, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(m.wall, f.cx, (.18 + top) / 2, f.cz, f.bw, top - .18, f.bd);
  // Flat painted walls and a small stone skirt, with no added plaza or base slab.
  box(m.stone, f.cx, .255, f.cz, f.bw + .012, .15, f.bd + .012);
  if (B) terrace(m, f, row.h); else hipRoof(m, f, row.h);
  for (const [i, x] of f.wx.entries()) {
    const crop = [((B ? 1 : 0) + i) % 2 * 128, clothes ? 0 : 128, 128, 128];
    window(m, x, 1.155, f.front, f.ww, 1.21, 0, crop);
    const cy = B ? 2.215 : 2.015;
    box(m.trim, x, cy - .083, f.front + .18, .49, .04, .12);
    box(m.lamp, x, cy - .106, f.front + .18, .4, .009, .08);
  }
  for (const z of f.sideZ) window(m, f.right, 1.14, z, .78, .98, 90);
  if (B) {
    for (const x of [f.wx[0], f.cx, f.wx[1]]) window(m, x, 3.555, f.front, f.uw, .75);
    flowerBox(m, f, f.wx[0], false); flowerBox(m, f, f.wx[1], true);
  }
  canopy(m, f, B, clothes);
  entry(m, f, row, B, clothes); rearDoor(m, f); utilities(m, f, B);
  merchandise(m, f, B, clothes);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
