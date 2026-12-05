import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld373-art.mjs';

const soft = { seg: 1, res: 12 };
const rgba = (c, k = 1) => [...c.map(v => v * k / 255), 1];

// Plans measured from each source. The elevated pair share the same construction.
export function form(row, kind) {
  const raised = kind !== 0, B = kind === 2, cx = B ? .075 : 0;
  const bw = row.w - (B ? 1.15 : 1), bd = row.d - (raised ? B ? 3.9625 : 3.7625 : 2.35);
  const cz = raised ? B ? -1.48125 : -1.58125 : -.875;
  const floor = raised ? 1.25 : .18, eave = B ? 4.2 : raised ? 3.85 : 2.78;
  return { kind, raised, B, cx, cz, bw, bd, floor, eave, ridge: B ? 5.1 : raised ? 4.3 : 3.23,
    left: cx - bw / 2, right: cx + bw / 2, front: cz + bd / 2, back: cz - bd / 2,
    edge: row.d / 2, rw: bw + .5, rd: bd + .5, canopyY: raised ? 3.45 : 2.38,
    ww: .115 * bw + .13, wx: [-.37, -.185, .185, .37].map(t => cx + bw * t) };
}

function palette(kind) {
  const materials = [], m = {};
  const add = (key, color, extra = {}) => m[key] = materials.push({ name: `bld373-${key}`, color, ...extra }) - 1;
  add('wall', kind === 2 ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('roof', [.1221, .1779, .2016, 1]); add('glass', [.3467, .624, .5583, 1]);
  add('canopy', kind === 2 ? [.267, .356, .162, 1] : [.2831, .3663, .1812, 1]);
  add('post', [.6172, .402, .1651, 1]); add('gold', [.6584, .4397, .147, 1]);
  add('accent', [[.1384, .2623, .227, 1], [.09, .17, .28, 1], [.085, .27, .25, 1]][kind]);
  add('dark', rgba(P.charcoal, .35)); add('metal', rgba(P.charcoal, .52)); add('steel', rgba(P.steel, .58));
  add('pipe', rgba(P.teal, .55)); add('paper', rgba(P.ivory)); add('lamp', rgba(P.butter));
  add('curtain', rgba(kind === 1 ? P.peach : P.cream)); add('screen', rgba(P.sky, .75));
  add('pot', rgba(kind === 1 ? P.teal : P.clay, .75)); add('leaf', rgba(P.sage, .43)); add('leafLight', rgba(P.mint, .56));
  add('clay', rgba(P.clay, .8));
  for (const [key, texture] of [['names', 0], ['labels', 1], ['maps', 2], ['wood', 3]])
    add(key, key === 'wood' ? [.78, .66, .46, 1] : [1, 1, 1, 1], { texture });
  return { materials, m };
}

function face(material, vertices) {
  const a = vertices[1].map((v, i) => v - vertices[0][i]), b = vertices[2].map((v, i) => v - vertices[0][i]);
  const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const n = c.map(v => v / Math.hypot(...c)), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0] + p[2], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(p); return p;
}

function atlas(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function hip(m, cx, cz, w, d, eave, ridge) {
  const hw = w / 2, hd = d / 2;
  const fl = [cx - hw, eave, cz + hd], fr = [cx + hw, eave, cz + hd];
  const bl = [cx - hw, eave, cz - hd], br = [cx + hw, eave, cz - hd];
  const rl = [cx - hw / 2, ridge, cz], rr = [cx + hw / 2, ridge, cz];
  face(m.roof, [fl, fr, rr, rl]); face(m.roof, [br, bl, rl, rr]);
  face(m.roof, [bl, fl, rl]); face(m.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(m.roof, cx, eave, cz + s * hd, w, .12, .10);
    box(m.roof, cx + s * hw, eave, cz, .10, .12, d);
  }
  box(m.roof, cx, ridge - .015, cz, w / 2, .03, .055);
}

function roof(m, f, row) {
  if (!f.B) hip(m, f.cx, f.cz, f.rw, f.rd, f.eave, f.ridge);
  else {
    const x0 = f.cx - f.rw / 2, x1 = f.cx + f.rw / 2, z0 = f.cz - f.rd / 2, z1 = f.cz + f.rd / 2;
    face(m.roof, [[x0, f.eave, z1], [x1, f.eave, z1], [x1, f.ridge, f.cz], [x0, f.ridge, f.cz]]);
    face(m.roof, [[x1, f.eave, z0], [x0, f.eave, z0], [x0, f.ridge, f.cz], [x1, f.ridge, f.cz]]);
    face(m.roof, [[x0, f.eave - .10, z0], [x0, f.eave - .10, z1], [x0, f.eave, z1], [x0, f.ridge, f.cz], [x0, f.eave, z0]]);
    face(m.roof, [[x1, f.eave - .10, z1], [x1, f.eave - .10, z0], [x1, f.eave, z0], [x1, f.ridge, f.cz], [x1, f.eave, z1]]);
    for (const s of [-1, 1]) box(m.roof, f.cx, 4.15, f.cz + s * f.rd / 2, f.rw, .12, .09);
    cylinder(m.roof, f.cx, 5.125, f.cz, .05, f.rw, { axis: 'x', seg: 6, res: 20 });
    turret(m, f, row);
  }
  if (f.kind === 0) {
    // Keep the original low 0.90 x 0.585 ventilator at its catalog height.
    // Four slim legs bridge the source's gap instead of making a tall chimney.
    const z = f.cz - .4;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const pz = z + sz * .20;
      const low = f.ridge - (f.ridge - f.eave) * Math.abs(pz - f.cz) / (f.rd / 2) - .015;
      box(m.steel, sx * .32, (3.51 + low) / 2, pz, .045, 3.51 - low, .045);
    }
    box(m.steel, 0, 3.51, z, .80, .04, .52);
    box(m.trim, 0, 3.725, z, .90, .45, .585);
    box(m.trim, 0, row.h - .025, z, .94, .05, .625);
    for (let i = 0; i < 4; i++) box(m.roof, 0, 3.60 + i * .10, z + .305, .72, .035, .025);
  } else if (!f.B) {
    const x = f.cx + f.bw * .24, z = f.back + .60;
    const base = f.eave + (f.ridge - f.eave) * (1 - Math.abs(z - f.cz) / (f.rd / 2));
    box(m.trim, x, base + .04, z, .82, .16, .49);
    box(m.trim, x, base + .14, z, .90, .10, .57);
    for (let i = 0; i < 4; i++) box(m.roof, x - .27 + i * .18, base + .095, z - .253, .10, .055, .024);
  }
}

function turret(m, f, row) {
  const x = f.cx - .3 * f.bw, z = f.cz + .2;
  box(m.wall, x, 4.575, z, 1.15, 1.35, 1.15);
  box(m.trim, x, 5.20, z, 1.23, .10, 1.23);
  hip(m, x, z, 1.55, 1.55, 5.25, row.h);
  const front = z + .63;
  cylinder(m.gold, x, 4.90, front, .35, .055, { axis: 'z', seg: 20, res: 12 });
  cylinder(m.paper, x, 4.90, front + .035, .305, .018, { axis: 'z', seg: 20, res: 12 });
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const p = box(m.roof, x + Math.sin(a) * .255, 4.90 + Math.cos(a) * .255, front + .05, .018, .05, .012);
    transform(p, { rotZ: -i * 30, about: [x + Math.sin(a) * .255, 4.90 + Math.cos(a) * .255, front + .05] });
  }
  box(m.roof, x, 4.97, front + .064, .022, .17, .012);
  const hand = box(m.roof, x + .06, 4.86, front + .065, .15, .022, .012);
  transform(hand, { rotZ: -25, about: [x, 4.90, front + .065] });
}

function frontWall(m, f) {
  const holes = [...f.wx.map(x => ({ x, w: f.ww, bottom: f.floor + .55, top: f.floor + 2.03 })),
    { x: f.cx, w: 1.11, bottom: f.floor, top: f.floor + 1.77 }].sort((a, b) => a.x - b.x);
  let start = f.left + .20;
  for (const h of holes) {
    const left = h.x - h.w / 2, right = h.x + h.w / 2;
    if (left > start) box(m.wall, (start + left) / 2, (f.floor + f.eave) / 2, f.front - .10, left - start, f.eave - f.floor, .20);
    if (h.bottom > f.floor) box(m.wall, h.x, (f.floor + h.bottom) / 2, f.front - .10, h.w, h.bottom - f.floor, .20);
    box(m.wall, h.x, (h.top + f.eave) / 2, f.front - .10, h.w, f.eave - h.top, .20);
    start = right;
  }
  box(m.wall, (start + f.right - .20) / 2, (f.floor + f.eave) / 2, f.front - .10, f.right - .20 - start, f.eave - f.floor, .20);
}

function shell(m, f) {
  const slab = f.raised ? .16 : f.floor;
  box(m.stone, f.cx, f.floor - slab / 2, f.cz, f.bw + .15, slab, f.bd + .15);
  box(m.paper, f.cx, f.floor - .008, f.cz, f.bw - .40, .016, f.bd - .40);
  for (const s of [-1, 1]) {
    box(m.wall, f.cx + s * (f.bw / 2 - .10), (f.floor + f.eave) / 2, f.cz, .20, f.eave - f.floor, f.bd);
    box(m.trim, f.cx + s * (f.bw / 2 + .012), f.floor + .11, f.cz, .024, .10, f.bd);
  }
  box(m.wall, f.cx, (f.floor + f.eave) / 2, f.back + .10, f.bw - .4, f.eave - f.floor, .20);
  box(m.trim, f.cx, f.floor + .11, f.back - .012, f.bw, .10, .024);
  frontWall(m, f);
  if (f.raised) for (const x of [f.cx - .4 * f.bw, f.cx + .4 * f.bw]) for (const z of [f.cz - .35 * f.bd, f.cz + .35 * f.bd]) {
    box(m.stone, x, (f.floor - .16) / 2, z, .23, f.floor - .16, .23);
    box(m.trim, x, .045, z, .32, .09, .32);
  }
}

function windows(m, f) {
  f.wx.forEach((x, i) => {
    const y = f.floor + 1.29, h = 1.48, w = f.ww;
    box(m.glass, x, y, f.front + .063, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(m.trim, x + s * (w / 2 - .0325), y, f.front + .03, .065, h, .075);
      box(m.trim, x, y + s * (h / 2 - .0325), f.front + .03, w - .13, .065, .075);
      box(m.curtain, x + s * (w / 2 - .12), y + .03, f.front + .093, .045, h - .23, .014);
    }
    box(m.trim, x, y, f.front + .108, .035, h - .13, .024);
    box(m.trim, x, y - .0475, f.front + .108, w - .13, .035, .024);
    box(m.trim, x, f.floor + .545, f.front + .09, w + .09, .07, .19);
    // Small office vignettes remain within the deep, proud window frames.
    box(m.wood, x, f.floor + .77, f.front + .092, w - .25, .04, .03, { uv: .8 });
    if (i % 2 === 0) {
      box(m.metal, x + .13, f.floor + .98, f.front + .093, .29, .23, .016);
      box(m.screen, x + .13, f.floor + .99, f.front + .106, .23, .16, .008);
      box(m.metal, x + .13, f.floor + .82, f.front + .093, .035, .08, .022);
      box(m.paper, x - .23, f.floor + .91, f.front + .091, .11, .21, .014);
    } else for (let j = 0; j < 3; j++) {
      box([m.accent, m.clay, m.gold][j], x - .21 + j * .20, f.floor + .91, f.front + .092, .11, .23, .018);
      box(m.paper, x - .21 + j * .20, f.floor + .95, f.front + .105, .07, .035, .009);
    }
  });
}

function lamp(m, x, y, z, facing = 0) {
  local(x, y, z, facing, () => {
    box(m.metal, 0, 0, .045, .14, .20, .09);
    box(m.lamp, 0, 0, .100, .095, .13, .02);
    box(m.metal, 0, .115, .067, .19, .03, .15);
  });
}

function entrance(m, f, row) {
  if (!row.entrance || row.entrance.nx !== 0 || row.entrance.nz !== 1 || Math.abs(row.entrance.x - f.cx) > 1e-5)
    throw Error('Unexpected station entrance');
  const x = row.entrance.x, y = f.floor, z = f.front;
  // Catalog z is a road-approach marker beyond the envelope; keep the source
  // facade door and connect the stair/threshold along that exact +z approach.
  for (const s of [-1, 1]) box(m.trim, x + s * .5225, y + .885, z + .08, .065, 1.77, .08);
  box(m.trim, x, y + 1.7375, z + .08, 1.11, .065, .08);
  box(m.accent, x, y + .825, z + .145, .95, 1.65, .06);
  for (const s of [-1, 1]) {
    box(m.glass, x + s * .235, y + 1.18, z + .183, .33, .58, .016);
    box(m.gold, x + s * .06, y + .82, z + .212, .022, .24, .025);
    for (const h of [.72, .92]) box(m.gold, x + s * .06, y + h, z + .195, .022, .025, .055);
  }
  box(m.gold, x, y + .825, z + .19, .018, 1.45, .014);
  box(m.trim, x, y + 1.91, z + .04, .70, .18, .08);
  atlas(m.labels, [0, 32, 128, 32], x, y + 1.91, z + .087, .65, .135);
  lamp(m, x + .74, y + 1.55, z);
  box(m.trim, x - .75, y + 1.49, z + .035, .21, .26, .07);
  atlas(m.labels, f.kind === 0 ? [0, 160, 128, 32] : f.B ? [0, 192, 128, 32] : [128, 160, 128, 32],
    x - .75, y + 1.49, z + .076, .18, .19);
  if (!f.raised) {
    box(m.stone, x, .04, z + .18, 1.18, .08, .32);
    box(m.trim, x, .12, z + .26, 1.08, .08, .32);
    box(m.dark, x, .167, z + .25, .77, .014, .21);
  } else elevatedAccess(m, f);
}

function beam(m, a, b, width = .035) {
  const dy = b[1] - a[1], dz = b[2] - a[2];
  const p = box(m, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, width, width, Math.hypot(dy, dz));
  transform(p, { rotX: -Math.atan2(dy, dz) * 180 / Math.PI, about: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] });
}

function elevatedAccess(m, f) {
  const x = f.cx, front = f.edge - 1.26, back = f.front - .02;
  // A narrow supported landing repairs the source's disconnected stair flight.
  box(m.trim, x, f.floor - .065, (front + back) / 2, 1.68, .13, front - back);
  box(m.stone, x, f.floor - .155, (front + back) / 2, 1.40, .05, front - back - .12);
  for (const s of [-1, 1]) for (const z of [back + .18, front - .25])
    box(m.stone, x + s * .65, (f.floor - .18) / 2, z, .13, f.floor - .18, .13);
  box(m.dark, x, f.floor + .007, f.front + .29, .76, .014, .24);
  atlas(m.labels, [0, 224, 128, 32], x, f.floor - .067, front + .008, 1.12, .09);
  for (let i = 0; i < 7; i++) {
    const top = f.floor * (i + 1) / 7, zf = f.edge - .18 * i, depth = i === 0 ? .205 : .18;
    box(m.stone, x, top / 2, zf - depth / 2 - (i ? .025 : 0), 1.10, top, depth);
    box(m.trim, x, top - .025, zf - .02 - (i ? .025 : 0), 1.10, .05, .04);
    box(m.gold, x, top + .003, zf - .045 - (i ? .025 : 0), 1.00, .006, .035);
  }
  for (const s of [-1, 1]) {
    const rx = x + s * .61;
    for (const i of [0, 2, 4, 6]) {
      const top = f.floor * (i + 1) / 7, z = f.edge - .18 * i - .09;
      box(m.metal, rx, top + .35, z, .038, .70, .038);
      box(m.steel, rx - s * .025, top + .015, z, .16, .03, .08);
    }
    beam(m.metal, [rx, f.floor / 7 + .70, f.edge - .09], [rx, f.floor + .70, f.edge - 1.17], .042);
    beam(m.metal, [rx, f.floor / 7 + .39, f.edge - .09], [rx, f.floor + .39, f.edge - 1.17], .028);
    const railX = x + s * .80;
    for (const z of [back + .10, front - .07]) box(m.metal, railX, f.floor + .35, z, .038, .70, .038);
    box(m.metal, railX, f.floor + .70, (front + back) / 2, .042, .042, front - back);
    box(m.metal, railX, f.floor + .37, (front + back) / 2, .028, .028, front - back);
    box(m.metal, x + s * .705, f.floor + .70, front - .07, .23, .042, .042);
  }
}

function canopy(m, f, row) {
  const w = f.bw + 1, z = f.front + 1.00;
  box(m.canopy, f.cx, f.canopyY + .065, z, w, .13, 2);
  // The full two-metre solid slab meets the facade. Its nameplate occupies the
  // original outer 50 mm, so both the lettering and exact footprint stay clear.
  for (const s of [-1, 1]) {
    const x = f.cx + s * (w / 2 - .10), pz = f.front + 1.95;
    box(m.post, x, f.canopyY / 2, pz, .10, f.canopyY, .10);
    box(m.gold, x, .055, pz, .105, .11, .105);
    box(m.post, x, f.canopyY - .04, pz - .10, .10, .08, .30);
  }
  if (f.B) {
    const back = -row.d / 2, front = f.front;
    box(m.canopy, f.left - .10, f.canopyY + .065, (front + back) / 2, 1.10, .13, front - back);
    box(m.canopy, -row.w / 2 + .075, f.canopyY + .065, f.front + .25, .15, .13, .50);
    for (const x of [f.left - .55, f.left + .35]) box(m.post, x, f.canopyY / 2, f.front + .40, .10, f.canopyY, .10);
  }
  // Keep the original standing panel at its original height, fully in front of
  // the roof edge. Its upper lettering clears the solid canopy slab.
  box(m.accent, f.cx, f.floor + 2.245, f.front + .38, 1.8, .75, .09);
  atlas(m.labels, [f.raised ? 128 : 0, 0, 128, 32], f.cx, f.floor + 2.49, f.front + .432, 1.60, .23);
  atlas(m.labels, [0, 32, 128, 32], f.cx, f.floor + 2.10, f.front + .432, 1.18, .16);
  for (const s of [-1, 1]) box(m.gold, f.cx + s * .70, f.canopyY + .20, f.front + .315, .045, .18, .11);
  // The Korean name follows the original canopy edge, with the sign touching it.
  box(m.accent, f.cx, f.canopyY + .005, f.front + 2.002, 4.20, .32, .07);
  atlas(m.names, [0, f.kind * 64, 512, 64], f.cx, f.canopyY + .005, f.front + 2.044, 4.08, .27, '+z', 512, 192);
  for (const s of [-1, 1]) {
    box(m.gold, f.cx, f.canopyY + .005 + s * .1475, f.front + 2.026, 4.20, .025, .048);
    box(m.gold, f.cx + s * 2.0875, f.canopyY + .005, f.front + 2.026, .025, .27, .048);
    const x = f.cx + s * .36 * f.bw;
    box(m.metal, x, f.canopyY - .0125, f.front + 1.94, .025, .025, .025);
    box(m.accent, x, f.canopyY - .10, f.front + 1.94, .88, .15, .05);
    atlas(m.labels, [s < 0 ? 0 : 128, 32, 128, 32], x, f.canopyY - .10, f.front + 1.972, .81, .115);
  }
  for (const x of [f.cx - .27 * f.bw, f.cx + .27 * f.bw]) {
    box(m.metal, x, f.canopyY - .025, f.front + 1.18, .42, .05, .12);
    box(m.lamp, x, f.canopyY - .06, f.front + 1.18, .34, .018, .085);
  }
}

function bench(m, x, z, width = 1.25) {
  for (const s of [-1, 1]) {
    box(m.metal, x + s * width * .36, .20, z, .055, .40, .30);
    box(m.metal, x + s * width * .36, .58, z - .13, .045, .40, .045);
  }
  for (let i = 0; i < 3; i++) box(m.wood, x, .43, z - .12 + i * .12, width, .06, .105, { uv: .8 });
  for (let i = 0; i < 2; i++) box(m.wood, x, .61 + i * .12, z - .13, width, .085, .035, { uv: .8 });
}

function plant(m, x, z, scale = 1) {
  cylinder(m.pot, x, .14 * scale, z, .17 * scale, .28 * scale, { seg: 8, res: 12 });
  cylinder(m.gold, x, .28 * scale, z, .18 * scale, .035 * scale, { seg: 8, res: 12 });
  box(m.post, x, .39 * scale, z, .025, .23 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const y = (.44 + i % 2 * .1) * scale;
    const p = roundedBox(i % 2 ? m.leafLight : m.leaf, x + Math.cos(i * 2.4) * .07 * scale, y,
      z + Math.sin(i * 2.4) * .07 * scale, .25 * scale, .25 * scale, .19 * scale, .04 * scale, soft);
    transform(p, { rotY: i * 57, about: [x, y, z] });
  }
}

function furniture(m, f) {
  for (const s of [-1, 1]) {
    bench(m, f.cx + s * f.bw * .28, f.front + 1.35, f.B ? 1.42 : 1.25);
    plant(m, f.cx + s * (f.bw / 2 - .22), f.front + 1.48, f.B ? 1 : .86);
  }
  // A street-facing ticket machine, route board, and two sorted bins.
  const x = f.cx - 1.20, z = f.front + .60;
  box(m.metal, x, .035, z, .47, .07, .37);
  roundedBox(m.accent, x, .625, z, .42, 1.11, .31, .025, soft);
  box(m.metal, x, .88, z + .164, .34, .33, .024);
  atlas(m.maps, [132, 4, 120, 121], x, .88, z + .183, .29, .285);
  box(m.dark, x, .55, z + .167, .27, .035, .018);
  box(m.gold, x, .52, z + .195, .29, .025, .075);
  atlas(m.labels, [0, 64, 128, 32], x, 1.115, z + .165, .34, .09);
  const mx = f.cx + 1.32, mz = f.front + .53;
  for (const s of [-1, 1]) box(m.metal, mx + s * .27, .71, mz, .045, 1.42, .045);
  box(m.accent, mx, 1.15, mz, .69, .81, .07);
  atlas(m.maps, [0, 0, 128, 128], mx, 1.15, mz + .042, .61, .70);
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .39 - i * .36, bz = f.front + .50;
    roundedBox(i ? m.canopy : m.accent, bx, .25, bz, .29, .50, .24, .02, soft);
    box(m.metal, bx, .515, bz, .31, .03, .26);
    box(m.dark, bx, .43, bz + .127, .19, .032, .015);
    atlas(m.labels, [i * 128, 128, 128, 32], bx, .27, bz + .127, .25, .09);
  }
}

function utilities(m, f) {
  for (const x of [f.left + .10, f.right - .10]) {
    const z = f.back - .045;
    cylinder(m.pipe, x, f.eave / 2, z, .04, f.eave, { seg: 8, res: 12 });
    for (const y of [.35, f.eave * .45, f.eave - .25]) box(m.trim, x, y, z + .04, .12, .045, .10);
    box(m.pipe, x, f.eave - .05, f.back - .14, .075, .075, .22);
    box(m.pipe, x, .05, f.back - .08, .07, .07, .16);
  }
  const x = f.right - .87, y = f.floor + 1.48, z = f.back - .115;
  for (const s of [-1, 1]) box(m.metal, x + s * .28, y - .29, f.back - .105, .055, .045, .25);
  roundedBox(m.trim, x, y, z, .78, .50, .26, .025, soft);
  cylinder(m.metal, x - .15, y, z - .145, .165, .025, { axis: 'z', seg: 12, res: 12 });
  cylinder(m.steel, x - .15, y, z - .165, .055, .015, { axis: 'z', seg: 8, res: 12 });
  for (let i = 0; i < 5; i++) box(m.dark, x + .235, y - .15 + i * .075, z - .145, .17, .018, .024);
  cylinder(m.pipe, x + .34, y - .47, f.back - .025, .022, .44, { seg: 6, res: 12 });
  box(m.pipe, x + .34, y - .25, f.back - .08, .04, .04, .15);
  const px = f.left + 1.0, py = f.floor + .77;
  box(m.steel, px, py, f.back - .045, .48, .66, .09);
  for (const s of [-1, 1]) box(m.metal, px + s * .21, py, f.back - .10, .025, .59, .025);
  box(m.gold, px + .14, py, f.back - .11, .023, .11, .025);
  atlas(m.labels, [128, 96, 128, 32], px, py + .12, f.back - .099, .36, .11, '-z');
  lamp(m, f.cx, f.floor + 1.74, f.back, 180);
  // Real framed service leaf and threshold on the ground-level source.
  if (!f.raised) local(f.cx - .27 * f.bw, 0, f.back, 180, () => {
    box(m.accent, 0, 1.04, .05, .78, 1.72, .08);
    for (const s of [-1, 1]) box(m.trim, s * .43, 1.09, .045, .08, 1.82, .11);
    box(m.trim, 0, 1.96, .045, .94, .08, .11);
    box(m.gold, .25, 1.04, .112, .025, .20, .025);
    box(m.stone, 0, .08, .12, 1.00, .16, .24);
    atlas(m.labels, [0, 96, 128, 32], 0, 2.10, .012, .48, .14);
  });
  // A discreet Korean neighbourhood poster, mounted to a solid side wall.
  box(m.accent, f.right + .025, f.floor + 1.28, f.cz + .55, .05, .83, .68);
  atlas(m.maps, [132, 133, 120, 119], f.right + .058, f.floor + 1.28, f.cz + .55, .59, .73, '+x');
}

export async function makeStation(row, kind) {
  const f = form(row, kind), { materials, m } = palette(kind);
  shell(m, f); roof(m, f, row); windows(m, f); entrance(m, f, row);
  canopy(m, f, row); furniture(m, f); utilities(m, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

export default async function make(row) {
  return makeStation(row, row.short.includes('-02-') ? row.short.includes('-02-b-') ? 2 : 1 : 0);
}
