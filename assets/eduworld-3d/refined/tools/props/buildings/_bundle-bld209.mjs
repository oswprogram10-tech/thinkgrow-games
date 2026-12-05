// L17 cave visitor centres. Main roofs, miniature gabled porches, original post
// thicknesses, both floors of B, and B's seven-rafter pergola follow the originals.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';
import { LABELS, bundleTextures } from './_bundle-bld209-textures.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const srgb = c => [...c.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }), 1];
const soft = { seg: 1, res: 8 };

function local(x, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, 0, z] });
}

function label(m, key, x, y, z, w, h, facing = '+z') {
  const p = decal(m.labels, x, y, z, w, h, facing), [u, v, rw, rh] = LABELS[key];
  p.uvs = p.uvs.map((value, i) => (i % 2 ? v + value * rh : u + value * rw) / 256);
  return p;
}

function nameboard(m, B, x, y, z, w, h) {
  roundedBox(m.door, x, y, z - .035, w + .08, h + .06, .08, .015, soft);
  const p = decal(m.sign, x, y, z + .011, w, h, '+z');
  // Crop to the title and cave icon, so the shallow fascia has full-height type.
  p.uvs = p.uvs.map((value, i) => i % 2 ? (20 + (B ? 128 : 0) + value * 68) / 256 : value);
}

// Thin masonry shell with actual openings. It is deliberately closed everywhere
// the original was closed; no invented cut-away or solid box behind the glazing.
function wall(m, axis, fixed, lo, hi, y0, y1, holes) {
  const ys = [...new Set([y0, y1, ...holes.flatMap(h => [h.y0, h.y1])])].sort((a, b) => a - b);
  for (let i = 1; i < ys.length; i++) {
    const a = ys[i - 1], b = ys[i];
    if (a < y0 || b > y1 || b - a < 1e-6) continue;
    const open = holes.filter(h => h.y0 < b && h.y1 > a).sort((a, b) => a.lo - b.lo);
    let left = lo;
    for (const h of [...open, { lo: hi, hi }]) {
      if (h.lo > left + 1e-6) {
        const c = (left + h.lo) / 2, span = h.lo - left;
        if (axis === 'z') box(m.wall, c, (a + b) / 2, fixed, span, b - a, .14);
        else box(m.wall, fixed, (a + b) / 2, c, .14, b - a, span);
      }
      left = Math.max(left, h.hi);
    }
  }
}

function window(m, { x, z, angle = 0, y, w, h, display = 0 }) {
  local(x, z, angle, () => {
    // 6.5 cm outer frames and 3.5 cm glazing bars match the originals.
    for (const s of [-1, 1]) {
      box(m.trim, s * (w / 2 + .0325), y, .03, .065, h + .13, .075);
      box(m.trim, 0, y + s * (h / 2 + .0325), .03, w, .065, .075);
    }
    decal(m.glass, 0, y, .092, w, h, '+z');
    box(m.trim, 0, y, .117, .035, h, .024);
    box(m.trim, 0, y - h * .06, .117, w, .035, .024);
    box(m.trim, 0, y - h / 2 - .07, .06, w + .22, .07, .19);
    // Recessed exhibit shelf behind the original opaque, flat mint pane.
    box(m.inside, 0, y, -.16, w, h, .025);
    box(m.wood, 0, y - h / 2 + .12, -.07, w - .05, .03, .2);
    box(display ? m.pot : m.paper, -.12, y - h / 2 + .22, -.05, .12, .17, .08);
    box(display ? m.leaf : m.accent, .12, y - h / 2 + .24, -.05, .11, .22, .08);
    // Curtain edges sit in the reveal, clear of the clean glazing plane.
    for (const s of [-1, 1]) box(m.paper, s * (w / 2 - .027), y, .101, .04, h, .008);
  });
}

function face(mat, points) {
  const u = points[1].map((v, i) => v - points[0][i]), v = points[2].map((q, i) => q - points[0][i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n), normal = n.map(q => q / len);
  const horizontal = Math.hypot(normal[0], normal[2]);
  const across = [normal[2] / horizontal, 0, -normal[0] / horizontal];
  const slope = [normal[1] * across[2], normal[2] * across[0] - normal[0] * across[2], -normal[1] * across[0]];
  const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
  const p = { material: mat, positions: points.flat(), normals: points.flatMap(() => normal),
    uvs: points.flatMap(q => [dot(q, across) / 1.6, dot(q, slope) / 1.6]),
    indices: points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(q => q[k]))),
      max: [0, 1, 2].map(k => Math.max(...points.map(q => q[k]))) } };
  allParts().push(p); return p;
}

function gable(m, x, z, w, d, eave, rise, capRadius) {
  prism(m.roof, m.roof, x, eave, z, w, d, rise, { ridge: 'x', slab: .08, res: 0, uv: 1.6 });
  const run = d / 2, slope = Math.atan2(rise, run) * 180 / Math.PI, len = Math.hypot(run, rise);
  for (const end of [-1, 1]) for (const side of [-1, 1]) {
    const p = box(m.roofEdge, 0, 0, 0, .08, .11, len);
    transform(p, { rotX: side * slope, move: [x + end * (w / 2 - .04), eave + rise / 2, z + side * run / 2] });
  }
  for (const side of [-1, 1]) box(m.roofEdge, x, eave - .055, z + side * run, w, .11, .09);
  cylinder(m.roofEdge, x, eave + rise, z, capRadius, w, { axis: 'x', seg: 8, res: 10 });
}

function roofs(m, g) {
  if (!g.B) gable(m, 0, g.cz, g.bw + .4, g.bd + .4, 2.53, 1.3, g.H - 3.83);
  else {
    const x = (g.W - .1) / 2, halfD = (g.bd + .4) / 2, rx = x / 2, e = 3.13, h = g.H;
    const a = [-x, e, g.cz + halfD], b = [x, e, g.cz + halfD], c = [x, e, g.cz - halfD], d = [-x, e, g.cz - halfD];
    const r0 = [-rx, h, g.cz], r1 = [rx, h, g.cz];
    for (const points of [[a, b, r1, r0], [c, d, r0, r1], [d, a, r0], [b, c, r1]]) face(m.roof, points);
    for (const s of [-1, 1]) {
      box(m.roofEdge, 0, e, g.cz + s * halfD, g.W - .1, .12, .1);
      box(m.roofEdge, s * x, e, g.cz, .1, .12, 2 * halfD);
    }
  }
  // The original porch is another shallow gable, not a flat replacement slab.
  gable(m, 0, g.front + .45, g.bw + .45, 1.06, 2.08, .35, .0683);
  for (const s of [-1, 1]) {
    const x = s * (g.bw / 2 + .025), z = g.front + .82;
    box(m.timber, x, 1.13, z, .09, 1.9, .09);
    box(m.brass, x, .215, z, .105, .07, .105);
  }
  if (g.B) {
    const left = -g.bw / 2 + .015, right = -.6624, z0 = g.front + .065, z1 = g.D / 2 - .09;
    for (const x of [left, right]) for (const z of [z0, z1]) box(m.wood, x, 1.075, z, .12, 2.15, .12);
    for (const z of [z0, z1]) box(m.wood, (left + right) / 2, 2.105, z, right - left + .12, .09, .12);
    for (let i = 0; i < 7; i++) {
      const x = left + (right - left) * i / 6;
      box(m.timber, x, 2.195, g.front + .7, .095, .09, 1.45);
    }
  }
}

function portal(m, g, x, targetZ) {
  // A's supplied entrance is 0.175 m beyond its centred catalog bounding box.
  // The nearest feasible leaf plane retains the exact dimensions; B is exact.
  const z = Math.min(targetZ, g.D / 2 - .05), y0 = .18, top = 1.7, w = .72;
  const depth = z - g.front;
  for (const s of [-1, 1]) {
    // Open rails connect the outer door to the old doorway without a new boxy vestibule.
    box(m.trim, x + s * .425, .24, (g.front + z) / 2, .07, .12, depth);
    box(m.timber, x + s * .425, top - .07, (g.front + z) / 2, .07, .07, depth);
    box(m.trim, x + s * .425, (y0 + top) / 2, z - .025, .07, top - y0, .09);
  }
  box(m.timber, x, top - .04, (g.front + z) / 2, .92, .08, depth + .04);
  box(m.door, x, .88, z - .035, w, 1.4, .07);
  for (const s of [-1, 0, 1]) box(m.brass, x + s * .23, .88, z + .009, .014, 1.2, .014);
  box(m.brass, x + .23, .96, z + .025, .04, .17, .035);
  box(m.stone, x, .055, Math.min(z - .075, g.D / 2 - .14), 1.04, .11, .28);
  box(m.trim, x, .145, z - .13, .94, .07, .22);
  box(m.mat, x, .185, z - .14, .67, .012, .19);
  label(m, 'open', x, 1.31, z + .019, .35, .117);
  // Visible from the street, with enough clearance for A's exact front bound.
  box(m.door, x + .54, 1.49, z + .022, .26, .12, .025);
  label(m, g.B ? 'addressB' : 'addressA', x + .54, 1.49, z + .04, .23, .092);
  box(m.metal, x - .49, 1.45, z + .008, .14, .17, .025);
  box(m.metal, x - .53, 1.45, z + .026, .14, .18, .03);
  box(m.light, x - .53, 1.45, z + .045, .09, .12, .008);
  // Original door frame remains visible at the back of the sheltered entrance.
  for (const s of [-1, 1]) box(m.trim, x + s * .4, .94, g.front + .06, .08, 1.52, .08);
  box(m.door, x, .88, g.front + .11, .72, 1.4, .06);
  local(x + .57, g.front, 0, () => {
    box(m.metal, 0, 1.64, .06, .15, .23, .12);
    box(m.light, 0, 1.64, .129, .10, .14, .018);
    label(m, g.B ? 'addressB' : 'addressA', 0, 1.91, .02, .26, .104);
    label(m, 'hours', -.15, 1.24, .018, .26, .13);
  });
}

function bench(m, x, z, y0 = .18, w = 1.16) {
  for (const s of [-1, 1]) {
    box(m.metal, x + s * w * .34, y0 + .18, z, .055, .36, .29);
    box(m.metal, x + s * w * .34, y0 + .51, z - .125, .04, .34, .04);
  }
  for (const dz of [-.105, 0, .105]) box(m.wood, x, y0 + .39, z + dz, w, .055, .09);
  for (const yy of [.52, .65]) box(m.wood, x, y0 + yy, z - .125, w, .09, .04);
}

function plant(m, x, z, y0 = .18, size = 1) {
  cylinder(m.pot, x, y0 + .12 * size, z, .145 * size, .24 * size, { seg: 8, res: 10 });
  cylinder(m.pot, x, y0 + .24 * size, z, .16 * size, .04 * size, { seg: 8, res: 10, caps: false });
  cylinder(m.soil, x, y0 + .257 * size, z, .13 * size, .014 * size, { seg: 8, res: 10 });
  box(m.leaf, x, y0 + .38 * size, z, .025 * size, .26 * size, .025 * size);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * .4, cx = x + Math.cos(a) * .07 * size, cz = z + Math.sin(a) * .07 * size;
    const y = y0 + (.39 + (i % 2) * .08) * size;
    const p = box(m.leaf, cx, y, cz, .20 * size, .065 * size, .09 * size);
    transform(p, { rotY: -a * 180 / Math.PI, rotZ: i % 2 ? 25 : -25, about: [cx, y, cz] });
  }
}

function street(m, g) {
  // Each object stands on the original narrow porch, without a new site base.
  const x = g.bw * .29, z = g.front + .39;
  bench(m, x, z, .18, 1.12);
  plant(m, g.bw / 2 - .31, g.front + .51, .18, .9);
  plant(m, -g.bw / 2 + .27, g.front + .48, .18, .85);
  const boardX = -g.bw * .28, boardZ = g.front + .32;
  for (const dx of [-.32, .32]) box(m.timber, boardX + dx, .77, boardZ, .055, 1.18, .075);
  box(m.timber, boardX, 1.13, boardZ, .77, .84, .08);
  label(m, 'map', boardX, 1.13, boardZ + .047, .68, .70);
  box(m.roofEdge, boardX, 1.59, boardZ, .87, .065, .20);
  const bx = .84, bz = g.front + .32;
  for (let i = 0; i < 2; i++) {
    const xx = bx + i * .31;
    box(i ? m.accent : m.door, xx, .39, bz, .25, .42, .25);
    box(m.roofEdge, xx, .61, bz, .275, .045, .275);
    box(m.mat, xx, .53, bz + .132, .14, .055, .015);
    label(m, 'recycle', xx, .38, bz + .132, .22, .073);
  }
  // The original standing entrance plaque stays against the wall above the door.
  box(m.door, 0, 2.075, g.front + .1, 1.8, .75, .09);
  label(m, 'fossil', 0, 2.075, g.front + .152, .58, .63);
  // A second, readable name strip hangs on the front porch fascia.
  nameboard(m, g.B, 0, 1.815, g.front + 1.01, 2.48, .25);
  label(m, 'trail', g.bw / 2 - .69, 1.72, g.front + .014, .86, .172);
}

function exhibits(m, g) {
  if (!g.B) {
    // A's compact geology display hangs in the gap between the two side windows.
    local(g.bw / 2, g.cz, 90, () => {
      box(m.timber, 0, 1.48, .04, .64, .72, .08);
      label(m, 'fossil', 0, 1.48, .087, .54, .63);
      box(m.roofEdge, 0, 1.87, .055, .73, .06, .18);
      box(m.brass, 0, 1.08, .055, .60, .055, .14);
    });
    return;
  }
  // B's pergola shelters a little field-guide cabinet and a pair of flower boxes.
  const x = -g.bw * .28, z = g.front + .65;
  box(m.wood, x, .45, z - .105, .82, .54, .06);
  for (const s of [-1, 1]) box(m.wood, x + s * .38, .45, z, .06, .54, .27);
  for (const yy of [.22, .46, .73]) box(m.wood, x, yy, z, .82, .045, .3);
  for (let i = 0; i < 3; i++) {
    const xx = x - .25 + i * .25;
    box([m.accent, m.door, m.pot][i], xx, .81, z, .19, .12, .23);
    box(m.paper, xx, .878, z, .15, .012, .19);
  }
  label(m, 'care', x, .43, z + .157, .66, .132);
  for (const s of [-1, 1]) {
    // Side windows leave room for boxes; the front sills meet the porch roof.
    local(g.bw / 2, g.cz + s * .27 * g.bd, 90, () => {
      const yy = 2.095, zz = .12;
      box(m.pot, 0, yy, zz, .58, .14, .20);
      box(m.soil, 0, yy + .075, zz, .51, .014, .15);
      for (const dx of [-.20, .20]) box(m.metal, dx, yy - .075, .06, .035, .05, .16);
      for (let i = -1; i <= 1; i++) {
        box(m.leaf, i * .17, yy + .145 + (i % 2) * .018, zz, .17, .12, .15);
        box(i ? m.accent : m.paper, i * .17, yy + .21, zz, .075, .045, .075);
      }
    });
  }
}

function utilities(m, g) {
  const roofY = g.B ? 3.13 : 2.53, back = g.back;
  for (const s of [-1, 1]) {
    const x = s * (g.bw / 2 - .13), z = back - .083;
    cylinder(m.roofEdge, x, (roofY + .12) / 2, z, .033, roofY - .12, { seg: 8, res: 10 });
    for (const y of [.39, 1.55, roofY - .17]) box(m.brass, x, y, back - .04, .08, .034, .10);
    box(m.roofEdge, x, .12, z - .035, .066, .10, .13);
  }
  // Mounted condenser: brackets meet both wall and unit, with a visible pipe.
  local(g.bw * .05, back, 180, () => {
    const y = g.B ? 2.1 : 1.75;
    for (const s of [-1, 1]) {
      box(m.metal, s * .26, y - .27, .11, .04, .05, .23);
      box(m.metal, s * .26, y - .16, .02, .04, .24, .04);
    }
    roundedBox(m.trim, 0, y, .11, .78, .47, .18, .025, soft);
    cylinder(m.metal, -.15, y, .207, .16, .018, { axis: 'z', seg: 10, res: 10 });
    cylinder(m.steel, -.15, y, .222, .047, .015, { axis: 'z', seg: 8, res: 10 });
    for (let i = -2; i <= 2; i++) box(m.steel, -.15, y + i * .05, .23, .27, .012, .014);
    for (let i = 0; i < 4; i++) box(m.metal, .23, y - .12 + i * .075, .207, .18, .016, .014);
    box(m.trim, .44, y - .25, .03, .035, .7, .035);
  });
  // A compact vent, intersecting its pitched roof collar by a few millimetres.
  const z = g.cz - (g.B ? 1.45 : 1.5), run = (g.bd + .4) / 2;
  const surface = roofY + 1.3 * (1 - (g.cz - z) / run), x = g.B ? .9 : -.75;
  const collar = box(m.roofEdge, x, surface + .015, z, .33, .045, .28);
  transform(collar, { rotX: -Math.atan2(1.3, run) * 180 / Math.PI, about: [x, surface + .015, z] });
  cylinder(m.steel, x, surface + .12, z, .085, .26, { seg: 8, res: 10 });
  cylinder(m.roofEdge, x, surface + .26, z, .15, .045, { seg: 8, res: 10 });
}

export default async function make(row) {
  const B = /-b-v1$/.test(row.short || row.id || ''), g = { W: row.w, D: row.d, H: row.h, B };
  g.bw = g.W - (B ? .5 : .45); g.bd = g.D - (B ? 1.675 : 1.27); g.cz = B ? -.5875 : -.39;
  g.front = g.cz + g.bd / 2; g.back = g.cz - g.bd / 2; g.top = B ? 3.13 : 2.53;
  const materials = [], m = {};
  const mat = (key, name, color, extra = {}) => { m[key] = materials.length; materials.push({ name, color, ...extra }); };
  mat('wall', B ? 'Warm terracotta render' : 'Golden sandstone render', srgb(B ? mix(PALETTE.clay, PALETTE.peach, .35) : [214, 175, 96])); // original ochre; the renderer pales colours
  mat('trim', 'Original cream joinery', [.9473, .8714, .7084, 1]);
  mat('stone', 'Warm limestone plinth and steps', [.5776, .521, .4125, 1]);
  mat('roof', 'Dark slate with fine shingle courses', [1, 1, 1, 1], { texture: 4 });
  mat('roofEdge', 'Folded dark slate roof edges and pipes', [.1221, .1779, .2016, 1]);
  mat('door', B ? 'Deep terracotta entrance and signs' : 'Original deep forest entrance', B ? srgb(mix(PALETTE.clay, WOODS.walnut.base, .72).map(v => v * .72)) : [.1384, .2623, .2270, 1]);
  mat('timber', 'Original dark timber posts and rafters', [.314, .1356, .063, 1]);
  mat('brass', 'Original warm brass details', [.6584, .4397, .147, 1]);
  mat('glass', 'Original clean opaque mint panes', [.3467, .624, .5583, 1]);
  mat('wood', 'Shared oak bench and pergola texture', [1, 1, 1, 1], { texture: 2 });
  mat('sign', 'Shared Korean visitor centre nameboards', [1, 1, 1, 1], { texture: 0 });
  mat('labels', 'Shared cave maps and neighbourhood labels', [1, 1, 1, 1], { texture: 1 });
  mat('tile', 'Shared warm porch tiles', [1, 1, 1, 1], { texture: 3 });
  mat('inside', 'Warm interior window reveals', srgb(PALETTE.cream));
  mat('paper', 'Linen curtains and exhibit cards', srgb(PALETTE.ivory));
  mat('accent', B ? 'Sage visitor facilities' : 'Ochre visitor facilities', srgb(B ? PALETTE.sage : PALETTE.butter));
  mat('pot', 'Terracotta plant pots', srgb(PALETTE.clay));
  mat('soil', 'Dark potting soil', srgb(WOODS.walnut.base.map(v => v * .32)));
  mat('leaf', 'Deep green fern leaves', srgb(mix(PALETTE.teal, PALETTE.sage, .35).map(v => v * .7)));
  mat('metal', 'Dark painted utility brackets', srgb(PALETTE.charcoal));
  mat('steel', 'Matte grey vent and condenser grille', srgb(PALETTE.steel));
  mat('light', 'Warm porch lantern glass', srgb(PALETTE.butter));
  mat('mat', 'Coconut fibre entrance mat and openings', srgb(mix(WOODS.walnut.base, PALETTE.charcoal, .55)));

  const windows = [], fw = .64, fh = B ? .7375 : .78;
  const addWindow = (x, z, angle, y, w, h, display = 0) => windows.push({ x, z, angle, y, w, h, display });
  for (const level of (B ? [0, 1] : [0])) {
    const offset = B ? level * 1.475 : 0;
    for (const s of [-1, 1]) addWindow(s * g.bw * .28, g.front, 0, .795 + fh / 2 + offset, fw, fh, level);
    for (const s of [-1, 1]) for (const fraction of [-.27, .27]) {
      addWindow(s * g.bw / 2, g.cz + fraction * g.bd, s * 90, 1.145 + offset, .6, .7, level);
    }
  }
  for (const s of [-1, 1]) addWindow(s * g.bw * .25, g.back, 180, 1.22, .6, .65);
  const hole = (v, axis) => ({ lo: (axis === 'z' ? v.x : v.z) - v.w / 2,
    hi: (axis === 'z' ? v.x : v.z) + v.w / 2, y0: v.y - v.h / 2, y1: v.y + v.h / 2 });
  box(m.stone, 0, .1, g.cz, g.bw + .15, .16, g.bd + .15);
  box(m.tile, 0, .115, g.front + .45, g.bw + .25, .13, .9);
  box(m.inside, 0, .195, g.cz, g.bw - .28, .03, g.bd - .28);
  wall(m, 'z', g.front - .07, -g.bw / 2, g.bw / 2, .18, g.top,
    [...windows.filter(v => v.angle === 0).map(v => hole(v, 'z')), { lo: -.36, hi: .36, y0: .18, y1: 1.58 }]);
  wall(m, 'z', g.back + .07, -g.bw / 2, g.bw / 2, .18, g.top, windows.filter(v => v.angle === 180).map(v => hole(v, 'z')));
  for (const s of [-1, 1]) wall(m, 'x', s * (g.bw / 2 - .07), g.back + .14, g.front - .14, .18, g.top,
    windows.filter(v => v.angle === s * 90).map(v => hole(v, 'x')));
  if (B) box(m.inside, 0, 1.73, g.cz, g.bw - .28, .075, g.bd - .28);
  box(m.inside, 0, g.top - .045, g.cz, g.bw - .28, .09, g.bd - .28);
  for (const w of windows) window(m, w);
  roofs(m, g);
  if (row.entrance?.nx !== 0 || row.entrance?.nz !== 1) throw Error('L17 visitor centre entrance must face +z');
  portal(m, g, row.entrance.x, row.entrance.z);
  street(m, g); utilities(m, g); exhibits(m, g);
  // kit.prism pads the bounding box of its flat end triangles by 1 mm. Use the
  // actual positions here so the printed check agrees with the exported bounds.
  for (const p of allParts()) if (!p.decal) {
    p.box = {
      min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))),
    };
  }
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
