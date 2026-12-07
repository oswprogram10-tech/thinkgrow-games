import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld322-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 20 };

// Measured original plans. Overall bounds include the roof edges, entrance
// steps and (for ventilation B) the lower side annex, not a ground plate.
function form(row, kind) {
  const B = row.short.includes('-b-');
  if (kind === 'vent') {
    const bw = row.w - (B ? 1.00028 : .5), bd = row.d - (B ? .80492 : .69);
    const cx = row.entrance.x, front = row.entrance.z - .20, back = front - bd;
    return { B, kind, bw, bd, cx, cz: (front + back) / 2, front, back,
      left: cx - bw / 2, right: cx + bw / 2, top: row.h - .28,
      edge: row.d / 2, roofBack: B ? back - .25 : -row.d / 2,
      roofFront: front + .25, louverW: bw * .77 };
  }
  const bw = row.w - .5, bd = row.d - 1.25, front = row.entrance.z - .14, back = front - bd;
  return { B, kind, bw, bd, cx: 0, cz: (front + back) / 2, front, back,
    left: -bw / 2, right: bw / 2, top: B ? row.h - .72 : row.h - .70,
    edge: row.d / 2, wx: [-.28 * bw, .28 * bw], sz: [back + bd * .23, back + bd * .77] };
}

function face(material, vertices) {
  const a = vertices[1].map((v, i) => v - vertices[0][i]);
  const b = vertices[2].map((v, i) => v - vertices[0][i]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n), normal = n.map(v => v / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0] + p[2], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, fn) {
  const first = allParts().length;
  fn();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function palette(f) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name: `bld322-${name}`, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]);
  add('stone', [.5776, .521, .4125, 1]); add('annex', [.64, .56, .405, 1]);
  add('slate', [.1221, .1779, .2016, 1]);
  add('louver', f.B ? [.105, .16, .205, 1] : [.1221, .1779, .2016, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  const accent = f.B ? (f.kind === 'vent' ? [.075, .16, .275, 1] : [.28, .135, .075, 1]) : [.1384, .2623, .227, 1];
  add('accent', accent); add('door', accent);
  add('canopy', f.B ? [.25, .35, .15, 1] : [.2831, .3663, .1812, 1]);
  add('brass', [.6172, .402, .1651, 1]); add('gold', [.6584, .4397, .147, 1]);
  add('metal', rgb(P.charcoal, .48)); add('steel', rgb(P.steel, .52));
  add('dark', rgb(P.charcoal, .33)); add('pipe', rgb(f.B ? P.navy : P.teal, .53));
  add('paper', rgb(P.cream)); add('curtain', rgb(f.B ? P.peach : P.ivory));
  add('pot', rgb(f.B ? P.teal : P.clay, .67)); add('leaf', rgb(P.sage, .42));
  add('leafLight', rgb(P.mint, .55)); add('lamp', rgb(P.butter));
  add('screen', rgb(P.sky, .62)); add('book', rgb(P.clay, .63));
  for (const [name, texture] of [['names', 0], ['labels', 1], ['notices', 2], ['wood', 3]]) add(name, [1, 1, 1, 1], { texture });
  return { materials, M };
}

function lamp(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.metal, 0, 0, .045, .13, .21, .09);
    box(M.lamp, 0, 0, .098, .085, .14, .018);
    box(M.metal, 0, .12, .065, .18, .03, .14);
  });
}

function window(M, x, y, z, w, h, angle = 0, scene = 0) {
  local(x, y, z, angle, () => {
    // Original flat jade glass, 65 mm perimeter and 35 mm glazing bars.
    // The pane, perimeter, mullions and sill occupy distinct depths.
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, w - .13, .065, .075);
    }
    box(M.trim, 0, 0, .111, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .108, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
    // Small opaque interior silhouettes read behind the projecting glazing bars.
    decal(M.curtain, -w / 2 + .108, .01, .106, .04, h - .18, '+z');
    if (scene % 3 === 0) {
      box(M.metal, .10, -.07, .102, w * .31, h * .22, .010);
      decal(M.screen, .10, -.06, .112, w * .25, h * .15, '+z');
      box(M.wood, .07, -h * .26, .104, w * .60, .025, .022);
    } else if (scene % 3 === 1) {
      for (let i = 0; i < 3; i++) box(i % 2 ? M.book : M.paper,
        -.13 + i * .09, -h * .29, .102, .065, .16 + i % 2 * .04, .012);
    } else {
      box(M.pot, .15, -h / 2 + .14, .101, .105, .11, .012);
      box(M.leaf, .15, -h / 2 + .25, .103, .15, .14, .014);
    }
  });
}

function door(M, x, z, angle = 0, rear = false, reach = .14) {
  local(x, 0, z, angle, () => {
    const w = rear ? .72 : .88, high = rear ? 1.64 : 1.78;
    const depth = reach + .025, center = (.025 - reach) / 2;
    for (const s of [-1, 1]) box(M.trim, s * (w / 2 - .035), (.18 + high) / 2,
      center, .07, high - .18, depth);
    box(M.trim, 0, high - .035, center, w - .14, .07, depth);
    box(M.door, 0, (.18 + high - .08) / 2, -.029, w - .14, high - .26, .058);
    for (const dx of [-.23, 0, .23]) box(M.brass, dx * w / .88, .96, .009, .018, high - .44, .014);
    box(M.gold, w * .28, .95, .04, .025, .22, .025);
    for (const y of [.87, 1.03]) box(M.gold, w * .28, y, .021, .025, .025, .05);
    if (!rear) {
      for (const s of [-1, 1]) box(M.glass, s * .17, 1.42, .011, .20, .30, .016);
      atlas(M.labels, [0, 160, 128, 32], -.06, .60, .008, .42, .105);
    } else {
      for (let i = 0; i < 3; i++) box(M.steel, 0, 1.37 + i * .055, .009, .38, .018, .014);
    }
    box(M.stone, 0, .04, rear ? .08 : .10, w + .12, .08, rear ? .24 : .28);
    box(M.trim, 0, .12, .04, w + .03, .08, .20);
    box(M.dark, 0, .164, .06, w - .19, .008, .13);
  });
}

function sign(M, f, y, z, w, h) {
  const index = (f.kind === 'vent' ? 0 : 2) + Number(f.B);
  box(M.accent, f.cx, y, z, w, h, .07);
  atlas(M.names, [0, index * 64, 512, 64], f.cx, y, z + .042, w - .07, h - .06, '+z', 512, 256);
}

function plant(M, x, z, size = 1) {
  cylinder(M.pot, x, .12 * size, z, .125 * size, .24 * size, { seg: 8, res: 20 });
  cylinder(M.pot, x, .25 * size, z, .142 * size, .035 * size, { seg: 8, res: 20 });
  cylinder(M.dark, x, .272 * size, z, .117 * size, .008, { seg: 8, res: 20 });
  box(M.wood, x, .37 * size, z, .024, .24 * size, .024);
  for (let i = 0; i < 3; i++) {
    const p = roundedBox(i % 2 ? M.leafLight : M.leaf,
      x + Math.cos(i * 2.4) * .05 * size, (.42 + i % 2 * .07) * size,
      z + Math.sin(i * 2.4) * .05 * size, .24 * size, .22 * size, .17 * size, .055 * size, soft);
    transform(p, { rotY: i * 60, about: [x, .45 * size, z] });
  }
}

function bench(M, x, z, width = 1.1, angle = 0) {
  local(x, 0, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * width * .35, .19, 0, .055, .38, .27);
      box(M.metal, s * width * .35, .52, -.11, .04, .42, .04);
    }
    for (let i = 0; i < 3; i++) box(M.wood, 0, .405, -.09 + i * .09, width, .05, .07, { uv: .8 });
    for (let i = 0; i < 2; i++) box(M.wood, 0, .57 + i * .11, -.11, width, .075, .035, { uv: .8 });
  });
}

function bins(M, x, z, angle = 180) {
  local(x, 0, z, angle, () => {
    for (let i = 0; i < 2; i++) {
      const bx = i * .30;
      roundedBox(i ? M.canopy : M.accent, bx, .22, 0, .255, .44, .18, .018, soft);
      box(M.metal, bx, .46, 0, .275, .04, .20);
      box(M.dark, bx, .405, .096, .15, .035, .012);
      atlas(M.labels, [i * 128, 96, 128, 32], bx, .25, .098, .22, .065);
    }
  });
}

function ac(M, x, y, z, angle = 180, width = .71) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * width * .33, -.25, .11, .045, .04, .22);
      box(M.metal, s * width * .33, -.17, .024, .045, .20, .048);
    }
    roundedBox(M.trim, 0, 0, .104, width, .43, .20, .022, soft);
    cylinder(M.dark, -.12, 0, .213, .15, .014, { axis: 'z', seg: 12, res: 20 });
    cylinder(M.steel, -.12, 0, .225, .05, .010, { axis: 'z', seg: 8, res: 20 });
    for (let i = -2; i <= 2; i++) box(M.steel, -.12, i * .046, .227, .25, .012, .012);
    for (let i = 0; i < 4; i++) box(M.metal, width * .31, -.10 + i * .065, .211, .12, .016, .014);
    box(M.pipe, width / 2 + .035, -.25, .025, .04, .48, .05);
  });
}

function drain(M, x, back, top, roofBack, bottom = .15) {
  const z = back - .065;
  cylinder(M.pipe, x, (top + bottom) / 2, z, .031, top - bottom, { seg: 8, res: 20 });
  box(M.pipe, x, top - .025, (z + roofBack) / 2, .062, .07, z - roofBack + .062);
  for (let y = bottom + .25; y < top; y += 1.25) box(M.metal, x, y, back - .034, .085, .03, .068);
  box(M.pipe, x, bottom, back - .095, .062, .07, .12);
}

function notice(M, x, y, z, kind, angle = 0, w = .62, h = .50) {
  local(x, y, z, angle, () => {
    box(M.accent, 0, 0, .027, w, h, .054);
    atlas(M.notices, [0, kind === 'vent' ? 128 : 0, 256, 128], 0, 0, .061, w - .06, h - .06);
  });
}

function serviceDetails(M, f, row) {
  const x = f.kind === 'vent' ? f.cx - .37 : 0;
  door(M, x, f.back - .035, 180, true);
  lamp(M, x + .59, 1.49, f.back, 180);
  local(x, 1.86, f.back, 180, () => {
    box(M.accent, 0, 0, .018, .90, .18, .036);
    atlas(M.labels, [0, 64, 256, 32], 0, 0, .043, .84, .12);
  });
  const top = f.kind === 'vent' ? f.top + .10 : f.top;
  for (const xx of [f.left + .14, f.right - .14]) drain(M, xx, f.back, top, f.back - .20,
    f.B && f.kind === 'vent' && xx > f.cx ? 2.335 : .15);
  const ex = f.left + .43;
  local(ex, 1.09, f.back, 180, () => {
    box(M.metal, 0, 0, .018, .36, .51, .036);
    box(M.steel, 0, 0, .069, .31, .45, .07);
    box(M.gold, -.085, 0, .112, .016, .09, .014);
    box(M.pipe, 0, -.47, .025, .035, .49, .05);
  });
  ac(M, f.cx + (f.kind === 'vent' ? .37 : .35 * f.bw),
    f.kind === 'vent' ? 2.65 : f.B ? 2.76 : 2.24, f.back);
  if (f.kind === 'office') bins(M, f.left + .28, f.front + .65, 0);
  else bins(M, f.B ? f.left + .30 : f.right - .75, f.back - .115);
  const number = (f.kind === 'vent' ? 0 : 2) + Number(f.B);
  box(M.accent, row.entrance.x - .64, 1.64, f.front + .025, .29, .17, .05);
  atlas(M.labels, [number % 2 * 128, Math.floor(number / 2) * 32, 128, 32],
    row.entrance.x - .64, 1.64, f.front + .056, .25, .12);
}

function ventilation(M, f, row) {
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  // Sparse wall subdivisions keep shade local to the eaves and attachments,
  // rather than darkening an entire flat wall from its four corner samples.
  box(M.wall, f.cx, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd, { res: .9 });
  const rx0 = f.left - .25, rx1 = f.right + .25;
  const rb = f.back - .20, rf = f.front + .20;
  box(M.slate, f.cx, f.top + .065, (rb + rf) / 2, f.bw + .40, .13, f.bd + .40, { res: 1 });
  for (const x of [rx0 + .05, rx1 - .05]) box(M.wall, x, row.h - .14,
    (rb + rf) / 2, .10, .28, rf - rb - .10);
  for (const z of [rb, rf]) box(M.wall, f.cx, row.h - .14, z, f.bw + .50, .28, .10);
  const count = f.B ? 19 : 13;
  for (let i = 0; i < count; i++) {
    const y = .76 + i * .30;
    if (y < 1.85) {
      for (const s of [-1, 1]) {
        const w = f.louverW / 2 - .49;
        box(M.louver, f.cx + s * (.49 + w / 2), y, f.front + .06, w, .12, .12);
      }
    } else box(M.louver, f.cx, y, f.front + .06, f.louverW, .12, .12);
  }
  for (const s of [-1, 1]) box(M.steel, f.cx + s * (f.louverW / 2 - .035),
    (.70 + .82 + (count - 1) * .30) / 2, f.front + .012, .035, .12 + (count - 1) * .30, .024);
  door(M, row.entrance.x, row.entrance.z, 0, false, .20);
  lamp(M, row.entrance.x + .65, 1.62, f.front);
  // The original 24 cm approach terminates at the exact catalog depth.
  box(M.stone, f.cx, .04, f.edge - .14, .90, .08, .28);
  sign(M, f, f.top - .29, f.front + .035, f.bw * .87, .36);
  window(M, f.right, f.B ? 3.17 : 1.61, f.cz + .13, .68, .63, 90, 0);
  notice(M, f.left, 1.30, f.cz + .18, 'vent', -90, .70, .66);
  // A narrow weather cap is attached directly over the unchanged door axis.
  box(M.slate, f.cx, 1.88, f.front + .15, 1.08, .065, .30);
  for (const s of [-1, 1]) box(M.metal, f.cx + s * .42, 1.81, f.front + .05, .035, .10, .10);
  plant(M, f.cx - 1.14, f.front + .22, .73);
  bench(M, f.cx + 1.02, f.front + .21, .70);
  if (f.B) {
    const outer = row.w / 2, left = f.cx + f.bw * .26155, back = -row.d / 2;
    const front = f.front - .365, height = 2.30;
    // The annex is split at the tower walls so no hidden nested boxes blacken it.
    box(M.annex, (f.right + outer - .04) / 2, (height - .05) / 2, (front + back) / 2,
      outer - .04 - f.right, height - .05, front - back);
    box(M.annex, (left + f.right) / 2, height / 2, (f.back + back) / 2,
      f.right - left, height, f.back - back);
    box(M.stone, (f.right + outer) / 2, height - .025, (front + back) / 2,
      outer - f.right, .05, front - back);
    // The low wide original rooftop unit stays seated on the annex at 2.8 m.
    const ax = f.right + .34, az = f.cz - .365;
    box(M.trim, ax, 2.55, az, .60, .50, .585);
    for (let i = 0; i < 4; i++) box(M.slate, ax, 2.40 + i * .10667, az + .3075, .47, .04, .03);
    local(outer - .04, 1.16, (front + back) / 2, 90, () => {
      box(M.metal, 0, 0, .004, .73, .77, .016);
      for (let i = 0; i < 6; i++) box(M.louver, 0, -.29 + i * .115, .013, .64, .055, .026);
    });
    notice(M, f.right + .34, 1.45, front, 'vent', 0, .58, .48);
  } else {
    // A small flat-topped roof vent sits below the parapet skyline.
    box(M.steel, f.cx - .64, f.top + .16, f.cz - .52, .50, .06, .38);
    box(M.slate, f.cx - .64, f.top + .205, f.cz - .52, .56, .03, .43);
  }
  serviceDetails(M, f, row);
}

function officeRoof(M, f, row) {
  if (f.B) {
    box(M.slate, 0, f.top + .065, f.cz, f.bw + .40, .13, f.bd + .40, { res: 1 });
    for (const s of [-1, 1]) {
      box(M.wall, s * (f.bw / 2 + .20), f.top + .14, f.cz, .10, .28, f.bd + .30);
      box(M.wall, 0, f.top + .14, f.cz + s * (f.bd / 2 + .20), f.bw + .50, .28, .10);
    }
    const x = f.bw * .30, z = f.cz - f.bd * .20;
    for (const s of [-1, 1]) box(M.metal, x + s * .31, f.top + .175, z, .07, .09, .45);
    box(M.trim, x, row.h - .25, z, .90, .50, .585);
    for (let i = 0; i < 4; i++) box(M.slate, x, row.h - .40 + i * .106667, z + .3075, .72, .04, .03);
    return;
  }
  const hw = (row.w - .10) / 2, hd = (f.bd + .40) / 2, e = f.top;
  const fl = [-hw, e, f.cz + hd], fr = [hw, e, f.cz + hd];
  const bl = [-hw, e, f.cz - hd], br = [hw, e, f.cz - hd];
  const rl = [-hw / 2, row.h, f.cz], rr = [hw / 2, row.h, f.cz];
  face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
  face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.slate, 0, e, f.cz + s * hd, 2 * hw + .10, .12, .10);
    box(M.slate, s * hw, e, f.cz, .10, .12, 2 * hd - .10);
  }
  const vx = -.65, vz = f.back + .43;
  const roofY = e + (row.h - e) * (1 - Math.abs(vz - f.cz) / hd);
  const seat = roofY + .065;
  for (const s of [-1, 1]) {
    const z = vz + s * .11, slope = e + (row.h - e) * (1 - Math.abs(z - f.cz) / hd);
    box(M.metal, vx, (seat + slope) / 2, z, .37, seat - slope, .055);
  }
  box(M.steel, vx, seat + .065, vz, .50, .13, .31);
  box(M.slate, vx, seat + .15, vz, .56, .04, .37);
  for (let i = 0; i < 4; i++) box(M.dark, vx - .18 + i * .12, seat + .075, vz - .163, .045, .065, .016);
}

function office(M, f, row) {
  box(M.stone, 0, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, 0, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd, { res: .9 });
  officeRoof(M, f, row);
  const floors = f.B ? 3 : 2, story = (f.top - .18) / floors;
  for (let floor = 0; floor < floors; floor++) {
    const y = 1.145 + floor * story;
    for (let i = 0; i < 2; i++) window(M, f.wx[i], y + (f.B ? .00833 : 0), f.front,
      .77, f.B ? .846667 : .83, 0, floor + i);
    for (let i = 0; i < 2; i++) for (const s of [-1, 1]) window(M,
      s * f.bw / 2, y, f.sz[i], .73, .83, s * 90, floor + i + (s > 0 ? 1 : 0));
  }
  for (let i = 0; i < 2; i++) window(M, (i ? 1 : -1) * .25 * f.bw, 1.22, f.back, .73, .78, 180, i + 1);
  door(M, row.entrance.x, row.entrance.z);
  // Original olive slab, exactly 1 m deep and .13 m thick, without new posts.
  const cw = f.bw * .60, cz = f.front + .50;
  box(M.canopy, 0, 2.165, cz, cw, .13, 1);
  // Keep the large standing sign in its original position above the canopy.
  box(M.accent, 0, 2.225, f.front + .10, 1.80, .75, .09);
  const index = 2 + Number(f.B);
  // Crop the atlas icon here: the original raised monitor fills that place.
  atlas(M.names, [68, index * 64 + 6, 438, 52], .12, 2.435, f.front + .152, 1.42, .26, '+z', 512, 256);
  // The original monitor emblem remains on the sign, outlined as a real object.
  box(M.trim, -.63, 2.34, f.front + .16, .20, .14, .025);
  box(M.glass, -.63, 2.34, f.front + .178, .15, .09, .010);
  box(M.trim, -.63, 2.255, f.front + .16, .025, .04, .025);
  for (const s of [-1, 1]) {
    box(M.metal, s * .62, 1.985, f.edge - .06, .025, .23, .025);
    box(M.metal, s * .99, 2.05, f.front + .12, .045, .10, .24);
    box(M.metal, s * .88, 2.082, f.front + .66, .28, .035, .09);
    box(M.lamp, s * .88, 2.059, f.front + .66, .22, .014, .06);
  }
  sign(M, f, 1.93, f.edge - .06, cw - .12, .27);
  lamp(M, .66, 1.62, f.front);
  notice(M, -.91, 1.22, f.front, 'office', 0, .52, .62);
  bench(M, f.wx[1], f.front + .53, 1.05);
  plant(M, f.left + .30, f.front + .36, .87);
  plant(M, f.right - .30, f.front + .40, .72);
  serviceDetails(M, f, row);
}

export async function makeBuilding(row, kind) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected bld322 entrance normal');
  const f = form(row, kind), { materials, M } = palette(f);
  if (kind === 'vent') ventilation(M, f, row);
  else office(M, f, row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
