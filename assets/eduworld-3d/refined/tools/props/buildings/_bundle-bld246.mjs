import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld246-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const normal = v => { const l = Math.hypot(...v); return v.map(n => n / l); };

function face(mat, vertices) {
  const [a, b, c] = vertices, u = b.map((v, k) => v - a[k]), v = c.map((n, k) => n - a[k]);
  const n = normal([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material: mat, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function atlas(mat, x, y, z, w, h, facing, rect, width = 256, height = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / width, (v + rh) / height, (u + rw) / width, (v + rh) / height,
    (u + rw) / width, v / height, u / width, v / height];
  return p;
}

function rod(mat, a, b, radius = .025, seg = 8) {
  const d = b.map((v, i) => v - a[i]), len = Math.hypot(...d), mid = a.map((v, i) => (v + b[i]) / 2);
  const p = cylinder(mat, 0, 0, 0, radius, len, { seg, res: 10 });
  transform(p, { rotX: Math.acos(d[1] / len) * 180 / Math.PI });
  transform(p, { rotY: Math.atan2(d[0], d[2]) * 180 / Math.PI, move: mid });
  return p;
}

// Measured on the originals: the equipment shifts the shell off the overall bounding-box centre.
function form(row, kind) {
  const cx = row.entrance.x + 2.176, back = -row.d / 2 + .225;
  return { cx, back, front: back + 4.4, cz: back + 2.2, left: cx - 3.2, right: cx + 3.2,
    tx: cx - 2.3808, tz: back + 2.365, lab: kind === 3, kind };
}

function palette(kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [.8632, .7758, .6038, 1]);
  add('inside', [.9473, .8714, .7084, 1]);
  add('trim', [.9473, .8714, .7084, 1]);
  add('plinth', [.5776, .521, .4125, 1]);
  add('roof', [.1441, .2874, .3419, 1]);
  add('roofEdge', [.12, .245, .294, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  add('water', [.1912, .5333, .5029, 1]);
  add('door', [.1384, .2623, .227, 1]);
  add('brass', [.6172, .402, .1651, 1]);
  add('steel', rgb(P.steel, .64));
  add('dark', rgb(P.charcoal, .56));
  add('accent', rgb([P.teal, P.sky, P.sage, P.mint][kind], .83));
  add('clay', rgb(P.clay, .8));
  add('leaf', rgb(P.sage, .48));
  add('leafLight', rgb(P.mint, .63));
  add('culture', [.2831, .3663, .1812, 1]);
  add('butter', rgb(P.butter));
  add('peach', rgb(P.peach));
  add('floor', [1, 1, 1, 1], { texture: 2 });
  add('wood', [1, 1, 1, 1], { texture: 3 });
  add('sign', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 });
  return { materials, M };
}

function sawtooth(M, f, row) {
  const z0 = f.back, z1 = f.back + 2.112;
  for (let k = 0; k < 2; k++) {
    const x0 = f.left + k * 3.2, x1 = x0 + 3.2, lo = 2.9, hi = row.h;
    face(M.roof, [[x0, lo, z1], [x1, hi, z1], [x1, hi, z0], [x0, lo, z0]]);
    face(M.roof, [[x0, lo - .035, z0], [x1, hi - .035, z0], [x1, hi - .035, z1], [x0, lo - .035, z1]]);
    for (const z of [z0, z1]) {
      face(M.roofEdge, [[x0, lo - .035, z], [x1, hi - .035, z], [x1, hi, z], [x0, lo, z]]);
      face(M.roofEdge, [[x0, lo, z], [x1, hi, z], [x1, hi - .035, z], [x0, lo - .035, z]]);
    }
    // Original clerestory end panels remain full flat teal panes, six centimetres thick.
    box(M.glass, x1, (lo + hi) / 2, (z0 + z1) / 2, .06, hi - lo, z1 - z0);
    for (const y of [lo + .016, hi - .016]) box(M.trim, x1 - .038, y, (z0 + z1) / 2, .015, .032, z1 - z0);
    for (let j = 0; j <= 3; j++) box(M.trim, x1 - .038, (lo + hi) / 2, z0 + .016 + j * (z1 - z0 - .032) / 3, .015, hi - lo - .064, .032);
    for (let j = 1; j < 4; j++) {
      const z = z0 + j * (z1 - z0) / 4;
      const a = [x0 + .05, lo + .05 / 3.2 * .75 + .0084, z];
      const b = [x1 - .10, hi - .10 / 3.2 * .75 + .0084, z];
      rod(M.roofEdge, a, b, .009, 6);
    }
  }
  // A sign hangs only from the existing rear roof strip, leaving the front completely open.
  const x = f.cx + 1.55, z = z1 + .045;
  box(M.roofEdge, x, 2.71, z, 3.0, .36, .075);
  atlas(M.sign, x, 2.71, z + .042, 2.94, .32, '+z', [0, f.kind * 64, 512, 64], 512, 256);
  for (const dx of [-1.27, 1.27]) {
    const xx = x + dx, roofY = 2.9 + (xx - f.cx) / 3.2 * .75;
    box(M.steel, xx, (roofY + 2.89) / 2, z1 - .012, .028, roofY - 2.89, .04);
  }
}

function rearWall(M, f) {
  // Genuine apertures behind the original three windows, with no large overlapping facade boxes.
  const openings = [-1.472, 0, 1.472].map(dx => f.cx + dx);
  box(M.wall, f.cx, .8625, f.back + .09, 6.4, 1.485, .18);
  box(M.wall, f.cx, 2.5625, f.back + .09, 6.4, .715, .18);
  let last = f.left;
  for (const x of openings) {
    const edge = x - .35;
    box(M.wall, (last + edge) / 2, 1.905, f.back + .09, edge - last, .6, .18);
    last = x + .35;
  }
  box(M.wall, (last + f.right) / 2, 1.905, f.back + .09, f.right - last, .6, .18);
  for (let i = 0; i < openings.length; i++) window(M, openings[i], f.back, i);
}

function window(M, x, back, index) {
  const y = 1.905, z = back - .12;
  box(M.glass, x, y, z, .7, .6, .036);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .3825, y, back - .11, .065, .73, .075);
    box(M.trim, x, y + s * .3325, back - .11, .7, .065, .075);
  }
  box(M.trim, x, y, back - .143, .035, .6, .024);
  box(M.trim, x, 1.8575, back - .143, .7, .035, .024);
  box(M.trim, x, 1.535, back - .13, .92, .07, .19);
  // Reveals bridge the original projecting frames to the masonry.
  for (const s of [-1, 1]) box(M.trim, x + s * .36, y, back - .012, .025, .64, .14);
  box(M.wood, x, 1.58, back + .17, .76, .045, .19);
  for (let i = 0; i < 2; i++) {
    const xx = x - .18 + i * .31;
    cylinder(index === 1 ? M.accent : M.glass, xx, 1.72, back + .19, .065, .23, { seg: 8, res: 10 });
    cylinder(M.trim, xx, 1.844, back + .19, .048, .034, { seg: 8, res: 10 });
  }
}

function shell(M, f, row) {
  box(M.plinth, f.cx, .06, f.cz, 6.4, .12, 4.4);
  box(M.floor, f.cx, .126, f.cz, 6.02, .012, 4.03, { uv: 1.6 });
  rearWall(M, f);
  box(M.wall, f.right - .09, 1.52, f.cz, .18, 2.8, 4.4);
  // The tank/filter passes through this side in the originals. A fitted service reveal prevents buried equipment.
  if (f.kind !== 2) {
    const z0 = f.tz - (f.kind === 1 ? .94 : 1.15), z1 = f.tz + (f.kind === 1 ? 1.04 : 1.15);
    const head = f.kind === 1 ? 2.84 : .80;
    box(M.wall, f.left + .09, (head + 2.92) / 2, (z0 + z1) / 2, .18, 2.92 - head, z1 - z0);
    for (const [a, b] of [[f.back, z0], [z1, f.front]]) box(M.wall, f.left + .09, 1.52, (a + b) / 2, .18, 2.8, b - a);
  } else box(M.wall, f.left + .09, 1.52, f.cz, .18, 2.8, 4.4);
  // Slim end caps show the original wall thickness at the cut-away.
  for (const x of [f.left + .09, f.right - .09]) box(M.trim, x, 1.52, f.front - .01, .18, 2.8, .022);
  if (f.lab) box(M.roof, f.cx, 3, f.back + 1.056, 6.58, .16, 2.112);
  else sawtooth(M, f, row);
  // A small flat vent sits on the existing roof area, below its original maximum height.
  if (!f.lab) {
    const x = f.cx + 2.35, z = f.back + .6, y = 2.9 + 2.35 / 3.2 * .75;
    // Level the low vent on two feet fitted to the slope, rather than sinking it into the roof.
    for (const dx of [-.13, .13]) rod(M.steel, [x + dx, y + dx / 3.2 * .75, z], [x + dx, y + .05, z], .026);
    box(M.steel, x, y + .10, z, .38, .10, .36);
    box(M.roofEdge, x, y + .165, z, .43, .03, .4);
    for (let i = 0; i < 3; i++) box(M.roofEdge, x - .11 + i * .11, y + .10, z + .183, .055, .04, .012);
  }
}

function entry(M, f, row) {
  const x = row.entrance.x;
  // The first three approach points are 7.5 cm beyond the catalog box; the threshold ends at that box edge.
  const z = Math.min(row.entrance.z, row.d / 2 - .018), base = .045, top = 1.62;
  const depth = z - f.front;
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .465, (top + base) / 2, f.front + depth / 2, .08, top - base, depth);
    box(M.trim, x + s * .465, (top + base) / 2, z - .025, .08, top - base, .05);
  }
  box(M.trim, x, top - .04, f.front + depth / 2, .93, .08, depth);
  box(M.door, x, .8025, z - .033, .85, 1.515, .06);
  for (const dx of [-.255, 0, .255]) box(M.brass, x + dx, .8, z + .004, .018, 1.3, .012);
  cylinder(M.brass, x + .255, .81, z + .002, .013, .13, { seg: 8, res: 10 });
  const stepFront = Math.min(row.d / 2, z + .04);
  box(M.plinth, x, .0225, (f.front - .035 + stepFront) / 2, 1.5, .045, stepFront - f.front + .035);
  box(M.trim, x, .0625, z - .10, 1.04, .035, .2);
  box(M.dark, x, .083, z - .10, .68, .006, .14);
  // Retain the low blue entrance canopy; its short brackets reach the original jambs.
  const canopyFront = Math.min(row.d / 2 - .004, z + .012);
  box(M.roof, x, 1.75, (f.front - .06 + canopyFront) / 2, 1.35, .1, canopyFront - f.front + .06);
  for (let i = 0; i < 6; i++) box(M.trim, x - .53 + i * .212, 1.733, canopyFront + .0005, .03, .047, .003);
  for (const s of [-1, 1]) rod(M.brass, [x + s * .44, 1.48, z - .06], [x + s * .44, 1.70, z - .16], .016, 6);
  box(M.roofEdge, x - .55, 1.34, f.front + .06, .15, .21, .12);
  box(M.butter, x - .55, 1.34, f.front + .126, .10, .14, .025);
  atlas(M.labels, x + .56, 1.38, f.front + .012, .32, .15, '+z', [f.kind * 64, 0, 64, 32]);
  // Number plate backing joins the door reveal rather than floating in the opening.
  box(M.trim, x + .55, 1.38, f.front - .011, .37, .19, .04);
  box(M.trim, x, 1.96, f.front + .018, 1.28, .25, .05);
  atlas(M.labels, x, 1.96, f.front + .047, 1.20, .21, '+z', [0, 96, 128, 48]);
  for (const s of [-1, 1]) box(M.brass, x + s * .46, 1.85, f.front, .025, .24, .05);
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.clay, x, floor + .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 10 });
  cylinder(M.trim, x, floor + .235 * scale, z, .14 * scale, .035 * scale, { seg: 8, res: 10 });
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4, yy = floor + (.35 + i % 2 * .13) * scale;
    rod(M.leaf, [x, floor + .24 * scale, z], [x + Math.cos(a) * .13 * scale, yy, z + Math.sin(a) * .13 * scale], .012 * scale, 5);
    const dx = Math.cos(a) * .17 * scale, dz = Math.sin(a) * .17 * scale;
    const vv = [[x, yy - .12 * scale, z], [x + dx - dz * .48, yy, z + dz + dx * .48],
      [x + dx * 1.4, yy + .10 * scale, z + dz * 1.4], [x + dx + dz * .48, yy, z + dz - dx * .48]];
    face(i % 2 ? M.leaf : M.leafLight, vv); face(i % 2 ? M.leaf : M.leafLight, [...vv].reverse());
  }
}

function bench(M, x, z, width = 1.05, floor = .132) {
  for (const s of [-1, 1]) {
    box(M.roofEdge, x + s * width * .35, floor + .18, z, .065, .36, .30);
    box(M.roofEdge, x + s * width * .35, floor + .47, z - .13, .045, .48, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, floor + .38, z - .11 + i * .105, width, .055, .085);
  for (let i = 0; i < 2; i++) box(M.wood, x, floor + .55 + i * .10, z - .13, width, .075, .035);
}

function utilities(M, f, row) {
  const x = f.cx + 2.45, z = f.back - .11, y = 1.0;
  for (const s of [-1, 1]) {
    box(M.roofEdge, x + s * .21, y - .25, f.back - .08, .04, .04, .20);
    box(M.roofEdge, x + s * .21, y - .19, f.back - .014, .04, .15, .028);
  }
  roundedBox(M.trim, x, y, z, .62, .43, .20, .025, { seg: 1, res: 10 });
  cylinder(M.dark, x - .11, y, z - .107, .15, .012, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.steel, x - .11, y, z - .108, .055, .012, { axis: 'z', seg: 8, res: 10 });
  for (let i = 0; i < 4; i++) box(M.steel, x + .20, y - .12 + i * .08, z - .108, .13, .025, .013);
  rod(M.trim, [x + .24, y - .21, f.back - .03], [x + .24, .22, f.back - .03], .018, 6);
  for (const xx of [f.left + .15, f.right - .15]) {
    cylinder(M.roofEdge, xx, 1.48, f.back - .047, .031, 2.70, { seg: 8, res: 10 });
    cylinder(M.roofEdge, xx, .13, f.back - .076, .031, .12, { axis: 'z', seg: 8, res: 10 });
    for (const yy of [.43, 1.44, 2.48]) box(M.brass, xx, yy, f.back - .024, .09, .026, .06);
  }
  box(M.roofEdge, f.cx, 2.87, f.back - .04, 6.1, .08, .08);
  for (let i = 0; i < 2; i++) {
    const bx = f.cx - .23 + i * .40;
    box(i ? M.leaf : M.roof, bx, .24, f.back - .10, .30, .48, .20);
    box(M.dark, bx, .50, f.back - .10, .33, .04, .22);
    atlas(M.labels, bx, .30, f.back - .205, .24, .065, '-z', [i * 128, 224, 128, 32]);
  }
  // A ceiling fixture touches the underside of the retained roof strip.
  box(M.steel, f.cx - 1.48, 3.185, f.back + 1.1, .68, .035, .14);
  box(M.butter, f.cx - 1.48, 3.161, f.back + 1.1, .60, .018, .105);
  if (f.lab) {
    // The flat roof needs a lower mounting point than the sawtooth roof.
    for (const p of allParts().slice(-2)) transform(p, { move: [0, -.2835, 0] });
  } else box(M.steel, f.cx - 1.48, 3.235, f.back + 1.1, .035, .066, .035);
  const bz = f.kind === 2 ? f.back + .66 : f.front - .28;
  const bx = f.kind === 2 ? f.cx + 1.80 : f.right - .83;
  bench(M, bx, bz, f.kind === 2 ? .9 : 1.05);
  plant(M, f.right - .34, f.front + .15, .80);
  plant(M, row.entrance.x - .71, f.front + .16, .65);
}

function valve(M, x, y, z) {
  cylinder(M.brass, x, y, z, .095, .025, { axis: 'z', seg: 10, res: 10 });
  cylinder(M.roof, x, y, z + .018, .062, .016, { axis: 'z', seg: 10, res: 10 });
  box(M.brass, x, y, z + .03, .15, .018, .016);
  box(M.brass, x, y, z + .03, .018, .15, .016);
}

function fish(M, x, y, z, scale = 1) {
  const vv = [[x - .14 * scale, y, z], [x, y, z - .055 * scale], [x + .12 * scale, y, z],
    [x + .21 * scale, y, z - .065 * scale], [x + .21 * scale, y, z + .065 * scale],
    [x + .12 * scale, y, z], [x, y, z + .055 * scale]];
  face(M.butter, [...vv].reverse());
}

function tank(M, f, wide = false) {
  const x = wide ? f.cx : f.tx, z = wide ? f.back + 3.388 : f.tz;
  const w = wide ? 4.65 : 2.635, d = wide ? 2.48 : 2.015;
  box(M.plinth, x, .1085, z, w + .279, .217, d + .279);
  box(M.water, x, .248, z, w, .062, d);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * w / 2, .48825, z, .186, .5425, d);
    box(M.trim, x, .48825, z + s * d / 2, w, .5425, .186);
  }
  // Separate narrow coping stones soften the tank rim without changing its original section.
  for (const s of [-1, 1]) {
    box(M.inside, x + s * w / 2, .7665, z, .194, .014, d + .03);
    box(M.inside, x, .7665, z + s * d / 2, w - .194, .014, .194);
  }
  if (!wide) {
    box(M.roof, x, .9145, z, 2.79, .124, .2635);
    for (const s of [-1, 1]) box(M.steel, x + s * 1.18, .813, z, .045, .079, .07);
    for (let i = 0; i < 5; i++) fish(M, x - .85 + i * .39, .282, z + .43 * (i % 2 ? -1 : 1), .65);
    // Wall-side supply descends to the dark bridge over the water.
    const px = x + 1.04;
    rod(M.steel, [px, .977, z], [px, 1.36, z], .026);
    rod(M.steel, [px, 1.36, z], [px, 1.36, z - .34], .026);
    valve(M, px, 1.15, z + .038);
    box(M.roofEdge, x + .35, .91, z + .142, .43, .20, .035);
    atlas(M.labels, x + .35, .91, z + .164, .38, .15, '+z', [0, 32, 128, 64]);
    const labelZ = z + d / 2 + .099;
    atlas(M.labels, x + .25, .51, labelZ, 1.00, .18, '+z', [128, 192, 128, 32]);
  }
  return { x, z, w, d };
}

function workbench(M, x, z, w = 1.5, floor = .132, monitor = true) {
  const y = floor + .88;
  for (const s of [-1, 1]) box(M.roof, x + s * (w / 2 - .09), floor + .41, z, .08, .82, .60);
  box(M.trim, x, y, z, w, .12, .76);
  box(M.accent, x - w * .29, floor + .50, z + .04, w * .29, .55, .54);
  box(M.brass, x - w * .29, floor + .66, z + .317, .15, .025, .018);
  if (monitor) {
    box(M.roof, x + w * .19, y + .10, z - .12, .10, .15, .08);
    box(M.roofEdge, x + w * .19, y + .36, z - .15, .60, .40, .065);
    atlas(M.labels, x + w * .19, y + .36, z - .113, .53, .32, '+z', [0, 32, 128, 64]);
    box(M.steel, x + w * .16, y + .074, z + .18, .45, .028, .15);
  }
  for (let i = 0; i < 2; i++) {
    const xx = x - w * .31 + i * .18;
    cylinder(M.glass, xx, y + .175, z, .057, .23, { seg: 8, res: 10 });
    cylinder(M.trim, xx, y + .300, z, .043, .03, { seg: 8, res: 10 });
  }
}

function hatchery(M, f) {
  const t = tank(M, f);
  // Shallow egg baskets sit on the water inside the original trough.
  for (let i = 0; i < 3; i++) {
    const x = t.x - .72 + i * .72, z = t.z + .48;
    box(M.accent, x, .286, z, .49, .014, .39);
    for (const s of [-1, 1]) {
      box(M.trim, x + s * .245, .317, z, .027, .076, .417);
      box(M.trim, x, .317, z + s * .195, .463, .076, .027);
    }
    for (let j = 0; j < 3; j++) cylinder(M.butter, x - .14 + j * .14, .305, z, .038, .024, { seg: 6, res: 10 });
  }
  workbench(M, f.cx + 1.55, f.cz - .48, 1.65);
  // A stack of perforated incubation trays and a low sample trolley remain below the roof line.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(M.steel, f.cx + .1 + sx * .34, .496, f.back + .69 + sz * .22, .035, .728, .035);
  }
  for (let j = 0; j < 3; j++) {
    box(M.accent, f.cx + .1, .35 + j * .21, f.back + .69, .70, .13, .48);
    box(M.trim, f.cx + .1, .425 + j * .21, f.back + .69, .75, .022, .52);
    for (let k = 0; k < 3; k++) box(M.roofEdge, f.cx - .14 + k * .23, .35 + j * .21, f.back + .935, .10, .035, .014);
  }
}

function tube(M, x, y, z, outer, inner, length, seg = 20) {
  for (let i = 0; i < seg; i++) {
    const a = i * 2 * Math.PI / seg, b = (i + 1) * 2 * Math.PI / seg;
    const p = (r, t, zz) => [x + r * Math.cos(t), y + r * Math.sin(t), zz];
    const z0 = z - length / 2, z1 = z + length / 2;
    face(M, [p(outer, a, z0), p(outer, b, z0), p(outer, b, z1), p(outer, a, z1)]);
    face(M, [p(inner, a, z1), p(inner, b, z1), p(inner, b, z0), p(inner, a, z0)]);
    face(M, [p(inner, a, z0), p(inner, b, z0), p(outer, b, z0), p(outer, a, z0)]);
    face(M, [p(outer, a, z1), p(outer, b, z1), p(inner, b, z1), p(inner, a, z1)]);
  }
}

function filtration(M, f) {
  const x = f.tx, y = 1.55, z = f.tz;
  box(M.plinth, x, .19375, z, 2.17, .3875, 2.015);
  tube(M.trim, x, y, z, 1.24, 1.20, 1.86);
  cylinder(M.accent, x, y, z - .90, 1.195, .025, { axis: 'z', seg: 20, res: 10 });
  tube(M.roof, x, y, z + .93, 1.2865, 1.147, .155);
  for (let i = 0; i < 10; i++) {
    const a = (i + .5) * 2 * Math.PI / 10;
    cylinder(M.brass, x + Math.cos(a) * 1.215, y + Math.sin(a) * 1.215, z + 1.033, .024, .014, { axis: 'z', seg: 6, res: 10 });
  }
  // Filter media and a central hub are visible through the original open end, never capped with a front wall.
  cylinder(M.steel, x, y, z - .57, .78, .04, { axis: 'z', seg: 16, res: 10 });
  cylinder(M.roof, x, y, z - .53, .19, .08, { axis: 'z', seg: 12, res: 10 });
  for (const d of [-.44, -.22, 0, .22, .44]) {
    const len = 2 * Math.sqrt(.75 ** 2 - d ** 2);
    box(M.roofEdge, x + d, y, z - .535, .016, len, .018);
    box(M.roofEdge, x, y + d, z - .535, len, .016, .018);
  }
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    rod(M.roofEdge, [x + Math.cos(a) * .23, y + Math.sin(a) * .23, z - .50], [x + Math.cos(a) * .74, y + Math.sin(a) * .74, z - .50], .025, 6);
  }
  // Service pump and elbows sit beside the drum, entirely within the original room.
  const px = f.cx - .34, pz = z + .40;
  box(M.trim, px, .20, pz, .48, .40, .48);
  cylinder(M.roof, px, .52, pz, .19, .50, { axis: 'x', seg: 12, res: 10 });
  rod(M.steel, [px, .72, pz], [px, 1.15, pz], .045);
  rod(M.steel, [px, 1.15, pz], [x + .98, 1.15, pz], .045);
  valve(M, px, .91, pz + .05);
  box(M.roofEdge, f.cx + .20, 1.42, f.back + .21, .76, .57, .09);
  atlas(M.labels, f.cx + .20, 1.42, f.back + .263, .67, .46, '+z', [0, 32, 128, 64]);
  workbench(M, f.cx + 1.6, f.cz - .42, 1.5);
  atlas(M.labels, x + .17, .22, z + 1.011, .95, .17, '+z', [0, 192, 128, 32]);
}

function seaweed(M, f) {
  const t = tank(M, f, true);
  for (const z of [t.z - 1.04, t.z + 1.04]) {
    for (const s of [-1, 1]) box(M.steel, t.x + s * 2.325, .904, z, .045, .262, .045);
    box(M.steel, t.x, 1.014, z, 4.7, .04, .045);
  }
  for (let i = 0; i < 7; i++) {
    const x = t.x - 1.86 + i * .62;
    // Preserve the original fourteen-centimetre round cultivation bars.
    cylinder(M.culture, x, 1.085, t.z, .06975, 2.17, { axis: 'z', seg: 8, res: 10 });
    box(M.brass, x, .995, t.z + 1.045, .012, .08, .016);
    box(M.trim, x, .926, t.z + 1.052, .13, .10, .022);
    box(M.culture, x, .926, t.z + 1.067, .082, .014, .010);
    for (let j = 0; j < 2; j++) {
      const z = t.z - .55 + j * 1.02;
      rod(M.leafLight, [x, .30, z], [x, 1.015, z], .012, 5);
      for (let k = 0; k < 3; k++) {
        const y = .40 + k * .17, s = k % 2 ? -1 : 1;
        const vv = [[x, y - .08, z], [x + s * .15, y + .03, z - .035], [x + s * .20, y + .15, z], [x, y + .08, z + .025]];
        face(M.culture, vv); face(M.leafLight, [...vv].reverse());
      }
    }
  }
  atlas(M.labels, t.x, .49, t.z + 1.341, 1.13, .25, '+z', [128, 144, 128, 48]);
  workbench(M, f.cx - 1.10, f.back + .76, 1.5, .132, false);
  box(M.trim, f.cx + .40, 2.05, f.back + .20, .8, .50, .04);
  atlas(M.labels, f.cx + .40, 2.05, f.back + .225, .73, .43, '+z', [128, 144, 128, 48]);
}

function quarantine(M, f, row) {
  tank(M, f);
  // Original right-hand observation workstation and its two partition screens.
  const x = f.cx + 2.1824, z = f.back + 2.706;
  box(M.roof, x, .062, z, 2.325, .124, 1.86);
  box(M.glass, f.cx + 1.0199, 1.054, z, .124, 1.86, 1.86);
  box(M.wall, x, 1.054, z - .93, 2.325, 1.86, .124);
  for (const s of [-1, 1]) box(M.roof, x + s * .558, .62, z, .1085, .992, .837);
  box(M.trim, x, 1.18575, z, 1.395, .1395, 1.054);
  box(M.roof, x, 1.61975, z - .279, 1.1625, .6975, .124);
  box(M.roof, x, 1.26325, z - .279, .18, .0155, .10);
  box(M.glass, x, 1.581, z - .147, .93, .465, .0388);
  atlas(M.labels, x, 1.581, z - .123, .84, .36, '+z', [0, 144, 128, 48]);
  box(M.steel, x, 1.272, z + .21, .63, .025, .18);
  // Full-height projecting lab, both thin teal side panels, flat blue roof, and two original low roof units.
  const lx = f.cx, lz = row.d / 2 - 1.085, lf = row.d / 2;
  box(M.trim, lx, .062, lz, 2.79, .124, 2.17);
  box(M.floor, lx, .128, lz, 2.53, .008, 2.15, { uv: 1.2 });
  box(M.roof, lx, 2.945, lz - .006, 2.79, .31, 2.158);
  for (const s of [-1, 1]) {
    box(M.glass, lx + s * 1.3175, 1.4415, lz, .093, 2.635, 2.17);
    box(M.trim, lx + s * 1.3175, 1.4415, lf - .022, .093, 2.635, .044);
    box(M.trim, lx + s * .62, 3.2395, lz, .93, .279, 1.0076);
    box(M.steel, lx + s * .62, 3.11, lz, .85, .02, .94);
    for (let i = 0; i < 4; i++) box(M.roofEdge, lx + s * .62 - .29 + i * .19, 3.25, lz + .506, .12, .09, .015);
  }
  box(M.roofEdge, lx, 2.945, lf - .012, 2.65, .26, .012);
  atlas(M.sign, lx, 2.945, lf - .004, 2.58, .235, '+z', [0, 192, 512, 64], 512, 256);
  // Open lab table with its original three specimen cylinders, now capped and labelled.
  const tableZ = lz;
  for (const s of [-1, 1]) box(M.roof, lx + s * .62, .62, tableZ, .1085, .992, .837);
  box(M.trim, lx, 1.18575, tableZ, 1.55, .1395, 1.054);
  box(M.roof, lx, 1.736, tableZ - .3875, 1.085, .93, .093);
  box(M.roof, lx, 1.26325, tableZ - .3875, .78, .0155, .08);
  for (let i = 0; i < 3; i++) {
    const xx = lx - .465 + i * .465;
    cylinder(M.glass, xx, 1.4415, tableZ, .1395, .372, { seg: 10, res: 10 });
    cylinder(M.trim, xx, 1.645, tableZ, .11, .035, { seg: 10, res: 10 });
    box(M.inside, xx, 1.45, tableZ + .138, .11, .095, .012);
  }
  // Soap, a shallow instrument tray and two tools leave all three original specimens unobstructed.
  cylinder(M.trim, lx - .64, 1.3555, tableZ + .12, .044, .20, { seg: 8, res: 10 });
  cylinder(M.roof, lx - .64, 1.4905, tableZ + .12, .015, .07, { seg: 6, res: 10 });
  box(M.roof, lx - .60, 1.53, tableZ + .12, .11, .015, .024);
  box(M.steel, lx, 1.2705, tableZ + .34, .45, .03, .18);
  for (const s of [-1, 1]) box(M.roofEdge, lx + s * .095, 1.291, tableZ + .34, .012, .011, .12);
  // The dispenser is fixed to the inside of the lab's retained teal side panel.
  box(M.trim, lx - 1.205, 1.40, lf - .40, .13, .27, .18);
  box(M.roof, lx - 1.132, 1.31, lf - .40, .018, .055, .12);
  atlas(M.labels, lx, 1.94, tableZ - .336, .92, .30, '+z', [128, 32, 128, 64]);
  box(M.roofEdge, lx - 1.12, 2.48, lf - .09, .13, .16, .18);
  box(M.butter, lx - 1.12, 2.48, lf - .008, .085, .10, .015);
}

export async function makeMarine(row, kind) {
  const f = form(row, kind), { materials, M } = palette(kind);
  shell(M, f, row);
  entry(M, f, row);
  utilities(M, f, row);
  [hatchery, filtration, seaweed, quarantine][kind](M, f, row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
