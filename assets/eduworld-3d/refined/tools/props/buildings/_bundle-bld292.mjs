import { box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, drawing, roofTexture, woodTexture } from '../../style.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

function face(mat, points, repeat = 1.5) {
  const a = points[1].map((v, i) => v - points[0][i]);
  const b = points[2].map((v, i) => v - points[0][i]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n) || 1, normal = n.map(v => v / len);
  const axis = normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs)));
  const uvAxes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const positions = points.flat(), normals = points.flatMap(() => normal);
  const uvs = points.flatMap(p => [p[uvAxes[0]] / repeat, p[uvAxes[1]] / repeat]);
  const part = { material: mat, positions, normals, uvs, indices: [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function triangle(mat, points, repeat = 1.5) {
  const a = points[1].map((v, i) => v - points[0][i]), b = points[2].map((v, i) => v - points[0][i]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n) || 1, normal = n.map(v => v / len);
  const part = { material: mat, positions: points.flat(), normals: points.flatMap(() => normal),
    uvs: points.map(p => [p[0] / repeat, (p[1] + p[2]) / repeat]).flat(), indices: [0, 1, 2],
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function layout(row) {
  const B = row.short.includes('-b-'), animation = row.short.includes('-07-');
  const side = row.w - (B ? .70 : .66), bodyW = row.w - .72;
  const front = row.entrance.z - .02, back = -row.d / 2 + .52;
  const wallT = .24, wallTop = B ? 4.18 : 4.22;
  const left = -bodyW / 2, right = bodyW / 2, zc = (front + back) / 2;
  return { B, animation, side, bodyW, wallT, wallTop, front, back, left, right, zc,
    roofW: row.w, roofD: row.d, ex: row.entrance.x, ez: row.entrance.z,
    windows: [row.entrance.x - 1.82, row.entrance.x + 1.82],
    doorW: .98, doorTop: 2.13 };
}

function splitWall(M, x1, x2, y0, top, z, t, holes) {
  let x = x1;
  for (const h of [...holes].sort((a, b) => a.x - b.x)) {
    const l = h.x - h.w / 2, r = h.x + h.w / 2;
    if (l > x) box(M.wall, (x + l) / 2, (y0 + top) / 2, z, l - x, top - y0, t);
    if (h.low > y0) box(M.wall, h.x, (y0 + h.low) / 2, z, h.w, h.low - y0, t);
    if (top > h.high) box(M.wall, h.x, (h.high + top) / 2, z, h.w, top - h.high, t);
    x = r;
  }
  if (x2 > x) box(M.wall, (x + x2) / 2, (y0 + top) / 2, z, x2 - x, top - y0, t);
}

function sideWall(M, f, sign) {
  const xface = sign > 0 ? f.right : f.left;
  const holes = sign > 0 ? [-2.1, .05, 2.2].map(z => ({ z, w: 1.08, low: .87, high: 2.76 })) : [];
  let start = f.back;
  for (const h of holes) {
    const a = h.z - h.w / 2, b = h.z + h.w / 2;
    if (a > start) box(M.wall, xface - sign * f.wallT / 2, (f.wallTop + .16) / 2,
      (start + a) / 2, f.wallT, f.wallTop - .16, a - start);
    if (h.low > .16) box(M.wall, xface - sign * f.wallT / 2, (.16 + h.low) / 2, h.z,
      f.wallT, h.low - .16, h.w);
    if (h.high < f.wallTop) box(M.wall, xface - sign * f.wallT / 2, (h.high + f.wallTop) / 2, h.z,
      f.wallT, f.wallTop - h.high, h.w);
    start = b;
  }
  if (f.front > start) box(M.wall, xface - sign * f.wallT / 2, (f.wallTop + .16) / 2,
    (start + f.front) / 2, f.wallT, f.wallTop - .16, f.front - start);
}

function walls(M, f) {
  const fy = .16, frontCenter = f.front - f.wallT / 2;
  const door = { x: f.ex, w: f.doorW, low: fy, high: f.doorTop };
  const windows = f.windows.map(x => ({ x, w: 1.48, low: .80, high: 2.62 }));
  splitWall(M, f.left, f.right, fy, f.wallTop, frontCenter, f.wallT, [door, ...windows]);
  sideWall(M, f, -1); sideWall(M, f, 1);
  box(M.wall, 0, (fy + f.wallTop) / 2, f.back + f.wallT / 2,
    f.bodyW, f.wallTop - fy, f.wallT);

  // A slim foundation course sits under the plaster, not around the building as a plaza.
  box(M.stone, 0, .10, f.zc, f.bodyW + .20, .20, f.front - f.back + .18);
  box(M.floor, 0, .19, f.zc, f.bodyW - .42, .035, f.front - f.back - .42);
  box(M.trim, 0, .31, f.front - .01, f.bodyW, .10, .055);
  box(M.trim, 0, .31, f.back + .01, f.bodyW, .10, .055);
  for (const x of [f.left + .01, f.right - .01]) box(M.trim, x, .31, f.zc, .055, .10, f.front - f.back);
}

function roofHip(M, f) {
  const x = f.roofW / 2, z = f.roofD / 2, e = f.wallTop + .10, peak = 5.48;
  const rl = -.27 * f.roofW, rr = .27 * f.roofW, rz = 0;
  const fl = [-x, e, z], fr = [x, e, z], bl = [-x, e, -z], br = [x, e, -z];
  const rlf = [rl, peak, rz], rrf = [rr, peak, rz];
  face(M.roof, [fl, fr, rrf, rlf]);
  face(M.roof, [br, bl, rlf, rrf]);
  triangle(M.roof, [fl, rlf, bl]);
  triangle(M.roof, [fr, br, rrf]);
  // Narrow slate fascia and rain gutters follow the original eaves without widening the footprint.
  for (const s of [-1, 1]) {
    box(M.slate, 0, e - .055, s * (z - .055), f.roofW - .08, .11, .08);
    box(M.pipe, s * (x - .055), e - .055, 0, .08, .11, f.roofD - .08);
  }
  box(M.slate, (rl + rr) / 2, peak + .025, 0, rr - rl, .05, .075);
}

function archY(x, f) {
  const radius = f.roofW / 2;
  return 4.23 + 1.25 * (1 - (x / radius) ** 2);
}

function roofBarrel(M, f) {
  const n = 12, x0 = -f.roofW / 2, z = f.roofD / 2, thickness = .10;
  for (let i = 0; i < n; i++) {
    const a = x0 + f.roofW * i / n, b = x0 + f.roofW * (i + 1) / n;
    const ya = archY(a, f), yb = archY(b, f);
    face(M.roof, [[a, ya, z], [b, yb, z], [b, yb, -z], [a, ya, -z]], 1.4);
    face(M.slate, [[a, ya - thickness, -z], [b, yb - thickness, -z], [b, yb - thickness, z], [a, ya - thickness, z]], 1.4);
    face(M.slate, [[a, ya, z], [a, ya, -z], [a, ya - thickness, -z], [a, ya - thickness, z]]);
    face(M.slate, [[b, yb, -z], [b, yb, z], [b, yb - thickness, z], [b, yb - thickness, -z]]);

    // The curved end cheeks are continuous and cream, as on the original barrel-roof variant.
    const cheekFront = f.front + .012, cheekBack = -z + .015, baseY = 4.23;
    face(M.wall, [[a, baseY, cheekFront], [b, baseY, cheekFront], [b, yb - thickness, cheekFront], [a, ya - thickness, cheekFront]]);
    face(M.wall, [[b, baseY, cheekBack], [a, baseY, cheekBack], [a, ya - thickness, cheekBack], [b, yb - thickness, cheekBack]]);
  }
  for (const s of [-1, 1]) {
    box(M.slate, s * (f.roofW / 2 - .045), 4.28, 0, .09, .10, f.roofD - .05);
  }
}

function addWindowFront(M, x, f, photo, index) {
  const y = 1.71, w = 1.48, h = 1.82, z = f.front + .025, trim = .075;
  // Flat original-colour glass is recessed into the real wall opening; frame and pane are on separate planes.
  box(M.glass, x, y, z, w - .14, h - .14, .026);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * (w / 2 - trim / 2), y, z + .055, trim, h, .085);
    box(M.trim, x, y + s * (h / 2 - trim / 2), z + .055, w - .12, trim, .085);
  }
  box(M.trim, x, y, z + .11, .045, h - .12, .025);
  box(M.trim, x, y - .12, z + .11, w - .13, .035, .025);
  box(M.trim, x, .76, z + .055, w + .12, .085, .23);
  // Interior-facing ledge, curtain edge, and small studio display details sit behind the pane.
  box(M.wood, x, 1.02, f.front - .13, w - .22, .045, .035);
  for (const s of [-1, 1]) box(M.curtain, x + s * (w / 2 - .14), y, f.front - .055, .045, h - .22, .018);
  if (photo) {
    box(index ? M.paper : M.wood, x - .28, 1.30, f.front - .10, .36, .34, .035);
    box(index ? M.sky : M.accent, x - .28, 1.30, f.front - .078, .28, .23, .012);
    box(M.dark, x + .25, 1.29, f.front - .10, .37, .27, .045);
    cylinder(M.brass, x + .25, 1.29, f.front - .073, .105, .018, { axis: 'z', seg: 10, res: 8 });
  } else {
    for (let i = 0; i < 3; i++) {
      const px = x - .35 + i * .34;
      box([M.coral, M.gold, M.sky][i], px, 1.29 + (i % 2) * .12, f.front - .10, .24, .32, .035);
      box(M.paper, px, 1.31 + (i % 2) * .12, f.front - .077, .16, .08, .012);
    }
  }
}

function addWindowSide(M, f, z) {
  const x = f.right + .012, y = 1.95, w = 1.08, h = 1.89, t = .07;
  box(M.glass, x, y, z, .026, h - .14, w - .14);
  for (const s of [-1, 1]) {
    box(M.trim, x + .044, y + s * (h / 2 - t / 2), z, .08, t, w - .12);
    box(M.trim, x + .044, y, z + s * (w / 2 - t / 2), .08, h, t);
  }
  box(M.trim, x + .082, y, z, .025, h - .12, .04);
  box(M.trim, x + .065, y - .12, z, .22, .08, w + .11);
  box(M.curtain, f.right - .045, y, z - w * .34, .025, h - .24, .055);
}

function entrance(M, f) {
  const x = f.ex, z = f.ez;
  box(M.door, x, .16 + f.doorTop / 2, z - .005, f.doorW - .12, f.doorTop - .16, .07);
  for (const s of [-1, 1]) box(M.trim, x + s * (f.doorW / 2 + .01), f.doorTop / 2 + .05,
    z + .035, .08, f.doorTop + .10, .09);
  box(M.trim, x, f.doorTop + .04, z + .035, f.doorW + .16, .08, .09);
  // Dark glazed upper inset and narrow raised door panels keep the leaf saturated and legible.
  box(M.glass, x, 1.64, z + .038, .42, .53, .025);
  box(M.doorTrim, x, 1.64, z + .059, .48, .59, .035);
  box(M.door, x - .26, .92, z + .057, .20, .40, .028);
  box(M.door, x + .26, .92, z + .057, .20, .40, .028);
  box(M.brass, x + .28, 1.02, z + .088, .035, .18, .04);
  box(M.stone, x, .055, z + .06, 1.18, .11, .38);
  box(M.trim, x, .125, z + .16, 1.02, .06, .20);
  box(M.dark, x, .164, z + .15, .76, .014, .10);

  // Solid projecting entrance canopy with posts, readable sign, lighting, and a small number plate.
  const aw = f.B ? 5.05 : 4.65, canopyY = 3.12, canopyZ = f.front + .025;
  box(M.canopy, x, canopyY, canopyZ, aw, .17, .82);
  box(M.canopyEdge, x, 3.00, f.front + .415, aw, .09, .035);
  for (let i = 0; i < 9; i++) if (i % 2 === 0) {
    const sx = x - aw / 2 + (i + .5) * aw / 9;
    box(M.trim, sx, 3.00, f.front + .439, aw / 9 * .52, .068, .012);
  }
  if (f.B) for (const s of [-1, 1]) {
    const px = x + s * (aw / 2 - .10);
    box(M.post, px, 2.12, f.front + .34, .10, 1.76, .10);
    box(M.stone, px, .07, f.front + .34, .15, .14, .15);
  }
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .77, 2.89, f.front + .20, .12, .13, .12);
    box(M.lamp, x + s * .77, 2.88, f.front + .266, .075, .085, .02);
  }

  const signZ = f.front + .10;
  box(M.signBoard, x, 3.70, signZ, 3.55, .74, .12);
  decal(M.signArt, x, 3.70, signZ + .067, 3.42, .65, '+z');
  box(M.numberBoard, x + 2.06, 3.56, signZ + .005, .60, .27, .10);
  decal(M.smallArt, x + 2.06, 3.56, signZ + .060, .54, .22, '+z');
  box(M.dark, x + .70, 1.94, f.front + .07, .14, .22, .12);
  box(M.lamp, x + .70, 1.94, f.front + .14, .085, .13, .02);
  box(M.dark, x + .70, 2.065, f.front + .095, .18, .035, .16);
}

function windowDetails(M, f) {
  f.windows.forEach((x, i) => addWindowFront(M, x, f, !f.animation, i));
  for (const z of [-2.1, .05, 2.2]) addWindowSide(M, f, z);
}

function rooftop(M, f, row) {
  // Aerial matches the original 6.30 m landmark height; crossbars stay within the roof footprint.
  const x = f.B ? -.62 : -.78, z = f.B ? -1.68 : -1.72;
  const base = f.B ? 5.31 : 5.05, height = row.h - base;
  cylinder(M.steel, x, base + height / 2, z, .027, height, { seg: 8, res: .18 });
  for (const y of f.B ? [5.75, 5.98, 6.12] : [5.55, 5.82, 6.06]) {
    box(M.steel, x, y, z, .31, .025, .028);
  }
  if (f.B) {
    // Low vents follow the arch and remain below the antenna top.
    for (const dx of [-1.25, 1.25]) {
      const xx = dx, y = archY(xx, f);
      box(M.steel, xx, y + .12, -2.62, .66, .22, .44);
      for (let i = 0; i < 3; i++) box(M.slate, xx, y + .09 + i * .055, -2.39, .50, .018, .012);
    }
  } else {
    const ventZ = -2.35, ventY = f.wallTop + .10 + (5.48 - (f.wallTop + .10)) * (1 - Math.abs(ventZ) / (f.roofD / 2));
    box(M.steel, 1.45, ventY + .12, ventZ, .74, .22, .48);
    for (let i = 0; i < 3; i++) box(M.slate, 1.45, ventY + .08 + i * .055, ventZ + .25, .56, .018, .012);
  }
}

function exterior(M, f) {
  // Rear and side utility details: drainpipes, wall AC on brackets, and a real service grille.
  for (const s of [-1, 1]) {
    const px = s * (f.bodyW / 2 - .10);
    cylinder(M.pipe, px, 2.13, f.back + .04, .034, 4.05, { seg: 8, res: .42 });
    for (const y of [.45, 1.65, 2.85, 3.95]) box(M.slate, px, y, f.back + .08, .10, .035, .055);
  }
  const ax = f.left - .105, az = -.85;
  for (const s of [-1, 1]) box(M.dark, ax - .015, 1.97, az + s * .25, .14, .045, .045);
  box(M.ac, ax - .075, 2.27, az, .16, .60, .70);
  box(M.paper, ax - .17, 2.27, az, .035, .46, .58);
  cylinder(M.dark, ax - .195, 2.27, az, .20, .026, { axis: 'x', seg: 12, res: 8 });
  cylinder(M.steel, ax - .214, 2.27, az, .06, .012, { axis: 'x', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, ax - .224, 2.27 + i * .055, az, .012, .016, .30);

  // Side address plaque and a rear emergency vent give the blank planes believable life.
  box(M.signBoard, f.left - .025, 3.35, -.15, .06, .42, 1.05);
  for (let i = 0; i < 5; i++) box(M.brass, f.left - .062, 3.35, -.48 + i * .16, .014, .018, .12);
  box(M.dark, .62, 2.55, f.back + .14, 1.25, .55, .05);
  box(M.steel, .62, 2.55, f.back + .175, 1.12, .41, .025);
  for (let i = 0; i < 6; i++) box(M.dark, .62, 2.39 + i * .064, f.back + .196, 1.0, .018, .015);

  // A bin and timber bench sit at the entrance edges, inside the catalog footprint.
  const bx = f.left + .65, bz = f.front + .18;
  box(M.dark, bx, .36, bz, .40, .68, .38);
  box(M.accent, bx, .70, bz, .43, .06, .40);
  for (let i = 0; i < 3; i++) box(M.trim, bx - .11 + i * .11, .39, bz + .197, .025, .33, .012);
  const benchX = f.right - .65, benchZ = f.front + .18;
  for (const s of [-1, 1]) {
    box(M.dark, benchX + s * .43, .22, benchZ, .06, .42, .30);
    box(M.dark, benchX + s * .43, .50, benchZ - .10, .04, .34, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, benchX, .43, benchZ - .10 + i * .09, .98, .055, .075);
  for (let i = 0; i < 2; i++) box(M.wood, benchX, .59 + i * .09, benchZ - .10, .98, .06, .04);
  for (const s of [-1, 1]) {
    const px = s < 0 ? f.left + .25 : f.right - .25, pz = f.front + .18;
    cylinder(M.pot, px, .19, pz, .17, .34, { seg: 8, res: .12 });
    cylinder(M.trim, px, .37, pz, .18, .04, { seg: 8, res: .12 });
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2, lx = px + Math.cos(a) * .10, lz = pz + Math.sin(a) * .10;
      const leaf = box(i % 2 ? M.leaf : M.leafLight, lx, .58 + (i % 2) * .06, lz, .19, .30, .12);
      transform(leaf, { rotY: i * 45, about: [lx, .58 + (i % 2) * .06, lz] });
    }
  }
}

function makeMaterials(row, f) {
  const materials = [], M = {};
  const photoA = [
    { wall: [.94, .86, .68, 1], canopy: [.29, .38, .18, 1], sign: [.10, .23, .17, 1], door: [.075, .205, .19, 1] },
    { wall: [.96, .885, .70, 1], canopy: [.40, .19, .16, 1], sign: [.075, .20, .25, 1], door: [.075, .16, .29, 1] },
  ];
  const animationA = [
    { wall: [.94, .86, .68, 1], canopy: [.12, .31, .40, 1], sign: [.065, .15, .30, 1], door: [.07, .14, .29, 1] },
    { wall: [.96, .885, .70, 1], canopy: [.35, .17, .36, 1], sign: [.13, .09, .24, 1], door: [.09, .17, .32, 1] },
  ];
  const palette = (f.animation ? animationA : photoA)[f.B ? 1 : 0];
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', palette.wall);
  add('trim', [.9473, .8714, .7084, 1]);
  add('stone', [.5776, .521, .4125, 1]);
  add('floor', rgba(P.sand));
  add('slate', [.12, .17, .20, 1]);
  add('roof', [1, 1, 1, 1], { texture: 0 });
  add('glass', f.animation ? [.30, .56, .61, 1] : [.32, .62, .56, 1]);
  add('wood', [1, 1, 1, 1], { texture: 1 });
  add('door', palette.door);
  add('doorTrim', f.animation ? [.13, .24, .38, 1] : [.12, .29, .25, 1]);
  add('canopy', palette.canopy);
  add('canopyEdge', f.animation ? [.80, .45, .19, 1] : (f.B ? [.72, .37, .23, 1] : [.64, .57, .27, 1]));
  add('accent', f.animation ? (f.B ? [.48, .24, .08, 1] : [.90, .43, .13, 1]) : (f.B ? [.23, .43, .42, 1] : [.36, .49, .28, 1]));
  add('post', [.6172, .402, .1651, 1]);
  add('steel', rgba(P.charcoal, .62));
  add('pipe', [.30, .40, .40, 1]);
  add('ac', [.79, .82, .80, 1]);
  add('brass', [.70, .49, .17, 1]);
  add('curtain', f.animation ? rgba(P.sky, .85) : rgba(P.cream, .88));
  add('paper', rgba(P.cream));
  add('lamp', rgba(P.butter));
  add('dark', rgba(P.charcoal, .48));
  add('pot', rgba(f.B ? P.clay : P.teal, .82));
  add('leaf', rgba(P.sage, .66));
  add('leafLight', rgba(P.mint, .72));
  add('coral', rgba(P.peach)); add('sky', rgba(P.sky)); add('gold', rgba(P.butter));
  add('signBoard', palette.sign);
  add('signArt', [1, 1, 1, 1], { texture: 2 });
  add('numberBoard', palette.sign);
  add('smallArt', [1, 1, 1, 1], { texture: 3 });
  return { materials, M };
}

let commonTextures;
function texturesFor(row, f) {
  if (!commonTextures) {
    // Slate stays a dark blue-grey under the tile joints; white-texture output would wash the original roof out.
    const roof = roofTexture([66, 84, 90], { size: 256, rows: 6, seed: 292 });
    const wood = woodTexture('oak', { size: 128, seed: 292, marks: false });
    commonTextures = Promise.all([roof, wood]);
  }
  const brand = f.animation ? '애니메이션 제작센터' : '사진예술 스튜디오';
  const caption = f.animation ? '그림이 움직이는 곳 · 07' : '사진 · 영상 촬영 스튜디오';
  const sign = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">
    <rect width="512" height="128" rx="10" fill="#fff5dc"/>
    <rect x="5" y="5" width="502" height="118" rx="8" fill="none" stroke="#b18a50" stroke-width="4"/>
    <path d="M20 34h34v28H20zM27 28h20v8H27zM24 70h26v5H24z" fill="${f.animation ? '#345f83' : '#376c58'}"/>
    ${f.animation ? '<path d="M22 84h30v19H22zM27 88l13 5-13 5z" fill="#dd8641"/>' : '<circle cx="37" cy="92" r="14" fill="#456b63"/><circle cx="37" cy="92" r="7" fill="#f6ddb1"/>'}
    <text x="292" y="56" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="42" fill="${f.animation ? '#294d70' : '#315c4b'}">${brand}</text>
    <text x="292" y="99" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#886744">${caption}</text>
  </svg>`, 512, 128);
  const tinyText = f.animation ? '작업중 · 08-07' : '촬영중 · 08-06';
  const tiny = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="96">
    <rect width="256" height="96" rx="7" fill="#fff3d8"/><rect x="4" y="4" width="248" height="88" rx="5" fill="none" stroke="#9a7444" stroke-width="4"/>
    <text x="128" y="62" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="29" fill="#334e54">${tinyText}</text>
  </svg>`, 256, 96);
  return Promise.all([commonTextures, sign, tiny]).then(([shared, name, number]) => [...shared, name, number]);
}

export default async function make(row) {
  const f = layout(row), { materials, M } = makeMaterials(row, f);
  walls(M, f);
  if (f.B) roofBarrel(M, f); else roofHip(M, f);
  windowDetails(M, f);
  entrance(M, f);
  rooftop(M, f, row);
  exterior(M, f);
  return { materials, textures: await texturesFor(row, f), bake: { strength: .15 } };
}
