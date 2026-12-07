// C04 restaurants: measured original envelopes, shared construction and artwork.
import { allParts, box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld216-art.mjs';

const linear = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const rgba = (c, k = 1) => [...c.map(v => linear(v * k / 255)), 1];
const SLATE = [.1221388, .1778884, .2015563, 1];
const GLASS = [.3467041, .6239604, .5583404, 1];

function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.325;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.15);
  return { B, cx, cz, bw, bd, left: cx - bw / 2, right: cx + bw / 2,
    front: cz + bd / 2, back: cz - bd / 2, top: B ? 4.13 : 2.63,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw,
    sideZ: [cz - .27 * bd, cz + .22 * bd], rearX: cx - .29 * bw,
    room: [cx - .25 * bw, cz - .20 * bd, .36 * bw, .55 * bd] };
}

function face(material, points) {
  const a = points[0], u = points[1].map((v, i) => v - a[i]), v = points[2].map((v, i) => v - a[i]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n); n = n.map(v => v / len);
  const part = { material, positions: points.flat(), normals: points.flatMap(() => n),
    uvs: points.flatMap(p => [p[0] / 1.8, p[2] / 1.8]), indices: points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } };
  allParts().push(part); return part;
}

// Panelled masonry has actual window and door openings, without hidden boxes
// intersecting the clean panes. Its large visible areas have a flat colour.
function wall(material, center, width, bottom, top, thick, openings, side = false) {
  const lo = center[0] - width / 2, hi = center[0] + width / 2;
  const ys = [...new Set([bottom, top, ...openings.flatMap(o => [Math.max(bottom, o.y - o.h / 2), Math.min(top, o.y + o.h / 2)])])].sort((a, b) => a - b);
  const panel = (a, b, y0, y1) => {
    if (b - a < .001 || y1 - y0 < .001) return;
    if (side) box(material, center[1], (y0 + y1) / 2, (a + b) / 2, thick, y1 - y0, b - a);
    else box(material, (a + b) / 2, (y0 + y1) / 2, center[1], b - a, y1 - y0, thick);
  };
  for (let i = 1; i < ys.length; i++) {
    const y0 = ys[i - 1], y1 = ys[i], mid = (y0 + y1) / 2;
    const cuts = openings.filter(o => Math.abs(mid - o.y) < o.h / 2).map(o => [Math.max(lo, o.x - o.w / 2), Math.min(hi, o.x + o.w / 2)]).sort((a, b) => a[0] - b[0]);
    let cursor = lo;
    for (const [a, b] of cuts) { panel(cursor, a, y0, y1); cursor = Math.max(cursor, b); }
    panel(cursor, hi, y0, y1);
  }
}

function atlas(material, x, y, z, w, h, rect, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function hipRoof(M, f) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, e = 2.63, h = 3.33, { cx: x, cz: z } = f;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd], bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, h, z], rr = [x + hw / 2, h, z];
  for (const p of [[fl, fr, rr, rl], [br, bl, rl, rr], [bl, fl, rl], [fr, br, rr]]) face(M.roof, p);
  for (const s of [-1, 1]) {
    box(M.slate, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.slate, x + s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.slate, x, h - .018, z, hw, .036, .065);
  // Original small brick chimney, including the cap that sets A's 3.53 m top.
  const chx = x - f.bw * .3, chz = z - f.bd * .2;
  box(M.chimney, chx, 3.075, chz, .25, .75, .30, { uv: .65 });
  box(M.trim, chx, 3.49, chz, .36, .08, .40);
}

function terrace(M, f, row) {
  const { cx, cz, bw, bd } = f;
  box(M.slate, cx, 4.195, cz, bw + .4, .13, bd + .4);
  // Exactly the original 10 cm parapet, 28 cm high; no cream deck or wide rim.
  for (const s of [-1, 1]) {
    box(M.wall, cx + s * (bw / 2 + .2), 4.27, cz, .10, .28, bd + .4);
    box(M.wall, cx, 4.27, cz + s * (bd / 2 + .2), bw + .4, .28, .10);
  }
  const [x, z, w, d] = f.room;
  box(M.stone, x, 4.28, z, w + .15, .04, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  prism(M.roof, M.slate, x, 4.95, z, w + .4, d + .4, .70, { ridge: 'x', slab: .08, res: 0, uv: 1.8 });
  for (const s of [-1, 1]) box(M.slate, x, 4.90, z + s * (d / 2 + .2), w + .4, .12, .09);
  roundedBox(M.slate, x, row.h - .0433, z, w + .4, .0866, .10, .014, { seg: 1, res: 10 });
  box(M.door, x + w * .22, 4.59, z + d / 2 + .018, .40, .55, .036);
  box(M.brass, x + w * .22 + .13, 4.59, z + d / 2 + .049, .02, .09, .026);
  for (let i = 0; i < 4; i++) box(M.dark, x - w * .23, 4.47 + i * .08, z + d / 2 + .018, .29, .026, .036);
  // Squat water tank and a low, wide roof vent, below the original roof ridge.
  const tx = cx + bw * .27, tz = cz - bd * .22;
  box(M.dark, tx, 4.30, tz, .57, .08, .52);
  cylinder(M.steel, tx, 4.54, tz, .24, .40, { seg: 10, res: 5 });
  for (const yy of [4.39, 4.69]) cylinder(M.dark, tx, yy, tz, .247, .027, { seg: 10, res: 5 });
  cylinder(M.steel, tx, 4.76, tz, .26, .04, { seg: 10, res: 5 });
  box(M.dark, tx + .28, 4.43, tz, .045, .25, .045);
  box(M.dark, tx + .23, 4.55, tz, .12, .045, .045);
  box(M.steel, cx + bw * .12, 4.36, cz + bd * .28, .62, .20, .43);
  for (let i = -2; i <= 2; i++) box(M.dark, cx + bw * .12 + i * .09, 4.466, cz + bd * .28, .032, .012, .32);
}

function window(M, f, o, side = false, display = -1) {
  const plane = side ? f.right : f.front;
  const b = (mat, x, y, z, w, h, d) => side ? box(mat, z, y, x, d, h, w) : box(mat, x, y, z, w, h, d);
  // Glass, reveal, artwork and rails each occupy their own distinct plane.
  b(M.inner, o.x, o.y, plane - .13, o.w, o.h, .02);
  b(M.glass, o.x, o.y, plane + .092, o.w, o.h, .02);
  if (display >= 0) atlas(M.display, o.x, o.y, plane + .105, o.w, o.h, [display % 2 * 128, Math.floor(display / 2) * 128, 128, 128]);
  else {
    for (const s of [-1, 1]) b(M.curtain, o.x + s * (o.w / 2 - .045), o.y, plane + .108, .07, o.h - .04, .012);
    b(M.pot, o.x + o.w * .25, o.y - o.h / 2 + .07, plane + .112, .11, .13, .015);
    b(M.leaf, o.x + o.w * .25, o.y - o.h / 2 + .18, plane + .114, .16, .12, .017);
  }
  for (const s of [-1, 1]) {
    b(M.trim, o.x + s * (o.w / 2 + .0325), o.y, plane + .065, .065, o.h + .13, .075);
    b(M.trim, o.x, o.y + s * (o.h / 2 + .0325), plane + .065, o.w, .065, .075);
  }
  b(M.trim, o.x, o.y, plane + .135, .035, o.h, .024);
  // Split the horizontal rail at the vertical mullion to avoid coplanar faces.
  for (const s of [-1, 1]) b(M.trim, o.x + s * (o.w + .035) / 4, o.y - .0475, plane + .135, (o.w - .035) / 2, .035, .024);
  b(M.trim, o.x, o.y - o.h / 2 - .075, plane + .10, o.w + .22, .07, .19);
}

function entry(M, f, row, number) {
  const { x, z } = row.entrance, depth = z - f.front, h = 1.60, yc = .18 + h / 2;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .415, yc, f.front + depth / 2, .07, h, depth);
    box(M.trim, x + s * .42, 1, z - .025, .08, 1.64, .09);
  }
  box(M.trim, x, 1.80, f.front + depth / 2, .92, .08, depth + .045);
  // The outer door-leaf face, rather than just a label, is at the entrance.
  box(M.door, x, yc, z - .03, .76, h, .06);
  for (const dx of [-.23, 0, .23]) box(M.brass, x + dx, .98, z + .012, .018, 1.36, .016);
  for (const yy of [.84, 1.03]) box(M.brass, x + .26, yy, z + .035, .045, .035, .07);
  box(M.brass, x + .26, .935, z + .07, .028, .24, .035);
  atlas(M.labels, x - .04, 1.43, z + .027, .40, .19, [0, 0, 128, 64]);
  box(M.stone, x, .04, z + .08, .98, .08, .25);
  box(M.stone, x, .115, z - .055, .92, .07, .25);
  box(M.stone, x, .165, z - depth / 2, .83, .03, depth);
  // Lantern attaches to the door reveal; its cap touches the reveal lintel.
  box(M.dark, x + .42, 1.72, z - .035, .16, .23, .15);
  box(M.light, x + .42, 1.72, z + .047, .105, .14, .018);
  box(M.dark, x + .42, 1.85, z - .005, .20, .035, .21);
  box(M.signBase, x + .65, 1.57, f.front + .035, .29, .24, .07);
  atlas(M.labels, x + .65, 1.57, f.front + .077, .265, .21, [128 + (number % 2) * 64, Math.floor(number / 2) * 64, 64, 64]);
}

function rearDoor(M, f) {
  const { rearX: x, back: z } = f;
  box(M.door, x, .905, z - .105, .65, 1.45, .06);
  for (const s of [-1, 1]) box(M.trim, x + s * .365, .965, z - .045, .08, 1.57, .08);
  box(M.trim, x, 1.71, z - .045, .81, .08, .08);
  for (const dx of [-.195, 0, .195]) box(M.brass, x + dx, .9, z - .145, .018, 1.20, .014);
  box(M.brass, x - .21, .92, z - .17, .025, .20, .06);
  box(M.stone, x, .06, z - .10, .87, .12, .22);
  box(M.stone, x, .15, z - .06, .77, .06, .18);
  atlas(M.labels, x, 1.91, z - .009, .54, .135, [0, 64, 128, 32], '-z');
  box(M.dark, x + .55, 1.78, z - .065, .17, .18, .13);
  box(M.light, x + .55, 1.78, z - .14, .12, .12, .02);
}

function canopyAndSign(M, f, italian) {
  const { cx, bw, bd, front, right, cz, B } = f, y = B ? 2.215 : 2.015, w = bw + (B ? .45 : .20);
  if (B) {
    // Partition the original full-depth L outline into non-overlapping slabs.
    box(M.canopy, cx, y, front + .719, w, .13, 1.188);
    box(M.canopy, cx - .175, y, front + .05, bw + .10, .13, .15);
    box(M.canopy, right + .20, y, cz, .65, .13, bd + .25);
    for (const s of [-1, 1]) box(M.post, cx + s * (w / 2 - .10), 1.075, front + 1.225, .10, 2.15, .10);
  } else box(M.canopy, cx, y, front + .424, w, .13, .888);
  // Fine painted marks give an awning cadence without changing the solid slab.
  const count = Math.ceil(w / .42), edgeZ = front + (B ? 1.325 : .88);
  for (let i = 0; i < count; i++) box(M.trim, cx - w / 2 + (i + .5) * w / count, y - .012, edgeZ - .006, .065, .085, .012);
  const sy = B ? 2.705 : 2.545, sz = front + .395, bottom = sy - .375;
  for (const s of [-1, 1]) {
    box(M.post, cx + s * .57, (y + .065 + bottom) / 2, sz - .015, .045, bottom - y - .065, .055);
    if (B) box(M.dark, cx + s * .57, sy, front + .17, .035, .055, .34);
  }
  roundedBox(M.signBase, cx, sy, sz, 1.65, .75, .09, .012, { seg: 1, res: 10 });
  atlas(M.brand, cx, sy, sz + .052, 1.61, .71, [0, italian ? 128 : 0, 512, 128], '+z', 512, 256);
}

function barrel(M, f) {
  const x = f.cx - f.bw * .32, z = f.front + .58;
  // The original round wooden barrel and its two cream marker blocks stay.
  for (const dx of [-.18, .18]) box(M.wood, x + dx, .06, z, .10, .12, .39);
  cylinder(M.wood, x, .41, z, .305, .58, { seg: 12, res: 5, uv: 1 });
  for (const yy of [.16, .30, .59, .68]) cylinder(M.hoop, x, yy, z, .32, .035, { seg: 12, res: 5 });
  cylinder(M.post, x, .705, z, .30, .025, { seg: 12, res: 5 });
  for (const dz of [-.12, .12]) box(M.wood, x, .721, z + dz, .51, .006, .012);
  for (const s of [-1, 1]) box(M.trim, x + s * .53, .21, z, .25, .42, .28);
  box(M.brass, x + .316, .40, z + .05, .075, .035, .045);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .13 * scale, z, .14 * scale, .26 * scale, { seg: 8, res: 5 });
  cylinder(M.trim, x, .265 * scale, z, .149 * scale, .035 * scale, { seg: 8, caps: false, res: 5 });
  cylinder(M.soil, x, .282 * scale, z, .125 * scale, .014 * scale, { seg: 8, res: 5 });
  box(M.leaf, x, .38 * scale, z, .025, .20 * scale, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, center = [x + Math.cos(a) * .065 * scale, (.39 + i % 2 * .08) * scale, z + Math.sin(a) * .065 * scale];
    transform(box(i % 2 ? M.leafLight : M.leaf, ...center, .18 * scale, .07 * scale, .10 * scale), { rotY: i * 90, rotZ: i % 2 ? 25 : -25, about: center });
  }
}

function furniture(M, f, italian) {
  // A slatted waiting bench under the right display, clear of the entry.
  const x = f.wx[1], z = f.front + .40, width = Math.min(.94, f.ww * .85);
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .18, z, .055, .36, .25);
    box(M.dark, x + s * width * .36, .48, z - .09, .045, .38, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .385, z - .08 + i * .08, width, .05, .067);
  for (const yy of [.55, .66]) box(M.wood, x, yy, z - .11, width, .075, .035);
  plant(M, f.right - .18, f.front + .66, f.B ? 1.10 : .95);
  // Grounded menu easel between the doorway and bench; no lettering on glass.
  const ax = f.cx + .75, az = f.front + (f.B ? .97 : .61);
  box(M.wood, ax, .47, az, .42, .60, .06);
  atlas(M.labels, ax, .47, az + .037, .37, .54, [italian ? 128 : 0, 128, 128, 128]);
  for (const s of [-1, 1]) {
    box(M.wood, ax + s * .15, .12, az, .04, .24, .04);
    const p = box(M.wood, ax + s * .15, .22, az - .10, .04, .44, .04);
    transform(p, { rotX: 15, about: [ax + s * .15, .44, az - .04] });
    transform(p, { move: [0, -p.box.min[1], 0] });
  }
}

function restaurantDetails(M, f, row, italian) {
  if (!italian) {
    // A short noren hangs from the solid canopy directly over the real door.
    const top = f.B ? 2.15 : 1.95, drop = f.B ? .22 : .11, z = row.entrance.z + .035;
    for (const s of [-1, 1]) box(M.door, row.entrance.x + s * .205, top - drop / 2, z, .39, drop, .022);
    for (const s of [-1, 1]) box(M.trim, row.entrance.x + s * .205, top - drop * .55, z + .016, .05, drop * .48, .008);
    box(M.post, row.entrance.x, top - .008, z, .87, .025, .035);
  }
  // Herbs project from the existing window sill on small touching brackets.
  const x = f.B ? f.wx[1] : f.sideZ[1], y = f.B ? 3.035 : .49;
  if (f.B) {
    const z = f.front + .23;
    for (const dx of [-.24, .24]) box(M.dark, x + dx, y - .075, f.front + .16, .035, .09, .32);
    box(M.pot, x, y, z, .68, .14, .24);
    box(M.soil, x, y + .076, z, .62, .012, .19);
    for (const dx of [-.22, 0, .22]) box(dx ? M.leaf : M.leafLight, x + dx, y + .15, z + .05, .17, .14, .13);
  } else {
    for (const dz of [-.20, .20]) box(M.dark, f.right + .095, y - .075, x + dz, .19, .09, .035);
    box(M.pot, f.right + .125, y, x, .24, .14, .60);
    box(M.soil, f.right + .125, y + .076, x, .20, .012, .55);
    for (const dz of [-.18, 0, .18]) box(dz ? M.leaf : M.leafLight, f.right + .225, y + .15, x + dz, .04, .14, .15);
  }
}

function utilities(M, f) {
  // Bracketed condenser on the blind side, with insulated conduit and grille.
  const x = f.left - .105, z = f.cz + .17, y = f.B ? 2.94 : 1.87;
  box(M.trim, x, y, z, .21, .44, .66);
  cylinder(M.soil, x - .113, y, z - .10, .145, .016, { axis: 'x', seg: 10, res: 5 });
  cylinder(M.steel, x - .126, y, z - .10, .066, .012, { axis: 'x', seg: 8, res: 5 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .112, y + i * .057, z + .22, .014, .018, .15);
  for (const s of [-1, 1]) box(M.dark, f.left - .09, y - .25, z + s * .24, .22, .055, .045);
  box(M.trim, f.left - .018, y - .40, z + .23, .036, .50, .036);
  const top = f.B ? 4.21 : 2.61;
  for (const xx of [f.left + .10, f.right - .10]) {
    cylinder(M.pipe, xx, (top + .15) / 2, f.back - .037, .025, top - .15, { seg: 8, res: 5 });
    box(M.pipe, xx, top - .035, f.back - .085, .05, .07, .22);
    box(M.pipe, xx, .15, f.back - .065, .05, .07, .12);
    for (const yy of [.5, 1.65, ...(f.B ? [3.1] : [])]) box(M.steel, xx, yy, f.back - .035, .08, .04, .07);
  }
  // Two small kitchen recycling bins and their separate lids, against the rear.
  for (let i = 0; i < 2; i++) {
    const bx = f.cx + .7 + i * .40;
    box(i ? M.pot : M.signBase, bx, .24, f.back - .09, .30, .48, .18);
    box(M.dark, bx, .50, f.back - .09, .33, .04, .20);
    atlas(M.labels, bx, .27, f.back - .189, .25, .0625, [0, 96, 128, 32], '-z');
  }
}

export default async function makeShop(row, cuisine) {
  const B = row.h > 4, italian = cuisine === 'italian', f = form(row, B), materials = [], M = {};
  if (row.entrance?.nx !== 0 || row.entrance?.nz !== 1) throw new Error('Expected original +z restaurant entrance');
  const add = (key, color, extra = {}) => M[key] = materials.push({ name: key, color, ...extra }) - 1;
  add('wall', italian ? (B ? [.94, .77, .61, 1] : [.90, .80, .66, 1]) : (B ? [.94, .82, .61, 1] : [.8632, .7758, .6038, 1]));
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .5210, .4125, 1]);
  add('slate', SLATE); add('roof', [.98, .98, .98, 1], { texture: 3 });
  add('canopy', B ? [.48515, .15896, .08866, 1] : [.28315, .36625, .18116, 1]);
  add('door', italian ? (B ? [.24, .105, .105, 1] : [.115, .24, .20, 1]) : (B ? [.10, .185, .26, 1] : [.1384, .2623, .227, 1]));
  add('signBase', [.1384, .2623, .227, 1]); add('glass', GLASS);
  add('inner', rgba(P.butter)); add('curtain', rgba(P.cream));
  add('post', [.6172, .4020, .1651, 1]); add('wood', [1, 1, 1, 1], { texture: 2 });
  add('chimney', [1, 1, 1, 1], { texture: 4 }); add('hoop', rgba(P.brass, .67));
  add('brass', [.6584, .4397, .1470, 1]); add('dark', rgba(P.charcoal, .78));
  add('steel', rgba(P.steel, .60)); add('pipe', rgba(P.teal, .64));
  add('pot', rgba(P.clay, .90)); add('soil', rgba(P.charcoal, .47));
  add('leaf', rgba(P.sage, .66)); add('leafLight', rgba(P.mint, .77)); add('light', rgba(P.ivory));
  add('brand', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('display', [1, 1, 1, 1], { texture: 5 });
  const textures = await bundleTextures();

  const low = f.wx.map(x => ({ x, y: 1.155, w: f.ww, h: 1.08 }));
  const upper = B ? [f.wx[0], f.cx, f.wx[1]].map(x => ({ x, y: 3.555, w: .20 * f.bw, h: .62 })) : [];
  const side = f.sideZ.map(x => ({ x, y: 1.14, w: .65, h: .85 }));
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.inner, f.cx, .19, f.cz, f.bw - .24, .04, f.bd - .24);
  wall(M.wall, [f.cx, f.front - .09], f.bw, .18, f.top, .18,
    [...low, ...upper, { x: row.entrance.x, y: 1, w: .76, h: 1.64 }]);
  wall(M.wall, [f.cx, f.back + .09], f.bw, .18, f.top, .18, [{ x: f.rearX, y: .965, w: .67, h: 1.57 }]);
  wall(M.wall, [f.cz, f.right - .09], f.bd - .18, .18, f.top, .18, side, true);
  box(M.wall, f.left + .09, (.18 + f.top) / 2, f.cz, .18, f.top - .18, f.bd - .18);
  box(M.wall, f.cx, f.top - .045, f.cz, f.bw - .36, .09, f.bd - .36);
  low.forEach((o, i) => {
    window(M, f, o, false, (italian ? 2 : 0) + i);
    // Small shutter housings touch the facade below the unchanged canopy.
    box(M.trim, o.x, 1.82, f.front + .035, o.w + .17, .09, .13);
  });
  upper.forEach(o => window(M, f, o)); side.forEach(o => window(M, f, o, true));
  if (B) terrace(M, f, row); else hipRoof(M, f);
  entry(M, f, row, (italian ? 2 : 0) + (B ? 1 : 0)); rearDoor(M, f);
  canopyAndSign(M, f, italian); barrel(M, f); furniture(M, f, italian);
  restaurantDetails(M, f, row, italian); utilities(M, f);
  return { materials, textures, bake: { strength: .15 } };
}
