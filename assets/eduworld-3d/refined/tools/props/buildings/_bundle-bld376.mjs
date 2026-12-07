import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld376-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// The reviewed bld202 row-derived plan, with dimensions measured from these T01 sources.
function form(row, B) {
  const bw = row.w - (B ? 1.15 : 1), bd = row.d - (B ? 2.55 : 2.35);
  const cx = B ? .075 : 0, cz = B ? -.775 : -.875;
  return { B, bw, bd, cx, cz, left: cx - bw / 2, right: cx + bw / 2,
    front: cz + bd / 2, back: cz - bd / 2, edge: row.d / 2,
    top: B ? 3.13 : 2.78, ridge: B ? 4.03 : 3.23, rw: bw + .5, rd: bd + .5,
    wx: [-.37, -.185, .185, .37].map(t => cx + t * bw), ww: .115 * bw + .13 };
}

function face(material, vertices) {
  const u = vertices[1].map((v, i) => v - vertices[0][i]);
  const v = vertices[2].map((n, i) => n - vertices[0][i]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...cross), normal = cross.map(n => n / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0] + p[2], p[1] + p[2]]), indices,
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

function atlas(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function materialsFor(index) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name: `bld376-${name}`, color, ...extra }) - 1;
  const accent = [[.1384, .2623, .227, 1], [.09, .17, .28, 1], [.09, .26, .24, 1], [.16, .28, .14, 1]][index];
  add('wall', index === 0 ? [.94, .86, .68, 1] : index === 2 ? [.95, .87, .69, 1] : [.96, .885, .70, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('slate', [.1221, .1779, .2016, 1]); add('glass', [.3467, .624, .5583, 1]);
  add('canopy', index === 1 ? [.255, .35, .15, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]); add('gold', [.6584, .4397, .147, 1]);
  add('door', accent); add('accent', accent);
  add('metal', rgb(P.charcoal, .52)); add('dark', rgb(P.charcoal, .36));
  add('steel', rgb(P.steel, .51)); add('pipe', rgb(P.teal, .54));
  add('paper', rgb(P.cream)); add('curtain', rgb(index === 1 ? P.peach : P.ivory));
  add('floor', rgb(P.sand)); add('screen', rgb(P.sky, .78)); add('clay', rgb(P.clay, .74));
  add('lamp', rgb(P.butter)); add('pot', rgb(index === 0 ? P.clay : P.teal, .72));
  add('leaf', rgb(P.sage, .43)); add('leafLight', rgb(P.mint, .57));
  for (const [key, texture] of [['names', 0], ['labels', 1], ['routes', 2], ['wood', 3], ['standing', 4], ['schedules', 5]]) {
    add(key, key === 'wood' ? [.78, .66, .46, 1] : [1, 1, 1, 1], { texture });
  }
  return { materials, M };
}

function roofHeight(f, x, z) {
  const across = 1 - Math.abs(z - f.cz) / (f.rd / 2);
  const along = f.B ? 1 : (f.rw / 2 - Math.abs(x - f.cx)) / (f.rw / 4);
  return f.top + (f.ridge - f.top) * Math.max(0, Math.min(1, across, along));
}

function terminalRoof(M, f, H) {
  const { cx: x, cz: z, top: e, ridge: r } = f, hw = f.rw / 2, hd = f.rd / 2;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd];
  const bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw * (f.B ? 1 : .5), r, z], rr = [x + hw * (f.B ? 1 : .5), r, z];
  face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
  if (f.B) {
    face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
    for (const s of [-1, 1]) box(M.slate, x + s * hw, e - .055, z, .002, .11, f.rd);
    // The kit's x-axis cylinder includes a vertex at its full vertical radius.
    cylinder(M.slate, x, r + .018, z, .05, f.rw, { axis: 'x', seg: 6, res: 20 });
  } else {
    face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
    box(M.slate, x, r - .018, z, f.rw / 2, .036, .065);
    for (const s of [-1, 1]) box(M.slate, x + s * hw, e, z, .10, .12, f.rd);
  }
  for (const s of [-1, 1]) box(M.slate, x, e - (f.B ? .055 : 0), z + s * hd, f.rw, .11, f.B ? .09 : .10);
  if (!f.B) {
    // The source's cream rooftop unit: 0.9 x 0.59, top at 4.0, louvres on its front face.
    const uz = -1.275, uy = roofHeight(f, 0, uz + .29) - .05;
    box(M.wall, 0, (uy + 3.94) / 2, uz, .9, 3.94 - uy, .59);
    box(M.trim, 0, 3.97, uz, .92, .06, .61);
    for (let i = 0; i < 6; i++) box(M.trim, 0, 3.58 + i * .065, uz + .305, .72, .022, .025);
  } else {
    // The source's clock cupola on the left of the ridge: a cream box, a slate pyramid cap and a clock.
    const cx = f.left + .2 * f.bw, cz = -.575, top = 5.19;
    box(M.wall, cx, (top + 3.7) / 2, cz, 1.55, top - 3.7, 1.55);
    box(M.trim, cx, top - .03, cz, 1.62, .06, 1.62);
    box(M.slate, cx, top + .06, cz, 1.65, .12, 1.65);
    face(M.slate, [[cx - .8, top + .12, cz + .8], [cx + .8, top + .12, cz + .8], [cx, 5.95, cz]]);
    face(M.slate, [[cx + .8, top + .12, cz - .8], [cx - .8, top + .12, cz - .8], [cx, 5.95, cz]]);
    face(M.slate, [[cx - .8, top + .12, cz - .8], [cx - .8, top + .12, cz + .8], [cx, 5.95, cz]]);
    face(M.slate, [[cx + .8, top + .12, cz + .8], [cx + .8, top + .12, cz - .8], [cx, 5.95, cz]]);
    const fz = cz + .775;
    cylinder(M.trim, cx, 4.65, fz + .02, .37, .04, { axis: 'z', seg: 24, res: 8 });
    cylinder(M.paper, cx, 4.65, fz + .045, .32, .02, { axis: 'z', seg: 24, res: 8 });
    box(M.dark, cx, 4.73, fz + .06, .035, .17, .012);
    box(M.dark, cx + .08, 4.65, fz + .062, .17, .03, .012);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(M.trim, cx + s * .7755, 4.35 + i * .09, cz, .02, .025, .8);
  }
}

function openingWall(M, f, rear, openings) {
  const bottom = .18, t = .20, z = rear ? f.back + t / 2 : f.front - t / 2;
  let start = f.left + t;
  for (const hole of [...openings].sort((a, b) => a.x - b.x)) {
    const left = hole.x - hole.w / 2, right = hole.x + hole.w / 2;
    if (left > start) box(M.wall, (left + start) / 2, (bottom + f.top) / 2, z, left - start, f.top - bottom, t);
    if (hole.low > bottom) box(M.wall, hole.x, (bottom + hole.low) / 2, z, hole.w, hole.low - bottom, t);
    if (hole.high < f.top) box(M.wall, hole.x, (hole.high + f.top) / 2, z, hole.w, f.top - hole.high, t);
    start = right;
  }
  if (start < f.right - t) box(M.wall, (start + f.right - t) / 2, (bottom + f.top) / 2,
    z, f.right - t - start, f.top - bottom, t);
}

function terminalShell(M, f) {
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  // Full side and rear envelopes are retained; only actual door/window openings are cut.
  for (const s of [-1, 1]) box(M.wall, f.cx + s * (f.bw / 2 - .10), (.18 + f.top) / 2,
    f.cz, .20, f.top - .18, f.bd);
  openingWall(M, f, false, [...f.wx.map(x => ({ x, w: f.ww, low: .73, high: 2.21 })),
    { x: f.cx, w: Math.max(1.11, f.ww), low: .18, high: 2.21 }]);
  openingWall(M, f, true, [{ x: f.cx - .29 * f.bw, w: .86, low: .18, high: 1.96 }]);
  for (const s of [-1, 1]) {
    const w = (f.ww - 1.11) / 2;
    if (w > 0) box(M.wall, f.cx + s * (.555 + w / 2), 1.07, f.front - .10, w, 1.78, .20);
    box(M.trim, f.cx + s * (f.bw / 2 + .009), .32, f.cz, .018, .11, f.bd);
  }
  box(M.floor, f.cx, .195, f.cz, f.bw - .4, .03, f.bd - .4);
  box(M.trim, f.cx, .32, f.back - .009, f.bw, .11, .018);
}

function ticketWindow(M, f, x, index) {
  const w = f.ww, h = 1.48, y = 1.47, z = f.front;
  // Original flat jade panes, 65 mm frames and 35 mm bars. No glass texture/noise.
  box(M.glass, x, y, z + .077, w - .13, h - .13, .036);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * (w / 2 - .0325), y, z + .03, .065, h, .075);
    box(M.trim, x, y + s * (h / 2 - .0325), z + .03, w - .13, .065, .075);
  }
  box(M.trim, x, y, z + .14, .035, h - .13, .024);
  box(M.trim, x, y - .0475, z + .14, w - .13, .035, .024);
  box(M.trim, x, .725, z + .09, w + .09, .07, .19);
  for (const s of [-1, 1]) box(M.curtain, x + s * (w / 2 - .115), y + .02, z + .105, .05, h - .21, .012);
  // Shallow ticket-office vignettes sit inside the proud mullions.
  box(M.wood, x, 1.025, z + .113, w - .23, .04, .055);
  if (index % 2 === 0) {
    box(M.metal, x + .15, 1.22, z + .111, .31, .25, .018);
    box(M.screen, x + .15, 1.23, z + .126, .25, .17, .008);
    box(M.metal, x + .15, 1.065, z + .112, .04, .07, .022);
    box(M.paper, x - .23, 1.15, z + .111, .12, .21, .022);
  } else {
    for (let i = 0; i < 3; i++) {
      box([M.accent, M.clay, M.gold][i], x - .21 + i * .20, 1.17, z + .111, .13, .25, .022);
      box(M.paper, x - .21 + i * .20, 1.20, z + .128, .09, .032, .008);
    }
  }
  if (index === 0) atlas(M.labels, [0, 224, 128, 32], x - .20, 1.82, z + .102, .45, .13);
}

function wallLamp(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.metal, 0, 0, .05, .13, .20, .10);
    box(M.lamp, 0, 0, .109, .085, .13, .018);
    box(M.metal, 0, .115, .07, .18, .03, .15);
  });
}

function entrance(M, f, row) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1 || Math.abs(row.entrance.z - f.edge - .15) > .0001) {
    throw Error('Unexpected T01 entrance approach');
  }
  const x = row.entrance.x, front = f.edge - .052, back = f.front - .02;
  // Catalog markers include 15 cm of road approach. The threshold stays within
  // the exact centered footprint, connected to the hall by slim returned jambs.
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .5225, 1.065, (front + back) / 2, .065, 1.77, front - back);
    box(M.door, x + s * .5225, 1.16, (front + back) / 2, .069, 1.20, front - back - .06);
    box(M.trim, x + s * .5225, 1.065, front - .015, .065, 1.77, .08);
  }
  box(M.trim, x, 1.9175, (front + back) / 2, 1.11, .065, front - back + .08);
  box(M.door, x, 1.005, front - .035, .95, 1.65, .07);
  for (const dx of [-.285, 0, .285]) box(M.gold, x + dx, 1.005, front + .012, .018, 1.45, .016);
  for (const s of [-1, 1]) box(M.glass, x + s * .18, 1.41, front + .009, .22, .45, .018);
  box(M.gold, x + .29, 1.01, front + .038, .026, .23, .026);
  for (const y of [.91, 1.11]) box(M.gold, x + .29, y, front + .019, .026, .025, .05);
  box(M.stone, x, .04, f.edge - .20, 1.16, .08, .40);
  box(M.trim, x, .12, f.edge - .27, 1.06, .08, .38);
  box(M.dark, x, .166, f.edge - .19, .76, .012, .22);
  atlas(M.labels, [0, 192, 128, 32], x - .08, .66, front + .006, .57, .13);
  box(M.trim, x + .584, 1.69, front - .035, .13, .23, .09);
  wallLamp(M, x + .65, 1.69, front - .11);
  box(M.glass, f.cx, 2.105, f.front + .077, f.ww - .13, .08, .036);
  for (const s of [-1, 1]) box(M.trim, f.cx, 2.105 + s * .0725, f.front + .03, f.ww, .065, .075);
}

function rearDoor(M, f) {
  const x = f.cx - .29 * f.bw;
  local(x, 0, f.back, 180, () => {
    box(M.door, 0, 1.02, .065, .72, 1.68, .06);
    for (const s of [-1, 1]) box(M.trim, s * .395, 1.07, .035, .07, 1.78, .09);
    box(M.trim, 0, 1.925, .035, .86, .07, .09);
    for (let i = 0; i < 4; i++) box(M.steel, 0, 1.42 + i * .07, .105, .43, .022, .016);
    box(M.gold, .23, 1.0, .132, .026, .20, .026);
    box(M.stone, 0, .045, .12, .96, .09, .24);
    box(M.trim, 0, .135, .095, .86, .09, .19);
    atlas(M.labels, [0, 96, 256, 32], 0, 2.17, .008, .95, .13);
  });
  wallLamp(M, x + .62, 1.83, f.back, 180);
}

function terminalCanopies(M, f, index) {
  const w = f.bw + 1;
  box(M.canopy, f.cx, 2.445, f.front + 1.05, w, .13, 2);
  box(M.canopy, f.cx, 2.445, f.front + .025, f.bw, .13, .05);
  for (const s of [-1, 1]) {
    const x = f.cx + s * (w / 2 - .10), z = f.edge - .10;
    box(M.post, x, 1.19, z, .10, 2.38, .10);
    box(M.gold, x, .055, z, .105, .11, .105);
    box(M.post, x, 2.345, z - .09, .10, .07, .28);
  }
  if (f.B) {
    // The L outline is partitioned instead of stacking coplanar canopy slabs.
    const back = f.cz - (f.bd + 1) / 2, front = f.front + .05;
    box(M.canopy, f.left - .10, 2.445, (back + front) / 2, 1.10, .13, front - back);
    box(M.canopy, f.left - .575, 2.445, f.front + .275, .15, .13, .45);
    for (const x of [f.left - .55, f.left + .35]) box(M.post, x, 1.19, f.front + .40, .10, 2.38, .10);
  }
  box(M.accent, f.cx, 2.425, f.front + .12, 1.8, .75, .09);
  atlas(M.standing, [index % 2 * 256, Math.floor(index / 2) * 96, 256, 96], f.cx,
    2.425, f.front + .171, 1.72, .66, '+z', 512, 192);
  for (const s of [-1, 1]) box(M.gold, f.cx + s * .70, 2.61, f.front + .055, .045, .12, .11);
  // Repeat the full name on a modest hanging fascia, clear of the solid slab.
  for (const s of [-1, 1]) box(M.metal, f.cx + s * 1.60, 2.3475, f.edge - .10, .025, .065, .025);
  box(M.accent, f.cx, 2.13, f.edge - .10, 4.10, .37, .075);
  atlas(M.names, [0, index * 64, 512, 64], f.cx, 2.13, f.edge - .056, 4.01, .31, '+z', 512, 256);
  // Departure/arrival markers occupy the outer bays, with hangers meeting the slab.
  for (const s of [-1, 1]) {
    const x = f.cx + s * .34 * f.bw;
    box(M.metal, x, 2.2975, f.edge - .13, .025, .165, .025);
    box(M.accent, x, 2.10, f.edge - .13, .82, .23, .06);
    atlas(M.labels, [s < 0 ? 0 : 128, 64, 128, 32], x, 2.10, f.edge - .094, .75, .17);
  }
  const count = Math.floor(w / .46);
  for (let i = 0; i < count; i++) if (i % 2 === 0) box(M.trim,
    f.cx - w / 2 + (i + .5) * w / count, 2.435, f.edge - .007, w / count * .48, .055, .014);
  for (const x of [f.cx - .25 * f.bw, f.cx + .25 * f.bw]) {
    box(M.metal, x, 2.36, f.front + 1.18, .39, .04, .11);
    box(M.lamp, x, 2.333, f.front + 1.18, .32, .014, .075);
  }
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.pot, x, floor + .12 * scale, z, .14 * scale, .24 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, floor + .24 * scale, z, .155 * scale, .04 * scale, { seg: 8, res: 8 });
  box(M.post, x, floor + .36 * scale, z, .025, .24 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const y = floor + (.40 + i % 2 * .10) * scale;
    const p = roundedBox(i % 2 ? M.leafLight : M.leaf, x + Math.cos(i * 2.4) * .055 * scale,
      y, z + Math.sin(i * 2.4) * .055 * scale, .23 * scale, .22 * scale, .16 * scale, .045 * scale, soft);
    transform(p, { rotY: i * 57, about: [x, y, z] });
  }
}

function bench(M, x, z, width = 1.25, floor = 0, seatTop = .46) {
  const seatBottom = seatTop - .06;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .36, floor + seatBottom / 2, z, .055, seatBottom, .30);
    box(M.metal, x + s * width * .36, floor + seatTop + .13, z - .13, .045, .37, .045);
    box(M.metal, x + s * width * .43, floor + seatTop + .12, z, .045, .035, .30);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, floor + seatTop - .03, z - .12 + i * .12, width, .06, .105, { uv: .8 });
  for (let i = 0; i < 2; i++) box(M.wood, x, floor + seatTop + .14 + i * .11, z - .13, width, .08, .035, { uv: .8 });
}

function bin(M, x, z, index, floor = 0) {
  roundedBox(index ? M.canopy : M.accent, x, floor + .25, z, .30, .50, .22, .022, soft);
  box(M.metal, x, floor + .515, z, .32, .03, .24);
  box(M.dark, x, floor + .435, z + .117, .19, .035, .014);
  atlas(M.labels, [index * 128, 160, 128, 32], x, floor + .28, z + .117, .25, .09);
}

function ticketMachine(M, x, z, city) {
  box(M.metal, x, .025, z, .47, .05, .36);
  roundedBox(M.accent, x, .59, z, .42, 1.08, .31, .025, soft);
  box(M.metal, x, .86, z + .166, .33, .30, .022);
  atlas(M.routes, [128, 128, 128, 128], x, .86, z + .184, .28, .26);
  box(M.dark, x, .55, z + .166, .26, .035, .018);
  box(M.gold, x, .52, z + .20, .29, .025, .09);
  atlas(M.labels, city ? [128, 192, 128, 32] : [0, 128, 256, 32], x, 1.065, z + .165, .35, .07);
}

function terminalLife(M, f, index) {
  const x = f.left + .41, z = f.front + .49;
  if (f.B) ticketMachine(M, x, z, index === 2);
  else {
    box(M.wood, x, .33, z, .42, .60, .30);
    box(M.accent, x, .65, z, .46, .04, .33);
    atlas(M.schedules, [0, 0, 128, 128], x, .36, z + .157, .34, .43);
    for (let i = 0; i < 3; i++) box([M.paper, M.screen, M.clay][i], x - .12 + i * .12, .75, z - .05, .08, .16, .06);
  }
  for (const s of [-1, 1]) bench(M, f.cx + s * .255 * f.bw, f.edge - .68, index === 2 ? 1.14 : 1.32);
  for (const s of [-1, 1]) plant(M, f.cx + s * (f.bw / 2 - .25), f.edge - .52, f.B ? .94 : .82);
  const bx = f.right - .30, bz = f.front + .49;
  bin(M, bx, bz, 0); bin(M, bx - .37, bz, 1);
  local(f.right, 1.63, f.cz + .76, 90, () => {
    box(M.accent, 0, 0, .035, 1.22, .82, .07);
    atlas(M.routes, [0, 0, 256, 128], 0, 0, .077, 1.13, .70);
  });
  const nx = f.cx - .275 * f.bw;
  box(M.accent, nx, 1.70, f.front + .032, .42, .65, .064);
  atlas(M.schedules, [index % 2 * 128, Math.floor(index / 2) * 128, 128, 128], nx,
    1.70, f.front + .071, .35, .56);
  const ny = f.B ? 2.80 : 2.21;
  box(M.accent, f.right - .24, ny, f.front + .025, .38, .17, .05);
  atlas(M.labels, [index % 2 * 128, Math.floor(index / 2) * 32, 128, 32], f.right - .24,
    ny, f.front + .056, .34, .13);
  if (index === 1) {
    // A small suitcase distinguishes the long-distance B concourse.
    const lx = f.cx + .15 * f.bw, lz = f.front + .48;
    for (const s of [-1, 1]) cylinder(M.dark, lx + s * .13, .06, lz, .045, .04, { axis: 'x', seg: 8, res: 8 });
    roundedBox(M.clay, lx, .31, lz, .37, .43, .23, .025, soft);
    for (const s of [-1, 1]) box(M.gold, lx + s * .11, .31, lz + .123, .022, .36, .012);
    box(M.metal, lx, .555, lz, .17, .06, .045);
  }
}

function terminalUtilities(M, f) {
  const x = f.cx + .28 * f.bw, y = f.B ? 2.11 : 1.92, z = f.back - .12;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .26, y - .26, f.back - .12, .045, .04, .27);
    box(M.metal, x + s * .26, y - .18, f.back - .025, .045, .20, .05);
  }
  roundedBox(M.trim, x, y, z, .78, .48, .22, .025, soft);
  cylinder(M.dark, x - .15, y, z - .12, .16, .02, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .15, y, z - .136, .055, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .048, z - .14, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.metal, x + .23, y - .14 + i * .07, z - .118, .16, .018, .012);
  box(M.pipe, x + .44, y - .35, f.back - .025, .045, .57, .05);
  const gy = f.top - (f.B ? .055 : 0), gz = f.cz - f.rd / 2;
  for (const px of [f.left + .13, f.right - .13]) {
    cylinder(M.pipe, px, (gy + .12) / 2, f.back - .065, .032, gy - .12, { seg: 8, res: 8 });
    box(M.pipe, px, gy - .035, (gz + f.back - .065) / 2, .064, .07, f.back - .065 - gz);
    for (const yy of [.40, 1.45, gy - .18]) box(M.metal, px, yy, f.back - .034, .085, .03, .068);
    box(M.pipe, px, .12, f.back - .095, .064, .07, .12);
  }
  const ex = f.left + .43;
  box(M.metal, ex, 1.38, f.back - .012, .43, .60, .024);
  box(M.steel, ex, 1.38, f.back - .055, .38, .54, .07);
  box(M.gold, ex + .12, 1.37, f.back - .097, .018, .08, .014);
  box(M.pipe, ex, .72, f.back - .035, .035, .78, .035);
}

async function terminal(row) {
  const B = row.short.includes('-b-'), index = row.short.includes('-07-') ? 3 : Number(B);
  const f = form(row, B), { materials, M } = materialsFor(index);
  terminalShell(M, f); terminalRoof(M, f, row.h);
  for (let i = 0; i < f.wx.length; i++) ticketWindow(M, f, f.wx[i], i);
  terminalCanopies(M, f, index); entrance(M, f, row); rearDoor(M, f);
  terminalLife(M, f, index); terminalUtilities(M, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

function shelterRoof(M, row) {
  const hw = row.w / 2, hd = (row.d - .09) / 2, e = 2.41, r = 2.91;
  const fl = [-hw, e, hd], fr = [hw, e, hd], bl = [-hw, e, -hd], br = [hw, e, -hd];
  const rl = [-hw, r, 0], rr = [hw, r, 0];
  face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
  face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
  // Separate underside planes keep the open shelter finished from eye level.
  face(M.slate, [rl, rr, fr, fl].map(p => [p[0], p[1] - .08, p[2]]));
  face(M.slate, [rr, rl, bl, br].map(p => [p[0], p[1] - .08, p[2]]));
  for (const s of [-1, 1]) box(M.slate, 0, 2.355, s * hd, row.w, .11, .09);
  cylinder(M.slate, 0, row.h - .05, 0, .05, row.w, { axis: 'x', seg: 6, res: 10 });
}

async function shelter(row) {
  const { materials, M } = materialsFor(3), bw = row.w - .4, bd = row.d - .49;
  const front = bd / 2, back = -bd / 2;
  if (Math.abs(row.entrance.x) > .001 || row.entrance.nx || row.entrance.nz !== 1 || Math.abs(row.entrance.z - front - .14) > .001) {
    throw Error('Unexpected village shelter entrance');
  }
  // Preserve the original small floor, jade rear pane, four 90 mm posts,
  // open sides and open front. The two original seats remain separate.
  box(M.stone, 0, .06, 0, bw, .12, bd);
  box(M.glass, 0, 1.245, back, bw, 2.25, .08);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (bw / 2 - .08), z = sz * (bd / 2 - .08);
    box(M.trim, x, 1.245, z, .09, 2.25, .09);
    box(M.gold, x, .17, z, .095, .10, .095);
  }
  // Slim original-size cross rails connect the four posts to the sloped underside.
  for (const s of [-1, 1]) box(M.trim, 0, 2.405, s * (bd / 2 - .08), bw - .07, .09, .09);
  shelterRoof(M, row);
  for (const s of [-1, 1]) bench(M, s * bw * .32, -.18 * bd, bw * .22, .12, .47);
  // The original 1.5 x .75 m sign remains on the rear panel.
  box(M.accent, 0, 1.975, back + .085, 1.5, .75, .09);
  atlas(M.standing, [256, 96, 256, 96], 0, 1.975, back + .136, 1.42, .66, '+z', 512, 192);
  // A small readable repeat hangs from the eave; the front remains completely open.
  const nameZ = (row.d - .09) / 2 - .025;
  for (const s of [-1, 1]) {
    box(M.metal, s * 1.03, 2.365, (front - .08 + nameZ) / 2, .028, .04, nameZ - front + .08);
    box(M.metal, s * 1.03, 2.2925, nameZ, .025, .145, .025);
  }
  box(M.accent, 0, 2.08, nameZ, 2.70, .28, .055);
  atlas(M.names, [0, 192, 512, 64], 0, 2.08, nameZ + .034, 2.62, .23, '+z', 512, 256);
  const boardX = -bw * .32;
  box(M.accent, boardX, 1.49, back + .065, .66, .82, .13);
  atlas(M.schedules, [128, 128, 128, 128], boardX, 1.49, back + .137, .57, .71);
  box(M.accent, bw * .32, 1.49, back + .065, .68, .82, .13);
  atlas(M.routes, [0, 0, 256, 128], bw * .32, 1.49, back + .137, .59, .65);
  // A low threshold step marks the supplied entrance without closing the opening.
  box(M.trim, row.entrance.x, .045, row.entrance.z - .09, .96, .09, .18);
  box(M.dark, 0, .126, front - .15, .68, .012, .18);
  wallLamp(M, .90, 2.08, back + .04);
  box(M.accent, bw / 2 - .29, 2.15, back + .045, .34, .17, .09);
  atlas(M.labels, [128, 32, 128, 32], bw / 2 - .29, 2.15, back + .097, .30, .13);
  plant(M, -bw / 2 + .28, .37, .72, .12);
  bin(M, bw / 2 - .25, .37, 1, .12);
  // Discreet rainwater downpipe and ceiling light are attached to existing structure.
  const px = bw / 2 - .08;
  cylinder(M.pipe, px, 1.24, back - .068, .025, 2.24, { seg: 8, res: 8 });
  const gutterZ = -(row.d - .09) / 2;
  box(M.pipe, px, 2.34, (back - .068 + gutterZ) / 2, .05, .05, back - .068 - gutterZ);
  for (const y of [.36, 1.35, 2.20]) box(M.metal, px, y, back - .04, .07, .025, .06);
  box(M.metal, 0, 2.64, 0, .52, .045, .13);
  box(M.lamp, 0, 2.61, 0, .44, .015, .09);
  box(M.metal, 0, 2.73, 0, .045, .20, .045);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

export default async function make(row) {
  return terminal(row);
}
