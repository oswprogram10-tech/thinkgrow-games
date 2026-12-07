import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld276-art.mjs';

// Adapted from the reviewed bld202 plan. The entrance and rear hip/parapet edge
// determine each row's depth: the two A shops have different body centres.
function form(row, B) {
  const cx = row.entrance.x, bw = row.w - (B ? .775 : .5);
  const front = row.entrance.z - (B ? .9 : .65), back = -row.d / 2 + .25;
  const bd = front - back, cz = (front + back) / 2;
  return { cx, cz, bw, bd, front, back, wx: [cx - .32 * bw, cx + .31 * bw],
    ww: .22 * bw + .13, uw: .2 * bw + .13, sideZ: [cz - .27 * bd, cz + .22 * bd],
    backDoor: cx - .29 * bw, room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}

const rgb = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const normal = v => { const n = Math.hypot(...v); return v.map(x => x / n); };

function face(material, vertices, uv = 1) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, k) => v - a[k]), v = c.map((n, k) => n - a[k]);
  const n = normal([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))), axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[axes[0]] / uv, p[axes[1]] / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(p);
  return p;
}

function ellipsoid(material, x, y, z, rx, ry, rz, seg = 6) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let r = 1; r < 4; r++) {
    const a = -Math.PI / 2 + r * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      normals.push(...normal([n[0] / rx, n[1] / ry, n[2] / rz])); uvs.push(j / seg, r / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, 1 + j, 2 + j);
    for (let r = 0; r < 2; r++) {
      const k = 1 + r * (seg + 1) + j;
      indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
    }
    const k = 1 + 2 * (seg + 1) + j; indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function hipRoof(M, f, height) {
  const hw = (f.bw + .5) / 2, hd = (f.bd + .5) / 2, x = f.cx, z = f.cz, e = 2.63;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd], bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, height, z], rr = [x + hw / 2, height, z];
  face(M.roof, [fl, fr, rr, rl], 1.4); face(M.roof, [br, bl, rl, rr], 1.4);
  face(M.roof, [bl, fl, rl], 1.4); face(M.roof, [fr, br, rr], 1.4);
  for (const s of [-1, 1]) {
    box(M.roofEdge, x, 2.63, z + s * (hd - .04), hw * 2, .12, .08);
    box(M.roofEdge, x + s * (hw - .04), 2.63, z, .08, .12, hd * 2 - .16);
  }
  box(M.roofEdge, x, height - .018, z, hw, .036, .065);
  // A flashed low vent is seated on the back slope, below the original ridge.
  const vx = x + .64, vz = z - .65, vy = height - (height - e) * .65 / hd;
  const flashing = box(M.roofEdge, vx, vy + .006, vz, .36, .018, .36);
  transform(flashing, { rotX: -Math.atan2(height - e, hd) * 180 / Math.PI, about: [vx, vy + .006, vz] });
  cylinder(M.pipe, vx, vy + .07, vz, .085, .16, { seg: 8, res: 5 });
  box(M.steel, vx, vy + .17, vz, .28, .04, .26);
}

function gabledRoom(M, f, height) {
  const [x, z, w, d] = f.room, rw = w + .4, rd = d + .4, e = 4.95, ridge = 5.65;
  box(M.plinth, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  const xl = x - rw / 2, xr = x + rw / 2, b = z - rd / 2, fr = z + rd / 2;
  face(M.roof, [[xl, e, fr], [xr, e, fr], [xr, ridge, z], [xl, ridge, z]], 1.4);
  face(M.roof, [[xr, e, b], [xl, e, b], [xl, ridge, z], [xr, ridge, z]], 1.4);
  face(M.roofEdge, [[xl, e, b], [xl, 4.85, b], [xl, 4.85, fr], [xl, e, fr], [xl, ridge, z]]);
  face(M.roofEdge, [[xr, e, fr], [xr, 4.85, fr], [xr, 4.85, b], [xr, e, b], [xr, ridge, z]]);
  for (const s of [-1, 1]) box(M.roofEdge, x, 4.9, z + s * (rd / 2 + .0225), rw, .12, .045);
  cylinder(M.roofEdge, x, ridge, z, height - ridge, rw, { axis: 'x', seg: 8, res: 5 });
  box(M.door, x, 4.59, z + d / 2 + .012, .43, .4, .024);
  for (let i = 0; i < 4; i++) box(M.trim, x, 4.46 + i * .075, z + d / 2 + .033, .34, .025, .018);
}

function pane(M, x, y, z, w, h, facing = '+z', display) {
  const start = allParts().length;
  // Flat original green glass, with the 65 mm frame and 35 mm mullions retained.
  box(M.glass, 0, 0, .052, w - .13, h - .13, .024);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .0325), 0, .06, .065, h, .09);
    box(M.trim, 0, s * (h / 2 - .0325), .06, w - .13, .065, .09);
  }
  box(M.trim, 0, 0, .122, .035, h - .13, .026);
  box(M.trim, 0, -.0475, .122, w - .13, .035, .026);
  box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
  if (display) display(w - .22);
  else {
    for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .115), .025, .079, .07, h - .17, .018);
    box(M.pot, w * .23, -h / 2 + .13, .077, .13, .13, .025);
    ellipsoid(M.leaf, w * .23, -h / 2 + .25, .08, .095, .11, .022);
  }
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function printDisplay(M, width, rolls) {
  box(M.wood, 0, -.32, .081, width, .035, .045);
  if (!rolls) {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * width * .29, w = width * .24;
      box(M.cream, x, .08, .078, w, .57, .02);
      box([M.blush, M.sky, M.butter][i], x, .16, .092, w * .78, .29, .008);
      for (let j = 0; j < 2; j++) box(M.navy, x, -.06 - j * .055, .093, w * (.73 - j * .13), .018, .009);
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * width * .22;
      box([M.mint, M.blush, M.sky, M.butter][i], x, -.06, .08, width * .16, .48, .024);
      box(M.cream, x, -.06, .098, width * .16, .08, .01);
    }
    box(M.dark, 0, .32, .079, width * .76, .12, .025);
    box(M.cream, 0, .32, .097, width * .65, .04, .008);
  }
}

function portrait(M, x, y, w, h, outfit) {
  box(M.wood, x, y, .081, w, h, .025);
  box(M.cream, x, y, .097, w - .04, h - .04, .012);
  box(M.sky, x, y + .015, .108, w - .085, h - .09, .008);
  ellipsoid(outfit, x, y - h * .2, .119, w * .26, h * .19, .007);
  ellipsoid(M.skin, x, y + h * .09, .12, w * .16, h * .16, .008);
  ellipsoid(M.dark, x, y + h * .2, .124, w * .165, h * .07, .005);
}

function photoDisplay(M, width, family) {
  box(M.wood, 0, -.32, .081, width, .035, .045);
  if (!family) {
    portrait(M, -width * .23, .05, width * .37, .55, M.navy);
    portrait(M, width * .23, .05, width * .37, .55, M.blush);
  } else {
    box(M.wood, 0, .06, .078, width * .88, .57, .024);
    box(M.cream, 0, .06, .095, width * .88 - .045, .525, .012);
    box(M.mint, 0, .06, .108, width * .88 - .085, .48, .008);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * width * .22, y = i === 1 ? -.06 : .025;
      ellipsoid([M.navy, M.butter, M.blush][i], x, y - .095, .119, width * .105, .11, .007);
      ellipsoid(M.skin, x, y + .09, .12, .065, .085, .008);
      ellipsoid(M.dark, x, y + .15, .124, .066, .033, .005);
    }
  }
}

function entry(M, f, row, B, photo) {
  const { x, z } = row.entrance, height = B ? 1.96 : 1.77, y0 = .14, yc = y0 + height / 2, depth = z - f.front;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .425, yc, f.front + depth / 2, .07, height, depth);
    box(M.trim, x + s * .425, yc, z + .013, .07, height, .08);
    box(M.door, x + s * .425, yc + .12, f.front + depth * .55, .076, height * .62, depth * .63);
  }
  box(M.trim, x, y0 + height - .035, f.front + depth / 2, .92, .07, depth + .08);
  box(M.door, x, yc - .025, z - .028, .78, height - .12, .056);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .18, yc + .25, z + .008, .24, height * .38, .016);
    box(M.brass, x + s * .29, yc - .02, z + .017, .018, height - .32, .014);
  }
  box(M.brass, x + .29, .89, z + .044, .025, .25, .025);
  for (const yy of [.8, .98]) box(M.brass, x + .29, yy, z + .025, .025, .022, .05);
  box(M.plinth, x, .04, z + .04, .99, .08, .34);
  box(M.trim, x, .105, z - .055, .91, .05, .25);
  box(M.trim, x, .1525, z - .025, .83, .045, .08);
  box(M.dark, x, .134, z + .025, .64, .008, .14);
  atlas(M.labels, x - .1, .66, z + .007, .39, .075, '+z', [0, 96, 256, 49]);
  box(M.brass, x + .59, 1.62, f.front + .07, .14, .2, .14);
  box(M.lamp, x + .59, 1.62, f.front + .151, .105, .135, .04);
  box(M.dark, x + .59, 1.735, f.front + .11, .18, .035, .18);
  atlas(M.labels, x - .59, 1.65, f.front + .008, .3, .12, '+z', [B ? 128 : 0, photo ? 48 : 0, 128, 48]);
}

function rearDoor(M, f) {
  const z = f.back, x = f.backDoor;
  for (const s of [-1, 1]) box(M.trim, x + s * .38, .965, z - .04, .05, 1.57, .08);
  box(M.trim, x, 1.725, z - .04, .81, .05, .08);
  box(M.door, x, .905, z - .104, .65, 1.45, .06);
  for (const dx of [-.21, 0, .21]) box(M.brass, x + dx, .9, z - .143, .018, 1.25, .012);
  box(M.brass, x - .2, .9, z - .17, .028, .16, .04);
  box(M.plinth, x, .06, z - .14, .88, .12, .21);
  box(M.trim, x, .15, z - .08, .76, .06, .16);
  atlas(M.labels, x, 1.91, z - .008, .57, .14, '-z', [0, 145, 256, 45]);
  box(M.dark, x + .61, 1.65, z - .058, .17, .23, .116);
  box(M.lamp, x + .61, 1.65, z - .125, .11, .15, .018);
}

function plant(M, x, z, size = 1) {
  cylinder(M.pot, x, .13 * size, z, .14 * size, .26 * size, { seg: 8, res: 5 });
  cylinder(M.trim, x, .255 * size, z, .15 * size, .045 * size, { seg: 8, res: 5 });
  box(M.wood, x, .39 * size, z, .025, .3 * size, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4;
    ellipsoid(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .07 * size, (.42 + i % 2 * .09) * size,
      z + Math.sin(a) * .055 * size, .12 * size, .12 * size, .08 * size);
  }
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .19, z, .065, .38, .3);
    box(M.dark, x + s * width * .36, .53, z - .12, .045, .45, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .11 + i * .105, width, .055, .085);
  for (let i = 0; i < 2; i++) box(M.wood, x, .6 + i * .1, z - .13, width, .075, .035);
}

function windowBox(M, x, z, width) {
  for (const s of [-1, 1]) box(M.dark, x + s * width * .3, 3.015, z + .06, .045, .16, .12);
  box(M.pot, x, 3.035, z + .12, width, .18, .18);
  box(M.wood, x, 3.129, z + .12, width - .045, .008, .135);
  for (let i = 0; i < 3; i++) {
    const px = x + (i - 1) * width * .29;
    ellipsoid(M.leaf, px, 3.18, z + .12, width * .18, .1, .075);
    ellipsoid(i % 2 ? M.butter : M.blush, px + .02, 3.26, z + .145, .045, .045, .04);
  }
}

function counter(M, f, B, photo) {
  const x = f.wx[0], z = f.front + .58;
  for (const s of [-1, 1]) box(M.dark, x + s * .38, .05, z, .1, .1, .3);
  box(M.wood, x, .43, z, 1, .66, .45);
  box(M.wood, x, .78, z, 1.045, .04, .49);
  atlas(M.labels, x, .43, z + .23, .74, .3, '+z', [photo ? 128 : 0, 192, 128, 64]);
  if (photo) {
    const front = f.front + .975;
    box(M.brass, x, .8, front - .19, .13, .08, .14);
    roundedBox(M.cream, x, .96, front - .1, .5, .28, .08, .018, { seg: 1, res: 5 });
    box(M.cream, x - .11, 1.13, front - .1, .17, .07, .08);
    cylinder(M.door, x + .025, .96, front - .05, .13, .04, { axis: 'z', seg: 12, res: 5 });
    cylinder(M.glass, x + .025, .96, front - .015, .088, .03, { axis: 'z', seg: 12, res: 5 });
    box(M.brass, x - .17, 1.04, front - .052, .045, .035, .012);
    for (let i = 0; i < 3; i++) {
      box([M.navy, M.blush, M.butter][i], x + .3, .815 + i * .031, z - .015, .27, .025, .25);
      box(M.cream, x + .3, .815 + i * .031, z + .112, .24, .017, .008);
    }
  } else {
    const front = f.front + .895;
    // A desktop proof printer and its paper tray sit behind the original shears.
    roundedBox(M.cream, x + .03, .91, z - .035, .66, .22, .25, .018, { seg: 1, res: 5 });
    box(M.dark, x + .03, 1.026, z - .035, .57, .012, .19);
    box(M.door, x + .03, .895, z + .097, .56, .05, .014);
    box(M.cream, x + .03, .855, z + .153, .43, .009, .18);
    box(M.sky, x + .03, .861, z + .173, .33, .003, .08);
    box(M.brass, x, .83, front - .085, .055, .1, .16);
    for (const s of [-1, 1]) {
      const blade = box(M.cream, x, 1.01, front - .009, .045, .46, .018);
      transform(blade, { rotZ: s * 31, about: [x, 1.01, front - .009] });
      cylinder(M.brass, x + s * .11, 1.2, front - .017, .065, .024, { axis: 'z', seg: 8, res: 5 });
      cylinder(M.door, x + s * .11, 1.2, front - .003, .034, .006, { axis: 'z', seg: 8, res: 5 });
    }
  }
}

function utilities(M, f, B) {
  const left = f.cx - f.bw / 2, acz = f.cz + .23, acy = B ? 2.95 : 1.82;
  for (const s of [-1, 1]) box(M.dark, left - .1, acy - .25, acz + s * .25, .2, .04, .045);
  roundedBox(M.trim, left - .11, acy, acz, .2, .46, .71, .022, { seg: 1, res: 5 });
  cylinder(M.dark, left - .218, acy, acz - .1, .16, .014, { axis: 'x', seg: 12, res: 5 });
  cylinder(M.steel, left - .23, acy, acz - .1, .065, .012, { axis: 'x', seg: 8, res: 5 });
  for (let i = 0; i < 5; i++) box(M.steel, left - .22, acy - .14 + i * .07, acz + .23, .014, .025, .16);
  box(M.trim, left - .025, acy - .4, acz + .3, .05, .42, .035);
  const top = B ? 4.13 : 2.6;
  for (const s of [-1, 1]) {
    const x = f.cx + s * (f.bw / 2 - .12), z = f.back - .07;
    cylinder(M.pipe, x, (top + .16) / 2, z, .035, top - .16, { seg: 8, res: 5 });
    for (let y = .48; y < top; y += 1.15) box(M.dark, x, y, f.back - .038, .09, .04, .076);
    cylinder(M.pipe, x, .16, f.back - .09, .035, .1, { axis: 'z', seg: 8, res: 5 });
    if (!B) cylinder(M.pipe, x, top, f.back - .16, .035, .18, { axis: 'z', seg: 8, res: 5 });
  }
  const bx = f.cx + f.bw * .23;
  for (let i = 0; i < 2; i++) {
    box(i ? M.sage : M.navy, bx + i * .38, .23, f.back - .115, .29, .46, .19);
    box(M.dark, bx + i * .38, .475, f.back - .115, .32, .04, .21);
    box(M.trim, bx + i * .38, .29, f.back - .215, .11, .08, .009);
  }
  if (B) {
    const x = f.cx + f.bw * .25, z = f.cz - .3;
    box(M.dark, x, 4.31, z, .58, .1, .6);
    cylinder(M.steel, x, 4.65, z, .26, .58, { seg: 10, res: 5 });
    for (const yy of [4.4, 4.87]) cylinder(M.pipe, x, yy, z, .273, .04, { seg: 10, res: 5 });
    cylinder(M.steel, x, 4.965, z, .28, .05, { seg: 10, res: 5 });
    box(M.pipe, x + .32, 4.49, z, .12, .045, .045);
    box(M.pipe, x + .36, 4.38, z, .045, .24, .045);
  }
}

export async function makeShop(row, kind) {
  const B = row.h > 4, photo = kind === 'photo', f = form(row, B), materials = [], M = {};
  const add = (name, c, extra = {}) => M[name] = materials.push({ name, color: c, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('cream', rgb(P.cream));
  add('curtain', rgb(B ? P.lilac : P.peach)); add('plinth', rgb(P.sand));
  add('brick', [1, 1, 1, 1], { texture: 3 });
  add('door', B ? [.12, .205, .31, 1] : [.1384, .2623, .227, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  add('roof', [.1221, .1779, .2016, 1], { texture: 2 }); add('roofEdge', [.1221, .1779, .2016, 1]);
  add('canopy', B ? [.4851, .159, .0887, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]); add('brass', rgb(P.brass, .77));
  add('steel', rgb(P.steel, .52)); add('pipe', rgb(P.teal, .56)); add('dark', rgb(P.charcoal, .42));
  add('wood', [1, 1, 1, 1], { texture: 4 }); add('pot', rgb(P.clay, .83));
  add('leaf', rgb([P.sage[0] * .46, P.sage[1] * .67, P.sage[2] * .4]));
  add('leafLight', rgb([P.mint[0] * .57, P.mint[1] * .72, P.mint[2] * .4]));
  for (const color of ['blush', 'mint', 'butter', 'sky', 'navy', 'sage']) add(color, rgb(P[color]));
  add('skin', rgb(P.peach)); add('lamp', rgb(P.butter));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.plinth, f.cx, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  // A coarse grid localises baked corner shade instead of dimming whole facades.
  box(M.wall, f.cx, B ? 2.155 : 1.405, f.cz, f.bw, B ? 3.95 : 2.45, f.bd, { res: .7 });
  box(M.brick, f.cx, .295, f.cz, f.bw + .014, .23, f.bd + .014, { uv: 1.5 });
  if (B) {
    box(M.roofEdge, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
    for (const s of [-1, 1]) {
      box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .5);
      box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .3, .28, .1);
    }
    gabledRoom(M, f, row.h);
  } else hipRoof(M, f, row.h);

  const canopyY = B ? 2.215 : 2.015, cd = B ? 1.35 : .9, cw = f.bw + (B ? .45 : .2);
  const canopyZ = f.front - (B ? .025 : .02) + cd / 2;
  box(M.canopy, f.cx, canopyY, canopyZ - .004, cw, .13, cd - .008);
  const stripes = Math.ceil(cw / .46);
  for (let i = 0; i < stripes; i++) {
    const x = f.cx - cw / 2 + (i + .5) * cw / stripes;
    box(M.trim, x, canopyY - .012, canopyZ + cd / 2 - .004, .07, .09, .008);
  }
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (cw / 2 - .1), 1.075, canopyZ + cd / 2 - .1, .1, 2.15, .1);
    box(M.canopy, f.cx + f.bw / 2 + .2, canopyY, f.cz, .65, .13, f.bd + .25);
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + .395;
  for (const s of [-1, 1]) box(M.post, f.cx + s * .61, sy - .21, sz - .045, .045, .59, .045);
  roundedBox(M.door, f.cx, sy, sz, 2.15, .75, .09, .024, { seg: 1, res: 5 });
  atlas(M.sign, f.cx, sy, sz + .049, 2.07, .64, '+z', [0, photo ? 128 : 0, 512, 128], 512, 256);
  for (let i = 0; i < f.wx.length; i++) pane(M, f.wx[i], 1.155, f.front + .012, f.ww, 1.21, '+z',
    width => photo ? photoDisplay(M, width, i === 1) : printDisplay(M, width, i === 1));
  if (B) {
    for (const x of [f.wx[0], f.cx, f.wx[1]]) pane(M, x, 3.555, f.front + .012, f.uw, .75);
    for (const x of f.wx) windowBox(M, x, f.front, f.uw * .68);
  }
  for (const z of f.sideZ) pane(M, f.cx + f.bw / 2 + .012, 1.14, z, .78, .98, '+x');
  entry(M, f, row, B, photo); rearDoor(M, f); utilities(M, f, B);
  counter(M, f, B, photo);
  bench(M, f.wx[1], f.front + .48, Math.min(1.05, f.ww * .83));
  plant(M, f.cx - f.bw / 2 + .07, f.front + .73, B ? 1.12 : 1);
  plant(M, f.cx + f.bw / 2 - .12, f.front + .73, .82);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
