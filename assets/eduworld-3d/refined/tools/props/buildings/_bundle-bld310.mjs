import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld310-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 10 };

// Closed terminal originals: A has a low hip, B a full gable and left return canopy.
// The independent raised slate strip crosses BOTH roofs at the original size.
export function form(row) {
  const B = row.short.includes('-b-'), port = row.short.includes('-03-');
  const bw = row.w - (B ? 1.15 : 1), bd = row.d - 3.05, cx = B ? .075 : 0, cz = -.525;
  return { B, port, bw, bd, cx, cz, left: cx - bw / 2, right: cx + bw / 2,
    front: cz + bd / 2, back: cz - bd / 2, top: B ? 3.13 : 2.78,
    rw: bw + .5, rd: bd + .5, edge: row.d / 2, ww: bw * .115 + .13,
    wx: [-.37, -.185, .185, .37].map(k => cx + k * bw),
    stripX: cx + bw * .22, stripW: bw * .32, stripD: bd + 2,
    signRow: (port ? 2 : 0) + (B ? 1 : 0) };
}

function face(material, vertices) {
  const a = vertices[0], u = vertices[1].map((n, i) => n - a[i]), v = vertices[2].map((n, i) => n - a[i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], len = Math.hypot(...n);
  const normal = n.map(t => t / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, y, z] });
}

function label(M, which, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(M[which], x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  const tw = which === 'names' ? 512 : 256, th = 256;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function envelope(M, f) {
  const bottom = .18, t = .20;
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  for (const s of [-1, 1]) box(M.wall, f.cx + s * (f.bw / 2 - t / 2), (bottom + f.top) / 2, f.cz, t, f.top - bottom, f.bd);
  const openings = f.wx.map(x => ({ x, w: f.ww, low: .73, high: 2.21 }));
  openings.push({ x: f.cx, w: 1.11, low: bottom, high: 2.21 });
  function wall(z, holes) {
    let start = f.left + t;
    for (const h of holes.sort((a, b) => a.x - b.x)) {
      const left = h.x - h.w / 2, right = h.x + h.w / 2;
      if (left > start) box(M.wall, (start + left) / 2, (bottom + f.top) / 2, z, left - start, f.top - bottom, t);
      if (h.low > bottom) box(M.wall, h.x, (bottom + h.low) / 2, z, h.w, h.low - bottom, t);
      if (f.top > h.high) box(M.wall, h.x, (h.high + f.top) / 2, z, h.w, f.top - h.high, t);
      start = right;
    }
    if (start < f.right - t) box(M.wall, (start + f.right - t) / 2, (bottom + f.top) / 2, z, f.right - t - start, f.top - bottom, t);
  }
  wall(f.front - t / 2, openings);
  wall(f.back + t / 2, [{ x: f.cx - .27 * f.bw, w: .85, low: bottom, high: 1.95 }]);
  box(M.floor, f.cx, .195, f.cz, f.bw - .4, .03, f.bd - .4);
  // Only a narrow base course: the original large walls stay flat cream render.
  for (const s of [-1, 1]) box(M.trim, f.cx + s * (f.bw / 2 + .008), .34, f.cz, .016, .10, f.bd);
  box(M.trim, f.cx, .34, f.back - .009, f.bw, .10, .018);
}

function roofs(M, f, H) {
  const x = f.cx, z = f.cz, hx = f.rw / 2, hz = f.rd / 2, e = f.top, peak = f.B ? 4.03 : 3.23;
  const fl = [x - hx, e, z + hz], fr = [x + hx, e, z + hz], bl = [x - hx, e, z - hz], br = [x + hx, e, z - hz];
  const rl = [x - hx * (f.B ? 1 : .5), peak, z], rr = [x + hx * (f.B ? 1 : .5), peak, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  if (f.B) {
    face(M.roof, [[x - hx, e - .1, z - hz], [x - hx, e - .1, z + hz], fl, rl, bl]);
    face(M.roof, [[x + hx, e - .1, z + hz], [x + hx, e - .1, z - hz], br, rr, fr]);
    cylinder(M.roof, x, H - .05, z, .05, f.rw, { axis: 'x', seg: 6, res: 20 });
  } else {
    face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
    for (const s of [-1, 1]) box(M.roof, x + s * hx, e, z, .10, .12, f.rd);
  }
  for (const s of [-1, 1]) box(M.roof, x, e - (f.B ? .05 : 0), z + s * hz, f.rw, .12, f.B ? .09 : .1);
  // The raised slab and its original 10 cm timber columns remain separate parts.
  box(M.roof, f.stripX, 3.565, f.cz, f.stripW, .13, f.stripD);
  for (const s of [-1, 1]) box(M.post, f.stripX + s * (f.stripW / 2 - .1), 1.75, f.front + .9, .10, 3.5, .10);
  // A low, wide roof vent is tucked onto the back-left slope, below both landmarks.
  const vx = x - .27 * f.bw, vz = z - hz * .55;
  const vy = e + (peak - e) * .45;
  box(M.steel, vx, vy + .065, vz, .54, .19, .34);
  box(M.roof, vx, vy + .175, vz, .62, .035, .41);
  for (let i = 0; i < 4; i++) box(M.dark, vx - .18 + i * .12, vy + .09, vz + .178, .032, .09, .014);
}

function window(M, f, x, i) {
  const y = 1.47, z = f.front, w = f.ww, h = 1.48;
  // Original opaque jade panes and original 65 mm frame/35 mm mullion sections.
  box(M.glass, x, y, z + .077, w - .13, h - .13, .036);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * (w / 2 - .0325), y, z + .03, .065, h, .075);
    box(M.trim, x, y + s * (h / 2 - .0325), z + .03, w - .13, .065, .075);
  }
  box(M.trim, x, y, z + .105, .035, h - .13, .024);
  box(M.trim, x, 1.4225, z + .105, w - .13, .035, .024);
  box(M.trim, x, .725, z + .09, w + .09, .07, .19);
  // Small objects in the recessed ticket-window displays are behind the outer rails.
  box(M.wood, x, .98, z + .112, w - .21, .035, .045);
  if (i % 2 === 0) {
    box(M.dark, x + .12, 1.14, z + .113, .28, .23, .018);
    box(M.sky, x + .12, 1.15, z + .128, .23, .16, .01);
    box(M.dark, x + .12, 1.0075, z + .113, .035, .035, .022);
    box(M.paper, x - .23, 1.10, z + .113, .12, .20, .025);
  } else {
    for (let k = 0; k < 3; k++) {
      box([M.clay, M.sky, M.gold][k], x - .19 + k * .18, 1.13, z + .112, .13, .26, .018);
      box(M.paper, x - .19 + k * .18, 1.16, z + .127, .09, .025, .01);
    }
  }
  for (const s of [-1, 1]) box(M.curtain, x + s * (w / 2 - .105), y + .03, z + .101, .045, h - .20, .012);
}

function entry(M, f, row, rear = false) {
  const x = rear ? f.cx - .27 * f.bw : row.entrance.x, z = rear ? f.back : f.front;
  local(x, 0, z, rear ? 180 : 0, () => {
    const w = rear ? .73 : .95, h = 1.65;
    box(M.door, 0, .18 + h / 2, .125, w, h, .06);
    for (const s of [-1, 1]) box(M.trim, s * (w / 2 + .0475), 1.065, .08, .065, 1.77, .08);
    box(M.trim, 0, 1.9175, .08, w + .16, .065, .08);
    if (rear) {
      for (let i = 0; i < 4; i++) box(M.steel, 0, 1.35 + i * .075, .165, .42, .025, .018);
      box(M.trim, 0, 2.12, .012, .72, .23, .024);
      label(M, 'labels', [0, 32, 128, 40], 0, 2.12, .031, .67, .19);
    } else {
      for (const s of [-1, 1]) box(M.glass, s * .22, 1.38, .166, .32, .53, .018);
      box(M.gold, 0, 1.02, .177, .018, 1.45, .012);
      label(M, 'labels', [128, 32, 128, 40], -.02, .70, .161, .55, .14);
      // Centre window remains a transom; it no longer intersects the door leaf.
      box(M.glass, 0, 2.08, .076, .98, .20, .036);
      box(M.trim, 0, 2.21, .04, 1.11, .065, .075);
      box(M.trim, 0, 1.95, .04, 1.11, .065, .075);
      for (const s of [-1, 1]) box(M.trim, s * .5225, 2.08, .04, .065, .20, .075);
    }
    box(M.gold, w * .30, 1.02, .205, .028, .24, .028);
    for (const yy of [.925, 1.115]) box(M.gold, w * .30, yy, .181, .028, .025, .055);
    box(M.stone, 0, .04, .25, w + .15, .08, .38);
    box(M.trim, 0, .11, .16, w + .13, .06, .31);
    box(M.dark, 0, .145, .18, w * .75, .01, .15);
    box(M.dark, w / 2 + .20, 1.78, .055, .12, .18, .11);
    box(M.lamp, w / 2 + .20, 1.78, .119, .08, .12, .018);
    box(M.dark, w / 2 + .20, 1.885, .065, .17, .03, .13);
  });
}

function canopies(M, f, row) {
  const w = f.bw + 1, y = 2.445, z = f.front + 1.05;
  box(M.canopy, f.cx, y, z, w, .13, 2);
  for (const s of [-1, 1]) {
    const x = f.cx + s * (w / 2 - .10), pz = f.edge - .10;
    box(M.post, x, 1.19, pz, .10, 2.38, .10);
    box(M.gold, x, .06, pz, .106, .12, .106);
    box(M.post, x, 2.345, pz - .08, .10, .07, .26);
  }
  if (f.B) {
    box(M.canopy, f.left - .10, y, f.cz, 1.10, .13, f.bd + 1);
    for (const x of [f.left - .55, f.left + .35]) box(M.post, x, 1.19, f.front + .40, .10, 2.38, .10);
  }
  // The original standing sign keeps its position and 1.8 x .75 casing.
  box(M.accent, f.cx, 2.425, f.front + .12, 1.8, .75, .09);
  for (const s of [-1, 1]) box(M.gold, f.cx + s * .69, 2.70, f.front + .04, .045, .09, .10);
  // Retain the source's little cream train with jade windscreen and two wheels.
  box(M.trim, f.cx, 2.473, f.front + .195, .3975, .477, .035);
  box(M.glass, f.cx, 2.523, f.front + .218, .2915, .1325, .018);
  for (const s of [-1, 1]) {
    cylinder(M.roof, f.cx + s * .1219, 2.208, f.front + .253, .053, .035, { axis: 'z', seg: 10, res: 10 });
    box(M.gold, f.cx + s * .56, 2.66, f.front + .175, .38, .025, .012);
    box(M.gold, f.cx + s * .56, 2.60, f.front + .175, .27, .018, .012);
  }
  // A readable, modest hanging board attaches to the leading canopy fascia.
  const sz = f.edge - .08;
  for (const s of [-1, 1]) box(M.dark, f.cx + s * 1.30, 2.31, sz, .024, .15, .024);
  box(M.accent, f.cx, 2.15, sz, 3.6, .34, .07);
  label(M, 'names', [0, f.signRow * 64, 512, 64], f.cx, 2.15, sz + .041, 3.49, .28);
  const stripes = Math.floor(w / .5);
  for (let i = 0; i < stripes; i++) if (i % 2 === 0) box(M.trim, f.cx - w / 2 + (i + .5) * w / stripes,
    2.3425, f.edge - .02, w / stripes * .42, .075, .04);
  for (const x of [f.cx - 2, f.cx + 2]) {
    box(M.dark, x, 2.36, f.front + 1.05, .42, .04, .13);
    box(M.lamp, x, 2.333, f.front + 1.05, .34, .014, .08);
  }
  // The catalog uses a 15 cm approach offset beyond the exact centered footprint.
  // Preserve its x/normal and the original unobstructed route under the canopy.
  if (Math.abs(row.entrance.z - f.edge - .15) > 1e-4 || row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected terminal entrance');
  for (let i = -1; i <= 1; i++) {
    box(M.gold, row.entrance.x + i * .25, .013, f.edge - .28, .23, .026, .25);
    for (const dx of [-.065, 0, .065]) box(M.lamp, row.entrance.x + i * .25 + dx, .029, f.edge - .28, .018, .006, .19);
  }
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 * scale, z, .15 * scale, .24 * scale, { seg: 8, res: 10 });
  cylinder(M.gold, x, .24 * scale, z, .16 * scale, .035 * scale, { seg: 8, res: 10 });
  box(M.post, x, .38 * scale, z, .025, .28 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const yy = (.42 + i % 2 * .11) * scale;
    const p = roundedBox(i % 2 ? M.leaf : M.leafLight, x + Math.cos(i * 2.4) * .065 * scale,
      yy, z + Math.sin(i * 2.4) * .065 * scale, .23 * scale, .19 * scale, .18 * scale, .05 * scale, soft);
    transform(p, { rotY: i * 57, about: [x, yy, z] });
  }
}

function bench(M, x, z, width = 1.45) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .37, .19, z, .06, .38, .32);
    box(M.dark, x + s * width * .37, .54, z - .14, .045, .41, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .105 + i * .105, width, .055, .085, { uv: .6 });
  for (let i = 0; i < 2; i++) box(M.wood, x, .60 + i * .105, z - .14, width, .075, .035, { uv: .6 });
}

function utilities(M, f) {
  const acx = f.cx + .20 * f.bw, acy = 1.96, acz = f.back - .13;
  for (const s of [-1, 1]) {
    box(M.dark, acx + s * .27, acy - .26, acz + .005, .045, .04, .28);
    box(M.dark, acx + s * .27, acy - .18, f.back - .025, .045, .19, .05);
  }
  roundedBox(M.paper, acx, acy, acz, .78, .48, .24, .025, soft);
  cylinder(M.dark, acx - .15, acy, acz - .13, .16, .02, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.steel, acx - .15, acy, acz - .145, .056, .012, { axis: 'z', seg: 8, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.steel, acx - .15, acy + i * .049, acz - .15, .26, .012, .012);
  for (let i = 0; i < 5; i++) box(M.pipe, acx + .23, acy - .14 + i * .07, acz - .128, .16, .018, .012);
  box(M.paper, acx + .44, acy - .32, f.back - .025, .035, .53, .05);
  box(M.pipe, f.cx, f.top - .07, f.back - .055, f.bw, .06, .07);
  for (const x of [f.left + .13, f.right - .13]) {
    cylinder(M.pipe, x, f.top / 2, f.back - .07, .032, f.top, { seg: 8, res: 10 });
    for (const y of [.42, 1.45, f.top - .18]) box(M.dark, x, y, f.back - .03, .085, .03, .06);
    box(M.pipe, x, .045, f.back - .08, .064, .09, .14);
  }
  for (let i = 0; i < 2; i++) {
    const x = f.right - .42 - i * .38, z = f.back - .14;
    box(i ? M.canopy : M.accent, x, .23, z, .29, .46, .23);
    box(M.dark, x, .48, z, .32, .04, .25);
    label(M, 'labels', [i * 128, 112, 128, 40], x, .29, z - .122, .23, .11, '-z');
  }
  const px = f.right - .27, py = f.B ? 2.75 : 2.30;
  box(M.accent, px, py, f.front + .022, .38, .18, .044);
  label(M, 'labels', [f.signRow * 64, 0, 64, 32], px, py, f.front + .051, .35, .145);
  // A shallow service cabinet is fixed to the previously plain left wall.
  local(f.left, 1.18, f.cz - .12, -90, () => {
    box(M.pipe, 0, 0, .055, .64, .81, .11);
    box(M.trim, 0, 0, .118, .56, .73, .016);
    for (let i = 0; i < 5; i++) box(M.steel, -.045, .05 + i * .057, .134, .35, .018, .014);
    box(M.gold, .19, -.09, .146, .025, .15, .024);
    box(M.pipe, 0, .57, .025, .045, .33, .05);
    box(M.dark, 0, .73, .025, .09, .035, .055);
  });
}

function passengerDetails(M, f) {
  // Both passenger cases are genuinely attached to the existing walls.
  local(f.right, 1.58, f.cz + .27, 90, () => {
    box(M.accent, 0, 0, .032, 1.04, .80, .064);
    label(M, 'routes', [0, 0, 128, 160], 0, 0, .071, .96, .72);
  });
  const dx = f.cx - f.bw * .275;
  box(M.accent, dx, 1.65, f.front + .035, .45, .57, .07);
  label(M, 'routes', [128, 0, 128, 160], dx, 1.65, f.front + .078, .39, .50);
  const x = f.left + .28, z = f.front + .48;
  box(M.dark, x, .02, z, .44, .04, .38);
  roundedBox(M.accent, x, f.B ? .64 : .49, z, .41, f.B ? 1.20 : .90, .35, .025, soft);
  box(M.dark, x, f.B ? .94 : .65, z + .187, .33, .30, .024);
  label(M, 'routes', f.B ? [0, 160, 128, 96] : [128, 160, 128, 96], x, f.B ? .94 : .65, z + .206, .29, .26);
  box(M.dark, x, .37, z + .185, .27, .035, .02);
  box(M.gold, x, .34, z + .22, .29, .025, .11);
  label(M, 'labels', [f.B ? 0 : 128, 72, 128, 40], x, f.B ? 1.18 : .88, z + .183, .31, .10);
  if (f.port) {
    // A little route-information stand in the harbour variant.
    const sx = f.cx - 1.0, sz = f.edge - .72;
    box(M.dark, sx, .02, sz, .40, .04, .32);
    box(M.gold, sx, .49, sz, .045, .94, .045);
    box(M.accent, sx, 1.04, sz, .47, .44, .065);
    label(M, 'routes', [0, 0, 128, 160], sx, 1.04, sz + .04, .40, .37);
  } else {
    // Grounded luggage trolley with two real wheels and a connected handrail.
    const tx = f.cx - 1.05, tz = f.edge - .72;
    box(M.steel, tx, .16, tz, .57, .045, .41);
    for (const s of [-1, 1]) {
      cylinder(M.dark, tx + s * .22, .085, tz - .10, .085, .045, { axis: 'x', seg: 8, res: 10 });
      box(M.steel, tx + s * .22, .47, tz - .16, .035, .60, .035);
    }
    box(M.steel, tx, .77, tz - .16, .475, .035, .035);
    box(M.clay, tx - .11, .35, tz, .25, .33, .28);
    box(M.accent, tx + .15, .30, tz + .02, .21, .23, .23);
    box(M.gold, tx - .11, .53, tz, .11, .035, .035);
  }
  bench(M, f.cx + f.bw * .24, f.edge - .58, f.port ? 1.65 : 1.45);
  plant(M, f.left + .31, f.edge - .58, f.B ? 1.05 : .88);
  plant(M, f.right - .26, f.front + .45, .78);
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (key, color, extra = {}) => M[key] = materials.push({ name: key, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('roof', [.1221, .1779, .2016, 1]); add('glass', [.3467, .624, .5583, 1]);
  add('canopy', f.B ? [.255, .385, .175, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]); add('gold', [.6584, .4397, .147, 1]);
  add('door', f.B ? (f.port ? [.22, .12, .08, 1] : [.075, .16, .27, 1]) : [.1384, .2623, .227, 1]);
  add('accent', f.B ? (f.port ? [.27, .13, .065, 1] : [.065, .14, .25, 1]) : f.port ? [.075, .25, .25, 1] : [.085, .24, .18, 1]);
  add('dark', rgba(P.charcoal, .40)); add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('paper', rgba(P.cream)); add('floor', rgba(P.sand)); add('curtain', rgba(f.B ? P.peach : P.sand));
  add('sky', rgba(P.sky, .82)); add('clay', rgba(P.clay, .82)); add('lamp', rgba(P.butter));
  add('pot', rgba(f.B ? P.clay : P.teal, .67)); add('leaf', rgba(P.sage, .4)); add('leafLight', rgba(P.mint, .53));
  add('names', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('routes', [1, 1, 1, 1], { texture: 2 }); add('wood', [1, 1, 1, 1], { texture: 3 });
  envelope(M, f); roofs(M, f, row.h);
  for (let i = 0; i < f.wx.length; i++) window(M, f, f.wx[i], i);
  entry(M, f, row); entry(M, f, row, true); canopies(M, f, row);
  utilities(M, f); passengerDetails(M, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
