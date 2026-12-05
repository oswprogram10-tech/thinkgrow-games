import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures, LABELS } from './_bundle-bld375-art.mjs';

const soft = { seg: 1, res: 12 };
const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

function materialsFor(B) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name: `bld375-${name}`, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('stone', [.57758, .521, .41254, 1]);
  add('slate', [.12214, .17789, .20156, 1]);
  add('canopy', [.28315, .36625, .18116, 1]);
  add('glass', [.34670, .62396, .55834, 1]);
  add('post', [.61721, .40198, .16513, 1]);
  add('gold', [.65837, .43966, .14703, 1]);
  add('accent', B ? [.09, .17, .28, 1] : [.13843, .26225, .22697, 1]);
  add('door', B ? [.065, .13, .23, 1] : [.09, .22, .18, 1]);
  add('metal', rgb(P.charcoal, .52)); add('dark', rgb(P.charcoal, .34));
  add('steel', rgb(P.steel, .5)); add('pipe', rgb(P.teal, .53));
  add('cream', rgb(P.cream)); add('lamp', rgb(P.butter));
  add('pot', rgb(B ? P.teal : P.clay, .73));
  add('leaf', rgb(P.sage, .40)); add('leafLight', rgb(P.mint, .58));
  add('curtain', rgb(B ? P.peach : P.ivory));
  add('screen', rgb(P.sky, .72)); add('clay', rgb(P.clay, .72));
  for (const [key, texture] of [['names', 0], ['labels', 1], ['routes', 2], ['wood', 3]]) {
    add(key, key === 'wood' ? [.90, .80, .60, 1] : [1, 1, 1, 1], { texture });
  }
  return { materials, M };
}

function face(material, vertices) {
  const u = vertices[1].map((v, i) => v - vertices[0][i]);
  const v = vertices[2].map((n, i) => n - vertices[0][i]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const normal = cross.map(n => n / Math.hypot(...cross)), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0] + p[2], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(p);
  return p;
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function label(M, key, x, y, z, w, h, facing = '+z') {
  return atlas(M.labels, LABELS[key], x, y, z, w, h, facing);
}

function nameBoard(M, index, x, y, z, w, h) {
  box(M.accent, x, y, z, w, h, .09);
  atlas(M.names, [(index % 2) * 256, Math.floor(index / 2) * 128, 256, 128],
    x, y, z + .052, w - .065, h - .06, '+z', 512, 256);
}

function lamp(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.metal, 0, 0, .045, .13, .20, .09);
    box(M.lamp, 0, 0, .098, .085, .13, .016);
    box(M.metal, 0, .11, .06, .18, .025, .13);
  });
}

function plant(M, x, z, s = 1, floor = 0) {
  cylinder(M.pot, x, floor + .12 * s, z, .14 * s, .24 * s, { seg: 8, res: 10 });
  cylinder(M.pot, x, floor + .245 * s, z, .155 * s, .035 * s, { seg: 8, res: 10 });
  cylinder(M.dark, x, floor + .265 * s, z, .127 * s, .012 * s, { seg: 8, res: 10 });
  box(M.post, x, floor + .36 * s, z, .025, .22 * s, .025);
  for (let i = 0; i < 3; i++) {
    const y = floor + (.41 + i % 2 * .10) * s;
    const p = roundedBox(i % 2 ? M.leafLight : M.leaf, x + Math.cos(i * 2.4) * .055 * s,
      y, z + Math.sin(i * 2.4) * .055 * s, .23 * s, .22 * s, .16 * s, .04 * s, soft);
    transform(p, { rotY: i * 57, about: [x, y, z] });
  }
}

function bench(M, x, z, w, floor = 0, seat = .47) {
  const bottom = seat - .07;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * w * .36, floor + bottom / 2, z, .055, bottom, .31);
    box(M.metal, x + s * w * .36, floor + seat + .13, z - .145, .045, .37, .045);
    box(M.metal, x + s * w * .44, floor + seat + .13, z + .005, .04, .035, .33);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, floor + seat - .035, z - .13 + i * .13, w, .07, .12, { uv: .8 });
  for (let i = 0; i < 2; i++) box(M.wood, x, floor + seat + .14 + i * .11, z - .145, w, .08, .035, { uv: .8 });
}

function bin(M, x, z, kind = 0, floor = 0) {
  roundedBox(kind ? M.canopy : M.accent, x, floor + .25, z, .30, .50, .24, .025, soft);
  box(M.metal, x, floor + .515, z, .32, .03, .26);
  box(M.dark, x, floor + .43, z + .128, .19, .035, .014);
  label(M, kind ? 'bin' : 'recycle', x, floor + .28, z + .128, .25, .09);
}

function timetable(M, x, y, z, tile = 0, w = .6, h = .78) {
  box(M.accent, x, y, z + .035, w, h, .07);
  atlas(M.routes, [tile % 2 * 128, Math.floor(tile / 2) * 128, 128, 128], x, y,
    z + .077, w - .075, h - .075);
}

function shelterRoof(M, row, B, bw, bd) {
  if (!B) {
    box(M.canopy, 0, row.h - .075, 0, row.w, .15, row.d);
    return;
  }
  const hw = row.w / 2, hd = (row.d - .09) / 2, e = 2.41, ridge = 2.91;
  const fl = [-hw, e, hd], fr = [hw, e, hd], bl = [-hw, e, -hd], br = [hw, e, -hd];
  const rl = [-hw, ridge, 0], rr = [hw, ridge, 0];
  face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
  face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
  face(M.slate, [rl, rr, fr, fl].map(p => [p[0], p[1] - .08, p[2]]));
  face(M.slate, [rr, rl, bl, br].map(p => [p[0], p[1] - .08, p[2]]));
  for (const s of [-1, 1]) box(M.slate, 0, 2.355, s * (row.d / 2 - .045), row.w, .11, .09);
  cylinder(M.slate, 0, row.h - .055, 0, .055, row.w, { axis: 'x', seg: 8, res: 20 });
}

async function shelter(row) {
  const B = row.short.includes('-b-'), index = Number(B), { materials, M } = materialsFor(B);
  const bw = row.w - .4, bd = row.d - (B ? .49 : .40), front = bd / 2, back = -bd / 2;
  box(M.stone, 0, .06, 0, bw, .12, bd);
  // Keep the completely open front and sides, full opaque mint rear pane,
  // four original 90 mm supports, and the two separate timber seats.
  box(M.glass, 0, 1.245, back, bw, 2.25, .08);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (bw / 2 - .08), z = sz * (bd / 2 - .08);
    box(M.trim, x, 1.245, z, .09, 2.25, .09);
    box(M.gold, x, .17, z, .095, .10, .095);
  }
  for (const s of [-1, 1]) box(M.trim, 0, 2.39, s * (bd / 2 - .08), bw - .07, .06, .09);
  shelterRoof(M, row, B, bw, bd);
  for (const s of [-1, 1]) bench(M, s * bw * .32, -.18 * bd, bw * .22, .12, .47);
  nameBoard(M, index, 0, 1.975, back + .085, 1.5, .75);
  timetable(M, -bw * .32, 1.55, back + .04, B ? 1 : 0, .68, .85);
  timetable(M, bw * .32, 1.55, back + .04, B ? 0 : 1, .68, .85);
  const signZ = front - .08;
  for (const s of [-1, 1]) box(M.metal, s * .9, 2.315, signZ, .025, .12, .025);
  box(M.accent, 0, 2.15, signZ, 2.4, .22, .055);
  label(M, 'stop', 0, 2.15, signZ + .034, 2.31, .18);
  // Entrance is an open access threshold, never an invented door or facade.
  box(M.trim, row.entrance.x, .045, row.entrance.z - .075, .96, .09, .15);
  box(M.gold, 0, .125, front - .12, .88, .01, .12);
  for (let i = 0; i < 8; i++) box(M.trim, -.385 + i * .11, .132, front - .12, .045, .004, .045);
  lamp(M, B ? -.95 : .95, 2.13, back + .04);
  box(M.accent, bw / 2 - .30, 2.16, back + .065, .38, .17, .05);
  label(M, B ? 'numberB' : 'numberA', bw / 2 - .30, 2.16, back + .097, .34, .13);
  plant(M, -bw / 2 + .25, .39, .72, .12);
  bin(M, bw / 2 - .25, .39, Number(B), .12);
  // Drainage and lights meet the existing supports and roof underside.
  const px = bw / 2 - .08;
  cylinder(M.pipe, px, 1.245, back - .067, .025, 2.25, { seg: 8, res: 10 });
  for (const y of [.35, 1.35, 2.20]) box(M.metal, px, y, back - .04, .07, .025, .06);
  box(M.pipe, px, 2.37, (back - .067 - row.d / 2) / 2, .05, .06, row.d / 2 + back - .067);
  // Thin backed plaques and the lighting service box meet the rear pane.
  box(M.accent, 0, 1.94, back - .06, 1.16, .20, .04);
  label(M, 'stop', 0, 1.94, back - .086, 1.08, .15, '-z');
  const serviceX = bw / 2 - .30;
  box(M.steel, serviceX, .94, back - .075, .22, .30, .07);
  box(M.metal, serviceX + .065, .94, back - .116, .018, .065, .012);
  box(M.pipe, serviceX, 1.72, back - .054, .025, 1.26, .028);
  const lightY = B ? 2.62 : 2.38;
  box(M.metal, 0, lightY, 0, .56, .04, .12);
  box(M.lamp, 0, lightY - .027, 0, .48, .014, .08);
  if (B) box(M.metal, 0, 2.74, 0, .035, .22, .035);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

function form(row, B) {
  const bw = row.w - (B ? 1.15 : 1), bd = row.d - (B ? 2.55 : 2.35);
  const cx = B ? .075 : 0, cz = B ? -.775 : -.875;
  return { B, bw, bd, cx, cz, left: cx - bw / 2, right: cx + bw / 2,
    front: cz + bd / 2, back: cz - bd / 2, edge: row.d / 2,
    eave: B ? 3.13 : 2.78, ridge: B ? 4.03 : 3.23,
    rw: bw + .6, rd: bd + .6,
    wx: [-.37, -.185, .185, .37].map(t => cx + t * bw), ww: .115 * bw + .13 };
}

function roof(M, f) {
  const { cx: x, cz: z, eave: e, ridge: r } = f;
  const hw = f.rw / 2, hd = f.rd / 2, rx = hw * (f.B ? 1 : .5);
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd];
  const bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - rx, r, z], rr = [x + rx, r, z];
  face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
  face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
  for (const s of [-1, 1]) box(M.slate, x, e - .005, z + s * (hd - .045), f.rw, .11, .09);
  if (f.B) {
    cylinder(M.slate, x, 4.0433, z, .055, f.rw, { axis: 'x', seg: 8, res: 20 });
    // Both original triangular ends remain visible and closed.
    for (const s of [-1, 1]) box(M.slate, x + s * (hw - .0225), e - .005, z, .045, .11, f.rd);
  } else {
    box(M.slate, x, r - .018, z, rx * 2, .036, .065);
    for (const s of [-1, 1]) box(M.slate, x + s * (hw - .045), e - .005, z, .09, .11, f.rd);
  }
}

function openingWall(M, f, rear, openings) {
  const low = .18, high = f.eave, t = .20, z = rear ? f.back + .10 : f.front - .10;
  let edge = f.left + t;
  for (const hole of [...openings].sort((a, b) => a.x - b.x)) {
    const left = hole.x - hole.w / 2, right = hole.x + hole.w / 2;
    if (left > edge) box(M.wall, (left + edge) / 2, (low + high) / 2, z, left - edge, high - low, t);
    if (hole.low > low) box(M.wall, hole.x, (low + hole.low) / 2, z, hole.w, hole.low - low, t);
    if (hole.high < high) box(M.wall, hole.x, (hole.high + high) / 2, z, hole.w, high - hole.high, t);
    edge = right;
  }
  if (edge < f.right - t) box(M.wall, (edge + f.right - t) / 2, (low + high) / 2, z, f.right - t - edge, high - low, t);
}

function shell(M, f) {
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  for (const s of [-1, 1]) box(M.wall, f.cx + s * (f.bw / 2 - .1), (.18 + f.eave) / 2, f.cz, .20, f.eave - .18, f.bd);
  openingWall(M, f, false, [...f.wx.map(x => ({ x, w: f.ww, low: .73, high: 2.21 })),
    { x: f.cx, w: 1.11, low: .18, high: 2.21 }]);
  openingWall(M, f, true, [{ x: f.cx - .27 * f.bw, w: .86, low: .18, high: 1.99 }]);
  box(M.cream, f.cx, .19, f.cz, f.bw - .4, .02, f.bd - .4);
  for (const s of [-1, 1]) box(M.trim, f.cx + s * (f.bw / 2 + .009), .32, f.cz, .018, .10, f.bd);
  box(M.trim, f.cx, .32, f.back - .009, f.bw, .10, .018);
  for (const s of [-1, 1]) box(M.trim, f.cx + s * (f.bw / 2 - .05), (f.eave + .18) / 2,
    f.front + .012, .10, f.eave - .18, .024);
}

function stationWindow(M, f, x, i) {
  const w = f.ww, h = 1.48, y = 1.47, z = f.front;
  box(M.glass, x, y, z + .047, w - .13, h - .13, .036);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * (w / 2 - .0325), y, z + .03, .065, h, .075);
    box(M.trim, x, y + s * (h / 2 - .0325), z + .03, w - .13, .065, .075);
  }
  box(M.trim, x, y, z + .13, .035, h - .13, .024);
  box(M.trim, x, 1.41, z + .13, w - .13, .035, .024);
  box(M.trim, x, .725, z + .095, w + .10, .07, .20);
  for (const s of [-1, 1]) box(M.curtain, x + s * (w / 2 - .115), y, z + .078, .055, h - .22, .012);
  box(M.wood, x, 1.03, z + .09, w - .23, .04, .06);
  if (i % 2 === 0) {
    box(M.metal, x + .14, 1.23, z + .088, .31, .26, .022);
    box(M.screen, x + .14, 1.24, z + .105, .25, .18, .008);
    box(M.metal, x + .14, 1.075, z + .09, .035, .07, .025);
    box(M.cream, x - .20, 1.17, z + .09, .13, .24, .022);
  } else {
    for (let k = 0; k < 3; k++) {
      box([M.accent, M.clay, M.gold][k], x - .19 + k * .19, 1.18, z + .09, .12, .25, .025);
      box(M.cream, x - .19 + k * .19, 1.22, z + .109, .08, .028, .008);
    }
  }
}

function door(M, x, z, rear = false) {
  local(x, 0, z, rear ? 180 : 0, () => {
    const w = rear ? .72 : .95, h = rear ? 1.68 : 1.65;
    box(M.door, 0, .18 + h / 2, .065, w, h, .07);
    for (const s of [-1, 1]) box(M.trim, s * (w / 2 + .0325), 1.085, .035, .065, 1.81, .09);
    box(M.trim, 0, 1.9575, .035, w + .13, .065, .09);
    for (const dx of rear ? [-.21, 0, .21] : [-.29, 0, .29]) box(M.gold, dx, 1.0, .11, .018, 1.43, .016);
    if (!rear) for (const s of [-1, 1]) box(M.glass, s * .18, 1.43, .111, .22, .43, .018);
    else for (let i = 0; i < 4; i++) box(M.steel, 0, 1.39 + i * .07, .111, .42, .02, .014);
    box(M.gold, w * .30, 1.0, .14, .026, .22, .026);
    for (const y of [.90, 1.10]) box(M.gold, w * .30, y, .117, .026, .025, .05);
    box(M.stone, 0, .045, rear ? .13 : .17, w + .23, .09, rear ? .26 : .34);
    box(M.trim, 0, .135, .10, w + .13, .09, .20);
    if (rear) label(M, 'service', 0, 2.14, .012, .95, .12);
  });
  lamp(M, x + (rear ? -.63 : .65), 1.75, z, rear ? 180 : 0);
}

function canopies(M, f, index) {
  const width = f.bw + 1;
  box(M.canopy, f.cx, 2.445, f.front + 1.05, width, .13, 2);
  // A narrow connector touches the wall without thickening the original slab.
  box(M.canopy, f.cx, 2.445, f.front + .025, f.bw, .13, .05);
  for (const s of [-1, 1]) {
    const x = f.cx + s * (width / 2 - .10), z = f.edge - .10;
    box(M.post, x, 1.19, z, .10, 2.38, .10);
    box(M.gold, x, .055, z, .105, .11, .105);
    box(M.post, x, 2.345, z - .08, .10, .07, .26);
  }
  if (f.B) {
    // Partition the original side-return canopy into a single non-overlapping L.
    const sideBack = f.cz - (f.bd + 1) / 2, sideFront = f.front + .05;
    box(M.canopy, f.left - .10, 2.445, (sideBack + sideFront) / 2, 1.10, .13, sideFront - sideBack);
    box(M.canopy, f.left - .575, 2.445, f.front + .275, .15, .13, .45);
    for (const x of [f.left - .55, f.left + .35]) box(M.post, x, 1.19, f.front + .40, .10, 2.38, .10);
  }
  nameBoard(M, index, f.cx, 2.425, f.front + .12, 1.8, .75);
  for (const s of [-1, 1]) box(M.gold, f.cx + s * .72, 2.61, f.front + .055, .04, .12, .11);
  // A modest hanging repeat makes the original rear-set name readable from the street.
  for (const s of [-1, 1]) box(M.metal, f.cx + s * 1.25, 2.315, f.edge - .11, .025, .13, .025);
  box(M.accent, f.cx, 2.13, f.edge - .11, 3.05, .25, .06);
  label(M, 'station', f.cx, 2.13, f.edge - .073, 2.97, .20);
  for (const s of [-1, 1]) {
    const x = f.cx + s * .34 * f.bw;
    box(M.metal, x, 2.2975, f.edge - .13, .025, .165, .025);
    box(M.accent, x, 2.10, f.edge - .13, .85, .23, .06);
    label(M, s < 0 ? 'board' : 'exit', x, 2.10, f.edge - .094, .78, .17);
  }
  for (const x of [f.cx - .25 * f.bw, f.cx + .25 * f.bw]) {
    box(M.metal, x, 2.355, f.front + 1.15, .40, .05, .12);
    box(M.lamp, x, 2.322, f.front + 1.15, .33, .016, .08);
  }
}

function clockTower(M, f, H) {
  const x = f.cx - .30 * f.bw, z = -.575, w = 1.15, d = 1.15;
  box(M.stone, x, 3.82, z, 1.30, .16, 1.30);
  box(M.wall, x, 4.575, z, w, 1.35, d);
  box(M.trim, x, 5.19, z, w + .06, .12, d + .06);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.trim,
    x + sx * (w / 2 - .035), 4.55, z + sz * (d / 2 - .035), .07, 1.18, .07);
  const e = 5.25, hw = .825, hd = .825;
  const corners = [[x - hw, e, z + hd], [x + hw, e, z + hd], [x + hw, e, z - hd], [x - hw, e, z - hd]];
  for (let i = 0; i < 4; i++) face(M.slate, [corners[i], corners[(i + 1) % 4], [x, H, z]]);
  for (const s of [-1, 1]) {
    box(M.slate, x, e - .03, z + s * (hd - .04), 1.65, .12, .08);
    box(M.slate, x + s * (hw - .04), e - .03, z, .08, .12, 1.65);
  }
  const faceZ = z + d / 2 + .025;
  cylinder(M.accent, x, 4.60, faceZ, .37, .05, { axis: 'z', seg: 20, res: 10 });
  cylinder(M.trim, x, 4.60, faceZ + .035, .32, .02, { axis: 'z', seg: 20, res: 10 });
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const tick = box(M.metal, x + Math.sin(a) * .265, 4.60 + Math.cos(a) * .265,
      faceZ + .052, .014, .045, .012);
    transform(tick, { rotZ: -i * 30, about: [x + Math.sin(a) * .265, 4.60 + Math.cos(a) * .265, faceZ + .052] });
  }
  box(M.metal, x, 4.68, faceZ + .067, .025, .20, .012);
  box(M.metal, x + .055, 4.60, faceZ + .068, .13, .025, .012);
  cylinder(M.gold, x, 4.60, faceZ + .080, .03, .012, { axis: 'z', seg: 8, res: 10 });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(M.slate, x + s * (w / 2 + .009), 4.38 + i * .10, z, .018, .025, .38);
}

function rooftopUnit(M, f) {
  // The source A rooftop unit is a low, broad box, at the original 4 m top.
  box(M.trim, f.cx, 3.56, f.cz, .78, .66, .48);
  box(M.trim, f.cx, 3.725, f.cz, .90, .45, .59);
  box(M.trim, f.cx, 3.975, f.cz, .96, .05, .65);
  for (let i = 0; i < 5; i++) box(M.slate, f.cx, 3.58 + i * .075, f.cz + .306, .72, .035, .02);
}

function utilities(M, f) {
  const x = f.cx + .28 * f.bw, y = f.B ? 2.13 : 1.95, z = f.back - .12;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .26, y - .26, f.back - .12, .045, .04, .27);
    box(M.metal, x + s * .26, y - .18, f.back - .025, .045, .20, .05);
  }
  roundedBox(M.trim, x, y, z, .78, .48, .22, .025, soft);
  cylinder(M.dark, x - .15, y, z - .122, .16, .02, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.steel, x - .15, y, z - .14, .05, .014, { axis: 'z', seg: 8, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .048, z - .145, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.metal, x + .23, y - .14 + i * .07, z - .12, .16, .018, .014);
  box(M.pipe, x + .44, y - .34, f.back - .035, .045, .57, .07);
  for (const px of [f.left + .13, f.right - .13]) {
    cylinder(M.pipe, px, (f.eave + .12) / 2, f.back - .065, .032, f.eave - .12, { seg: 8, res: 10 });
    const backEdge = f.cz - f.rd / 2;
    box(M.pipe, px, f.eave - .035, (backEdge + f.back - .065) / 2, .064, .07, f.back - .065 - backEdge);
    for (const yy of [.40, 1.45, f.eave - .18]) box(M.metal, px, yy, f.back - .034, .085, .03, .068);
    box(M.pipe, px, .12, f.back - .095, .064, .07, .12);
  }
  const ex = f.left + .40;
  box(M.metal, ex, 1.38, f.back - .012, .40, .58, .024);
  box(M.steel, ex, 1.38, f.back - .055, .35, .52, .07);
  box(M.gold, ex + .11, 1.37, f.back - .098, .018, .08, .014);
  box(M.pipe, ex, .71, f.back - .035, .035, .81, .035);
}

function ticketMachine(M, x, z) {
  box(M.metal, x, .025, z, .47, .05, .36);
  roundedBox(M.accent, x, .59, z, .42, 1.08, .31, .025, soft);
  box(M.metal, x, .86, z + .166, .33, .30, .022);
  atlas(M.routes, [0, 128, 128, 128], x, .86, z + .184, .28, .26);
  box(M.dark, x, .55, z + .166, .26, .035, .018);
  box(M.gold, x, .52, z + .20, .29, .025, .09);
  label(M, 'tickets', x, 1.065, z + .165, .35, .07);
}

function stationLife(M, f) {
  for (const s of [-1, 1]) bench(M, f.cx + s * .255 * f.bw, f.edge - .66, f.B ? 1.38 : 1.25);
  for (const s of [-1, 1]) plant(M, f.cx + s * (f.bw / 2 - .23), f.edge - .49, f.B ? .92 : .80);
  bin(M, f.right - .25, f.front + .47, 0);
  bin(M, f.right - .62, f.front + .47, 1);
  ticketMachine(M, f.left + .40, f.front + .48);
  timetable(M, f.cx - .275 * f.bw, 1.70, f.front, f.B ? 1 : 0, .43, .65);
  box(M.accent, f.right - .25, f.B ? 2.80 : 2.20, f.front + .025, .38, .17, .05);
  label(M, f.B ? 'stationB' : 'stationA', f.right - .25, f.B ? 2.80 : 2.20,
    f.front + .056, .34, .13);
  local(f.right, 1.66, f.cz + .72, 90, () => timetable(M, 0, 0, 0, 0, 1.02, .80));
  // A slim side-wall bicycle rack, with feet, remains inside the roof envelope.
  const rackX = f.right + .26, rackZ = f.cz - .42;
  for (const dz of [-.39, .39]) {
    box(M.metal, rackX, .025, rackZ + dz, .22, .05, .18);
    for (const s of [-1, 1]) box(M.steel, rackX + s * .065, .29, rackZ + dz, .035, .53, .035);
    box(M.steel, rackX, .565, rackZ + dz, .165, .035, .035);
  }
  box(M.steel, rackX, .15, rackZ, .035, .035, .82);
  // Tactile strips lie on the existing front door landing, not on a new apron.
  for (let i = 0; i < 6; i++) box(M.gold, f.cx - .25 + i * .10, .182, f.front + .14, .035, .004, .08);
}

async function station(row) {
  const B = row.short.includes('-b-'), f = form(row, B), { materials, M } = materialsFor(B);
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1 || Math.abs(row.entrance.x - f.cx) > .0001 ||
    Math.abs(row.entrance.z - f.edge - .15) > .0001) throw Error('Unexpected tram-station approach');
  shell(M, f); roof(M, f);
  f.wx.forEach((x, i) => stationWindow(M, f, x, i));
  door(M, row.entrance.x, f.front + .02);
  door(M, f.cx - .27 * f.bw, f.back, true);
  // The supplied station entrance is the road-side approach marker, 15 cm
  // beyond the actual catalog footprint. Preserve the source facade door.
  canopies(M, f, B ? 3 : 2);
  if (B) clockTower(M, f, row.h); else rooftopUnit(M, f);
  stationLife(M, f); utilities(M, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

export default async function make(row) {
  return row.short.includes('-05-') ? shelter(row) : station(row);
}
