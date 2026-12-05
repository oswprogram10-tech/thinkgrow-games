import { allParts, box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld319-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

function form(row) {
  const B = row.h > 4, cx = B ? -.1375 : 0, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.13);
  return { B, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    sideZ: [cz - .27 * bd, cz + .22 * bd], backDoor: cx - .29 * bw,
    room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}

function face(material, vertices, uv = 1) {
  const a = vertices[0], u = vertices[1].map((v, i) => v - a[i]), v = vertices[2].map((n, i) => n - a[i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), normal = n.map(v => v / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0] / uv, (p[1] + p[2]) / uv]), indices,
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

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function ellipsoid(material, x, y, z, rx, ry, rz, seg = 8) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const nn = [n[0] / rx, n[1] / ry, n[2] / rz], length = Math.hypot(...nn);
      normals.push(...nn.map(v => v / length)); uvs.push(j / seg, ring / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, j + 1, j + 2);
    for (let r = 0; r < 2; r++) { const k = 1 + r * (seg + 1) + j; indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2); }
    const k = 1 + 2 * (seg + 1) + j; indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function hipRoof(M, f, row) {
  const e = 2.63, back = -row.d / 2, front = f.front + .2;
  const hw = row.w / 2, zc = (back + front) / 2, hd = (front - back) / 2;
  const fl = [f.cx - hw, e, front], fr = [f.cx + hw, e, front];
  const bl = [f.cx - hw, e, back], br = [f.cx + hw, e, back];
  const rl = [f.cx - hw / 2, row.h, zc], rr = [f.cx + hw / 2, row.h, zc];
  face(M.roof, [fl, fr, rr, rl], 1.6); face(M.roof, [br, bl, rl, rr], 1.6);
  face(M.roof, [bl, fl, rl], 1.6); face(M.roof, [fr, br, rr], 1.6);
  for (const s of [-1, 1]) {
    box(M.slate, f.cx, e, zc + s * (hd - .05), row.w, .12, .1);
    box(M.slate, f.cx + s * (hw - .05), e, zc, .1, .12, front - back);
  }
  box(M.slate, f.cx, row.h - .016, zc, hw, .032, .065);
  const ventZ = f.cz - .95, ventX = f.cx + .78;
  const ventY = e + (row.h - e) * (1 - Math.abs(ventZ - zc) / hd);
  box(M.steel, ventX, ventY + .095, ventZ, .36, .19, .34);
  box(M.slate, ventX, ventY + .205, ventZ, .43, .04, .40);
  for (let i = 0; i < 4; i++) box(M.dark, ventX - .12 + i * .08, ventY + .09, ventZ + .174, .025, .13, .012);
}

function terrace(M, f, row) {
  box(M.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  for (const s of [-1, 1]) {
    box(M.wall2, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .1, .28, f.bd + .4);
    box(M.wall2, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const [x, z, w, d] = f.room;
  box(M.plinth, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall2, x, 4.625, z, w, .65, d);
  prism(M.roof, M.wall2, x, 4.95, z, w + .4, d + .4, row.h - 4.96,
    { ridge: 'x', slab: .02, uv: 1.7, res: 0 });
  for (const s of [-1, 1]) box(M.slate, x, 4.895, z + s * (d / 2 + .2), w + .4, .11, .09);
  box(M.slate, x, row.h - .01, z, w + .4, .02, .065);
  // The roof-access leaf, frame and louvers belong to the rooftop room's front gable.
  box(M.door, x, 4.63, z + d / 2 + .016, .48, .48, .032);
  for (const s of [-1, 1]) box(M.trim, x + s * .265, 4.63, z + d / 2 + .027, .045, .57, .045);
  box(M.trim, x, 4.925, z + d / 2 + .027, .57, .045, .045);
  box(M.brass, x + .15, 4.62, z + d / 2 + .04, .022, .075, .02);
  const tx = f.cx + f.bw * .26, tz = f.cz - .25;
  for (const dx of [-.16, .16]) box(M.dark, tx + dx, 4.32, tz, .05, .12, .34);
  cylinder(M.steel, tx, 4.63, tz, .23, .5, { seg: 10, res: 8 });
  for (const yy of [4.42, 4.84]) cylinder(M.pipe, tx, yy, tz, .242, .025, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 4.9, tz, .25, .05, { seg: 10, res: 8 });
  box(M.pipe, tx + .26, 4.48, tz, .08, .035, .035);
  box(M.pipe, tx + .3, 4.39, tz, .035, .19, .035);
  // A low wide HVAC unit recalls the source's flat roof equipment.
  box(M.steel, f.cx + .3, 4.36, f.front - .12, .58, .2, .44);
  box(M.slate, f.cx + .3, 4.48, f.front - .12, .64, .04, .5);
  for (let i = 0; i < 4; i++) box(M.dark, f.cx + .13 + i * .11, 4.31, f.front + .108, .035, .11, .014);
}

function window(M, x, y, z, w, h, angle = 0, scene = 0) {
  local(x, y, z, angle, () => {
    // Original flat opaque mint glass; separate shallow rails and a proud sill preserve the source's fine joinery.
    box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
    }
    box(M.trim, 0, 0, .095, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .095, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .108, w + .09, .07, .19);
    if (scene >= 0) groomingDisplay(M, w - .2, scene);
    else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .11), 0, .076, .055, h - .18, .014);
      box(M.wood, w * .22, -h / 2 + .17, .08, .26, .05, .035);
      ellipsoid(M.leaf, w * .22, -h / 2 + .29, .08, .08, .10, .025, 6);
    }
  });
}

function groomingDisplay(M, width, scene) {
  // A grooming bench, coloured towels and a small dog or cat silhouette sit in the display glazing.
  box(M.wood, 0, -.29, .084, width, .035, .05);
  box(M.wood, 0, -.04, .08, width * .78, .035, .045);
  const petX = scene % 2 ? -width * .23 : width * .17;
  if (scene % 2 === 0) {
    box(M.dark, petX, -.16, .078, width * .49, .08, .29);
    ellipsoid(M.clay, petX - width * .04, -.055, .085, .14, .13, .042, 7);
    ellipsoid(M.clay, petX + width * .16, .015, .087, .105, .105, .04, 7);
    for (const s of [-1, 1]) ellipsoid(M.clay, petX + width * .16 + s * .065, .11, .08, .035, .075, .022, 6);
    ellipsoid(M.dark, petX + width * .18, .035, .122, .012, .012, .009, 6);
    box(M.sky, petX - .04, -.23, .08, width * .15, .055, .035);
  } else {
    box(M.steel, petX, -.13, .075, width * .44, .24, .035);
    box(M.sky, petX, -.12, .098, width * .36, .16, .012);
    for (let i = 0; i < 3; i++) box([M.blush, M.mint, M.lilac][i], -width * .30 + i * width * .23, .12, .08, .105, .19, .035);
    for (let i = 0; i < 2; i++) cylinder(M.butter, width * (i ? .30 : -.30), -.12, .09, .045, .035, { axis: 'z', seg: 8, res: 4 });
  }
  for (let i = 0; i < 3; i++) {
    const x = -width * .34 + i * width * .34;
    box([M.mint, M.blush, M.lilac][(i + scene) % 3], x, -.31, .11, .12, .045, .035);
  }
}

function entry(M, f, row) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C12 grooming entrance must face +z');
  const front = f.front, bottom = .18, top = f.B ? 2.07 : 1.9, depth = z - front;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .425, (bottom + top) / 2, front + depth / 2, .07, top - bottom, depth);
    box(M.trim, x + s * .425, (bottom + top) / 2, z - .01, .07, top - bottom, .08);
  }
  box(M.trim, x, top - .035, front + depth / 2, .92, .07, depth + .06);
  box(M.door, x, bottom + (top - bottom - .09) / 2, z - .03, .78, top - bottom - .09, .06);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * .18, bottom + (top - bottom) * .66, z + .009, .23, (top - bottom) * .34, .018);
    box(M.brass, x + s * .285, (bottom + top) / 2, z + .02, .016, top - bottom - .28, .016);
  }
  box(M.brass, x + .285, .98, z + .049, .03, .23, .027);
  box(M.stone, x, .04, z - .01, 1.01, .08, .42);
  box(M.trim, x, .115, z - .06, .93, .07, .29);
  box(M.dark, x, .155, z - .015, .66, .012, .17);
  label(M.labels, [0, 66, 128, 57], x - .055, .63, z + .004, .46, .08);
  // Warm wall lantern, small address plate and an offset, visible 영업중 notice.
  box(M.dark, x + .59, 1.64, front + .061, .15, .2, .122);
  box(M.lamp, x + .59, 1.63, front + .13, .105, .12, .018);
  box(M.dark, x + .59, 1.755, front + .08, .2, .03, .17);
  box(M.signEdge, x - .59, 1.7, front + .018, .31, .13, .036);
  label(M.labels, [0, 3, 122, 57], x - .59, 1.7, front + .041, .29, .095);
}

function rearDoor(M, f) {
  const x = f.backDoor, z = f.back;
  box(M.door, x, .905, z - .105, .65, 1.45, .06);
  for (const s of [-1, 1]) box(M.trim, x + s * .37, .965, z - .04, .08, 1.57, .08);
  box(M.trim, x, 1.71, z - .04, .81, .08, .08);
  for (const dx of [-.2, 0, .2]) box(M.brass, x + dx, .905, z - .144, .016, 1.25, .018);
  box(M.brass, x - .21, .94, z - .173, .03, .16, .04);
  box(M.stone, x, .045, z - .12, .88, .09, .24);
  box(M.trim, x, .135, z - .07, .76, .09, .14);
  label(M.labels, [130, 66, 122, 57], x, 1.91, z - .007, .62, .13, '-z');
  box(M.dark, x + .6, 1.65, z - .06, .17, .23, .12);
  box(M.lamp, x + .6, 1.65, z - .13, .11, .15, .02);
}

function plant(M, x, z, size = 1) {
  cylinder(M.pot, x, .12 * size, z, .13 * size, .24 * size, { seg: 8, res: 7 });
  cylinder(M.trim, x, .24 * size, z, .145 * size, .035 * size, { seg: 8, res: 7 });
  cylinder(M.dark, x, .263 * size, z, .118 * size, .008, { seg: 8, res: 7 });
  box(M.wood, x, .37 * size, z, .025, .24 * size, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.1;
    ellipsoid(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .065 * size,
      (.42 + (i % 2) * .075) * size, z + Math.sin(a) * .055 * size,
      .10 * size, .11 * size, .075 * size, 6);
  }
}

function bench(M, x, z, width = 1) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .19, z, .055, .38, .28);
    box(M.dark, x + s * width * .36, .53, z - .115, .035, .42, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .1 + i * .095, width, .05, .08);
  for (const y of [.59, .71]) box(M.wood, x, y, z - .115, width, .075, .035);
}

function sign(M, f) {
  const sy = f.B ? 2.705 : 2.545, sz = f.front + .395;
  for (const s of [-1, 1]) box(M.post, f.cx + s * .61, sy - .21, sz - .045, .045, .59, .045);
  roundedBox(M.signEdge, f.cx, sy, sz, 1.65, .75, .09, .02, soft);
  label(M.sign, [f.B ? 256 : 0, 0, 256, 128], f.cx, sy, sz + .051, 1.58, .66, '+z', 512, 256);
  // A small paw medallion repeats the source logo below the main board.
  const x = f.wx[0] + .1, y = 1.08, z = f.front + .64;
  cylinder(M.brass, x, y, z, .135, .035, { axis: 'z', seg: 12, res: 6 });
  cylinder(M.signEdge, x, y, z + .022, .105, .012, { axis: 'z', seg: 12, res: 6 });
  ellipsoid(M.cream, x, y - .012, z + .035, .041, .045, .012, 7);
  for (let i = 0; i < 4; i++) {
    const a = (i - 1.5) * .47;
    ellipsoid(M.cream, x + Math.sin(a) * .078, y + .06 + Math.cos(a) * .008,
      z + .035, .022, .024, .01, 6);
  }
}

function canopy(M, f, row) {
  const y = f.B ? 2.215 : 2.015, d = f.B ? 1.35 : .9;
  const w = f.B ? row.w - .275 : f.bw + .2;
  const z = f.front - (f.B ? .025 : .02) + d / 2;
  box(M.canopy, f.cx, y, z, w, .13, d);
  const edge = z + d / 2;
  box(M.canopy, f.cx, y - .1, edge - .018, w, .07, .024);
  const stripes = Math.floor(w / .42);
  for (let i = 0; i < stripes; i += 2) box(M.trim, f.cx - w / 2 + (i + .5) * w / stripes,
    y - .1, edge - .004, w / stripes * .58, .062, .008);
  if (f.B) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, edge - .1, .1, 2.15, .1);
    // Separate adjoining slabs preserve the original terracotta corner wrap.
    box(M.canopy, f.right + .2, y, f.cz - .075, .65, .13, f.bd + .25);
    box(M.post, f.right + .25, 1.075, f.cz - .075, .1, 2.15, .1);
  }
}

function utilities(M, f, row) {
  const top = f.B ? 4.13 : 2.63, back = f.back;
  const acx = f.left - .11, acy = f.B ? 2.75 : 1.85, acz = f.cz + .23;
  // Side-mounted AC on real brackets, with fan, grille and a short conduit.
  for (const s of [-1, 1]) box(M.dark, f.left - .075, acy - .24, acz + s * .24, .16, .045, .045);
  roundedBox(M.steel, acx, acy, acz, .21, .45, .68, .025, soft);
  cylinder(M.dark, f.left - .226, acy, acz - .12, .15, .014, { axis: 'x', seg: 10, res: 6 });
  cylinder(M.steel, f.left - .237, acy, acz - .12, .055, .012, { axis: 'x', seg: 8, res: 6 });
  for (let i = 0; i < 5; i++) box(M.dark, f.left - .224, acy - .14 + i * .07, acz + .22, .012, .018, .13);
  box(M.pipe, f.left - .035, acy - .38, acz + .29, .035, .4, .035);
  // Rear gutter and downpipes run against the wall; B's leftmost pipe meets the catalog bounds.
  box(M.pipe, f.cx, top - .045, back - .04, f.bw, .06, .09);
  for (const x of (f.B ? [ -row.w / 2 + .035, f.right - .11 ] : [f.left + .12, f.right - .12])) {
    const radius = f.B && x < 0 ? .035 : .032;
    cylinder(M.pipe, x, (top + .12) / 2, back - .075, radius, top - .12, { seg: 8, res: 7 });
    for (const y of [.4, f.B ? 2.6 : 1.45, top - .18]) box(M.dark, x, y, back - .035,
      f.B && x < 0 ? .07 : .08, .035, .07);
    box(M.pipe, x, .12, back - .1, .06, .07, .12);
  }
  if (f.B) {
    // Slim slate rain lip finishes the flat roof's rear edge without enlarging the roof mass.
    box(M.slate, f.cx, 4.18, -row.d / 2 + .035, f.bw + .2, .05, .07);
  } else {
    // A low ridge-adjacent vent sits on the existing hip slope.
    const z = f.cz - .95, y = 2.63 + (row.h - 2.63) * (1 - Math.abs(z - f.cz) / ((f.bd + .4) / 2));
    box(M.steel, f.cx + .78, y + .08, z, .34, .16, .3);
    box(M.slate, f.cx + .78, y + .175, z, .4, .035, .35);
  }
  for (let i = 0; i < 2; i++) {
    const x = f.right - .42 - i * .38, z = back - .12;
    roundedBox(i ? M.sage : M.navy, x, .23, z, .29, .46, .19, .02, soft);
    box(M.dark, x, .475, z, .32, .04, .21);
    label(M.labels, [i ? 130 : 2, 130, 122, 57], x, .3, z - .103, .22, .08, '-z');
  }
}

function streetDetails(M, f, row) {
  const nearZ = row.entrance.z - .48;
  bench(M, Math.min(f.right - .62, f.wx[1]), nearZ, Math.min(1.05, f.ww * .82));
  plant(M, f.left + .27, row.entrance.z - .55, f.B ? 1 : .9);
  plant(M, f.right - .25, row.entrance.z - .52, .72);
  // Wall-mounted name plate/number and a compact A-frame grooming menu.
  box(M.signEdge, row.entrance.x + .59, 1.68, f.front + .025, .28, .15, .05);
  label(M.labels, [130, 3, 122, 57], row.entrance.x + .59, 1.68, f.front + .054, .25, .12);
  const x = f.wx[0] + .12, z = row.entrance.z - .12;
  for (const s of [-1, 1]) {
    const p = box(M.wood, x, .37, z + s * .07, .42, .68, .035);
    transform(p, { rotX: -s * 11, about: [x, .37, z + s * .07] });
  }
  box(M.brass, x, .095, z, .36, .025, .25);
  label(M.labels, [3, 130, 122, 57], x, .4, z + .098, .36, .21);
}

function upperFlowerBox(M, x, front) {
  // Two restrained wall-bracketed troughs soften B's second-storey shop windows.
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .23, 3.035, front + .105, .035, .035, .18);
    box(M.dark, x + s * .23, 3.09, front + .025, .035, .13, .05);
  }
  box(M.pot, x, 3.105, front + .15, .68, .14, .22);
  box(M.dark, x, 3.179, front + .15, .63, .012, .17);
  for (let i = -1; i <= 1; i++) {
    const xx = x + i * .19;
    box(M.leaf, xx, 3.24, front + .15, .025, .13, .025);
    ellipsoid(i ? M.leafLight : M.leaf, xx, 3.255, front + .15, .075, .065, .06, 6);
    ellipsoid(i === 0 ? M.blush : M.butter, xx, 3.33, front + .15, .034, .035, .03, 6);
  }
}

function boundsCheck(row) {
  const parts = allParts().filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const expected = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(min[k] + expected[k] / 2) > .001 || Math.abs(max[k] - expected[k] / 2) > .001) {
      if (k === 1 && Math.abs(min[k]) < .001 && Math.abs(max[k] - expected[k]) < .001) continue;
      throw Error(`C12 pet-grooming bounds axis ${k}: ${min[k]} .. ${max[k]} (expected centered ${expected[k]})`);
    }
  }
  if (Math.abs(min[1]) > .001 || Math.abs(max[1] - row.h) > .001) {
    throw Error(`C12 pet-grooming height ${min[1]} .. ${max[1]} (expected 0 .. ${row.h})`);
  }
}

export async function makeGroomingShop(row) {
  const f = form(row), materials = [], M = {};
  const add = (key, name, color, extra = {}) => M[key] = materials.push({ name, color, ...extra }) - 1;
  add('wall', 'Warm cream neighbourhood plaster', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('wall2', 'Lighter cream upper walls and gable ends', f.B ? [.96, .89, .74, 1] : [.94, .86, .68, 1]);
  add('trim', 'Ivory window frames and sign details', [.9473, .8714, .7084, 1]);
  add('stone', 'Warm stone footing and entrance steps', [.5776, .521, .4125, 1]);
  add('plinth', 'Pale rooftop room foundation', [.78, .70, .54, 1]);
  add('brick', 'Quiet glazed brick base course', [1, 1, 1, 1], { texture: 2 });
  add('roof', 'Original smooth dark slate', [.1221, .1779, .2016, 1]);
  add('slate', 'Slate edges, terrace and roof details', [.1221, .1779, .2016, 1]);
  add('canopy', f.B ? 'Original terracotta corner canopy' : 'Original olive-green solid canopy', f.B ? [.4851, .159, .0887, 1] : [.2831, .3663, .1812, 1]);
  add('post', 'Warm stained canopy posts', [.6172, .402, .1651, 1]);
  add('door', f.B ? 'Deep blue pet-spa entrance enamel' : 'Dark saturated teal entrance enamel', f.B ? [.09, .16, .26, 1] : [.09, .21, .17, 1]);
  add('signEdge', f.B ? 'Deep teal sign casing' : 'Forest green sign casing', f.B ? [.105, .235, .22, 1] : [.14, .27, .18, 1]);
  add('glass', 'Clean flat original mint glazing', [.3467, .624, .5583, 1]);
  add('wood', 'Oak shelves, bench and menu stand', [1, 1, 1, 1], { texture: 3 });
  add('steel', 'Matte outdoor equipment', rgb(P.steel, .52));
  add('dark', 'Charcoal fixtures and fan grilles', rgb(P.charcoal, .42));
  add('brass', 'Warm brass handles and fittings', rgb(P.brass, .77));
  add('pipe', 'Muted green-grey drainpipes', rgb(P.teal, .48));
  add('pot', 'Terracotta flower pots', rgb(P.clay, .78));
  add('leaf', 'Sage planting', rgb(P.sage, .43)); add('leafLight', 'Bright mint leaf tips', rgb(P.mint, .62));
  add('lamp', 'Warm entrance light', rgb(P.butter)); add('cream', 'Cream pet highlights', rgb(P.cream));
  add('curtain', 'Soft lilac curtain edges', rgb(P.lilac));
  add('blush', 'Rose grooming towels', rgb(P.blush)); add('mint', 'Mint pet-care bottles', rgb(P.mint));
  add('lilac', 'Lilac grooming products', rgb(P.lilac)); add('sky', 'Sky-blue bath and glass', rgb(P.sky, .8));
  add('clay', 'Warm tan pet coats and products', rgb(P.clay)); add('sage', 'Sage recycling bin', rgb(P.sage, .65));
  add('navy', 'Blue recycling bin', rgb(P.navy, .7));
  add('sign', 'Korean 반려동물 미용실 signboard atlas', [1, 1, 1, 1], { texture: 0 });
  add('labels', 'Pet-care and neighbourhood label atlas', [1, 1, 1, 1], { texture: 1 });

  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .20, f.bd + .15);
  const top = f.B ? 4.13 : 2.63;
  if (f.B) {
    box(M.wall, f.cx, 1.165, f.cz, f.bw, 1.97, f.bd);
    box(M.wall2, f.cx, 3.14, f.cz, f.bw, 1.98, f.bd);
    box(M.brick, f.cx, .295, f.cz, f.bw + .014, .23, f.bd + .014, { uv: 1.5 });
  } else {
    box(M.wall, f.cx, (top + .18) / 2, f.cz, f.bw, top - .18, f.bd);
    box(M.brick, f.cx, .295, f.cz, f.bw + .014, .23, f.bd + .014, { uv: 1.5 });
  }
  if (f.B) terrace(M, f, row); else hipRoof(M, f, row);
  canopy(M, f, row);

  for (let i = 0; i < 2; i++) window(M, f.wx[i], 1.155, f.front + .012, f.ww, 1.21, 0, i);
  for (let i = 0; i < f.sideZ.length; i++) window(M, f.right + .012, 1.14, f.sideZ[i], .78, .98, 90, i + 2);
  if (f.B) for (const [i, x] of [f.wx[0], f.cx, f.wx[1]].entries()) {
    window(M, x, 3.555, f.front + .012, .2 * f.bw + .13, .75, 0, i + 2);
  }
  if (f.B) for (const x of [f.wx[0], f.wx[1]]) upperFlowerBox(M, x, f.front);
  sign(M, f); entry(M, f, row); rearDoor(M, f); utilities(M, f, row); streetDetails(M, f, row);

  const textures = await bundleTextures();
  if (textures.length > 6) throw Error(`Too many shared textures: ${textures.length}`);
  boundsCheck(row);
  return { materials, textures, bake: { strength: .15 } };
}

export default makeGroomingShop;
