import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { restaurantTextures } from './_bundle-bld230-art.mjs';

const rgb = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const normal = v => { const l = Math.hypot(...v); return v.map(n => n / l); };

// Start with the reviewed bld202 plan, deriving both variants from their own row.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.13);
  return { cx, cz, bw, bd, left: cx - bw / 2, right: cx + bw / 2,
    front: cz + bd / 2, back: cz - bd / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    sideZ: [cz - .27 * bd, cz + .22 * bd], uw: .2 * bw + .13,
    room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}

function face(material, vertices, uv = 1) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  const n = normal([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
  const axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1], indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(q => [q[axes[0]] / uv, q[axes[1]] / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(q => q[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(q => q[k]))) } };
  allParts().push(p); return p;
}

function ellipsoid(material, x, y, z, rx, ry, rz, seg = 8) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      normals.push(...normal([n[0] / rx, n[1] / ry, n[2] / rz])); uvs.push(j / seg, ring / 4);
    }
  }
  const top = positions.length / 3; positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, 1 + j, 2 + j);
    for (let r = 0; r < 2; r++) { const k = 1 + r * (seg + 1) + j; indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2); }
    const k = 1 + 2 * (seg + 1) + j; indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function hipRoof(M, f, h) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, x = f.cx, z = f.cz;
  const e = 2.63, ridge = h - .2;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd];
  const bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw / 2, ridge, z], rr = [x + hw / 2, ridge, z];
  face(M.roof, [fl, fr, rr, rl], 1.4); face(M.roof, [br, bl, rl, rr], 1.4);
  face(M.roof, [bl, fl, rl], 1.4); face(M.roof, [fr, br, rr], 1.4);
  for (const s of [-1, 1]) {
    box(M.slate, x, e, z + s * hd, hw * 2, .12, .1);
    box(M.slate, x + s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.slate, x, ridge - .018, z, hw, .036, .065);
  // The small clay chimney, rather than the hip ridge, reaches the catalog height.
  const chx = f.cx - .30 * f.bw, chz = f.cz - .20 * f.bd;
  box(M.clay, chx, h - .455, chz, .25, .75, .30);
  box(M.trim, chx, h - .04, chz, .35, .08, .40);
  box(M.dark, chx, h - .083, chz + .154, .16, .07, .014);
}

function terrace(M, f, h) {
  box(M.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
    box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const [x, z, w, d] = f.room, rw = w + .4, rd = d + .4, e = 4.95, ridge = 5.65;
  box(M.plinth, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  const xl = x - rw / 2, xr = x + rw / 2, b = z - rd / 2, fr = z + rd / 2;
  face(M.roof, [[xl, e, fr], [xr, e, fr], [xr, ridge, z], [xl, ridge, z]], 1.4);
  face(M.roof, [[xr, e, b], [xl, e, b], [xl, ridge, z], [xr, ridge, z]], 1.4);
  face(M.slate, [[xl, e, b], [xl, 4.85, b], [xl, 4.85, fr], [xl, e, fr], [xl, ridge, z]]);
  face(M.slate, [[xr, e, fr], [xr, 4.85, fr], [xr, 4.85, b], [xr, e, b], [xr, ridge, z]]);
  for (const s of [-1, 1]) box(M.slate, x, 4.9, z + s * rd / 2, rw, .12, .09);
  cylinder(M.slate, x, ridge, z, h - ridge, rw, { axis: 'x', seg: 8, res: 10 });
  box(M.door, x, 4.58, z + d / 2 + .016, .46, .46, .032);
  for (let i = 0; i < 4; i++) box(M.trim, x, 4.45 + i * .08, z + d / 2 + .039, .37, .025, .014);
}

function soupDisplay(M, width, right) {
  for (const y of [-.34, .17]) box(M.wood, 0, y, .076, width, .035, .065);
  const colors = right ? [M.clay, M.mint, M.butter] : [M.butter, M.clay, M.cream];
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * width * .29;
    // Shallow relief behind the projecting glazing bars keeps the original opaque green pane flat.
    ellipsoid(colors[i], x, -.23, .076, .12, .095, .025);
    box(M.cream, x, -.15, .078, .25, .025, .048);
    box(M.brass, x, -.12, .078, .042, .035, .032);
    for (const s of [-1, 1]) box(M.steel, x + s * .135, -.22, .077, .05, .027, .03);
    if (right) {
      ellipsoid(M.bread, x, .28, .078, .115, .078, .025);
      box(M.cream, x - .035, .29, .105, .014, .065, .009);
    } else {
      ellipsoid(M.cream, x, .25, .076, .1, .065, .026);
      box(colors[(i + 1) % 3], x, .286, .104, .13, .026, .009);
    }
  }
}

function buffetDisplay(M, width, right) {
  for (const y of [-.34, .17]) box(M.wood, 0, y, .076, width, .035, .065);
  for (let level = 0; level < 2; level++) for (let i = 0; i < 2; i++) {
    const x = (i - .5) * width * .48, y = -.26 + level * .51, tw = width * .36;
    box(M.steel, x, y, .077, tw, .10, .04);
    box(M.cream, x, y + .055, .078, tw + .025, .024, .05);
    for (let j = 0; j < 3; j++) {
      const xx = x + (j - 1) * tw * .27;
      ellipsoid([M.leafLight, M.clay, M.butter][(j + level + (right ? 1 : 0)) % 3], xx, y + .10, .078, tw * .13, .048, .023, 6);
    }
    if (level === 0) {
      box(M.steel, x, y + .205, .076, tw + .07, .025, .025);
      for (const s of [-1, 1]) box(M.steel, x + s * (tw / 2 + .02), y + .135, .075, .018, .14, .02);
    }
  }
}

function pane(M, x, y, z, w, h, facing = '+z', display) {
  const start = allParts().length;
  box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
    box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
  }
  box(M.trim, 0, 0, .113, .035, h - .13, .024);
  box(M.trim, 0, -.0475, .113, w - .13, .035, .024);
  box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
  if (display) display(w - .22);
  else {
    for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .12), .02, .076, .075, h - .19, .015);
    box(M.pot, w * .23, -h / 2 + .135, .077, .13, .13, .027);
    ellipsoid(M.leafLight, w * .23, -h / 2 + .255, .078, .10, .11, .022, 6);
  }
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function canopy(M, f, B, buffet) {
  const y = B ? 2.215 : 2.015, d = B ? 1.35 : .9, w = f.bw + (B ? .45 : .2);
  const z = f.front - (B ? .025 : .02) + d / 2;
  box(M.canopy, f.cx, y, z, w, .13, d);
  const stripes = Math.ceil(w / .45);
  for (let i = 0; i < stripes; i++) {
    const x = f.cx - w / 2 + (i + .5) * w / stripes;
    box(M.trim, x, y - .013, z + d / 2 - .009, .075, .09, .018);
  }
  if (B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, z + d / 2 - .1, .1, 2.15, .1);
    box(M.canopy, f.right + .2, y, f.cz, .65, .13, f.bd + .25);
    const count = Math.ceil((f.bd + .25) / .5);
    for (let i = 0; i < count; i++) box(M.trim, f.right + .516, y - .013,
      f.cz - (f.bd + .25) / 2 + (i + .5) * (f.bd + .25) / count, .018, .09, .075);
  }
  const sy = B ? 2.705 : 2.545, sz = f.front + .395;
  for (const s of [-1, 1]) box(M.post, f.cx + s * .6, sy - .21, sz - .045, .045, .59, .045);
  roundedBox(M.door, f.cx, sy, sz, 1.65, .75, .09, .024, { seg: 1, res: 5 });
  atlas(M.sign, f.cx, sy, sz + .050, 1.57, .65, '+z', [0, buffet ? 128 : 0, 512, 128], 512, 256);
}

function entry(M, f, row, B, buffet) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C06 restaurant entrance must face +z');
  const height = B ? 1.83 : 1.68, y0 = .14, yc = y0 + height / 2, depth = z - f.front;
  // The interaction point is ahead of the old facade. Short returns make the leaf a real attached doorway.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .4075, yc, f.front + depth / 2, .065, height, depth);
    box(M.trim, x + s * .4075, yc, z + .006, .065, height, .08);
  }
  box(M.trim, x, y0 + height - .0325, f.front + depth / 2, .88, .065, depth + .08);
  box(M.door, x, yc - .02, z - .03, .72, height - .13, .06);
  for (const s of [-1, 1]) {
    box(M.brass, x + s * .225, yc - .02, z + .009, .018, height - .32, .018);
    box(M.glass, x + s * .16, yc + .22, z + .012, .20, .41, .016);
  }
  for (const dx of [-.21, .21]) box(M.brass, x + dx, .94, z + .025, .025, .055, .05);
  box(M.brass, x, .94, z + .048, .45, .028, .025);
  atlas(M.labels, x, .66, z + .006, .47, .075, '+z', [0, 80, 256, 43]);
  box(M.plinth, x, .04, z + .045, .98, .08, .32);
  box(M.trim, x, .105, z - .05, .87, .05, .24);
  box(M.dark, x, .134, z + .025, .65, .008, .12);
  const lx = x + .61;
  box(M.dark, lx, 1.60, f.front + .07, .15, .22, .14);
  box(M.lamp, lx, 1.60, f.front + .148, .10, .14, .024);
  box(M.dark, lx, 1.727, f.front + .10, .19, .034, .20);
  atlas(M.labels, x - .59, 1.62, f.front + .008, .28, .10, '+z', [B ? 128 : 0, buffet ? 40 : 0, 128, 40]);
}

function rearDoor(M, f) {
  const x = f.cx - .29 * f.bw, z = f.back;
  for (const s of [-1, 1]) box(M.trim, x + s * .38, .965, z - .04, .05, 1.57, .08);
  box(M.trim, x, 1.725, z - .04, .81, .05, .08);
  box(M.door, x, .905, z - .104, .65, 1.45, .06);
  for (const dx of [-.21, 0, .21]) box(M.post, x + dx, .9, z - .143, .018, 1.25, .012);
  box(M.brass, x - .2, .9, z - .167, .028, .17, .036);
  box(M.plinth, x, .06, z - .14, .88, .12, .22);
  box(M.trim, x, .15, z - .08, .76, .06, .16);
  atlas(M.labels, x, 1.92, z - .008, .58, .14, '-z', [0, 123, 256, 40]);
  box(M.dark, x + .61, 1.64, z - .058, .16, .22, .116);
  box(M.lamp, x + .61, 1.64, z - .125, .105, .14, .018);
}

function plant(M, x, z, size = 1, floor = 0, flowers = false) {
  cylinder(M.pot, x, floor + .12 * size, z, .13 * size, .24 * size, { seg: 8, res: 5 });
  cylinder(M.trim, x, floor + .245 * size, z, .14 * size, .035 * size, { seg: 8, res: 5 });
  box(M.post, x, floor + .36 * size, z, .024, .25 * size, .024);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4, xx = x + Math.cos(a) * .075 * size, zz = z + Math.sin(a) * .06 * size;
    ellipsoid(i % 2 ? M.leaf : M.leafLight, xx, floor + (.38 + i % 2 * .09) * size, zz, .115 * size, .105 * size, .075 * size, 6);
  }
  if (flowers) for (const s of [-1, 1]) ellipsoid(M.butter, x + s * .075 * size, floor + .51 * size, z, .045 * size, .045 * size, .04 * size, 6);
}

function bench(M, x, z, w) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .36, .18, z, .06, .36, .29);
    box(M.dark, x + s * w * .36, .50, z - .11, .04, .40, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .385, z - .10 + i * .10, w, .05, .08);
  for (const y of [.54, .64]) box(M.wood, x, y, z - .12, w, .07, .035);
}

function herbBoxes(M, f, buffet) {
  for (const x of f.wx) {
    const z = f.front + .135, w = .74;
    box(M.wood, x, 3.035, z, w, .05, .22);
    box(M.pot, x, 3.11, z + .09, w, .13, .04);
    for (const s of [-1, 1]) {
      box(M.pot, x + s * (w / 2 - .02), 3.11, z, .04, .13, .18);
      box(M.dark, x + s * .25, 3.005, f.front + .10, .035, .04, .20);
    }
    box(M.dark, x, 3.14, z, w - .08, .025, .14);
    for (let i = -1; i <= 1; i++) {
      const xx = x + i * .22;
      ellipsoid(i % 2 ? M.leaf : M.leafLight, xx, 3.205, z, .105, .09, .075, 6);
      if (buffet) ellipsoid(i ? M.blush : M.butter, xx, 3.29, z, .042, .045, .035, 6);
    }
  }
}

function street(M, f, B, buffet) {
  // Retain the original gold round table and the two cream stools by the left window.
  const x = f.cx - .32 * f.bw, z = f.front + (B ? .58 : .56);
  cylinder(M.post, x, .06, z, .26, .12, { seg: 10, res: 5 });
  cylinder(M.wood, x, .405, z, .30, .57, { seg: 12, res: 5 });
  cylinder(M.brass, x, .705, z, .32, .03, { seg: 12, res: 5 });
  for (const s of [-1, 1]) {
    box(M.plinth, x + s * .55, .08, z, .19, .16, .19);
    roundedBox(M.trim, x + s * .55, .26, z, .23, .20, .23, .018, { seg: 1, res: 5 });
  }
  cylinder(M.cream, x, .735, z, .14, .03, { seg: 10, res: 5 });
  if (buffet) {
    cylinder(M.cream, x, .765, z, .12, .03, { seg: 10, res: 5 });
    box(M.brass, x + .19, .731, z, .018, .018, .19);
  } else {
    ellipsoid(M.clay, x, .79, z, .105, .045, .105);
    cylinder(M.butter, x, .82, z, .09, .008, { seg: 10, res: 5 });
    box(M.post, x + .18, .738, z, .015, .015, .16);
  }
  bench(M, f.wx[1], f.front + .37, Math.min(1.10, f.ww * .8));
  plant(M, f.right - .22, f.front + .63, B ? 1.02 : .86, 0, buffet);
  plant(M, f.left + .18, f.front + .29, .68);
  // Two tilted boards share a real hinge and a low spreader; neither board floats.
  const ax = f.cx + .70, az = f.front + .62, angle = 12, r = angle * Math.PI / 180;
  const y = .34 * Math.cos(r) + .018 * Math.sin(r);
  for (const s of [-1, 1]) {
    const p = box(M.wood, ax, y, az + s * .07, .42, .68, .036);
    transform(p, { rotX: -s * angle, about: [ax, y, az + s * .07] });
  }
  box(M.brass, ax, .10, az, .34, .025, .26);
  cylinder(M.brass, ax, y + .34 * Math.cos(r), az, .014, .44, { axis: 'x', seg: 8, res: 5 });
  const label = atlas(M.labels, ax, y + .035, az + .091, .34, .29, '+z', [buffet ? 128 : 0, 163, 128, 93]);
  transform(label, { rotX: -angle, about: [ax, y, az + .07] });
}

function utilities(M, f, B) {
  const top = B ? 4.24 : 2.6;
  for (const s of [-1, 1]) {
    const x = f.cx + s * (f.bw / 2 - .12), z = f.back - .07;
    cylinder(M.pipe, x, (top + .16) / 2, z, .034, top - .16, { seg: 8, res: 5 });
    for (let y = .45; y < top; y += 1.13) box(M.dark, x, y, f.back - .04, .085, .035, .08);
    cylinder(M.pipe, x, .16, f.back - .09, .034, .10, { axis: 'z', seg: 8, res: 5 });
    box(M.pipe, x, top - .02, f.back - .13, .08, .09, .19);
  }
  const acz = f.cz + .25, acy = B ? 2.92 : 1.86;
  for (const s of [-1, 1]) box(M.dark, f.left - .11, acy - .24, acz + s * .22, .22, .04, .045);
  roundedBox(M.trim, f.left - .125, acy, acz, .21, .44, .65, .022, { seg: 1, res: 5 });
  cylinder(M.dark, f.left - .238, acy, acz - .09, .148, .016, { axis: 'x', seg: 12, res: 5 });
  cylinder(M.steel, f.left - .24, acy, acz - .09, .06, .014, { axis: 'x', seg: 8, res: 5 });
  for (let i = 0; i < 5; i++) box(M.steel, f.left - .238, acy - .13 + i * .065, acz + .20, .016, .018, .12);
  box(M.pipe, f.left - .035, acy - .40, acz + .25, .07, .42, .035);
  // Low, wide kitchen exhaust grille fixed directly to the rear wall.
  const vx = f.cx + .18 * f.bw, vy = B ? 2.86 : 2.03;
  roundedBox(M.trim, vx, vy, f.back - .038, .83, .40, .076, .018, { seg: 1, res: 5 });
  box(M.dark, vx, vy, f.back - .081, .70, .29, .014);
  for (let i = 0; i < 5; i++) box(M.steel, vx, vy - .11 + i * .055, f.back - .098, .67, .021, .024);
  for (let i = 0; i < 2; i++) {
    const bx = f.cx + .23 * f.bw + i * .36, bz = f.back - .115;
    box(i ? M.leaf : M.door, bx, .22, bz, .27, .44, .19);
    box(M.dark, bx, .455, bz, .30, .035, .21);
    box(M.trim, bx, .29, bz - .216 / 2, .10, .065, .012);
  }
  if (B) {
    const x = f.cx + .27 * f.bw, z = f.cz - .35;
    box(M.dark, x, 4.31, z, .58, .10, .60);
    cylinder(M.steel, x, 4.65, z, .25, .58, { seg: 10, res: 5 });
    for (const yy of [4.39, 4.88]) cylinder(M.pipe, x, yy, z, .264, .035, { seg: 10, res: 5 });
    cylinder(M.steel, x, 4.965, z, .273, .05, { seg: 10, res: 5 });
    box(M.pipe, x + .31, 4.49, z, .12, .04, .04);
    box(M.pipe, x + .35, 4.38, z, .04, .24, .04);
    box(M.trim, f.cx + .15, 4.36, f.cz + .55, .58, .20, .42);
    for (let i = 0; i < 4; i++) box(M.slate, f.cx - .045 + i * .13, 4.468, f.cz + .55, .055, .016, .32);
  }
}

export async function makeRestaurant(row, kind) {
  const B = row.h > 4, buffet = kind === 'buffet', f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', buffet ? (B ? [.89, .78, .55, 1] : [.91, .82, .63, 1]) : (B ? [.90, .80, .59, 1] : [.91, .83, .66, 1]));
  add('trim', [.9473, .8714, .7084, 1]); add('plinth', [.5776, .521, .4125, 1]);
  add('roof', [.1221, .1779, .2016, 1], { texture: 2 }); add('slate', [.1221, .1779, .2016, 1]);
  add('canopy', B ? [.4851, .159, .0887, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]); add('brass', [.6584, .4397, .147, 1]);
  add('door', buffet ? (B ? [.14, .27, .20, 1] : [.11, .23, .28, 1]) : (B ? [.10, .23, .23, 1] : [.1384, .2623, .227, 1]));
  add('glass', [.3467, .624, .5583, 1]); // Original glazing is flat and opaque, without metal or alpha.
  add('wood', [1, 1, 1, 1], { texture: 3 }); add('tile', [1, 1, 1, 1], { texture: 4 });
  add('steel', [.30, .34, .36, 1]); add('pipe', [.22, .35, .33, 1]); add('dark', rgb(P.charcoal, .42));
  add('cream', rgb(P.cream)); add('butter', rgb(P.butter)); add('blush', rgb(P.blush)); add('clay', [.5089, .2874, .2016, 1]);
  add('mint', rgb(P.mint, .85)); add('bread', rgb(P.brass)); add('pot', rgb(P.clay, .85));
  add('leaf', rgb(P.sage, .43)); add('leafLight', rgb(P.mint, .60));
  add('curtain', rgb(buffet ? (B ? P.sage : P.peach) : (B ? P.peach : P.butter)));
  add('lamp', rgb(P.butter)); add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.plinth, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, B ? 2.155 : 1.405, f.cz, f.bw, B ? 3.95 : 2.45, f.bd, { res: .7 });
  // Ceramic is confined to a low skirt; large walls retain a clean flat colour.
  box(M.tile, f.cx, .29, f.cz, f.bw + .014, .22, f.bd + .014, { uv: 1.2 });
  if (B) terrace(M, f, row.h); else hipRoof(M, f, row.h);
  canopy(M, f, B, buffet);
  for (let i = 0; i < 2; i++) pane(M, f.wx[i], 1.155, f.front + .012, f.ww, 1.21, '+z',
    width => buffet ? buffetDisplay(M, width, i === 1) : soupDisplay(M, width, i === 1));
  for (const z of f.sideZ) pane(M, f.right + .012, 1.14, z, .78, .98, '+x');
  if (B) {
    for (const x of [f.wx[0], f.cx, f.wx[1]]) pane(M, x, 3.555, f.front + .012, f.uw, .75);
    herbBoxes(M, f, buffet);
  }
  entry(M, f, row, B, buffet); rearDoor(M, f); street(M, f, B, buffet); utilities(M, f, B);
  return { materials, textures: await restaurantTextures(), bake: { strength: .15 } };
}
