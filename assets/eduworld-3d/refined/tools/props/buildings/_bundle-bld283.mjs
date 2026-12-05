import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures, MAIN, LABELS } from './_bundle-bld283-art.mjs';

const soft = { seg: 1, res: 8 };
const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

// Dimensions below are the original terminal's measured plan, including the offset B hall.
function form(row) {
  const B = row.h > 4, cx = B ? .075 : 0;
  const bw = row.w - (B ? 1.15 : 1), front = row.d / 2 - 2.08;
  const back = -row.d / 2 + (B ? .5 : .3), cz = (front + back) / 2;
  return { B, cx, bw, front, back, cz, bd: front - back,
    left: cx - bw / 2, right: cx + bw / 2,
    top: B ? 3.13 : 2.78, roofW: bw + .5, roofD: front - back + .5,
    roofZ: cz, ridge: B ? 4.03 : row.h,
    edge: row.d / 2, deckW: bw * .75, deckBack: front + .75 };
}

function face(material, vertices) {
  const a = vertices[1].map((v, i) => v - vertices[0][i]);
  const b = vertices[2].map((v, i) => v - vertices[0][i]);
  const n0 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n0), n = n0.map(v => v / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[2] + p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z', main = false) {
  const [u, v, rw, rh] = rect, tw = main ? 512 : 256, th = 256;
  const part = decal(mat, x, y, z, w, h, facing);
  part.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return part;
}

function mainRoof(M, f, row) {
  const x0 = f.cx - f.roofW / 2, x1 = f.cx + f.roofW / 2;
  const z0 = f.cz - f.roofD / 2, z1 = f.cz + f.roofD / 2, e = f.top;
  const fl = [x0, e, z1], fr = [x1, e, z1], bl = [x0, e, z0], br = [x1, e, z0];
  if (f.B) {
    const l = [x0, f.ridge, f.cz], r = [x1, f.ridge, f.cz];
    face(M.roof, [fl, fr, r, l]); face(M.roof, [br, bl, l, r]);
    // Full, solid triangular gable ends; the original B ridge runs left-right.
    face(M.roof, [[x0, e - .1, z0], [x0, e - .1, z1], l]);
    face(M.roof, [[x1, e - .1, z1], [x1, e - .1, z0], r]);
    cylinder(M.roofEdge, f.cx, row.h - .05, f.cz, .05, f.roofW, { axis: 'x', seg: 8, res: 20 });
  } else {
    const l = [f.cx - f.roofW / 4, row.h, f.cz], r = [f.cx + f.roofW / 4, row.h, f.cz];
    face(M.roof, [fl, fr, r, l]); face(M.roof, [br, bl, l, r]);
    face(M.roof, [bl, fl, l]); face(M.roof, [fr, br, r]);
    box(M.roofEdge, f.cx, row.h - .015, f.cz, f.roofW / 2, .03, .065);
  }
  for (const s of [-1, 1]) {
    box(M.roofEdge, f.cx, e, f.cz + s * f.roofD / 2, f.roofW, .12, f.B ? .09 : .10);
    if (!f.B) box(M.roofEdge, f.cx + s * f.roofW / 2, e, f.cz, .1, .12, f.roofD);
  }
  // Quiet standing seams sit 6 mm above the flat slate surfaces, below the original ridge.
  const seamSpan = f.B ? f.roofW * .43 : f.roofW * .23;
  for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) {
    const x = f.cx + i * seamSpan / 2, za = f.cz + s * (f.roofD / 2 - .045), zb = f.cz + s * .12;
    const ya = e + (f.ridge - e) * .045 / (f.roofD / 2) + .006;
    const yb = f.ridge - (f.ridge - e) * .12 / (f.roofD / 2) + .006;
    const vertices = [[x - .006, ya, za], [x + .006, ya, za], [x + .006, yb, zb], [x - .006, yb, zb]];
    face(M.seam, s > 0 ? vertices : vertices.reverse());
  }
  // Low wide vent rests in the rear slope without increasing the catalog height.
  const vz = f.cz - f.roofD * .34;
  const sy = e + (f.ridge - e) * .32, vx = f.cx + f.bw * .17;
  box(M.steel, vx, sy + .025, vz, .62, .15, .36);
  box(M.roofEdge, vx, sy + .11, vz, .69, .035, .42);
  for (let i = 0; i < 5; i++) box(M.dark, vx - .23 + i * .115, sy + .035, vz + .188, .036, .085, .013);
}

function wallWithOpenings(material, x0, x1, front, bottom, top, openings, rear = false) {
  let edge = x0;
  const z = front + (rear ? .11 : -.11);
  for (const o of [...openings].sort((a, b) => a.x - b.x)) {
    const l = o.x - o.w / 2, r = o.x + o.w / 2;
    if (l > edge) box(material, (edge + l) / 2, (bottom + top) / 2, z, l - edge, top - bottom, .22);
    if (o.bottom > bottom) box(material, o.x, (bottom + o.bottom) / 2, z, o.w, o.bottom - bottom, .22);
    if (top > o.top) box(material, o.x, (o.top + top) / 2, z, o.w, top - o.top, .22);
    edge = r;
  }
  if (edge < x1) box(material, (edge + x1) / 2, (bottom + top) / 2, z, x1 - edge, top - bottom, .22);
}

function ticketWindow(M, x, z, w, index, B) {
  const y = 1.47, h = 1.48;
  box(M.inside, x, y, z - .19, w - .10, h - .10, .035);
  // Actual pamphlet shelf and ticket terminal are behind the original opaque jade pane.
  box(M.wood, x, 1.02, z - .10, w - .18, .045, .21, { uv: .6 });
  box(M.dark, x + .16, 1.20, z - .12, .24, .21, .08);
  for (let i = 0; i < 3; i++) box(i % 2 ? M.paper : M.ticket, x - .29 + i * .12, 1.14, z - .09, .08, .19, .04);
  box(M.glass, x, y, z + .066, w - .13, h - .13, .036);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * (w / 2 - .0325), y, z + .030, .065, h, .075);
    box(M.trim, x, y + s * (h / 2 - .0325), z + .030, w - .13, .065, .075);
    box(M.curtain, x + s * (w / 2 - .15), y + .01, z + .090, .075, h - .23, .012);
  }
  box(M.trim, x, y, z + .104, .035, h - .13, .024);
  box(M.trim, x, 1.4225, z + .104, w - .13, .035, .024);
  box(M.trim, x, .725, z + .09, w + .09, .07, .19);
  // A small internal roller-blind pelmet touches the head of every frame.
  box(M.door, x, 2.225, z + .05, w + .015, .06, .11);
  if (index === 1 || index === 2) label(M.labels, LABELS[index === 1 ? 'tickets' : 'waiting'], x, 2.30, z + .022, Math.min(.84, w), .17);
  if (B && index === 3) {
    box(M.ticket, x + .22, .89, z + .097, .20, .13, .02);
    box(M.paper, x + .22, .92, z + .114, .14, .016, .008);
  }
}

function hall(M, f) {
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.inside, f.cx, .18, f.cz, f.bw - .35, .04, f.bd - .35);
  for (const s of [-1, 1]) box(M.wall, f.cx + s * (f.bw / 2 - .11), (.18 + f.top) / 2, f.cz, .22, f.top - .18, f.bd);
  const rearX = f.cx - f.bw * .28;
  wallWithOpenings(M.wall, f.left, f.right, f.back, .18, f.top,
    [{ x: rearX, w: .82, bottom: .18, top: 2.05 }], true);
  const spacing = f.bw * .185, ww = f.bw * .115 + .13;
  const centers = [-2, -1, 1, 2].map(n => f.cx + n * spacing);
  const openings = centers.map(x => ({ x, w: ww - .08, bottom: .76, top: 2.18 }));
  openings.push({ x: f.cx, w: 1.03, bottom: .18, top: 2.21 });
  wallWithOpenings(M.wall, f.left, f.right, f.front, .18, f.top, openings);
  centers.forEach((x, i) => ticketWindow(M, x, f.front, ww, i, f.B));
  for (const s of [-1, 1]) {
    const x = f.cx + s * (f.bw / 2 - .055);
    box(M.trim, x, (.25 + f.top) / 2, f.front + .02, .11, f.top - .25, .09);
  }
  // A narrow plinth band follows the building, leaving the entrance clear.
  for (const s of [-1, 1]) {
    const a = s < 0 ? f.left : f.cx + .56, b = s < 0 ? f.cx - .56 : f.right;
    box(M.trim, (a + b) / 2, .30, f.front + .025, b - a, .11, .08);
  }
  return rearX;
}

function frontDoor(M, f, row, key) {
  const x = row.entrance.x, z = f.front, y = 1.065;
  for (const s of [-1, 1]) box(M.trim, x + s * .52, y, z + .065, .07, 1.77, .10);
  box(M.trim, x, 1.95, z + .065, 1.11, .09, .10);
  box(M.glass, x, 2.09, z + .064, .94, .19, .032);
  box(M.trim, x, 2.215, z + .065, 1.11, .06, .10);
  for (const s of [-1, 1]) {
    box(M.door, x + s * .239, 1.005, z + .115, .467, 1.65, .06);
    box(M.glass, x + s * .24, 1.41, z + .156, .31, .57, .022);
    box(M.brass, x + s * .13, .99, z + .184, .022, .22, .024);
    box(M.brass, x + s * .13, .88, z + .166, .045, .025, .036);
  }
  label(M.labels, LABELS.welcome, x, .56, z + .150, .63, .115);
  box(M.stone, x, .04, z + .18, 1.08, .08, .39);
  box(M.trim, x, .11, z + .26, 1.0, .06, .31);
  box(M.wood, x, .085, z + .60, 1.02, .11, .39, { uv: .7 });
  // The catalog's entrance marker is the approach point, 12 cm outside the deck boundary.
  // Its x and normal define the uninterrupted gate-to-door route through the original deck.
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected terminal entrance normal');
  const px = x + .71;
  box(M.dark, px, 2.08, z + .065, .12, .22, .13);
  box(M.lamp, px, 2.08, z + .140, .085, .135, .022);
  box(M.dark, px, 2.205, z + .10, .18, .035, .19);
  box(M.door, x - .72, 1.95, z + .022, .35, .16, .044);
  label(M.labels, LABELS[key], x - .72, 1.95, z + .049, .32, .13);
}

function canopy(M, f, row, key) {
  const canopyW = row.w - (f.B ? .15 : 0), z = f.front + 1.05;
  box(M.canopy, f.cx, 2.445, z, canopyW, .13, 2.0);
  box(M.canopy, f.cx, 2.405, f.front + .02, f.bw, .15, .12);
  // Original 10 cm timber posts and 13 cm full-depth slab are retained.
  for (const s of [-1, 1]) {
    const x = f.cx + s * (canopyW / 2 - .10), pz = f.edge - .13;
    box(M.post, x, 1.19, pz, .10, 2.38, .10);
    box(M.brass, x, .055, pz, .12, .11, .12);
    box(M.post, x, 2.31, pz - .14, .10, .14, .34);
  }
  // Thin painted fascia, fixed beneath the solid canopy rather than replacing its depth.
  box(M.canopyEdge, f.cx, 2.355, f.edge - .055, canopyW, .05, .035);
  if (f.B) {
    const sx = -row.w / 2 + .55, back = -row.d / 2, end = f.front + .50;
    box(M.canopy, sx, 2.445, (back + end) / 2, 1.10, .13, end - back);
    for (const pz of [end - .10, back + .12]) {
      box(M.post, -row.w / 2 + .10, 1.19, pz, .10, 2.38, .10);
      box(M.brass, -row.w / 2 + .10, .055, pz, .12, .11, .12);
    }
  }
  // Name panel remains above the front canopy, immediately in front of the original roof edge.
  const sy = 2.775, sz = f.front + .37, sw = key.startsWith('river') ? 3.0 : 2.75;
  roundedBox(M.door, f.cx, sy, sz, sw, .52, .09, .02, soft);
  label(M.sign, MAIN[key], f.cx, sy, sz + .051, sw - .055, .475, '+z', true);
  for (const s of [-1, 1]) box(M.brass, f.cx + s * (sw / 2 - .18), 2.53, sz - .04, .045, .11, .12);
  for (const x of [f.cx - 1.35, f.cx + 1.35]) {
    box(M.dark, x, 2.355, f.front + 1.0, .44, .05, .18);
    box(M.lamp, x, 2.322, f.front + 1.0, .38, .015, .12);
  }
}

function boardingDeck(M, f) {
  const front = f.edge - .03, d = front - f.deckBack, cz = (front + f.deckBack) / 2;
  box(M.deck, f.cx, .055, cz, f.deckW, .11, d, { uv: .7 });
  // Individual golden timber planks sit on the same original boarding-deck footprint.
  const count = 9, pw = f.deckW / count;
  for (let i = 0; i < count; i++) box(M.wood, f.cx - f.deckW / 2 + (i + .5) * pw,
    .125, cz, pw - .014, .03, d, { uv: .75 });
  const railZ = f.edge - .03;
  for (const s of [-1, 1]) {
    const a = s < 0 ? f.cx - f.deckW / 2 : f.cx + .475;
    const b = s < 0 ? f.cx - .475 : f.cx + f.deckW / 2;
    box(M.trim, (a + b) / 2, .7775, railZ, b - a, .055, .06);
    box(M.post, (a + b) / 2, .17, railZ - .013, b - a, .04, .035);
    for (let i = 0; i <= 8; i++) box(M.post, a + i * (b - a) / 8, .445, railZ - .01, .04, .61, .04);
    const bx = f.cx + s * f.bw * .37;
    box(M.bollard, bx, .5, f.edge - .38, .16, 1.0, .16);
    box(M.brass, bx, .89, f.edge - .38, .18, .035, .18);
  }
  // Paired boarding gates keep the original 95 cm opening and the approach on the entrance axis.
  // They reach the footprint edge; the catalog walk target is another 12 cm in front.
  for (const s of [-1, 1]) {
    const gx = f.cx + s * .228, gz = f.edge - .075;
    box(M.door, gx, .23, gz, .424, .14, .045);
    box(M.door, gx, .71, gz, .424, .045, .045);
    for (const t of [-1, 1]) box(M.door, gx + t * .19, .47, gz, .04, .44, .045);
    for (const t of [-1, 1]) box(M.brass, gx + t * .07, .47, gz, .022, .44, .025);
    box(M.brass, gx - s * .15, .59, gz + .033, .025, .11, .025);
    box(M.dark, f.cx + s * .475, .56, gz - .004, .055, .12, .07);
  }
}

function bench(M, x, z, floor = .14, w = 1.1) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .34, floor + .16, z, .05, .32, .31);
    box(M.dark, x + s * w * .34, floor + .42, z - .12, .04, .39, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, floor + .335, z - .105 + i * .105, w, .045, .087, { uv: .8 });
  for (let i = 0; i < 2; i++) box(M.wood, x, floor + .48 + i * .105, z - .12, w, .075, .035, { uv: .8 });
}

function planter(M, x, z, B, floor = 0) {
  cylinder(M.pot, x, floor + .14, z, .17, .28, { seg: 8, res: 8 });
  cylinder(M.trim, x, floor + .28, z, .18, .035, { seg: 8, res: 8 });
  cylinder(M.dark, x, floor + .30, z, .145, .014, { seg: 8, res: 8 });
  box(M.post, x, floor + .41, z, .025, .24, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4, y = floor + .48 + (i % 2) * .09;
    const p = roundedBox(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .07,
      y, z + Math.sin(a) * .07, .22, .21, .16, .045, soft);
    transform(p, { rotY: i * 55, about: [x, y, z] });
  }
  if (B) box(M.paper, x, floor + .65, z, .09, .06, .08);
}

function rearDoor(M, f, x) {
  const z = f.back;
  box(M.door, x, 1.05, z - .055, .76, 1.74, .075);
  for (const s of [-1, 1]) box(M.trim, x + s * .44, 1.10, z - .025, .08, 1.94, .10);
  box(M.trim, x, 2.07, z - .025, .96, .08, .10);
  box(M.glass, x, 1.57, z - .101, .48, .38, .018);
  box(M.brass, x - .24, .99, z - .116, .025, .19, .025);
  box(M.stone, x, .06, z - .115, 1.02, .12, .32);
  box(M.trim, x, .15, z - .07, .92, .06, .24);
  label(M.labels, LABELS.service, x, 2.24, z - .010, .78, .17, '-z');
}

function utilities(M, f) {
  for (const x of [f.left + .12, f.right - .12]) {
    cylinder(M.pipe, x, (f.top + .10) / 2, f.back - .07, .034, f.top - .10, { seg: 8, res: 8 });
    for (const y of [.4, 1.55, f.top - .25]) box(M.dark, x, y, f.back - .03, .085, .035, .10);
    box(M.pipe, x, .10, f.back - .10, .068, .07, .16);
  }
  // Condenser has wall brackets, a fan guard, vent slots and a drain line.
  const x = f.cx + f.bw * .32, y = f.B ? 2.15 : 1.95, z = f.back - .105;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .28, y - .255, f.back - .09, .035, .035, .20);
    box(M.dark, x + s * .28, y - .17, f.back - .025, .035, .18, .05);
  }
  roundedBox(M.steel, x, y, z, .80, .47, .19, .028, soft);
  cylinder(M.dark, x - .16, y, z - .109, .156, .022, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.pipe, x - .16, y, z - .126, .055, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .16, y + i * .052, z - .13, .27, .013, .012);
  for (let i = 0; i < 5; i++) box(M.dark, x + .24, y - .13 + i * .065, z - .105, .16, .015, .013);
  box(M.pipe, x + .44, y - .30, f.back - .035, .035, .57, .05);
  // Gutter follows the eave; small elbows join it to the wall-hugging downpipes.
  box(M.pipe, f.cx, f.top - .035, f.back - .20, f.bw + .32, .06, .08);
  for (const px of [f.left + .12, f.right - .12]) box(M.pipe, px, f.top - .055, f.back - .13, .068, .068, .20);
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .43 - i * .40, bz = f.back - .13;
    roundedBox(i ? M.ticket : M.canopy, bx, .22, bz, .30, .44, .20, .02, soft);
    box(M.dark, bx, .455, bz, .32, .035, .22);
    label(M.labels, LABELS[i ? 'recycle' : 'rubbish'], bx, .28, bz - .107, .25, .075, '-z');
  }
}

function neighbourhood(M, f, row, ferry) {
  const signX = f.right - .27;
  box(M.door, signX, 1.63, f.front + .035, .44, .82, .07);
  label(M.labels, LABELS.timetable, signX, 1.63, f.front + .076, .38, .72);
  // River route board sits against the right wall, with a small, fully attached hood.
  const rz = f.cz + .52;
  box(M.post, f.right + .025, 1.53, rz, .05, .83, 1.00);
  label(M.labels, LABELS.route, f.right + .056, 1.53, rz, .91, .73, '+x');
  box(M.canopy, f.right + .09, 1.98, rz, .18, .055, 1.08);
  bench(M, f.cx - f.deckW * .30, f.deckBack + .40);
  if (f.B) bench(M, f.cx + f.deckW * .29, f.deckBack + .40, .14, 1.0);
  planter(M, f.left + .25, f.front + .72, f.B);
  planter(M, f.right - .25, f.front + .72, f.B);
  // A wall-mounted rescue station is a small maritime landmark beside the deck.
  const lx = f.left + .27, ly = 1.34, lz = f.front + .12;
  if (ferry) {
    box(M.dark, lx, .16, f.front + .38, .24, .32, .25);
    roundedBox(M.ticket, lx, .67, f.front + .38, .31, .72, .32, .025, soft);
    box(M.dark, lx, .87, f.front + .551, .21, .20, .022);
    box(M.paper, lx, .88, f.front + .566, .16, .12, .012);
    box(M.brass, lx, .61, f.front + .556, .15, .026, .025);
  } else {
    box(M.post, lx, ly, f.front + .065, .045, .61, .13);
    cylinder(M.rescue, lx, ly, lz, .23, .055, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.wall, lx, ly, lz + .038, .135, .025, { axis: 'z', seg: 12, res: 8 });
    for (const y of [ly - .19, ly + .19]) box(M.paper, lx, y, lz + .043, .095, .075, .035);
    label(M.labels, LABELS.rescue, lx, 1.79, f.front + .014, .47, .12);
  }
  // Boarding marker is fixed to the existing rail beside its central opening.
  box(M.door, f.cx + .98, .62, f.edge - .05, .77, .22, .07);
  label(M.labels, LABELS.boarding, f.cx + .98, .62, f.edge - .009, .73, .18);
  void row;
}

export default async function make(row) {
  const f = form(row), ferry = row.short.includes('-08-');
  const key = (ferry ? 'ferry' : 'river') + (f.B ? 'B' : 'A');
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('inside', rgba(P.cream)); add('trim', [.9473, .8714, .7084, 1]);
  add('stone', [.5776, .521, .4125, 1]);
  add('roof', [.1221, .1779, .2016, 1]); add('roofEdge', [.1221, .1779, .2016, 1]);
  add('seam', [.145, .205, .223, 1]);
  add('canopy', ferry ? (f.B ? [.24, .365, .19, 1] : [.30, .395, .185, 1]) : (f.B ? [.23, .38, .24, 1] : [.32, .415, .205, 1]));
  add('canopyEdge', f.B ? [.19, .29, .16, 1] : [.25, .33, .14, 1]);
  add('post', [.6172, .402, .1651, 1]); add('brass', [.6584, .4397, .147, 1]);
  add('deck', [.6172, .402, .1651, 1]); add('wood', [.76, .60, .36, 1], { texture: 2 });
  add('bollard', [.314, .1356, .063, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  add('door', f.B ? [.09, .19, ferry ? .25 : .29, 1] : [.1384, .2623, .227, 1]);
  add('dark', rgba(P.charcoal, .40)); add('steel', rgba(P.steel, .56)); add('pipe', rgba(P.teal, .51));
  add('curtain', rgba(f.B ? P.sky : P.peach, .85)); add('lamp', rgba(P.butter));
  add('paper', rgba(P.ivory)); add('ticket', rgba(f.B ? P.teal : P.mint, .60));
  add('pot', rgba(P.clay, .72)); add('leaf', rgba(P.sage, .40)); add('leafLight', rgba(P.mint, .52));
  add('rescue', rgba(P.clay, .85));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  const rearX = hall(M, f);
  mainRoof(M, f, row);
  canopy(M, f, row, key);
  frontDoor(M, f, row, key);
  boardingDeck(M, f);
  rearDoor(M, f, rearX);
  utilities(M, f);
  neighbourhood(M, f, row, ferry);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
