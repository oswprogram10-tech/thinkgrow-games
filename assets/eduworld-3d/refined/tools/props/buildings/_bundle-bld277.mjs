import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld277-art.mjs';

// Same plan grammar as the reviewed bld202 bundle, fitted to these originals.
// In particular, the catalogue entrance is in front of the wall, under the canopy.
function form(row, B) {
  const cx = B ? -.1375 : 0;
  const bw = row.w - (B ? .775 : .5), back = -row.d / 2 + .25;
  const front = row.entrance.z - (B ? .9 : .65), bd = front - back, cz = (front + back) / 2;
  return { cx, cz, bw, bd, front, back, left: cx - bw / 2, right: cx + bw / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    uw: .2 * bw + .13, sideZ: [cz - .27 * bd, cz + .22 * bd],
    room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}
const rgb = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const unit = v => { const n = Math.hypot(...v); return v.map(x => x / n); };
function face(material, vertices, uv = 1) {
  const [a, b, c] = vertices, u = b.map((v, k) => v - a[k]), v = c.map((v, k) => v - a[k]);
  const n = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))), axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const indices = []; for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[axes[0]] / uv, p[axes[1]] / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(p); return p;
}
function atlas(material, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}
function leaf(material, x, y, z, rx, ry, rz) {
  const vertices = [[x - rx, y, z], [x, y - ry, z], [x + rx, y, z], [x, y + ry, z], [x, y, z + rz], [x, y, z - rz]];
  for (const tip of [4, 5]) for (let i = 0; i < 4; i++) face(material, tip === 4 ? [vertices[i], vertices[(i + 1) % 4], vertices[tip]] : [vertices[(i + 1) % 4], vertices[i], vertices[tip]]);
}
function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.pot, x, floor + .125 * scale, z, .135 * scale, .25 * scale, { seg: 8, res: 10 });
  cylinder(M.trim, x, floor + .245 * scale, z, .145 * scale, .035 * scale, { seg: 8, res: 10 });
  box(M.wood, x, floor + .34 * scale, z, .022, .24 * scale, .022);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    leaf(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .075 * scale, floor + (.36 + i * .035) * scale, z + Math.sin(a) * .075 * scale, .12 * scale, .105 * scale, .08 * scale);
  }
}
function hipRoof(M, f, h) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, x = f.cx, z = f.cz, e = 2.63;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd], bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, h - .02, z], rr = [x + hw / 2, h - .02, z];
  face(M.roof, [fl, fr, rr, rl], 1.4); face(M.roof, [br, bl, rl, rr], 1.4);
  face(M.roof, [bl, fl, rl], 1.4); face(M.roof, [fr, br, rr], 1.4);
  for (const s of [-1, 1]) {
    box(M.roofEdge, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.roofEdge, x + s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.roofEdge, x, h - .02, z, hw, .04, .07);
}
function gabledRoom(M, f, h) {
  const [x, z, w, d] = f.room, rw = w + .4, rd = d + .4, e = 4.95, ridge = 5.65;
  box(M.plinth, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  const xl = x - rw / 2, xr = x + rw / 2, back = z - rd / 2, front = z + rd / 2;
  face(M.roof, [[xl, e, front], [xr, e, front], [xr, ridge, z], [xl, ridge, z]], 1.3);
  face(M.roof, [[xr, e, back], [xl, e, back], [xl, ridge, z], [xr, ridge, z]], 1.3);
  face(M.roofEdge, [[xl, e, back], [xl, 4.85, back], [xl, 4.85, front], [xl, e, front], [xl, ridge, z]]);
  face(M.roofEdge, [[xr, e, front], [xr, 4.85, front], [xr, 4.85, back], [xr, e, back], [xr, ridge, z]]);
  for (const s of [-1, 1]) box(M.roofEdge, x, 4.9, z + s * rd / 2, rw, .12, .09);
  cylinder(M.roofEdge, x, h - .05, z, .05, rw, { axis: 'x', seg: 8, res: 10 });
  // A full-height rooftop room retains the original box and left-right gable.
  box(M.door, x, 4.61, z + d / 2 + .012, .48, .42, .024);
  for (let i = 0; i < 4; i++) box(M.trim, x, 4.48 + .075 * i, z + d / 2 + .031, .37, .025, .016);
}
function window(M, x, y, z, w, h, facing = '+z', display) {
  const first = allParts().length;
  // Original opaque green glass stays flat. Small displays sit in its framed recess.
  box(M.glass, 0, 0, .065, w - .13, h - .13, .024);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
    box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
  }
  box(M.trim, 0, h / 2 + .055, .035, w + .055, .065, .07);
  if (display) display(w - .22);
  else {
    for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .115), .02, .087, .07, h - .17, .012);
    box(M.pot, w * .24, -h / 2 + .12, .091, .12, .12, .02);
    leaf(M.leaf, w * .24, -h / 2 + .23, .092, .09, .09, .012);
  }
  box(M.trim, 0, 0, .11, .035, h - .13, .024);
  box(M.trim, 0, -.0475, .11, w - .13, .035, .024);
  box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  for (const p of allParts().slice(first)) transform(p, { rotY, move: [x, y, z] });
}
function photoDisplay(M, width, alternate) {
  box(M.wood, 0, -.29, .087, width, .03, .03);
  if (!alternate) {
    box(M.cream, -.17 * width, -.15, .092, .27 * width, .24, .022);
    box(M.clay, -.17 * width, .025, .091, .17 * width, .11, .021);
    box(M.trim, -.17 * width, .105, .093, .065, .05, .018);
    box(M.navy, .25 * width, -.12, .093, .25 * width, .28, .023);
    cylinder(M.brass, .25 * width, -.1, .11, .075, .014, { axis: 'z', seg: 10, res: 10 });
  } else {
    for (let i = 0; i < 3; i++) {
      const xx = (i - 1) * width * .27;
      box([M.clay, M.lilac, M.mint][i], xx, -.15, .093, .18 * width, .25, .022);
      box(M.cream, xx, -.12, .109, .10 * width, .06, .009);
    }
  }
  atlas(M.screens, 0, .28, .091, Math.min(.54, width * .55), .29, '+z', [alternate ? 128 : 0, 0, 128, 128]);
}
function editDisplay(M, width, alternate) {
  box(M.wood, 0, -.23, .09, width, .035, .033);
  const mw = width * .64;
  box(M.dark, -.06 * width, -.025, .09, mw, .3, .027);
  atlas(M.screens, -.06 * width, -.025, .109, mw - .035, .255, '+z', [0, 128, 256, 128]);
  box(M.dark, -.06 * width, -.19, .09, .035, .055, .025);
  for (const s of [-1, 1]) {
    box(M.navy, s * width * .41, -.12, .09, .1, .19, .025);
    cylinder(M.brass, s * width * .41, -.12, .109, .029, .009, { axis: 'z', seg: 8, res: 10 });
  }
  for (let i = 0; i < 3; i++) box([M.lilac, M.clay, M.mint][i], (i - 1) * width * .23, .31, .09, width * .18, alternate ? .2 : .13, .022);
  box(M.wood, 0, .22, .089, width, .027, .03);
}
function entry(M, f, row, B, editing) {
  const { x, z } = row.entrance, y0 = .15, h = B ? 1.86 : 1.7, depth = z - f.front, yc = y0 + h / 2;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .425, yc, f.front + depth / 2, .07, h, depth);
    box(M.trim, x + s * .425, yc, z + .012, .07, h, .075);
    box(M.door, x + s * .425, yc + .08, f.front + depth * .55, .075, h * .66, depth * .65);
  }
  box(M.trim, x, y0 + h - .035, f.front + depth / 2, .92, .07, depth + .075);
  box(M.door, x, yc - .02, z - .0275, .78, h - .12, .055);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .18, yc + .18, z + .008, .24, .51, .016);
    box(M.brass, x + s * .29, yc - .03, z + .023, .018, h - .32, .014);
  }
  box(M.brass, x + .28, .9, z + .055, .025, .22, .025);
  for (const yy of [.8, 1]) box(M.brass, x + .28, yy, z + .035, .025, .025, .04);
  box(M.plinth, x, .04, z - .02, .99, .08, .36);
  box(M.trim, x, .105, z - .075, .91, .05, .25);
  box(M.dark, x, .134, z + .01, .66, .008, .12);
  atlas(M.labels, x - .05, .58, z + .004, .45, .075, '+z', [0, 80, 256, 46]);
  box(M.brass, x + .6, 1.68, f.front + .065, .14, .2, .13);
  box(M.lamp, x + .6, 1.68, f.front + .144, .105, .135, .04);
  box(M.dark, x + .6, 1.79, f.front + .1, .18, .03, .19);
  atlas(M.labels, x - .6, 1.7, f.front + .007, .29, .105, '+z', [B ? 128 : 0, editing ? 40 : 0, 128, 40]);
}
function rearDoor(M, f) {
  const z = f.back, x = f.cx - .29 * f.bw;
  // The service entrance has separate frame rails, a real leaf, hardware and two steps.
  for (const s of [-1, 1]) box(M.trim, x + s * .38, .965, z - .04, .05, 1.57, .08);
  box(M.trim, x, 1.725, z - .04, .81, .05, .08);
  box(M.door, x, .905, z - .105, .65, 1.45, .06);
  for (const dx of [-.21, 0, .21]) box(M.brass, x + dx, .9, z - .145, .018, 1.25, .012);
  box(M.brass, x - .2, .9, z - .173, .026, .16, .036);
  box(M.plinth, x, .05, z - .13, .88, .1, .23);
  box(M.trim, x, .14, z - .08, .76, .08, .16);
  atlas(M.labels, x, 1.92, z - .007, .56, .14, '-z', [0, 125, 256, 40]);
  box(M.dark, x + .6, 1.67, z - .055, .16, .22, .11);
  box(M.lamp, x + .6, 1.67, z - .124, .1, .14, .028);
  box(M.door, x + .6, 1.11, z - .061, .28, .27, .122);
  box(M.brass, x + .6, 1.2, z - .128, .16, .014, .012);
  box(M.trim, x + .6, 1.26, z - .076, .31, .035, .15);
}
function camera(M, x, y, z) {
  roundedBox(M.trim, x, y, z, .5, .3, .035, .015, { seg: 1, res: 10 });
  box(M.trim, x - .125, y + .18, z, .15, .065, .035);
  cylinder(M.door, x + .025, y, z + .04625, .115, .0575, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.glass, x + .025, y, z + .095, .065, .04, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.lamp, x + .045, y + .025, z + .113, .018, .004, { axis: 'z', seg: 8, res: 10 });
}
function scissorRing(material, x, y, z, radius, inner, thickness) {
  // The kit's cylinder has no implemented inner-radius geometry; make a true hole.
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2, b = (i + 1) / 10 * Math.PI * 2;
    const p = (r, angle, dz) => [x + Math.cos(angle) * r, y + Math.sin(angle) * r, z + dz];
    const oa = p(radius, a, thickness / 2), ob = p(radius, b, thickness / 2), ia = p(inner, a, thickness / 2), ib = p(inner, b, thickness / 2);
    const ba = p(radius, a, -thickness / 2), bb = p(radius, b, -thickness / 2), ja = p(inner, a, -thickness / 2), jb = p(inner, b, -thickness / 2);
    face(material, [oa, ob, ib, ia]); face(material, [bb, ba, ja, jb]);
    face(material, [ob, oa, ba, bb]); face(material, [ia, ib, jb, ja]);
  }
}
function landmark(M, f, row, editing) {
  const x = f.cx - .32 * f.bw, z = f.front + .58;
  for (const s of [-1, 1]) box(M.dark, x + s * .37, .06, z, .065, .12, .33);
  box(M.wood, x, .43, z, 1, .66, .45);
  box(M.brass, x, .77, z, 1.04, .04, .47);
  for (const xx of [-.26, .26]) {
    box(M.door, x + xx, .43, z + .231, .44, .47, .012);
    box(M.brass, x + xx, .58, z + .247, .11, .018, .02);
  }
  atlas(M.labels, x, .25, z + .24, .65, .11, '+z', [editing ? 128 : 0, 168, 128, 64]);
  if (!editing) {
    box(M.dark, x, .795, f.front + .72, .065, .05, .31);
    camera(M, x, .965, f.front + .86);
  } else {
    const zz = Math.min(row.d / 2, f.front + .895);
    box(M.dark, x, .8, f.front + .72, .06, .11, .35);
    box(M.door, x, .975, zz - .032, .44, .55, .024);
    for (const s of [-1, 1]) {
      const p = box(M.trim, x, 1.045, zz - .01, .045, .35, .02);
      transform(p, { rotZ: s * 29, about: [x, .975, zz - .01] });
      scissorRing(M.trim, x + s * .085, .835, zz - .01, .065, .032, .02);
    }
    cylinder(M.brass, x, .975, zz - .005, .025, .01, { axis: 'z', seg: 8, res: 10 });
  }
}
function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .35, .19, z, .055, .38, .28);
    box(M.dark, x + s * width * .35, .54, z - .12, .035, .43, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .1 + i * .1, width, .05, .08);
  for (let i = 0; i < 2; i++) box(M.wood, x, .6 + i * .1, z - .12, width, .07, .035);
}
function windowPlanter(M, f, z, alternate) {
  // Keep the entire assembly inside the original 25 cm roof overhang.
  for (const s of [-1, 1]) box(M.dark, f.right + .06, .38, z + s * .2, .12, .04, .035);
  box(M.wood, f.right + .125, .48, z, .19, .18, .59);
  box(M.dark, f.right + .125, .575, z, .16, .01, .55);
  for (let i = 0; i < 3; i++) {
    const zz = z + (i - 1) * .17;
    box(M.leaf, f.right + .14, .61, zz, .015, .075, .015);
    leaf(i % 2 ? M.leafLight : M.leaf, f.right + .14, .66, zz, .06, .1, .085);
    leaf(alternate ? M.lilac : M.clay, f.right + .18, .74, zz, .035, .035, .04);
  }
  box(M.brass, f.right + .225, .48, z, .014, .025, .47);
}
function utilities(M, f, B) {
  const z = f.cz + .18, y = B ? 2.96 : 1.78;
  for (const s of [-1, 1]) box(M.dark, f.left - .11, y - .25, z + s * .24, .22, .04, .04);
  roundedBox(M.trim, f.left - .12, y, z, .21, .46, .69, .02, { seg: 1, res: 10 });
  cylinder(M.dark, f.left - .233, y, z - .1, .155, .012, { axis: 'x', seg: 12, res: 10 });
  cylinder(M.steel, f.left - .24, y, z - .1, .067, .012, { axis: 'x', seg: 8, res: 10 });
  for (let i = 0; i < 5; i++) box(M.steel, f.left - .234, y - .14 + i * .07, z + .21, .012, .022, .16);
  box(M.trim, f.left - .03, y - .4, z + .29, .06, .42, .035);
  const top = B ? 4.25 : 2.62;
  for (const s of [-1, 1]) {
    const x = f.cx + s * (f.bw / 2 - .12);
    cylinder(M.pipe, x, (top + .15) / 2, f.back - .065, .032, top - .15, { seg: 8, res: 10 });
    box(M.pipe, x, top - .025, f.back - .14, .064, .05, .16);
    for (let yy = .48; yy < top; yy += 1.12) box(M.dark, x, yy, f.back - .035, .085, .035, .07);
    cylinder(M.pipe, x, .15, f.back - .09, .032, .1, { axis: 'z', seg: 8, res: 10 });
  }
  for (let i = 0; i < 2; i++) {
    const x = f.cx + .23 * f.bw + i * .37;
    box(i ? M.sage : M.navy, x, .22, f.back - .115, .28, .44, .19);
    box(M.dark, x, .46, f.back - .115, .31, .04, .21);
    atlas(M.labels, x, .27, f.back - .216, .2, .05, '-z', [0, 234, 128, 22]);
  }
  if (B) {
    const x = f.cx + .26 * f.bw, z = f.cz - .3;
    box(M.dark, x, 4.31, z, .58, .1, .58);
    cylinder(M.steel, x, 4.65, z, .255, .58, { seg: 10, res: 10 });
    for (const yy of [4.4, 4.88]) cylinder(M.pipe, x, yy, z, .269, .035, { seg: 10, res: 10 });
    cylinder(M.steel, x, 4.965, z, .28, .045, { seg: 10, res: 10 });
    box(M.pipe, x + .31, 4.49, z, .12, .035, .035);
    box(M.pipe, x + .35, 4.38, z, .035, .24, .035);
  } else {
    const x = f.cx + .75, z = f.cz - .8;
    box(M.roofEdge, x, 2.97, z, .3, .24, .28);
    box(M.steel, x, 3.105, z, .37, .035, .35);
  }
}
export async function makeStudio(row, editing) {
  const B = row.h > 4, f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]); add('plinth', [.79, .71, .55, 1]);
  add('brick', [1, 1, 1, 1], { texture: 5 });
  add('door', B ? (editing ? [.18, .14, .29, 1] : [.12, .205, .31, 1]) : [.13843, .26225, .22697, 1]);
  add('glass', [.34670, .62396, .55834, 1]);
  add('roof', [.12214, .17789, .20156, 1], { texture: 2 }); add('roofEdge', [.12214, .17789, .20156, 1]);
  add('canopy', B ? [.48515, .15896, .08866, 1] : [.28315, .36625, .18116, 1]);
  add('post', [.61721, .40198, .16513, 1]); add('brass', rgb(P.brass, .77));
  add('steel', rgb(P.steel, .52)); add('pipe', rgb(P.teal, .56)); add('dark', rgb(P.charcoal, .42));
  add('wood', [1, 1, 1, 1], { texture: 3 }); add('pot', rgb(P.clay, .8));
  add('leaf', rgb(P.sage, .4)); add('leafLight', rgb(P.mint, .58)); add('curtain', rgb(editing ? P.lilac : P.peach));
  for (const c of ['cream', 'clay', 'lilac', 'mint', 'navy', 'sage']) add(c, rgb(P[c]));
  add('lamp', rgb(P.butter)); add('sign', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 }); add('screens', [1, 1, 1, 1], { texture: 4 });

  box(M.plinth, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, B ? 2.155 : 1.405, f.cz, f.bw, B ? 3.95 : 2.45, f.bd);
  box(M.brick, f.cx, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.4 });
  if (B) {
    box(M.roofEdge, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
    for (const s of [-1, 1]) {
      box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
      box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
    }
    gabledRoom(M, f, row.h);
  } else hipRoof(M, f, row.h);

  const canopyY = B ? 2.215 : 2.015, cd = B ? 1.35 : .9, cw = f.bw + (B ? .45 : .2), cz = f.front - (B ? .025 : .02) + cd / 2;
  box(M.canopy, f.cx, canopyY, cz, cw, .13, cd);
  const stripes = Math.ceil(cw / .45);
  for (let i = 0; i < stripes; i++) box(M.trim, f.cx - cw / 2 + (i + .5) * cw / stripes, canopyY - .01, cz + cd / 2 - .005, .055, .08, .01);
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (cw / 2 - .1), 1.075, cz + cd / 2 - .1, .1, 2.15, .1);
    box(M.canopy, f.right + .2, canopyY, f.cz, .65, .13, f.bd + .25);
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + .395;
  // The sign remains an upright panel above the solid canopy, in front of the eave.
  for (const s of [-1, 1]) box(M.post, f.cx + s * .61, sy - .23, sz - .04, .04, .57, .04);
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .02, { seg: 1, res: 10 });
  atlas(M.sign, f.cx, sy, sz + .05, 1.57, .65, '+z', [B ? 256 : 0, editing ? 128 : 0, 256, 128], 512, 256);
  for (let i = 0; i < 2; i++) window(M, f.wx[i], 1.155, f.front + .012, f.ww, 1.21, '+z', width => editing ? editDisplay(M, width, !!i) : photoDisplay(M, width, !!i));
  if (B) for (const x of [f.wx[0], f.cx, f.wx[1]]) window(M, x, 3.555, f.front + .012, f.uw, .75);
  for (let i = 0; i < f.sideZ.length; i++) {
    const z = f.sideZ[i];
    window(M, f.right + .012, 1.14, z, .78, .98, '+x');
    windowPlanter(M, f, z, editing || !!i);
  }
  entry(M, f, row, B, editing); rearDoor(M, f); landmark(M, f, row, editing); utilities(M, f, B);
  bench(M, f.wx[1], f.front + .52, Math.min(1.05, f.ww * .8));
  plant(M, f.left + .23, f.front + .4, B ? .95 : .8);
  plant(M, f.right - .21, f.front + .62, .7);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
