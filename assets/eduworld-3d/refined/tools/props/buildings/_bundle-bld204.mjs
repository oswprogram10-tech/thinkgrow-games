// L17 nature centers. A keeps its gable; B keeps its hip roof and seven-rafter pergola.
// The original small gabled porch roofs, 9 cm posts, decks, windows and sign positions
// are retained. All additions fit inside the original, centered catalog envelope.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';
import { REGIONS, bundleTextures } from './_bundle-bld204-textures.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = c => [...c.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }), 1];
const soft = { seg: 1, res: 8 };

function local(x, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, 0, z] });
}

function label(mat, key, x, y, z, w, h, facing = '+z', titleOnly = false) {
  const p = decal(mat, x, y, z, w, h, facing);
  let [u, v, rw, rh] = REGIONS[key];
  const atlasWidth = /^(eco|wet)[AB]$/.test(key) ? 512 : 256;
  if (titleOnly) { u += 80; v += 31; rw = 165; rh = 31; }
  p.uvs = p.uvs.map((value, i) => i % 2 ? (v + value * rh) / 256 : (u + value * rw) / atlasWidth);
  return p;
}

function face(mat, points, uv = 1.6) {
  const a = points[1].map((v, i) => v - points[0][i]), b = points[2].map((v, i) => v - points[0][i]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n), normal = n.map(v => v / length), indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material: mat, positions: points.flat(), normals: points.flatMap(() => normal),
    uvs: points.flatMap(p => Math.abs(normal[0]) > .8
      ? [p[2] / uv, p[1] / uv]
      : [p[0] / uv, (p[2] * normal[1] - p[1] * normal[2]) / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } };
  allParts().push(part); return part;
}

// The source's gables have vertical end boards and a flat underside. Keeping their
// measured eaves and ridges avoids the enlarged roof that a tilted slab can make.
function gable(m, w, d, cz, eave, ridge, bottom, capTop) {
  const x = w / 2, zb = cz - d / 2, zf = cz + d / 2;
  face(m.roof, [[-x, eave, zf], [x, eave, zf], [x, ridge, cz], [-x, ridge, cz]]);
  face(m.roof, [[x, eave, zb], [-x, eave, zb], [-x, ridge, cz], [x, ridge, cz]]);
  for (const s of [-1, 1]) {
    const pts = [[s * x, bottom, zf], [s * x, bottom, zb], [s * x, eave, zb], [s * x, ridge, cz], [s * x, eave, zf]];
    face(m.roofEdge, s > 0 ? pts : pts.reverse());
  }
  face(m.roofEdge, [[-x, bottom, zb], [x, bottom, zb], [x, bottom, zf], [-x, bottom, zf]]);
  box(m.roofEdge, 0, eave - .05, zb, w, .12, .09);
  box(m.roofEdge, 0, eave - .05, zf, w, .12, .078);
  const y = ridge + .025, radius = (capTop - y) / Math.cos(Math.PI / 6);
  const p = cylinder(m.roofEdge, 0, y, cz, radius, w, { axis: 'x', seg: 6, res: 10 });
  transform(p, { rotX: 30, about: [0, y, cz] });
}

function hip(g, m) {
  const x = g.W / 2 - .05, zb = -g.D / 2 + .05, zf = g.front + .2, e = g.top;
  const r0 = [-x / 2, g.H, g.cz], r1 = [x / 2, g.H, g.cz];
  face(m.roof, [[-x, e, zf], [x, e, zf], r1, r0]);
  face(m.roof, [[x, e, zb], [-x, e, zb], r0, r1]);
  face(m.roof, [[-x, e, zb], [-x, e, zf], r0]);
  face(m.roof, [[x, e, zf], [x, e, zb], r1]);
  for (const z of [zb, zf]) box(m.roofEdge, 0, e, z, 2 * x, .12, .1);
  for (const xx of [-x, x]) box(m.roofEdge, xx, e, g.cz, .1, .12, zf - zb);
}

function wall(m, axis, fixed, lo, hi, top, holes) {
  const ys = [...new Set([.18, top, ...holes.flatMap(h => [h.y0, h.y1])])].sort((a, b) => a - b);
  for (let i = 1; i < ys.length; i++) {
    const y0 = ys[i - 1], y1 = ys[i];
    if (y0 < .18 || y1 > top || y1 <= y0) continue;
    const openings = holes.filter(h => h.y0 < y1 && h.y1 > y0).sort((a, b) => a.lo - b.lo);
    let start = lo;
    for (const h of [...openings, { lo: hi, hi }]) {
      if (h.lo > start + 1e-5) {
        const c = (start + h.lo) / 2, span = h.lo - start;
        if (axis === 'z') box(m.wall, c, (y0 + y1) / 2, fixed, span, y1 - y0, .14);
        else box(m.wall, fixed, (y0 + y1) / 2, c, .14, y1 - y0, span);
      }
      start = Math.max(start, h.hi);
    }
  }
}

function window(m, win, wet) {
  const { x, z, angle, y, w, h, upper = false, rear = false } = win;
  local(x, z, angle, () => {
    const t = .065;
    // One clean, flat opaque pane, in the original jade colour. Drawn exhibits
    // occupy the bottom of its recess; the original glazing bars stand in front.
    box(m.glass, 0, y, .064, w, h, .026);
    for (const s of [-1, 1]) {
      box(m.trim, s * (w + t) / 2, y, .03, t, h + 2 * t, .075);
      box(m.trim, 0, y + s * (h + t) / 2, .03, w, t, .075);
    }
    box(m.trim, 0, y - h / 2 - .07, .09, w + .22, .07, .19);
    if (!upper && !rear) label(m.details, wet ? 'wetDisplay' : 'ecoDisplay', 0, y, .081, w - .015, h - .015);
    else for (const s of [-1, 1]) box(m.curtain, s * (w / 2 - .035), y, .08, .055, h - .02, .006);
    box(m.trim, 0, y, .089, .035, h, .024);
    box(m.trim, 0, y - .047, .089, w, .035, .024);
    box(m.brass, w * .24, y - .04, .11, .04, .018, .018);
  });
}

function door(g, m, row) {
  const ex = row.entrance.x;
  // A's published approach marker is 17.5 cm beyond its bounding box. Its leaf
  // therefore sits just inside the porch edge; B's leaf uses the exact marker.
  const ez = Math.min(row.entrance.z, g.D / 2 - .075), bottom = .18, top = 1.78;
  const depth = ez - g.front;
  for (const s of [-1, 1]) {
    box(m.wall, ex + s * .405, (bottom + top) / 2, (g.front + ez) / 2, .07, top - bottom, depth);
    box(m.trim, ex + s * .405, (bottom + top) / 2, ez - .04, .08, top - bottom, .08);
  }
  box(m.trim, ex, top - .04, (g.front + ez) / 2, .89, .08, depth);
  box(m.door, ex, .94, ez - .03, .72, 1.52, .06);
  for (const s of [-1, 0, 1]) box(m.brass, ex + s * .216, .94, ez + .009, .018, 1.3, .012);
  box(m.brass, ex + .22, .96, ez + .035, .035, .17, .038);
  label(m.details, 'open', ex, 1.45, ez + .017, .32, .15);
  // Two real treads, limited to the inherited porch envelope.
  const front = Math.min(g.D / 2, ez + .16);
  box(m.stone, ex, .045, (front + ez - .32) / 2, 1.02, .09, front - ez + .32);
  box(m.trim, ex, .135, ez - .09, .91, .09, .28);
  box(m.metal, ex, .184, ez - .19, .61, .008, .17);
  // A wall lantern and address plate are attached to the projecting jamb.
  box(m.metal, ex + .51, 1.48, ez - .04, .16, .22, .1);
  box(m.light, ex + .51, 1.48, ez + .018, .105, .14, .018);
  box(m.roofEdge, ex + .51, 1.61, ez - .015, .2, .055, .17);
  label(m.details, g.wet ? 'addressB' : 'addressA', ex + .51, 1.75, ez - .015, .25, .12);
  box(m.trim, ex + .51, 1.75, ez - .031, .28, .145, .022);
  box(m.wall, ex + .47, 1.61, ez - .07, .12, .45, .1);
}

function porch(g, m) {
  box(m.deck, 0, .115, g.front + .45, g.bw + .25, .13, .9);
  for (const s of [-1, 1]) box(m.post, s * (g.bw / 2 + .025), 1.13, g.front + .82, .09, 1.9, .09);
  const canopyW = g.B ? g.W - .05 : g.W;
  gable(m, canopyW, 1.06, g.front + .45, 2.08, 2.43, 1.98, 2.4983);
  if (!g.B) gable(m, g.W - .05, g.D - .87, g.cz, 2.53, 3.83, 2.43, g.H);
  else {
    hip(g, m);
    const x0 = -g.bw / 2, x1 = -g.bw / 10, z0 = g.front + .05, z1 = g.D / 2 - .075;
    for (const x of [x0, x1]) for (const z of [z0, z1]) box(m.deck, x, 1.075, z, .09, 2.15, .09);
    for (let i = 0; i < 7; i++) box(m.post, x0 + (x1 - x0) * i / 6, 2.195, g.front + .7, .065, .09, 1.45);
  }
  // Keep the original 1.8 x .75 green wall board in its inherited position.
  const key = (g.wet ? 'wet' : 'eco') + (g.B ? 'B' : 'A');
  box(m.signEdge, 0, 2.075, g.front + .1, 1.8, .75, .09);
  for (const x of [-.62, .62]) box(m.metal, x, 2.075, g.front + .035, .045, .26, .07);
  label(m.signs, key, 0, 2.075, g.front + .151, 1.71, .66);
  // A small matching fascia repeats the Korean name where the porch is readable.
  const sz = g.front + 1.022;
  roundedBox(m.signEdge, 0, 2.02, sz - .026, 2.8, .34, .04, .018, soft);
  label(m.signs, key, 0, 2.02, sz + .001, 2.64, .265, '+z', true);
}

function bench(m, x, z) {
  for (const dx of [-.43, .43]) {
    box(m.metal, x + dx, .33, z, .055, .3, .26);
    box(m.metal, x + dx, .63, z - .1, .045, .42, .045);
  }
  for (const dz of [-.1, 0, .1]) roundedBox(m.wood, x, .505, z + dz, 1.18, .055, .085, .01, soft);
  for (const y of [.65, .79]) box(m.wood, x, y, z - .1, 1.18, .1, .045);
}

function plant(m, x, z, base = .18, reed = false) {
  cylinder(m.pot, x, base + .13, z, .155, .26, { seg: 8, res: 8 });
  cylinder(m.pot, x, base + .25, z, .17, .045, { seg: 8, res: 8, caps: false });
  cylinder(m.soil, x, base + .275, z, .135, .012, { seg: 8, res: 8 });
  if (reed) {
    for (let i = 0; i < 5; i++) {
      const dx = (i % 3 - 1) * .055, dz = (Math.floor(i / 3) - .5) * .07, h = .35 + (i % 3) * .09;
      box(m.leaf, x + dx, base + .28 + h / 2, z + dz, .018, h, .018);
      cylinder(m.brass, x + dx, base + .29 + h, z + dz, .024, .1, { seg: 6, res: 8 });
      const p = box(m.leaf, x + dx + .03, base + .4, z + dz, .025, .24, .035);
      transform(p, { rotZ: -22, about: [x + dx, base + .3, z + dz] });
    }
  } else {
    cylinder(m.post, x, base + .44, z, .018, .33, { seg: 6, res: 8 });
    for (let i = 0; i < 3; i++) roundedBox(m.leaf, x + Math.sin(i * 2.1) * .055, base + .48 + i * .07,
      z + Math.cos(i * 2.1) * .045, .25 - i * .035, .21, .22 - i * .03, .065, soft);
  }
}

function informationBoard(g, m, x) {
  const z = g.front + .26;
  for (const s of [-1, 1]) box(m.post, x + s * .31, .81, z, .065, 1.26, .065);
  box(m.wood, x, 1.075, z, .83, .77, .065);
  label(m.details, g.wet ? 'information' : 'map', x, 1.075, z + .039, .74, .68);
  box(m.roofEdge, x, 1.49, z, .94, .075, .19);
}

function bins(g, m) {
  const x = g.bw / 2 - .44, z = g.front + .3;
  for (let i = 0; i < 2; i++) {
    const bx = x - i * .28;
    roundedBox(i ? m.leaf : m.door, bx, .4, z, .24, .44, .26, .025, soft);
    box(m.roofEdge, bx, .635, z, .26, .04, .28);
    box(m.metal, bx, .55, z + .135, .13, .045, .015);
    label(m.details, 'recycle', bx, .41, z + .136, .21, .095);
  }
}

function leaf(m, x, y, z, angle, size = .13) {
  const start = allParts().length;
  const points = [[0, -size * .55, 0], [size * .35, 0, 0], [0, size * .55, 0], [-size * .35, 0, 0]];
  face(m.leaf, points);
  face(m.leaf, [...points].reverse());
  for (const p of allParts().slice(start)) transform(p, { rotZ: angle, move: [x, y, z] });
}

function natureDetails(g, m) {
  // A nesting box is fixed directly to the original left porch post.
  const x = g.left - .025, z = g.front + .9;
  roundedBox(m.wood, x, 1.43, z, .24, .28, .18, .015, soft);
  const eave = 1.58, ridge = 1.72, hw = .15, hd = .11;
  face(m.roofEdge, [[x - hw, eave, z + hd], [x, ridge, z + hd], [x, ridge, z - hd], [x - hw, eave, z - hd]]);
  face(m.roofEdge, [[x + hw, eave, z - hd], [x, ridge, z - hd], [x, ridge, z + hd], [x + hw, eave, z + hd]]);
  face(m.wood, [[x - .12, eave, z + .09], [x + .12, eave, z + .09], [x, ridge - .02, z + .09]]);
  face(m.wood, [[x + .12, eave, z - .09], [x - .12, eave, z - .09], [x, ridge - .02, z - .09]]);
  cylinder(m.metal, x, 1.46, z + .096, .042, .012, { axis: 'z', seg: 8, res: 8 });
  box(m.post, x, 1.345, z + .096, .025, .025, .055);
  box(m.brass, x, 1.27, g.front + .82, .13, .035, .09);

  if (g.B) {
    // Thin creepers run on three existing pergola rafters; separate leaves leave
    // the original structure and its open view visible.
    const startX = -g.bw / 2, span = g.bw * .4;
    for (const j of [0, 2, 4]) {
      const vx = startX + span * j / 6;
      box(m.leaf, vx, 2.246, g.front + .7, .02, .012, 1.39);
      for (let i = 0; i < 4; i++) {
        const vz = g.front + .17 + i * .29;
        // Alternating leaves rest on the timber instead of floating above it.
        const first = allParts().length;
        leaf(m, vx + (i % 2 ? -.037 : .037), 0, 0, i % 2 ? -32 : 32, .17);
        for (const p of allParts().slice(first)) transform(p, { rotX: 90, move: [0, 2.25, vz] });
      }
    }
    const vx = startX + span * 2 / 6, vz = g.D / 2 - .12;
    box(m.leaf, vx, 2.08, vz, .018, .34, .018);
    for (let i = 0; i < 3; i++) leaf(m, vx + (i % 2 ? -.035 : .035), 2.18 - i * .1, vz, i % 2 ? -35 : 35, .15);
  }
}

function services(g, m) {
  // Rear gutters, downpipes, and supports stay within the 25 cm roof overhang.
  for (const s of [-1, 1]) {
    const x = s * (g.bw / 2 - .12), z = g.back - .065;
    cylinder(m.roofEdge, x, (g.top + .1) / 2, z, .033, g.top - .1, { seg: 8, res: 8 });
    for (const y of [.38, g.top - .25]) box(m.brass, x, y, z + .025, .08, .025, .085);
    box(m.roofEdge, x, .09, z - .03, .065, .07, .12);
  }
  box(m.roofEdge, 0, g.top - .02, g.back - .06, g.bw, .07, .08);
  const x = g.bw * .24, y = g.B ? 2.25 : 1.98;
  local(x, g.back, 180, () => {
    for (const dx of [-.25, .25]) {
      box(m.metal, dx, y - .27, .11, .035, .035, .22);
      box(m.metal, dx, y - .17, .025, .035, .2, .035);
    }
    roundedBox(m.trim, 0, y, .105, .74, .43, .18, .025, soft);
    cylinder(m.metal, -.15, y, .203, .157, .016, { axis: 'z', seg: 12, res: 8 });
    cylinder(m.steel, -.15, y, .217, .041, .012, { axis: 'z', seg: 8, res: 8 });
    for (let i = -2; i <= 2; i++) box(m.steel, -.15, y + i * .045, .225, .27, .012, .012);
    for (let i = 0; i < 4; i++) box(m.metal, .21, y - .11 + i * .07, .204, .19, .014, .012);
    box(m.trim, .42, y - .34, .04, .025, .64, .04);
  });
  // A service door is a framed leaf, handle and tread, rather than a wall decal.
  local(0, g.back, 180, () => {
    box(m.door, 0, .91, .034, .64, 1.46, .05);
    for (const s of [-1, 1]) box(m.trim, s * .355, .95, .042, .07, 1.54, .075);
    box(m.trim, 0, 1.69, .042, .78, .065, .075);
    box(m.brass, .22, .94, .089, .03, .13, .035);
    box(m.stone, 0, .055, .115, .85, .11, .23);
    box(m.metal, 0, 1.83, .04, .19, .13, .08);
    box(m.light, 0, 1.83, .087, .12, .07, .016);
  });
  // A small capped roof vent is supported on the rear slope, below the ridge.
  const vz = g.cz - .72;
  const run = g.B ? (g.D - 1.275) / 2 : (g.D - .87) / 2;
  const ridge = g.B ? g.H : 3.83, eave = g.B ? g.top : 2.53;
  const roofY = eave + (ridge - eave) * (1 - .72 / run);
  cylinder(m.steel, -.7, roofY + .075, vz, .075, .22, { seg: 8, res: 8 });
  cylinder(m.roofEdge, -.7, roofY + .196, vz, .12, .045, { seg: 8, res: 8 });
}

export default async function make(row) {
  const B = /-b-v1$/.test(row.short || row.id), wet = row.name.includes('습지');
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('L17 entrances must face +z');
  const g = { W: row.w, D: row.d, H: row.h, B, wet,
    bw: row.w - (B ? .5 : .45), bd: row.d - (B ? 1.675 : 1.27),
    cz: B ? -.5875 : -.39, top: B ? 3.13 : 2.53 };
  g.left = -g.bw / 2; g.right = g.bw / 2;
  g.front = g.cz + g.bd / 2; g.back = g.cz - g.bd / 2;
  const materials = [], m = {};
  const mat = (key, name, color, texture) => {
    m[key] = materials.length;
    materials.push({ name, ...(color ? { color } : {}), ...(texture !== undefined ? { texture } : {}) });
  };
  // The originals' ochre render; the renderer pales colours, so these are saturated on purpose.
  const wallColor = wet ? (B ? [212, 160, 115] : [214, 175, 96])
    : (B ? [219, 185, 108] : [211, 171, 86]);
  mat('wall', 'Clear warm flat nature-center render', linear(wallColor));
  mat('trim', 'Original cream 65 mm window joinery', [.9473, .8714, .7084, 1]);
  mat('stone', 'Original warm stone plinth and steps', [.5776, .521, .4125, 1]);
  mat('roof', 'Slate tiles on the original roof forms', null, 3);
  mat('roofEdge', 'Original dark slate fascias and caps', [.1221, .1779, .2016, 1]);
  mat('deck', 'Original golden porch timber', [.6172, .402, .1651, 1]);
  mat('post', 'Original brown 9 cm porch posts', [.314, .1356, .063, 1]);
  mat('door', 'Saturated forest or deep blue doors', wet ? linear(mix(PALETTE.navy, PALETTE.teal, .15).map(v => v * .68)) : [.1384, .2623, .227, 1]);
  mat('brass', 'Warm brass fittings', [.6584, .4397, .147, 1]);
  mat('glass', 'Original clean flat opaque jade glazing', [.3467, .624, .5583, 1]);
  mat('curtain', 'Curtain edges behind glazing bars', linear(PALETTE.butter));
  mat('wood', 'Oiled oak outdoor furniture', null, 2);
  mat('metal', 'Matte dark brackets and grille recesses', linear(PALETTE.charcoal));
  mat('steel', 'Dull grey vent and condenser fan', linear(PALETTE.steel));
  mat('light', 'Warm porch lantern glass', linear(PALETTE.butter));
  mat('pot', 'Terracotta planting pots', linear(PALETTE.clay));
  mat('leaf', 'Rich green shrubs and reeds', linear(mix(PALETTE.sage, PALETTE.teal, .3).map(v => v * .7)));
  mat('soil', 'Potting soil', linear(WOODS.walnut.base.map(v => v * .45)));
  mat('signEdge', 'Coloured signboard cases', wet ? linear(B ? [48, 77, 105] : [49, 99, 109]) : linear(B ? [131, 83, 59] : [56, 102, 87]));
  mat('signs', 'Shared Korean center name atlas', null, 0);
  mat('details', 'Shared maps, labels and window displays', null, 1);

  const windows = [];
  const fy = B ? 1.16375 : 1.185, fh = B ? .7375 : .78;
  for (const s of [-1, 1]) {
    windows.push({ x: s * g.bw * .28, z: g.front, angle: 0, y: fy, w: .64, h: fh, wall: 'front' });
    if (B) windows.push({ x: s * g.bw * .28, z: g.front, angle: 0, y: fy + 1.475, w: .64, h: fh, upper: true, wall: 'front' });
    for (const offset of [-.27, .27]) {
      windows.push({ x: s * g.bw / 2, z: g.cz + offset * g.bd, angle: s * 90, y: 1.145, w: .6, h: .7, wall: s < 0 ? 'left' : 'right' });
      if (B) windows.push({ x: s * g.bw / 2, z: g.cz + offset * g.bd, angle: s * 90, y: 2.62, w: .6, h: .7, upper: true, wall: s < 0 ? 'left' : 'right' });
    }
    windows.push({ x: s * g.bw * .25, z: g.back, angle: 180, y: 1.22, w: .6, h: .65, rear: true, wall: 'back' });
  }
  const holes = side => windows.filter(w => w.wall === side).map(w => {
    const c = side === 'left' || side === 'right' ? w.z : w.x;
    return { lo: c - w.w / 2, hi: c + w.w / 2, y0: w.y - w.h / 2, y1: w.y + w.h / 2 };
  });
  box(m.stone, 0, .1, g.cz, g.bw + .15, .16, g.bd + .15);
  box(m.stone, 0, .09, g.cz, g.bw, .18, g.bd);
  wall(m, 'z', g.front - .07, g.left, g.right, g.top, [...holes('front'), { lo: -.37, hi: .37, y0: .18, y1: 1.78 }]);
  wall(m, 'z', g.back + .07, g.left, g.right, g.top, [...holes('back'), { lo: -.32, hi: .32, y0: .18, y1: 1.64 }]);
  wall(m, 'x', g.left + .07, g.back, g.front, g.top, holes('left'));
  wall(m, 'x', g.right - .07, g.back, g.front, g.top, holes('right'));
  for (const w of windows) window(m, w, wet);
  porch(g, m);
  door(g, m, row);
  bench(m, -g.bw * .27, g.front + .5);
  informationBoard(g, m, g.bw * .27);
  plant(m, g.left + .28, g.front + .5, .18, wet);
  plant(m, .91, g.front + .5, .18, wet);
  bins(g, m);
  services(g, m);
  natureDetails(g, m);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
