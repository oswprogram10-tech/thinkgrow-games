import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld232-art.mjs';

// Start with the reviewed bld202 plan rule, with the C06 A facade measured 2 cm farther back.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.325;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.15);
  const f = { cx, cz, bw, bd, wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    backDoor: cx - .29 * bw, sideZ: [cz - .27 * bd, cz + .22 * bd] };
  if (B) Object.assign(f, { uw: .2 * bw + .13, room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] });
  return f;
}
const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const normal = v => { const length = Math.hypot(...v); return v.map(x => x / length); };

function face(material, vertices, uv = 1) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]);
  const n = normal([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
  const axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1], indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[axes[0]] / uv, p[axes[1]] / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function hipRoof(M, f, height) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, x = f.cx, z = f.cz, e = 2.63, ridge = 3.33;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd];
  const bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, ridge, z], rr = [x + hw / 2, ridge, z];
  face(M.roof, [fl, fr, rr, rl], 1.5); face(M.roof, [br, bl, rl, rr], 1.5);
  face(M.roof, [bl, fl, rl], 1.5); face(M.roof, [fr, br, rr], 1.5);
  for (const s of [-1, 1]) {
    box(M.roofEdge, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.roofEdge, x + s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.roofEdge, x, ridge - .018, z, hw, .036, .065);
  // The chimney, not the hip ridge, determines the original A model's 3.53 m height.
  const chimneyX = f.cx - .3 * f.bw, chimneyZ = f.cz - .2 * f.bd;
  box(M.chimney, chimneyX, 3.075, chimneyZ, .25, .75, .3);
  box(M.trim, chimneyX, height - .04, chimneyZ, .37, .08, .4);
  box(M.roofEdge, chimneyX, 3.43, chimneyZ, .28, .04, .33);
}

function terrace(M, f, height) {
  box(M.roofEdge, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  // Original 10 cm parapets remain narrow, cream, and separate from the slate roof.
  for (const s of [-1, 1]) {
    box(M.upper, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
    box(M.upper, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const [x, z, w, d] = f.room, rw = w + .4, rd = d + .4, e = 4.95, ridge = 5.65;
  box(M.plinth, x, 4.22, z, w + .15, .16, d + .15);
  box(M.upper, x, 4.625, z, w, .65, d);
  const xl = x - rw / 2, xr = x + rw / 2, back = z - rd / 2, front = z + rd / 2;
  face(M.roof, [[xl, e, front], [xr, e, front], [xr, ridge, z], [xl, ridge, z]], 1.5);
  face(M.roof, [[xr, e, back], [xl, e, back], [xl, ridge, z], [xr, ridge, z]], 1.5);
  face(M.roofEdge, [[xl, e, back], [xl, 4.84, back], [xl, 4.84, front], [xl, e, front], [xl, ridge, z]]);
  face(M.roofEdge, [[xr, e, front], [xr, 4.84, front], [xr, 4.84, back], [xr, e, back], [xr, ridge, z]]);
  for (const s of [-1, 1]) box(M.roofEdge, x, 4.9, z + s * rd / 2, rw, .12, .09);
  cylinder(M.roofEdge, x, ridge, z, height - ridge, rw, { axis: 'x', seg: 8, res: 10 });
  box(M.door, x, 4.58, z + d / 2 + .013, .43, .43, .026);
  for (let i = 0; i < 4; i++) box(M.trim, x, 4.45 + i * .075, z + d / 2 + .035, .34, .026, .016);
}

function pane(M, x, y, z, w, h, facing = '+z', display) {
  const start = allParts().length;
  box(M.glass, 0, 0, .079, w - .13, h - .13, .024);
  if (display !== undefined) atlas(M.display, 0, 0, .095, w - .13, h - .13, '+z',
    [display % 2 * 128 + 1, Math.floor(display / 2) * 128 + 1, 126, 126]);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .0325), 0, .058, .065, h, .075);
    box(M.trim, 0, s * (h / 2 - .0325), .058, w - .13, .065, .075);
  }
  // A 3 mm separation from the pane prevents coplanar glass/frame streaks.
  box(M.trim, 0, 0, .118, .035, h - .13, .024);
  box(M.trim, 0, -.0475, .118, w - .13, .035, .024);
  box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
  if (display === undefined) {
    for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .115), .025, .097, .07, h - .17, .012);
  }
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function canopy(M, f, B, salad) {
  const front = f.cz + f.bd / 2, y = B ? 2.215 : 2.015, d = B ? 1.35 : .9;
  const w = f.bw + (B ? .45 : .2), z = front - (B ? .025 : .02) + d / 2;
  box(M.canopy, f.cx, y, z, w, .13, d);
  const count = Math.ceil(w / .43);
  for (let i = 0; i < count; i++) box(M.trim, f.cx - w / 2 + (i + .5) * w / count,
    y - .018, z + d / 2 - .005, .065, .08, .01);
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, z + d / 2 - .1, .1, 2.15, .1);
    // Trim only the hidden overlap so the two canopy tops never share a plane.
    const sideBack = f.cz - f.bd / 2 - .125, sideFront = front - .025;
    box(M.canopy, f.cx + f.bw / 2 + .2, y, (sideBack + sideFront) / 2, .65, .13, sideFront - sideBack);
  }
  const sy = B ? 2.705 : 2.545, sz = front + .395;
  for (const s of [-1, 1]) box(M.post, f.cx + s * .59, sy - .22, sz - .025, .035, .59, .035);
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .022, { seg: 1, res: 5 });
  atlas(M.sign, f.cx, sy, sz + .051, 1.55, .65, '+z', [0, salad ? 128 : 0, 512, 128], 512, 256);
}

function frontDoor(M, f, row, B, salad) {
  const { x, z, nx, nz } = row.entrance, front = f.cz + f.bd / 2;
  if (nx !== 0 || nz !== 1) throw Error('C06 shop entrance must face +z');
  const depth = z - front;
  // Short jamb returns join the original facade to the exact catalog entrance point.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .4, .94, front + depth / 2, .08, 1.52, depth);
    box(M.trim, x + s * .4, .94, z + .01, .08, 1.52, .08);
    box(M.door, x + s * .4, .97, front + depth * .51, .084, 1.14, depth * .68);
  }
  box(M.trim, x, 1.65, front + depth / 2, .88, .1, depth + .08);
  box(M.door, x, .88, z - .03, .72, 1.4, .06);
  for (const dx of [-.21, 0, .21]) box(M.brass, x + dx, .88, z + .01, .018, 1.2, .012);
  box(M.brass, x + .21, .9, z + .044, .028, .18, .04);
  box(M.plinth, x, .04, z + .035, .96, .08, .34);
  box(M.trim, x, .11, z - .025, .88, .06, .23);
  box(M.dark, x, .145, z + .035, .62, .01, .15);
  atlas(M.labels, x - .035, 1.35, z + .02, .44, .08, '+z', [0, 96, 256, 49]);
  box(M.dark, x, 1.79, z - .015, .22, .18, .12);
  box(M.lamp, x, 1.79, z + .052, .15, .105, .02);
  const underside = (B ? 2.215 : 2.015) - .065;
  box(M.dark, x, (1.88 + underside) / 2, z - .015, .035, underside - 1.88, .035);
  box(M.door, x + .61, 1.64, front + .018, .31, .17, .036);
  atlas(M.labels, x + .61, 1.64, front + .04, .28, .11, '+z', [B ? 128 : 0, salad ? 48 : 0, 128, 48]);
}

function rearDoor(M, f) {
  const x = f.backDoor, z = f.cz - f.bd / 2;
  for (const s of [-1, 1]) box(M.trim, x + s * .36, .94, z - .04, .07, 1.52, .08);
  box(M.trim, x, 1.665, z - .04, .79, .07, .08);
  box(M.door, x, .905, z - .105, .65, 1.45, .06);
  for (const dx of [-.21, 0, .21]) box(M.brass, x + dx, .905, z - .144, .018, 1.25, .012);
  box(M.brass, x - .21, .92, z - .18, .025, .17, .036);
  box(M.plinth, x, .06, z - .14, .87, .12, .21);
  box(M.trim, x, .15, z - .085, .76, .06, .16);
  atlas(M.labels, x, 1.9, z - .008, .62, .15, '-z', [0, 145, 256, 45]);
  box(M.dark, x + .56, 1.65, z - .057, .16, .21, .114);
  box(M.lamp, x + .56, 1.65, z - .121, .1, .13, .02);
}

function plant(M, x, z, scale = 1, floor = 0, herb = false) {
  cylinder(M.pot, x, floor + .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 10 });
  cylinder(M.trim, x, floor + .238 * scale, z, .14 * scale, .035 * scale, { seg: 8, res: 10 });
  box(M.dark, x, floor + .252 * scale, z, .16 * scale, .008, .16 * scale);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4, xx = x + Math.cos(a) * .075 * scale, zz = z + Math.sin(a) * .065 * scale;
    const yy = floor + (.36 + (i % 2) * .08) * scale;
    const stem = yy - floor - .24 * scale;
    box(M.leaf, xx, floor + .24 * scale + stem / 2, zz, .018 * scale, stem, .018 * scale);
    const p = roundedBox(i % 2 ? M.leaf : M.leafLight, xx, yy, zz, .15 * scale,
      (herb ? .12 : .085) * scale, .07 * scale, .02, { seg: 1, res: 10 });
    transform(p, { rotY: i * 42, rotZ: i % 2 ? 18 : -18, about: [xx, yy, zz] });
  }
}

function bench(M, x, z, w = 1) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .36, .19, z, .055, .38, .3);
    box(M.dark, x + s * w * .36, .51, z - .12, .04, .42, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .105 + i * .105, w, .055, .085);
  for (let i = 0; i < 2; i++) box(M.wood, x, .59 + i * .09, z - .13, w, .065, .035);
}

function cafeTable(M, f, salad) {
  const x = f.cx - .32 * f.bw, z = f.cz + f.bd / 2 + .575;
  cylinder(M.post, x, .075, z, .24, .15, { seg: 12, res: 10 });
  cylinder(M.post, x, .41, z, .32, .58, { seg: 12, res: 10 });
  for (const y of [.17, .63]) cylinder(M.wood, x, y, z, .325, .035, { seg: 12, res: 10 });
  cylinder(M.wood, x, .716, z, .32, .032, { seg: 12, res: 10 });
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .54, .125, z - .025, .22, .25, .24);
    box(M.wood, x + s * .54, .264, z - .025, .23, .028, .25);
  }
  if (salad) {
    cylinder(M.trim, x, .77, z, .13, .08, { seg: 8, res: 10 });
    for (let i = 0; i < 3; i++) box(i ? M.leaf : M.leafLight, x + (i - 1) * .06, .818, z, .075, .035, .13);
  } else {
    box(M.trim, x, .74, z, .29, .016, .2);
    face(M.bread, [[x - .1, .748, z + .065], [x + .1, .748, z + .065], [x, .9, z + .065]]);
    face(M.bread, [[x + .1, .748, z - .065], [x - .1, .748, z - .065], [x, .9, z - .065]]);
    face(M.cream, [[x, .9, z + .065], [x, .9, z - .065], [x - .1, .748, z - .065], [x - .1, .748, z + .065]]);
    face(M.cream, [[x + .1, .748, z + .065], [x + .1, .748, z - .065], [x, .9, z - .065], [x, .9, z + .065]]);
  }
}

function menu(M, f, salad) {
  const x = f.wx[1] - .68, z = f.cz + f.bd / 2 + .67;
  const angle = Math.PI / 15, cy = .35 * Math.cos(angle) + .0175 * Math.sin(angle);
  for (const s of [-1, 1]) {
    const p = box(M.wood, x, cy, z + s * .075, .46, .7, .035);
    transform(p, { rotX: -s * 12, about: [x, cy, z + s * .075] });
  }
  box(M.brass, x, .105, z, .39, .025, .28);
  cylinder(M.brass, x, cy + .35 * Math.cos(angle), z, .015, .49, { axis: 'x', seg: 8, res: 10 });
  const p = atlas(M.labels, x, cy + .035, z + .0955, .39, .26, '+z', [salad ? 128 : 0, 192, 128, 64]);
  transform(p, { rotX: -12, about: [x, cy, z + .075] });
}

function windowBox(M, f, x, salad) {
  const y = 3.17, z = f.cz + f.bd / 2 + .16, w = f.uw * .63;
  box(M.wood, x, y, z, w, .05, .2);
  box(M.pot, x, y + .07, z + .085, w, .12, .03);
  for (const s of [-1, 1]) {
    box(M.pot, x + s * (w / 2 - .015), y + .07, z, .03, .12, .17);
    box(M.dark, x + s * w * .32, y - .055, z - .08, .04, .11, .2);
  }
  box(M.dark, x, y + .115, z, w - .06, .015, .14);
  for (let i = -1; i <= 1; i++) {
    const xx = x + i * w * .28;
    box(M.leaf, xx, y + .18, z, .018, .14, .018);
    const p = box(i ? M.leaf : M.leafLight, xx, y + .2, z, .13, .065, .085);
    transform(p, { rotY: i * 27, rotZ: i * 15, about: [xx, y + .2, z] });
    if (!salad) box(i ? M.lamp : M.pot, xx, y + .267, z, .065, .055, .065);
  }
}

function provisions(M, f, salad) {
  const x = f.cx - f.bw / 2 - .03, z = f.cz + f.bd / 2 + .56;
  if (salad) {
    // A compact herb crate and slatted delivery box, tucked behind the barrel table.
    box(M.wood, x, .14, z, .34, .28, .29);
    for (let i = 0; i < 3; i++) box(M.post, x, .06 + i * .09, z + .151, .35, .045, .016);
    for (const dx of [-.09, .09]) plant(M, x + dx, z, .5, .28, true);
  } else {
    const yy = .06;
    box(M.wood, x, yy, z, .34, .12, .29);
    for (const s of [-1, 1]) {
      box(M.wood, x + s * .16, .19, z, .025, .24, .29);
      box(M.wood, x, .19, z + s * .132, .3, .24, .025);
    }
    for (let i = 0; i < 3; i++) {
      const xx = x - .09 + i * .09;
      const loaf = roundedBox(M.bread, xx, .33, z, .075, .42, .1, .025, { seg: 1, res: 10 });
      transform(loaf, { rotZ: (i - 1) * 9, about: [xx, .33, z] });
      for (let j = 0; j < 3; j++) box(M.cream, xx, .34 + j * .065, z + .053, .055, .014, .009);
    }
  }
}

function serviceDetails(M, f, row, salad) {
  const front = f.cz + f.bd / 2, back = f.cz - f.bd / 2, x = row.entrance.x + .61;
  roundedBox(M.door, x, 1.065, front + .055, .24, .3, .11, .018, { seg: 1, res: 10 });
  box(M.brass, x, 1.22, front + .07, .27, .035, .14);
  box(M.dark, x, 1.14, front + .116, .16, .025, .012);
  atlas(M.labels, x, 1.01, front + .117, .2, .085, '+z', [salad ? 128 : 0, 192, 128, 64]);
  // The meter and its conduit meet the rear wall; the glass face sits forward of the metal case.
  const mx = f.cx + .05;
  box(M.steel, mx, 1.38, back - .045, .23, .3, .09);
  box(M.door, mx, 1.41, back - .096, .16, .13, .012);
  box(M.trim, mx, 1.41, back - .105, .11, .085, .006);
  cylinder(M.pipe, mx, .78, back - .025, .018, .9, { seg: 6, res: 10 });
  for (const yy of [.4, .94]) box(M.dark, mx, yy, back - .029, .055, .025, .058);
}

function utilities(M, f, B) {
  const left = f.cx - f.bw / 2, back = f.cz - f.bd / 2, y = B ? 2.96 : 1.82, z = f.cz + .2;
  for (const s of [-1, 1]) box(M.dark, left - .105, y - .25, z + s * .23, .21, .04, .045);
  roundedBox(M.trim, left - .11, y, z, .2, .46, .66, .024, { seg: 1, res: 10 });
  cylinder(M.dark, left - .218, y, z - .08, .16, .016, { axis: 'x', seg: 12, res: 10 });
  cylinder(M.steel, left - .23, y, z - .08, .065, .012, { axis: 'x', seg: 8, res: 10 });
  for (let i = 0; i < 5; i++) box(M.steel, left - .22, y - .13 + i * .065, z + .225, .014, .02, .12);
  box(M.pipe, left - .035, y - .43, z + .27, .04, .48, .035);
  const top = B ? 4.24 : 2.63;
  for (const s of [-1, 1]) {
    const x = f.cx + s * (f.bw / 2 - .12);
    cylinder(M.pipe, x, (top + .16) / 2, back - .065, .033, top - .16, { seg: 8, res: 10 });
    for (let yy = .45; yy < top; yy += 1.1) box(M.dark, x, yy, back - .036, .085, .04, .072);
    cylinder(M.pipe, x, .16, back - .095, .033, .1, { axis: 'z', seg: 8, res: 10 });
  }
  for (let i = 0; i < 2; i++) {
    const x = f.cx + f.bw * .25 + i * .36;
    box(i ? M.leaf : M.door, x, .22, back - .115, .28, .44, .19);
    box(M.dark, x, .458, back - .115, .3, .035, .21);
    box(M.trim, x, .29, back - .215, .1, .065, .009);
  }
  if (B) {
    const x = f.cx + f.bw * .25, z = f.cz - .45;
    for (const s of [-1, 1]) box(M.steel, x + s * .16, 4.32, z, .065, .12, .3);
    cylinder(M.steel, x, 4.66, z, .245, .58, { seg: 10, res: 10 });
    for (const yy of [4.42, 4.87]) cylinder(M.pipe, x, yy, z, .255, .035, { seg: 10, res: 10 });
    cylinder(M.steel, x, 4.975, z, .265, .05, { seg: 10, res: 10 });
    box(M.pipe, x - .29, 4.49, z, .1, .04, .04);
    box(M.pipe, x - .34, 4.39, z, .04, .24, .04);
    box(M.trim, f.cx + .05, 4.35, f.cz + .65, .65, .18, .43);
    for (let i = 0; i < 4; i++) box(M.roofEdge, f.cx - .18 + i * .15, 4.448, f.cz + .65, .065, .016, .32);
  }
}

export async function makeShop(row, kind) {
  const B = row.h > 4, salad = kind === 'drive', f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.89, .77, .55, 1] : [.863, .776, .604, 1]);
  add('upper', B ? [.89, .77, .55, 1] : [.863, .776, .604, 1]);
  add('trim', [.947, .871, .708, 1]); add('cream', rgb(P.cream));
  add('plinth', [.578, .521, .413, 1]); add('brick', [1, 1, 1, 1], { texture: 5 });
  add('door', salad ? (B ? [.11, .26, .17, 1] : [.138, .29, .21, 1]) : (B ? [.11, .23, .25, 1] : [.138, .262, .227, 1]));
  add('glass', [.347, .624, .558, 1]); add('display', [1, 1, 1, 1], { texture: 2 });
  add('roof', [.122, .178, .202, 1], { texture: 4 }); add('roofEdge', [.122, .178, .202, 1]);
  add('canopy', B ? [.485, .159, .089, 1] : [.283, .366, .181, 1]);
  add('post', [.617, .402, .165, 1]); add('brass', [.658, .44, .147, 1]);
  add('chimney', [.509, .287, .202, 1]); add('steel', rgb(P.steel, .48));
  add('dark', rgb(P.charcoal, .38)); add('pipe', rgb(P.teal, .56));
  add('wood', [1, 1, 1, 1], { texture: 3 }); add('pot', rgb(P.clay, .82));
  add('leaf', rgb(P.sage, .42)); add('leafLight', rgb(P.mint, .59));
  add('curtain', rgb(salad ? P.sage : P.butter)); add('lamp', rgb(P.butter));
  add('bread', rgb(P.butter)); add('sign', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 });

  const front = f.cz + f.bd / 2, top = B ? 4.13 : 2.63;
  box(M.plinth, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (.18 + top) / 2, f.cz, f.bw, top - .18, f.bd);
  // Only the low skirt carries masonry detail; the main wall keeps the original flat warm hue.
  box(M.brick, f.cx, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.6 });
  if (B) terrace(M, f, row.h); else hipRoof(M, f, row.h);
  canopy(M, f, B, salad);
  for (let i = 0; i < 2; i++) pane(M, f.wx[i], 1.155, front + .012, f.ww, 1.21, '+z', (salad ? 2 : 0) + i);
  if (B) {
    for (const x of [f.wx[0], f.cx, f.wx[1]]) pane(M, x, 3.555, front + .012, f.uw, .75);
    for (const x of [f.wx[0], f.wx[1]]) windowBox(M, f, x, salad);
  }
  for (const z of f.sideZ) pane(M, f.cx + f.bw / 2 + .012, 1.14, z, .78, .98, '+x');
  frontDoor(M, f, row, B, salad); rearDoor(M, f); utilities(M, f, B);
  cafeTable(M, f, salad); bench(M, f.wx[1], front + .3, B ? 1.12 : 1);
  plant(M, f.cx + f.bw / 2 - .19, front + .64, .85, 0, salad);
  menu(M, f, salad); provisions(M, f, salad); serviceDetails(M, f, row, salad);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
