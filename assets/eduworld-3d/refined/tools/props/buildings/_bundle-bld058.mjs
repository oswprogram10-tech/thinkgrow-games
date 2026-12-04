// Preserve the four source healthcare dioramas: open fronts, 18 cm walls,
// narrow flat rear roof strips, and the original equipment sizes and positions.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { TYPES, makeTextures } from './_bundle-bld058-art.mjs';

const M = { wall: 0, inside: 1, ivory: 2, roof: 3, accent: 4, dark: 5, glass: 6, steel: 7, wood: 8, tile: 9, brick: 10, sign: 11, info: 12, art: 13, butter: 14, peach: 15, green: 16, soil: 17, light: 18, mint: 19, linen: 20, carton: 21, lilac: 22, sky: 23 };
const CONFIG = {
  255: { cx: .2166, W: 5.6, D: 4.2, back: -2.245, accent: 'teal', soft: 'mint' },
  256: { cx: 0, W: 5.6, D: 4.2, back: -2.245, accent: 'sage', soft: 'mint' },
  257: { cx: 0, W: 5.6, D: 4.2, back: -2.5275, accent: 'sky', soft: 'sky' },
  258: { cx: -.17055, W: 4.6, D: 3.6, back: -1.945, accent: 'peach', soft: 'blush' },
};
const TINY = { seg: 1, res: 8 };
const linear = (color) => [...color.map((v) => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }), 1];
const rgb = (name) => linear(PALETTE[name]);
function soft(mat, x, y, z, w, h, d, radius = .016) { return roundedBox(mat, x, y, z, w, h, d, radius, TINY); }
function atlas(mat, tile, cols, rows, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), col = tile % cols, row = Math.floor(tile / cols);
  // Half-pixel insets keep neighboring atlas cells out of the filtered edge.
  const inset = mat === M.sign ? .001 : .002;
  const u0 = col / cols + inset, u1 = (col + 1) / cols - inset, v0 = row / rows + inset, v1 = (row + 1) / rows - inset;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0]; return p;
}
const label = (tile, ...args) => atlas(M.info, tile, 4, 4, ...args);
const art = (tile, ...args) => atlas(M.art, tile, 4, 4, ...args);
function sign(index, x, y, z, w = 2.55, h = .40) {
  box(M.roof, x, y, z, w + .08, h + .065, .075);
  atlas(M.sign, index, 1, 4, x, y, z + .041, w, h);
}
function beam(mat, a, b, t = .035) {
  const delta = b.map((v, k) => v - a[k]), length = Math.hypot(...delta);
  const p = box(mat, ...a.map((v, k) => (v + b[k]) / 2), t, length, t);
  const y = delta.map((v) => v / length), ref = Math.abs(y[2]) < .9 ? [0, 0, 1] : [1, 0, 0];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const raw = cross(y, ref), r = Math.hypot(...raw), x = raw.map((v) => v / r), z = cross(x, y), center = a.map((v, k) => (v + b[k]) / 2);
  for (let i = 0; i < p.positions.length; i += 3) {
    const v = p.positions.slice(i, i + 3).map((v, k) => v - center[k]), n = p.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) { p.positions[i + k] = center[k] + v[0] * x[k] + v[1] * y[k] + v[2] * z[k]; p.normals[i + k] = n[0] * x[k] + n[1] * y[k] + n[2] * z[k]; }
  }
  p.box = { min: [0, 1, 2].map((k) => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map((k) => Math.max(...p.positions.filter((_, i) => i % 3 === k))) }; return p;
}

// A real ring, rather than a solid disk: matches the original laundry portholes.
function ring(mat, x, y, z, outer, inner, depth, seg = 20) {
  const P = [], N = [], U = [], I = [];
  const patch = (points, normals) => {
    const base = P.length / 3; P.push(...points.flat()); N.push(...normals.flat()); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  for (let i = 0; i < seg; i++) {
    const a = i * Math.PI * 2 / seg, b = (i + 1) * Math.PI * 2 / seg;
    const pt = (r, a, d) => [x + r * Math.cos(a), y + r * Math.sin(a), z + d];
    for (const s of [-1, 1]) {
      const points = [pt(inner, a, s * depth / 2), pt(outer, a, s * depth / 2), pt(outer, b, s * depth / 2), pt(inner, b, s * depth / 2)];
      if (s < 0) points.reverse(); patch(points, points.map(() => [0, 0, s]));
    }
    for (const [r, s] of [[outer, 1], [inner, -1]]) {
      const points = [pt(r, a, -depth / 2), pt(r, b, -depth / 2), pt(r, b, depth / 2), pt(r, a, depth / 2)];
      const normals = [a, b, b, a].map((v) => [s * Math.cos(v), s * Math.sin(v), 0]);
      if (s < 0) { points.reverse(); normals.reverse(); } patch(points, normals);
    }
  }
  allParts().push({ material: mat, positions: P, normals: N, uvs: U, indices: I, box: { min: [x - outer, y - outer, z - depth / 2], max: [x + outer, y + outer, z + depth / 2] } });
}

function plant(x, z, floor = .12, size = 1, flowers = false) {
  const r = .13 * size, top = floor + .25 * size;
  cylinder(M.peach, x, floor + .115 * size, z, r, .23 * size, { seg: 8, res: 8 });
  cylinder(M.ivory, x, floor + .235 * size, z, r + .012 * size, .035 * size, { seg: 8, res: 8 });
  cylinder(M.soil, x, floor + .255 * size, z, r - .01 * size, .012 * size, { seg: 8, res: 8 });
  for (const [i, dx] of [-.08, .015, .09].entries()) {
    beam(M.green, [x, top, z], [x + dx * size, top + (.23 + i * .035) * size, z + (i - 1) * .045 * size], .018 * size);
    const p = soft(flowers ? M.butter : M.green, x + dx * size, top + (.21 + i * .035) * size, z + (i - 1) * .045 * size, .16 * size, .09 * size, .09 * size, .025 * size);
    transform(p, { rotZ: i % 2 ? -28 : 30, about: [x + dx * size, top + (.21 + i * .035) * size, z] });
  }
}
function bench(x, z, floor = 0, width = 1.20) {
  for (const sx of [-1, 1]) for (const dz of [-.13, .13]) box(M.roof, x + sx * (width / 2 - .12), floor + .22, z + dz, .055, .44, .055);
  for (const dz of [-.13, 0, .13]) box(M.wood, x, floor + .455, z + dz, width, .055, .105, { uv: .8 });
  for (const sx of [-1, 1]) box(M.roof, x + sx * (width / 2 - .12), floor + .67, z - .16, .055, .46, .045);
  for (const y of [.64, .79]) box(M.wood, x, floor + y, z - .17, width, .10, .035, { uv: .8 });
}
function bin(x, z, floor = .12, tile = 6) {
  soft(M.mint, x, floor + .23, z, .30, .46, .27, .02);
  box(M.roof, x, floor + .465, z, .325, .045, .29);
  label(tile, x, floor + .27, z + .14, .21, .22);
}

function shell(C, type) {
  const { cx, W, D, back } = C, front = back + D, cz = back + D / 2;
  // Only the source floor slab; no surrounding pavement or new plaza.
  box(M.tile, cx, .06, cz, W, .12, D, { uv: 1.4 });
  // Back wall has actual framed window openings.
  box(M.brick, cx, .27, back + .09, W, .30, .18, { uv: 1.2 });
  box(M.wall, cx, .8975, back + .09, W, .955, .18);
  box(M.wall, cx, 2.3625, back + .09, W, .515, .18);
  const spacing = W * .23, openings = [-spacing, 0, spacing].map((dx) => [cx + dx - .415, cx + dx + .415]);
  let left = cx - W / 2;
  for (const [lo, hi] of [...openings, [cx + W / 2, cx + W / 2]]) {
    if (lo > left) box(M.wall, (left + lo) / 2, 1.74, back + .09, lo - left, .73, .18);
    left = hi;
  }
  for (const s of [-1, 1]) {
    const x = cx + s * (W / 2 - .09);
    // The sterilizer rack projects through the source's side: leave a fitted
    // service opening so its separate posts and shelves are not buried in plaster.
    const intervals = type === 255 && s < 0 ? [[back, -1.02], [1.30, front]] : [[back, front]];
    for (const [lo, hi] of intervals) {
      box(M.brick, x, .27, (lo + hi) / 2, .18, .30, hi - lo, { uv: 1.2 });
      box(M.wall, x, 1.52, (lo + hi) / 2, .18, 2.20, hi - lo);
      box(M.inside, cx + s * (W / 2 - .185), 1.52, (lo + hi) / 2, .010, 2.20, hi - lo);
      box(M.wood, cx + s * (W / 2 - .205), .19, (lo + hi) / 2, .035, .12, hi - lo, { uv: .8 });
    }
    box(M.ivory, x, 1.37, front + .005, .18, 2.5, .012);
  }
  box(M.inside, cx, .89, back + .186, W - .36, .94, .012);
  box(M.inside, cx, 2.365, back + .186, W - .36, .51, .012);
  box(M.wood, cx, .19, back + .205, W - .36, .12, .035, { uv: .8 });
  // Preserve the exact original flat roof: 48% of the room depth.
  box(M.roof, cx, 2.70, back + D * .24, W + .18, .16, D * .48);
  box(M.accent, cx, 2.615, back + D * .48 - .025, W + .14, .035, .05);
  for (const x of [cx - W * .24, cx + W * .24]) {
    box(M.steel, x, 2.575, back + .79, .64, .09, .23);
    box(M.light, x, 2.523, back + .79, .57, .018, .17);
  }
  windows(C);
  services(C);
  // A small wall-mounted role marker is readable from the adjoining street.
  const markerX = cx + W / 2;
  box(M.ivory, markerX + .020, 1.82, .43, .040, .50, .62);
  art([0, 3, 14, 15][TYPES.indexOf(type)], markerX + .044, 1.82, .43, .54, .43, '+x');
}

function windows(C) {
  const { cx, W, back } = C;
  for (const dx of [-W * .23, 0, W * .23]) {
    const x = cx + dx;
    // Exact source green, flat and opaque. Frames stand clear of both panes.
    box(M.glass, x, 1.74, back - .117, .70, .60, .036);
    for (const s of [-1, 1]) {
      box(M.ivory, x + s * .3825, 1.74, back - .07, .065, .73, .075);
      box(M.ivory, x, 1.74 + s * .3325, back - .07, .70, .065, .075);
    }
    box(M.ivory, x, 1.74, back - .143, .035, .60, .024);
    box(M.ivory, x, 1.6925, back - .143, .70, .035, .024);
    box(M.ivory, x, 1.37, back - .13, .92, .07, .19);
    // Interior reveals, curtains and sill objects make the cut-away feel inhabited.
    for (const s of [-1, 1]) {
      box(M.ivory, x + s * .3825, 1.74, back + .08, .065, .73, .23);
      box(M.linen, x + s * .29, 1.75, back + .18, .09, .56, .035);
    }
    box(M.ivory, x, 2.0725, back + .08, .70, .065, .23);
    box(M.wood, x, 1.37, back + .12, .92, .07, .25, { uv: .8 });
    for (let i = 0; i < 3; i++) box([M.peach, M.butter, M.mint][i], x - .12 + i * .085, 1.485 + i * .012, back + .17, .055, .16 + i * .024, .085);
  }
}

function services(C) {
  const { cx, W, back } = C, x = cx + W / 2 - .35;
  box(M.roof, cx, 2.585, back - .035, W - .12, .075, .07);
  cylinder(M.steel, x, 1.325, back - .11, .03, 2.43, { seg: 8, res: 8 });
  for (const y of [.25, 1.23, 2.39]) box(M.ivory, x, y, back - .045, .10, .045, .16);
  box(M.steel, x, .09, back - .11, .06, .08, .16);
  // Wall vents keep the original roof silhouette and height intact.
  const vx = cx - W / 2 + .55;
  box(M.ivory, vx, 2.32, back - .065, .43, .28, .13);
  for (let i = 0; i < 4; i++) box(M.dark, vx, 2.24 + i * .052, back - .136, .33, .016, .012);
  const ax = cx + W / 2 - 1.0, ay = .82, az = back - .10;
  soft(M.ivory, ax, ay, az, .75, .48, .19, .02);
  for (const s of [-1, 1]) box(M.steel, ax + s * .27, ay - .275, back - .045, .045, .07, .24);
  ring(M.steel, ax - .13, ay, az - .104, .165, .141, .012, 16);
  for (const ang of [0, 60, 120]) {
    const p = box(M.dark, ax - .13, ay, az - .108, .27, .023, .008);
    transform(p, { rotZ: ang, about: [ax - .13, ay, az - .108] });
  }
  for (let i = 0; i < 4; i++) box(M.steel, ax + .225, ay - .12 + i * .075, az - .103, .14, .025, .012);
  // Small service plate on the back of the unit, physically clear of the wall.
  label(7, vx, .72, back - .095, .34, .33, '-z');
}

function entrance(row, C, index) {
  const x = row.entrance.x, edge = Math.min(row.entrance.z, row.d / 2), z = edge - .10;
  // Three source triggers are 75 mm beyond the catalog envelope. Their landing
  // ends at that envelope; the door faces the trigger along the same x and normal.
  box(M.brick, x, .0225, edge - .275, 1.50, .045, .55, { uv: 1.2 });
  box(M.ivory, x, .0575, edge - .20, 1.12, .025, .38);
  box(M.ivory, x, .835, z - .035, 1.01, 1.58, .08);
  box(M.roof, x, .795, z + .025, .85, 1.50, .045);
  // Clean glass upper panel and the source's three warm vertical strips.
  box(M.glass, x, 1.125, z + .052, .65, .56, .012);
  for (const s of [-1, 1]) box(M.ivory, x + s * .343, 1.125, z + .061, .028, .62, .030);
  box(M.ivory, x, .82, z + .065, .71, .035, .040);
  for (const dx of [-.25, 0, .25]) box(M.wood, x + dx, .43, z + .052, .028, .63, .018, { uv: .5 });
  box(M.butter, x + .27, .79, edge - .017, .045, .20, .026);
  box(M.steel, x + .27, .79, edge - .043, .035, .16, .028);
  box(M.ivory, x, 1.66, z - .035, 1.01, .08, .08);
  box(M.roof, x, 1.75, edge - .31, 1.35, .10, .50);
  for (let i = 0; i < 6; i++) box(i % 2 ? M.ivory : M.accent, x - .555 + i * .222, 1.807, edge - .31, .213, .014, .47);
  box(M.accent, x, 1.69, edge - .063, 1.35, .055, .024);
  box(M.steel, x + .58, 1.48, z - .015, .18, .12, .09);
  box(M.light, x + .58, 1.47, z + .039, .09, .075, .025);
  box(M.roof, x + .58, 1.27, z - .002, .26, .21, .045);
  label(index, x + .58, 1.27, z + .025, .24, .19);
  // Sanitizer and notice belong on the retained door jamb, beside the opening.
  box(M.ivory, x - .49, 1.02, z + .025, .13, .22, .09);
  box(M.mint, x - .49, 1.025, z + .077, .09, .14, .025);
  label(4, x - .49, 1.02, z + .093, .075, .075);
  box(M.ivory, x + .61, .94, z - .01, .24, .30, .045);
  label(index === 3 ? 15 : 5, x + .61, .94, z + .016, .21, .26);
}

function sterilizer(C) {
  const x = -1.8666;
  // Exact projecting rack platform and two 108.5 mm uprights.
  box(M.tile, x, .19375, .0125, 2.48, .3875, 2.015, { uv: 1.4 });
  for (const sx of [-1, 1]) box(M.roof, x + sx * 1.085, 1.27875, -.53, .1085, 2.5575, .93);
  for (let row = 0; row < 3; row++) {
    const shelfY = .28675 + row * .93;
    box(M.ivory, x, shelfY, -.53, 2.17, .1085, .93);
    box(M.linen, x, shelfY + .062, -.53, 2.17, .0155, .93);
    box(M.steel, x, shelfY + .057, -.058, 2.17, .038, .035);
    for (let col = 0; col < 3; col++) {
      const bx = x + (col - 1) * .6076, by = .62 + row * .93;
      soft(col === 1 ? M.butter : M.carton, bx, by, -.53, .5425, .527, .651, .012);
      box(M.ivory, bx, by, -.198, .035, .523, .018);
      box(M.ivory, bx, by + .04, -.195, .34, .15, .022);
      art(0, bx, by + .04, -.180, .29, .13);
      box(M.wood, bx, by + .269, -.53, .54, .014, .65, { uv: .65 });
    }
  }
  soft(M.roof, x, .50375, .9425, 1.705, .2325, .62, .02);
  box(M.steel, x, .628, .9425, 1.64, .016, .56);
  for (const bx of [x - .48, x + .13]) {
    box(M.ivory, bx, .67, .93, .40, .07, .30);
    art(13, bx, .709, .93, .34, .24, 'up');
  }
  // Original low seating / packing platform at the front right.
  box(M.tile, 1.7846, .15, 1.955, 1.8, .30, .70, { uv: 1.4 });
  for (let i = 0; i < 4; i++) box(M.wood, 1.7846, .315, 1.69 + i * .17, 1.72, .03, .14, { uv: .8 });
  // The source's tall green panel becomes the front of a compact sterile cabinet.
  box(M.ivory, 2.2326, .97, .44, .70, 1.70, .36);
  box(M.glass, 2.2326, .97, .695, .70, 1.70, .15);
  for (const y of [.15, .88, 1.79]) box(M.ivory, 2.2326, y, .785, .72, .045, .03);
  box(M.ivory, 2.2326, .97, .787, .035, 1.60, .03);
  box(M.ivory, 2.2326, 1.57, .784, .52, .27, .034);
  art(1, 2.2326, 1.57, .807, .48, .23);
  for (const sx of [-1, 1]) box(M.steel, 2.2326 + sx * .08, 1.04, .814, .023, .26, .03);
  label(13, 1.11, 1.78, C.back + .202, .56, .42);
  sign(0, 1.20, 2.38, C.back + C.D * .48 + .032, 2.50, .38);
  for (const x of [.25, 2.15]) box(M.steel, x, 2.585, C.back + C.D * .48 - .015, .035, .07, .13);
  plant(2.56, 1.87, .33, .65, true);
  bin(.39, 1.25);
}

function pharmacy(C) {
  // Keep the 5 x 4 drawer bank and its original full 2.79 m height.
  for (const x of [-1.94, 1.94]) box(M.roof, x, 1.455, -.27, .06, 2.67, .24);
  for (let row = 0; row < 4; row++) {
    const cy = .6975 + row * .62;
    box(M.steel, 0, cy - .249, -.096, 3.88, .033, .58);
    for (let col = 0; col < 5; col++) {
      const x = -1.55 + col * .775;
      soft(M.ivory, x, cy, -.096, .651, .465, .5425, .014);
      box(row % 2 ? M.mint : M.butter, x, cy + .07, .184, .55, .22, .018);
      label(8 + col, x, cy + .07, .198, .49, .19);
      // Separate handles are properly supported against the original drawer face.
      for (const s of [-1, 1]) box(M.roof, x + s * .17, cy - .085, .199, .035, .04, .05);
      box(M.roof, x, cy - .085, .226, .3875, .0465, .031);
    }
  }
  soft(M.ivory, 0, 1.18575, 1.919, 3.10, .1395, 1.054, .025);
  for (const x of [-1.24, 1.24]) box(M.roof, x, .558, 1.919, .1085, 1.116, .837);
  box(M.accent, 0, .88, 2.30, 2.48, .34, .06);
  sign(1, 0, .895, 2.338, 2.30, .30);
  // Preserve the terminal's chunky silhouette and the round compounding vessel.
  soft(M.roof, -.5425, 1.581, 1.919, .465, .620, .465, .016);
  box(M.steel, -.5425, 1.26325, 1.919, .465, .0155, .465);
  art(11, -.5425, 1.608, 2.157, .37, .39);
  box(M.mint, -.5425, 1.283, 2.22, .55, .055, .18);
  for (let k = 0; k < 5; k++) box(M.ivory, -.7425 + k * .10, 1.3145, 2.22, .065, .008, .11);
  cylinder(M.butter, .465, 1.395, 1.919, .31, .248, { seg: 16, res: 8 });
  box(M.steel, .465, 1.26325, 1.919, .64, .0155, .64);
  cylinder(M.wood, .465, 1.526, 1.919, .317, .018, { seg: 16, res: 8 });
  for (let i = 0; i < 3; i++) {
    const x = 1.06 + (i % 2) * .22, z = 1.75 + Math.floor(i / 2) * .26;
    cylinder(M.mint, x, 1.3655, z, .07, .22, { seg: 8, res: 8 });
    cylinder(M.ivory, x, 1.49, z, .077, .045, { seg: 8, res: 8 });
    art(3, x, 1.37, z + .073, .09, .14);
  }
  box(M.wood, 2.25, .48, -.35, .53, .72, .62, { uv: .8 });
  box(M.ivory, 2.25, .86, -.35, .57, .045, .65);
  box(M.mint, 2.25, .889, -.35, .35, .014, .35);
  beam(M.steel, [2.4, .89, -.48], [2.4, 1.12, -.48], .03);
  beam(M.steel, [2.4, 1.12, -.48], [2.25, 1.12, -.40], .03);
  art(2, 2.15, 1.65, C.back + .204, .45, .44);
  plant(2.44, 1.46, .12, .75);
  bin(2.27, .70);
  bench(.48, .65, .12, 1.05);
}

function laundry(C) {
  for (let i = 0; i < 3; i++) {
    const x = -1.55 + i * 1.55;
    soft(M.ivory, x, .93, .7065, 1.3175, 1.55, 1.24, .025);
    for (const dx of [-.47, .47]) for (const z of [.20, 1.16]) box(M.dark, x + dx, .1375, z, .12, .035, .12);
    box(M.accent, x, 1.59, 1.341, 1.18, .16, .028);
    art(8 + i, x - .16, 1.575, 1.359, .48, .14);
    for (const dx of [.28, .44]) cylinder(dx > .3 ? M.peach : M.mint, x + dx, 1.59, 1.364, .035, .025, { axis: 'z', seg: 8, res: 8 });
    ring(M.roof, x, 1.0075, 1.373, .4185, .2945, .0775, 20);
    cylinder(M.glass, x, 1.0075, 1.389, .293, .018, { axis: 'z', seg: 20, res: 8 });
    box(M.steel, x + .33, 1.0075, 1.427, .048, .17, .035);
    box(M.steel, x, .35, 1.344, .68, .055, .025);
    box(M.dark, x, .35, 1.361, .57, .023, .010);
    // Bundled utility risers are supported by the retained back wall.
    cylinder(M.steel, x + .40, 1.22, .10, .03, 1.85, { seg: 8, res: 8 });
    beam(M.steel, [x + .4, 2.145, .10], [x + .4, 2.145, C.back + .19], .055);
    box(M.ivory, x + .4, 2.145, C.back + .205, .14, .14, .045);
  }
  // The original seven rollers and two full-depth side legs remain separate.
  for (const x of [-1.4725, 1.4725]) box(M.roof, x, .59675, 2.2565, .155, 1.1935, .992);
  box(M.roof, 0, 1.1005, 2.2565, 3.10, .186, .961);
  for (const z of [1.84, 2.67]) box(M.steel, 0, 1.20125, z, 3.10, .0155, .055);
  for (let i = 0; i < 7; i++) {
    const x = -1.333 + i * .4443333333;
    box(M.ivory, x, 1.23225, 2.2565, .155, .0465, .93);
  }
  // Folded linen is low enough to keep all seven roller intervals readable.
  for (let i = 0; i < 3; i++) soft(i === 1 ? M.mint : M.linen, .16, 1.29 + i * .066, 2.25, .54, .063, .48, .012);
  label(14, 2.31, 1.99, C.back + .205, .43, .35);
  sign(2, .38, 2.38, C.back + C.D * .48 + .032, 2.65, .38);
  for (const x of [-.60, 1.36]) box(M.steel, x, 2.585, C.back + C.D * .48 - .015, .035, .07, .13);
  // Wall-supported linen shelf and a laundry collection bin.
  box(M.wood, 2.51, 2.04, .05, .24, .06, 1.06, { uv: .8 });
  box(M.steel, 2.64, 1.95, -.30, .12, .16, .035);
  for (let i = 0; i < 3; i++) box(M.linen, 2.51, 2.10 + i * .065, -.12, .23, .06, .48);
  bin(2.34, 1.70, .12, 14);
  plant(-2.39, .87, .12, .65);
  for (const z of [2.26, 2.52]) {
    for (const x of [2.12, 2.57]) {
      box(M.steel, x, .31, z, .035, .62, .035);
      box(M.ivory, x, .0125, z, .085, .025, .10);
    }
    box(M.steel, 2.345, .62, z, .485, .035, .035);
  }
}

function hospice(C) {
  const x = -1.88175;
  soft(M.roof, x, .6975, -.01, 1.1625, .279, 2.2475, .018);
  for (const dx of [-.465, .465]) for (const z of [-.94, .92]) {
    box(M.roof, x + dx, .372, z, .0775, .465, .0775);
    box(M.dark, x + dx, .12975, z, .10, .0195, .10);
  }
  box(M.wood, x, .8525, -.01, 1.07, .031, 2.06, { uv: .8 });
  soft(M.linen, x, .95325, -.01, 1.054, .1705, 2.046, .035);
  soft(M.butter, x, 1.12375, -.6765, .868, .1705, .496, .035);
  soft(M.peach, x, 1.064, .315, 1.066, .052, 1.36, .018);
  for (const z of [.07, .29, .51, .73]) box(M.ivory, x, 1.094, z, 1.04, .008, .015);
  box(M.wood, x, 1.055, -1.10, 1.13, .44, .065, { uv: .8 });
  for (const dx of [-.50, .50]) box(M.steel, x + dx, .95, .80, .025, .39, .03);
  box(M.steel, x + .50, 1.15, .40, .025, .025, .83);
  // Retain the source's projecting workstation base and the privacy partition.
  box(M.roof, 1.39805, .062, .269, 2.325, .124, 1.86);
  box(M.glass, .23555, 1.054, .269, .124, 1.86, 1.86);
  box(M.wall, 1.39805, 1.054, -.661, 2.325, 1.86, .124);
  box(M.ivory, .23555, 1.994, .269, .15, .02, 1.86);
  for (const z of [-.64, 1.18]) box(M.ivory, .23555, 1.054, z, .15, 1.86, .028);
  box(M.ivory, 1.39805, 1.994, -.661, 2.325, .02, .15);
  soft(M.ivory, 1.39805, 1.18575, .269, 1.395, .1395, 1.054, .022);
  for (const dx of [-.558, .558]) box(M.roof, 1.39805 + dx, .558, .269, .1085, 1.116, .837);
  soft(M.roof, 1.39805, 1.61975, -.01, 1.1625, .6975, .124, .016);
  box(M.steel, 1.39805, 1.26325, -.01, 1.1625, .0155, .124);
  box(M.ivory, 1.39805, 1.581, .058, .97, .505, .012);
  box(M.glass, 1.39805, 1.581, .083, .93, .465, .03875);
  art(5, 1.39805, 1.581, .107, .89, .425);
  box(M.ivory, 1.39805, 1.2805, .48, .77, .05, .22);
  for (let i = 0; i < 6; i++) box(M.roof, 1.11 + i * .10, 1.31, .48, .06, .009, .12);
  art(2, 1.86, 1.268, .38, .23, .31, 'up');
  box(M.wood, -.69, .405, -.60, .49, .57, .53, { uv: .8 });
  box(M.ivory, -.69, .7075, -.60, .53, .035, .57);
  for (const y of [.29, .52]) {
    box(M.ivory, -.69, y, -.324, .41, .18, .025);
    box(M.roof, -.69, y, -.304, .16, .025, .024);
  }
  plant(-.69, -.60, .73, .55, true);
  // Patient reading light is fixed to the bed headboard.
  beam(M.steel, [-1.42, 1.18, -1.10], [-1.42, 1.62, -1.10], .025);
  beam(M.steel, [-1.42, 1.62, -1.10], [-1.65, 1.62, -.93], .025);
  soft(M.butter, -1.65, 1.60, -.93, .21, .12, .17, .02);
  box(M.light, -1.65, 1.532, -.93, .17, .015, .12);
  sign(3, .10, 2.38, C.back + C.D * .48 + .032, 2.35, .38);
  for (const x of [-.74, .94]) box(M.steel, x, 2.585, C.back + C.D * .48 - .015, .035, .07, .13);
  art(6, -.55, 1.87, C.back + .203, .67, .48);
  bench(1.13, 1.52, .12, 1.03);
  plant(1.85, 1.57, .12, .76);
  bin(-.39, 1.18, .12);
}

export default async function make(row) {
  const type = Number(row.short?.match(/mf-(\d+)/)?.[1] || row.id?.match(/mf-(\d+)/)?.[1]), index = TYPES.indexOf(type), C = CONFIG[type];
  if (!C) throw Error(`bld058: unsupported building ${row.id}`);
  shell(C, type);
  entrance(row, C, index);
  [sterilizer, pharmacy, laundry, hospice][index](C);
  return {
    materials: [
      { name: 'Warm cream render', color: rgb('cream') }, { name: 'Light interior plaster', color: rgb('ivory') },
      { name: 'Ivory enamel and frames', color: rgb('ivory') }, { name: 'Teal roof and structural paint', color: rgb('teal') },
      { name: 'Building accent', color: rgb(C.accent) }, { name: 'Charcoal service details', color: rgb('charcoal') },
      { name: 'Original clean green glass', color: [.3467, .6240, .5583, 1] }, { name: 'Matte metal', color: rgb('steel') },
      { name: 'Oak fittings', texture: 0 }, { name: 'Cream tiled floor', texture: 1 }, { name: 'Peach brick plinth', texture: 2 },
      { name: 'Shared Korean sign atlas', texture: 3 }, { name: 'Shared neighborhood labels', texture: 4 }, { name: 'Shared medical equipment atlas', texture: 5 },
      { name: 'Butter enamel', color: rgb('butter') }, { name: 'Peach paint and quilt', color: rgb('peach') },
      { name: 'Sage leaves', color: rgb('sage') }, { name: 'Potting soil', color: rgb('charcoal') },
      { name: 'Warm light diffuser', color: rgb('white') }, { name: 'Mint fittings', color: rgb('mint') },
      { name: 'Ivory clean linen', color: rgb('ivory') }, { name: 'Golden sterile cartons', color: rgb('brass') },
      { name: 'Lilac details', color: rgb('lilac') }, { name: 'Sky details', color: rgb('sky') },
    ],
    textures: await makeTextures(),
    bake: { strength: .15 },
  };
}
