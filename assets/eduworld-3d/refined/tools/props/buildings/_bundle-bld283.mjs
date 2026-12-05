import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld283-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Measured on all four originals. B adds a left canopy and changes the hip to a full gable.
function form(row) {
  const B = row.short.includes('-b-'), cx = B ? .075 : 0, cz = B ? -.79 : -.89;
  const bw = row.w - (B ? 1.15 : 1), bd = row.d - (B ? 2.58 : 2.38);
  return { B, cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2, top: B ? 3.13 : 2.78,
    rw: bw + .5, rd: bd + .5, deckW: bw * .75, edge: row.d / 2,
    wx: [-.37, -.185, .185, .37].map(t => cx + bw * t), ww: .115 * bw + .13 };
}

function face(material, vertices, repeat = 1.5) {
  const a = vertices[0], u = vertices[1].map((v, i) => v - a[i]), v = vertices[2].map((p, i) => p - a[i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const normal = n.map(t => t / length), axis = normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs)));
  const axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[axes[0]] / repeat, p[axes[1]] / repeat]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const part = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return part;
}

function roof(M, f, H) {
  const { cx: x, cz: z, rw: w, rd: d, top: e, B } = f, hx = w / 2, hz = d / 2;
  const fl = [x - hx, e, z + hz], fr = [x + hx, e, z + hz];
  const bl = [x - hx, e, z - hz], br = [x + hx, e, z - hz];
  const ridgeY = B ? 4.03 : H, rl = [x - hx * (B ? 1 : .5), ridgeY, z], rr = [x + hx * (B ? 1 : .5), ridgeY, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  if (B) {
    face(M.slate, [[x - hx, e - .1, z - hz], [x - hx, e - .1, z + hz], fl, rl, bl]);
    face(M.slate, [[x + hx, e - .1, z + hz], [x + hx, e - .1, z - hz], br, rr, fr]);
    // Six-sided ridge cap matches the original 4.0983 m silhouette exactly.
    cylinder(M.slate, x, H - .05, z, .05, w, { axis: 'x', seg: 6, res: 20 });
  } else {
    face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
    box(M.slate, x, H - .015, z, w / 2, .03, .06);
    for (const side of [-1, 1]) box(M.slate, x + side * hx, e, z, .10, .12, d);
  }
  for (const side of [-1, 1]) box(M.slate, x, e - (B ? .05 : 0), z + side * hz, w, .12, B ? .09 : .1);
  // A small wide vent sits on the rear slope; it never competes with the original ridge.
  const vx = x + f.bw * .23, vz = z - 1.7, vy = e + (ridgeY - e) * (1 - 1.7 / hz);
  box(M.steel, vx, vy + .055, vz, .48, .17, .32);
  box(M.slate, vx, vy + .15, vz, .54, .04, .37);
  for (let i = 0; i < 4; i++) box(M.dark, vx - .15 + i * .1, vy + .065, vz + .166, .025, .09, .012);
}

function facade(M, f) {
  const bottom = .18, t = .20;
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  // These sources have a closed masonry envelope, not an open cut-away.
  for (const side of [-1, 1]) box(M.wall, f.cx + side * (f.bw / 2 - t / 2), (bottom + f.top) / 2,
    f.cz, t, f.top - bottom, f.bd);
  const openings = f.wx.map(x => ({ x, w: f.ww, low: .73, high: 2.21 }));
  openings.push({ x: f.cx, w: 1.11, low: .18, high: 1.95 });
  const wall = (z, holes) => {
    let start = f.left + t;
    for (const hole of holes.sort((a, b) => a.x - b.x)) {
      const left = hole.x - hole.w / 2, right = hole.x + hole.w / 2;
      if (left > start) box(M.wall, (start + left) / 2, (bottom + f.top) / 2, z, left - start, f.top - bottom, t);
      if (hole.low > bottom) box(M.wall, hole.x, (bottom + hole.low) / 2, z, hole.w, hole.low - bottom, t);
      box(M.wall, hole.x, (hole.high + f.top) / 2, z, hole.w, f.top - hole.high, t);
      start = right;
    }
    const right = f.right - t;
    if (right > start) box(M.wall, (start + right) / 2, (bottom + f.top) / 2, z, right - start, f.top - bottom, t);
  };
  wall(f.front - t / 2, openings);
  wall(f.back + t / 2, [{ x: f.cx - f.bw * .27, w: .85, low: .18, high: 1.95 }]);
  // One fine cream belt and a low brick-like base course leave the plaster colour uninterrupted.
  for (const side of [-1, 1]) box(M.trim, f.cx + side * (f.bw / 2 + .012), .36, f.cz, .024, .10, f.bd);
  box(M.trim, f.cx, .36, f.back - .014, f.bw, .10, .028);
  box(M.floor, f.cx, .19, f.cz, f.bw - .4, .035, f.bd - .4);
}

function window(M, x, f, index, taxi) {
  const w = f.ww, h = 1.48, y = 1.47, z = f.front, b = .065;
  // Flat original jade glass, original 65 mm borders, 35 mm bars, all at distinct depths.
  box(M.glass, x, y, z + .077, w - .13, h - .13, .036);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * (w / 2 - b / 2), y, z + .03, b, h, .075);
    box(M.trim, x, y + s * (h / 2 - b / 2), z + .03, w - .13, b, .075);
  }
  box(M.trim, x, y, z + .105, .035, h - .13, .024);
  box(M.trim, x, y - .0475, z + .105, w - .13, .035, .024);
  box(M.trim, x, .725, z + .09, w + .09, .07, .19);
  for (const s of [-1, 1]) box(M.curtain, x + s * (w / 2 - .11), y + .02, z + .099, .045, h - .20, .012);
  // A shallow ticket-office display is visible in the recess, behind the proud outer frame.
  box(M.wood, x, 1.03, z + .112, w - .22, .035, .035);
  if (index % 2 === 0) {
    box(M.dark, x + .17, 1.19, z + .112, .29, .22, .018);
    box(M.sky, x + .17, 1.20, z + .127, .235, .15, .008);
    box(M.dark, x + .17, 1.055, z + .112, .035, .05, .022);
    box(M.paper, x - .23, 1.14, z + .112, .14, .19, .023);
  } else {
    for (let i = 0; i < 3; i++) {
      box([M.accent, M.gold, M.clay][i], x - .22 + i * .18, 1.17 + i % 2 * .015, z + .112, .12, .24, .018);
      box(M.paper, x - .22 + i * .18, 1.21, z + .126, .085, .026, .009);
    }
  }
  if (index === (taxi ? 3 : 0)) label(M.labels, [taxi ? 128 : 0, 64, 128, 64], x, 1.81, z + .103, w * .72, .33);
}

function door(M, f, rear = false) {
  const x = rear ? f.cx - f.bw * .27 : f.cx, z = rear ? f.back : f.front;
  local(x, 0, z, rear ? 180 : 0, () => {
    const w = rear ? .73 : .95, h = rear ? 1.65 : 1.65, bottom = .18;
    box(M.door, 0, bottom + h / 2, .10, w, h, .06);
    for (const side of [-1, 1]) box(M.trim, side * (w / 2 + .0475), 1.065, .075, .065, 1.77, .08);
    box(M.trim, 0, 1.9175, .075, w + .16, .065, .08);
    if (!rear) {
      for (const side of [-1, 1]) box(M.glass, side * .22, 1.43, .141, .32, .50, .018);
      box(M.gold, 0, 1.08, .144, .022, 1.45, .016);
      label(M.labels, [0, 160, 128, 32], -.015, .70, .146, .58, .12);
    } else {
      for (let i = 0; i < 4; i++) box(M.steel, 0, 1.38 + i * .07, .14, .42, .025, .018);
      label(M.labels, [0, 128, 256, 32], 0, 2.10, .014, .64, .13);
    }
    box(M.gold, w * .31, 1.02, .174, .026, .23, .026);
    for (const yy of [.92, 1.12]) box(M.gold, w * .31, yy, .146, .026, .025, .06);
    box(M.stone, 0, .04, .16, w + .15, .08, .28);
    box(M.trim, 0, .11, .12, w + .15, .06, .26);
    box(M.dark, 0, .146, .16, w * .74, .012, .14);
    // Bracket, light, and little shade touch the enclosing wall.
    box(M.dark, w / 2 + .21, 1.78, .06, .12, .18, .12);
    box(M.lamp, w / 2 + .21, 1.78, .129, .082, .12, .018);
    box(M.dark, w / 2 + .21, 1.885, .075, .17, .03, .15);
  });
}

function canopies(M, f, taxi) {
  const w = f.bw + 1, z = f.front + 1.05, y = 2.445;
  box(M.canopy, f.cx, y, z, w, .13, 2);
  // The original 10 cm timber posts stop exactly at the underside of the solid green slab.
  for (const side of [-1, 1]) {
    const x = f.cx + side * (w / 2 - .10), pz = f.edge - .13;
    box(M.post, x, 1.19, pz, .10, 2.38, .10);
    box(M.gold, x, .06, pz, .105, .12, .105);
    box(M.post, x, 2.345, pz - .09, .10, .07, .28);
  }
  if (f.B) {
    box(M.canopy, f.left - .10, y, f.cz, 1.10, .13, f.bd + 1);
    for (const x of [f.left - .55, f.left + .35]) box(M.post, x, 1.19, f.front + .40, .10, 2.38, .10);
  }
  // Original standing wall sign: same 1.8 x .75 m casing, above the rear edge of the canopy.
  box(M.accent, f.cx, 2.425, f.front + .12, 1.8, .75, .09);
  label(M.names, [0, taxi ? 128 : 0, 512, 128], f.cx, 2.425, f.front + .171, 1.71, .65, '+z', 512, 256);
  for (const side of [-1, 1]) box(M.gold, f.cx + side * .69, 2.61, f.front + .055, .045, .10, .11);
  // A second, modest hanging name repeats the name at the visible leading fascia.
  const hz = f.edge - .16;
  for (const side of [-1, 1]) box(M.dark, f.cx + side * 1.10, 2.30, hz, .025, .16, .025);
  box(M.accent, f.cx, 2.17, hz, 2.8, .38, .065);
  label(M.names, [108, (taxi ? 128 : 0) + 14, 390, 56], f.cx, 2.17, hz + .038, 2.63, .29, '+z', 512, 256);
  // Fine striped valance sits clear of the slab face; no roof or glass surface is overlaid.
  const stripes = Math.floor(w / .45);
  for (let i = 0; i < stripes; i++) if (i % 2 === 0) box(M.trim,
    f.cx - w / 2 + (i + .5) * w / stripes, 2.42, f.edge - .025, w / stripes * .55, .07, .012);
  for (const x of [f.cx - 1.8, f.cx + 1.8]) {
    box(M.dark, x, 2.36, f.front + 1.13, .40, .04, .12);
    box(M.lamp, x, 2.334, f.front + 1.13, .33, .012, .075);
  }
}

function ring(M, x, y, z) {
  const outer = .22, inner = .135, depth = .055, n = 12;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, mat = i % 3 === 0 ? M.clay : M.paper;
    const point = (r, angle, dz) => [x + Math.cos(angle) * r, y + Math.sin(angle) * r, z + dz];
    face(mat, [point(inner, a, depth / 2), point(outer, a, depth / 2), point(outer, b, depth / 2), point(inner, b, depth / 2)]);
    face(mat, [point(outer, a, -depth / 2), point(outer, b, -depth / 2), point(outer, b, depth / 2), point(outer, a, depth / 2)]);
    face(mat, [point(inner, b, -depth / 2), point(inner, a, -depth / 2), point(inner, a, depth / 2), point(inner, b, depth / 2)]);
  }
}

function deck(M, row, f, taxi) {
  const centerZ = f.edge - .68, railZ = f.edge - .03, dw = f.deckW;
  box(M.wood, f.cx, .07, centerZ, dw, .14, 1.30, { uv: .8 });
  const count = Math.ceil(dw / .34);
  for (let i = 0; i < count; i++) box(M.wood, f.cx - dw / 2 + (i + .5) * dw / count,
    .145, centerZ, dw / count - .014, .01, 1.29, { uv: .8 });
  for (const side of [-1, 1]) {
    const left = side < 0 ? f.cx - dw / 2 : f.cx + .475;
    const right = side < 0 ? f.cx - .475 : f.cx + dw / 2;
    box(M.trim, (left + right) / 2, .7775, railZ, right - left, .055, .06);
    for (let i = 0; i < 9; i++) box(M.post, left + (right - left) * i / 8, .45, railZ, .04, .60, .04);
    const px = f.cx + side * f.bw * .37, pz = f.edge - .38;
    box(M.mooring, px, .5, pz, .16, 1, .16);
    box(M.gold, px, .965, pz, .17, .07, .17);
    if (side === (taxi ? 1 : -1)) ring(M, px, .66, pz + .11);
    else {
      cylinder(M.gold, px, .74, pz + .095, .13, .035, { axis: 'z', seg: 10, res: 8 });
      cylinder(M.mooring, px, .74, pz + .119, .082, .02, { axis: 'z', seg: 10, res: 8 });
    }
  }
  // Catalog entrances include the standard 12 cm approach offset outside the exact centered bounds.
  // Keep the door of the boarding gate on that same approach line, at the footprint edge.
  const ex = row.entrance.x, ez = row.entrance.z - .12;
  if (Math.abs(ez - f.edge) > .0001 || row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected waterfront approach');
  box(M.door, ex, .46, ez - .048, .82, .62, .045);
  for (const s of [-1, 1]) box(M.gold, ex + s * .35, .46, ez - .018, .018, .52, .012);
  box(M.gold, ex, .46, ez - .018, .018, .52, .012);
  box(M.gold, ex + .28, .58, ez - .009, .035, .15, .018);
  for (const y of [.29, .66]) box(M.gold, ex - .448, y, ez - .035, .095, .045, .04);
  box(M.gold, ex + .444, .58, ez - .035, .075, .035, .04);
  label(M.labels, [0, 160, 128, 32], ex - .015, .60, ez - .022, .48, .10);
  box(M.stone, ex, .035, ez - .12, .94, .07, .24);
  box(M.trim, ex, .1025, ez - .20, .90, .065, .22);
}

function plant(M, x, z, floor = 0, scale = 1) {
  cylinder(M.pot, x, floor + .115 * scale, z, .14 * scale, .23 * scale, { seg: 8, res: 8 });
  cylinder(M.gold, x, floor + .23 * scale, z, .15 * scale, .04 * scale, { seg: 8, res: 8 });
  box(M.post, x, floor + .355 * scale, z, .025, .25 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4, yy = floor + (.40 + i % 2 * .10) * scale;
    const part = roundedBox(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .065 * scale,
      yy, z + Math.sin(a) * .065 * scale, .22 * scale, .18 * scale, .17 * scale, .045 * scale, soft);
    transform(part, { rotY: i * 53, about: [x, yy, z] });
  }
}

function bench(M, x, z, floor, width = 1.35) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .37, floor + .19, z, .055, .38, .30);
    box(M.dark, x + s * width * .37, floor + .55, z - .13, .045, .40, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, floor + .405, z - .10 + i * .10, width, .05, .085);
  for (let i = 0; i < 2; i++) box(M.wood, x, floor + .60 + i * .11, z - .13, width, .08, .035);
}

function utilities(M, f, taxi) {
  const acx = f.cx + .22 * f.bw, acy = f.B ? 2.12 : 1.92, acz = f.back - .12;
  for (const s of [-1, 1]) {
    box(M.dark, acx + s * .27, acy - .265, f.back - .12, .045, .04, .27);
    box(M.dark, acx + s * .27, acy - .19, f.back - .025, .045, .19, .05);
  }
  roundedBox(M.paper, acx, acy, acz, .78, .48, .22, .025, soft);
  cylinder(M.dark, acx - .15, acy, acz - .12, .16, .02, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, acx - .15, acy, acz - .136, .057, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, acx - .15, acy + i * .048, acz - .14, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, acx + .23, acy - .14 + i * .07, acz - .118, .17, .018, .012);
  box(M.paper, acx + .44, acy - .32, f.back - .025, .035, .53, .05);
  box(M.pipe, f.cx, f.top - .07, f.back - .055, f.bw, .06, .07);
  for (const x of [f.left + .13, f.right - .13]) {
    cylinder(M.pipe, x, f.top / 2, f.back - .07, .032, f.top, { seg: 8, res: 8 });
    for (const y of [.42, 1.45, f.top - .18]) box(M.dark, x, y, f.back - .03, .085, .03, .06);
    box(M.pipe, x, .045, f.back - .08, .064, .09, .14);
  }
  for (let i = 0; i < 2; i++) {
    const x = f.right - .40 - i * .37, z = f.back - .12;
    box(i ? M.canopy : M.accent, x, .23, z, .28, .46, .20);
    box(M.dark, x, .48, z, .30, .04, .22);
    label(M.labels, [i * 128, 192, 128, 32], x, .30, z - .107, .22, .09, '-z');
  }
  // Front address and notices sit on the wall, 7 mm in front of their backing boards.
  const px = f.right - .25, py = f.B ? 2.77 : 2.32;
  box(M.accent, px, py, f.front + .022, .38, .17, .044);
  label(M.labels, [f.B ? 128 : 0, taxi ? 32 : 0, 128, 32], px, py, f.front + .051, .35, .13);
  const nx = f.cx - f.bw * .275, nz = f.front + .055;
  box(M.accent, nx, 1.58, nz, .40, .58, .11);
  label(M.labels, [0, 64, 128, 64], nx, 1.58, nz + .063, .34, .48);
}

function passengerDetails(M, f) {
  // A map case fastened to the original blank side wall, within its roof overhang.
  local(f.right, 1.62, f.cz + .25, 90, () => {
    box(M.accent, 0, 0, .032, .96, .72, .064);
    label(M.routes, [0, 0, 256, 144], 0, 0, .071, .89, .64);
    for (const s of [-1, 1]) box(M.gold, s * .43, -.30, .074, .024, .024, .014);
  });
  const x = f.left + .30, z = f.front + .43;
  box(M.dark, x, .02, z, .43, .04, .36);
  if (f.B) {
    // B's larger service offer: a compact ticket machine on its own feet.
    roundedBox(M.accent, x, .58, z, .40, 1.08, .33, .025, soft);
    box(M.dark, x, .88, z + .176, .31, .31, .022);
    label(M.routes, [0, 144, 128, 64], x, .88, z + .193, .27, .26);
    box(M.dark, x + .09, .62, z + .177, .10, .11, .025);
    box(M.gold, x + .09, .62, z + .195, .065, .012, .012);
    box(M.dark, x, .39, z + .174, .27, .035, .018);
    box(M.gold, x, .36, z + .21, .29, .025, .10);
    box(M.door, x, .20, z + .172, .31, .21, .014);
  } else {
    // A keeps a low timber leaflet cabinet with three visible folded guides.
    box(M.wood, x, .34, z, .40, .60, .32);
    box(M.accent, x, .64, z + .005, .43, .055, .35);
    label(M.routes, [128, 144, 128, 64], x, .37, z + .168, .33, .26);
    for (let i = 0; i < 3; i++) {
      box([M.paper, M.sky, M.clay][i], x - .12 + i * .12, .735, z - .04, .085, .15, .08);
      box(M.gold, x - .12 + i * .12, .70, z + .008, .075, .025, .014);
    }
  }
}

export default async function make(row) {
  const f = form(row), taxi = row.short.includes('-09-'), materials = [], M = {};
  const add = (key, color, extra = {}) => M[key] = materials.push({ name: key, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  add('slate', [.1221, .1779, .2016, 1]);
  add('roof', [.145, .205, .230, 1], { texture: 3 });
  add('canopy', f.B ? [.245, .365, .167, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]); add('mooring', [.314, .1356, .063, 1]);
  add('door', f.B ? (taxi ? [.085, .135, .245, 1] : [.10, .20, .25, 1]) : [.1384, .2623, .227, 1]);
  add('accent', f.B || taxi ? [.095, .185, .265, 1] : [.11, .26, .19, 1]);
  add('gold', [.6584, .4397, .147, 1]); add('wood', [1, 1, 1, 1], { texture: 2 });
  add('dark', rgba(P.charcoal, .40)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('paper', rgba(P.cream)); add('curtain', rgba(f.B ? P.peach : P.sand)); add('floor', rgba(P.sand));
  add('sky', rgba(P.sky, .82)); add('clay', rgba(P.clay, .82)); add('lamp', rgba(P.butter));
  add('pot', rgba(f.B ? P.clay : P.teal, .66)); add('leaf', rgba(P.sage, .40)); add('leafLight', rgba(P.mint, .53));
  add('names', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('routes', [1, 1, 1, 1], { texture: 4 });

  facade(M, f); roof(M, f, row.h);
  for (let i = 0; i < f.wx.length; i++) window(M, f.wx[i], f, i, taxi);
  door(M, f); door(M, f, true); canopies(M, f, taxi); deck(M, row, f, taxi); utilities(M, f, taxi);
  passengerDetails(M, f);
  bench(M, f.cx + f.bw * .20, f.edge - .91, .15, taxi ? 1.10 : 1.35);
  plant(M, f.cx - f.bw * .25, f.edge - .93, .15, f.B ? 1 : .87);
  plant(M, f.right - .24, f.front + .46, 0, .82);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
