// T08 rental offices (10) and battery kiosks (11), including their distinct catalog A/B structures.
// Original meshes were measured before rebuilding. No surrounding pavement is added.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';
import { REGIONS, bundleTextures } from './_bundle-bld213-show-art.mjs';

const soft = { seg: 1, res: 10 };
const srgb = c => [...c.map(v => { const t = v / 255; return t <= .04045 ? t / 12.92 : ((t + .055) / 1.055) ** 2.4; }), 1];

function label(m, key, x, y, z, w, h, facing = '+z') {
  const p = decal(m.sign, x, y, z, w, h, facing), [u, v, uw, vh] = REGIONS[key];
  p.uvs = p.uvs.map((t, i) => (i % 2 ? v + t * vh : u + t * uw) / 512);
  return p;
}

function local(x, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, 0, z] });
}

function face(mat, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n);
  const part = { material: mat, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(t => t / length)),
    uvs: vertices.flatMap(p => [p[0], p[2]]), indices: vertices.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2],
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

// Solid wall segments around actual openings; the display recesses never sit on a solid facade.
function wall(m, axis, fixed, lo, hi, top, openings = []) {
  const cuts = [...new Set([.18, top, ...openings.flatMap(h => [h.y0, h.y1])])].sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const y0 = cuts[i - 1], y1 = cuts[i];
    if (y0 < .18 || y1 > top) continue;
    const holes = openings.filter(h => h.y0 < y1 && h.y1 > y0).sort((a, b) => a.lo - b.lo);
    let at = lo;
    for (const h of [...holes, { lo: hi, hi }]) {
      if (h.lo > at + 1e-6) {
        const c = (at + h.lo) / 2, span = h.lo - at;
        if (axis === 'z') box(m.wall, c, (y0 + y1) / 2, fixed, span, y1 - y0, .14);
        else box(m.wall, fixed, (y0 + y1) / 2, c, .14, y1 - y0, span);
      }
      at = Math.max(at, h.hi);
    }
  }
}

function window(m, { x, z, y, w, h, angle = 0, display = 0, clerestory = false }) {
  local(x, z, angle, () => {
    const t = .065, iw = w - 2 * t, ih = h - 2 * t;
    box(m.inside, 0, y, -.19, iw + .02, ih + .02, .025);
    // The originals use opaque jade glass. Interior illustrations are printed on the pane,
    // 4 mm forward of its base surface, so opaque glazing still reads as a furnished window.
    decal(m.glass, 0, y, .055, iw, ih, '+z');
    if (!clerestory) {
      const art = decal(m.display, 0, y, .059, iw, ih, '+z');
      art.uvs = art.uvs.map((v, i) => (v + (i % 2 ? Math.floor(display / 2) : display % 2)) / 2);
    } else {
      for (const s of [-1, 1]) box(m.curtain, s * (iw / 2 - .045), y, .064, .065, ih, .006);
    }
    // Foreground joinery is separated from the flat pane rather than sharing its plane.
    for (const s of [-1, 1]) {
      box(m.trim, s * (w / 2 - t / 2), y, .07, t, h, .075);
      box(m.trim, 0, y + s * (h / 2 - t / 2), .07, iw, t, .075);
    }
    box(m.trim, 0, y, .125, .035, ih, .024);
    if (!clerestory) box(m.trim, 0, y - h * .04, .125, iw, .035, .024);
    box(m.trim, 0, y - h / 2 - .005, .075, w + .09, .07, .19);
  });
}

function door(m, x, z, { rear = false, original = false } = {}) {
  local(x, z, rear ? 180 : 0, () => {
    const height = rear ? 1.45 : 1.4, width = rear ? .65 : .72, top = .18 + height;
    box(m.door, 0, .18 + height / 2, .125, width, height, .06);
    for (const s of [-1, 1]) box(m.trim, s * (width / 2 + .04), .94, .06, .08, 1.52, .08);
    box(m.trim, 0, top + .04, .06, width + .16, .08, .08);
    for (const s of [-1, 0, 1]) box(m.brass, s * width * .29, .88, .164, .013, height - .2, .012);
    box(m.brass, width * .29, .91, .195, .035, .16, .04);
    for (const y of [.845, .975]) box(m.brass, width * .29, y, .172, .032, .025, .034);
    box(m.stone, 0, .045, .115, width + .18, .09, .23);
    box(m.trim, 0, .12, .09, width + .1, .06, .18);
    if (!rear) {
      box(m.mat, 0, .156, .1, width * .76, .012, .16);
      label(m, 'open', 0, 1.33, .164, .3, .13);
      box(m.trim, -.57, 1.38, .006, .25, .13, .012);
      label(m, 'hours', -.57, 1.38, .015, .24, .12);
      box(m.door, .58, 1.64, .009, .32, .15, .018);
      label(m, original ? 'addressA' : 'addressB', .58, 1.64, .021, .3, .13);
    } else {
      box(m.trim, .63, 1.29, .006, .31, .17, .012);
      label(m, 'rear', .63, 1.29, .015, .29, .15);
    }
    box(m.metal, rear ? .43 : .57, 1.87, .055, .19, .22, .11);
    box(m.light, rear ? .43 : .57, 1.86, .118, .13, .13, .018);
    box(m.metal, rear ? .43 : .57, 1.985, .072, .24, .04, .17);
  });
}

function hipRoof(m, g) {
  const x = (g.W - .1) / 2, z = (g.D - .8) / 2, r = x / 2, eave = 3.18;
  const front = g.cz + z, back = g.cz - z;
  face(m.roof, [[-x, eave, front], [x, eave, front], [r, g.H, g.cz], [-r, g.H, g.cz]]);
  face(m.roof, [[x, eave, back], [-x, eave, back], [-r, g.H, g.cz], [r, g.H, g.cz]]);
  face(m.roof, [[-x, eave, back], [-x, eave, front], [-r, g.H, g.cz]]);
  face(m.roof, [[x, eave, front], [x, eave, back], [r, g.H, g.cz]]);
  for (const zz of [front, back]) box(m.roof, 0, eave, zz, g.W - .1, .12, .1);
  for (const xx of [-x, x]) box(m.roof, xx, eave, g.cz, .1, .12, g.D - .8);
}

function flatRoof(m, g) {
  box(m.roof, 0, g.wallTop + .065, g.cz, g.bw + .4, .13, g.bd + .4);
  const y = g.wallTop + .14;
  for (const s of [-1, 1]) {
    box(m.parapet, s * (g.bw / 2 + .2), y, g.cz, .1, .28, g.bd + .5);
    box(m.parapet, 0, y, g.cz + s * (g.bd / 2 + .2), g.bw + .5, .28, .1);
  }
}

function signboard(m, key, y, z) {
  roundedBox(m.door, 0, y, z, 1.8, .75, .09, .017, soft);
  label(m, key, 0, y, z + .051, 1.7, .65);
}

function acUnit(m, g) {
  const x = g.bw * .25;
  local(x, g.back, 180, () => {
    for (const s of [-1, 1]) {
      box(m.metal, s * .29, 1.49, .1, .035, .035, .2);
      box(m.metal, s * .29, 1.63, .024, .035, .3, .035);
    }
    roundedBox(m.trim, 0, 1.76, .108, .82, .5, .16, .025, soft);
    cylinder(m.steel, -.18, 1.76, .197, .175, .016, { axis: 'z', seg: 10, res: 10 });
    cylinder(m.metal, -.18, 1.76, .211, .046, .016, { axis: 'z', seg: 8, res: 10 });
    for (let i = -2; i <= 2; i++) box(m.metal, -.18, 1.76 + i * .052, .219, .28, .012, .012);
    for (let i = 0; i < 5; i++) box(m.metal, .22, 1.62 + i * .067, .198, .18, .013, .012);
    box(m.trim, .45, 1.5, .04, .025, .64, .04);
  });
}

function drainpipes(m, g) {
  const top = g.wallTop - .02;
  for (const x of [-g.bw / 2 + .12, g.bw / 2 - .12]) {
    cylinder(m.metal, x, (.12 + top) / 2, g.back - .056, .032, top - .12, { seg: 8, res: 10 });
    for (const y of [.4, top - .23]) box(m.steel, x, y, g.back - .04, .08, .035, .08);
    box(m.metal, x, .13, g.back - .084, .064, .06, .12);
  }
  box(m.metal, 0, top, g.back - .04, g.bw, .055, .08);
}

function bench(m, x, z, width = 1.05) {
  for (const s of [-1, 1]) {
    box(m.metal, x + s * width * .36, .2, z, .045, .4, .28);
    box(m.metal, x + s * width * .36, .56, z - .12, .035, .34, .035);
  }
  for (let i = 0; i < 3; i++) box(m.wood, x, .43, z - .09 + i * .09, width, .055, .075);
  for (const y of [.57, .72]) box(m.wood, x, y, z - .12, width, .1, .04);
}

function plant(m, x, z, scale = 1) {
  const r = .14 * scale, ph = .24 * scale;
  cylinder(m.pot, x, ph / 2, z, r, ph, { seg: 8, res: 10 });
  cylinder(m.pot, x, ph, z, r + .012, .035 * scale, { seg: 8, res: 10 });
  cylinder(m.soil, x, ph + .019 * scale, z, r - .02, .01, { seg: 8, res: 10 });
  box(m.wood, x, ph + .12 * scale, z, .02, .24 * scale, .02);
  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI * .72;
    roundedBox(m.leaf, x + Math.cos(angle) * .06 * scale, ph + (.17 + i * .06) * scale,
      z + Math.sin(angle) * .06 * scale, .23 * scale, .17 * scale, .19 * scale, .045, soft);
  }
}

function bin(m, x, z, second = false) {
  roundedBox(second ? m.sky : m.canopy, x, .24, z, .29, .48, .26, .025, soft);
  box(m.metal, x, .49, z, .31, .035, .28);
  box(m.mat, x, .41, z + .137, .13, .04, .012);
  label(m, 'recycle', x, .23, z + .138, .23, .09);
}

function roofServices(m, g) {
  if (!g.battery && !g.B) {
    // A compact rear-slope vent, kept below the original ridge.
    const z = g.back + .6, x = -.7;
    const surface = 3.18 + (g.H - 3.18) * (z - (g.cz - (g.D - .8) / 2)) / ((g.D - .8) / 2);
    cylinder(m.steel, x, surface + .05, z, .07, .2, { seg: 8, res: 10 });
    cylinder(m.metal, x, surface + .16, z, .12, .04, { seg: 8, res: 10 });
  } else {
    const roofTop = g.wallTop + .13, x = g.bw * .22, z = g.cz - g.bd * .16;
    box(m.steel, x, roofTop + .042, z, .64, .084, .44);
    box(m.metal, x, roofTop + .094, z, .7, .02, .5);
    for (let i = 0; i < 4; i++) box(m.metal, x - .24 + i * .16, roofTop + .063, z + .228, .065, .018, .014);
    if (g.battery && g.B) {
      const tx = -g.bw * .22, tz = g.cz - .25, bottom = g.wallTop + .13;
      for (const s of [-1, 1]) box(m.steel, tx + s * .15, bottom + .05, tz, .05, .1, .3);
      cylinder(m.trim, tx, bottom + .28, tz, .23, .36, { seg: 10, res: 10 });
      for (const yy of [bottom + .13, bottom + .43]) cylinder(m.steel, tx, yy, tz, .237, .024, { seg: 10, res: 10, caps: false });
      cylinder(m.metal, tx, bottom + .475, tz, .245, .03, { seg: 10, res: 10 });
    }
  }
}

function keyReturn(m, g) {
  const x = -.66, z = g.front + .07;
  box(m.door, x, .92, z, .25, .38, .14);
  box(m.metal, x, 1.125, z + .015, .29, .04, .19);
  box(m.mat, x, 1.04, z + .078, .16, .026, .016);
  label(m, 'return', x, .87, z + .077, .22, .115);
  box(m.brass, x + .087, .77, z + .083, .024, .024, .015);
}

function rental(m, g) {
  const canopyW = g.bw * .7, canopyZ = g.front + .45;
  box(m.canopy, 0, 2.465, canopyZ, canopyW, .13, 1);
  // Original standing sign remains at the wall above/behind the solid olive canopy.
  signboard(m, 'rental', 2.675, g.front + .1);
  for (const x of [-.45, -.27, -.09, .09, .27, .45].map(v => v * g.bw)) {
    box(m.trim, x, (.18 + g.wallTop) / 2, g.front + .06, .07, g.wallTop - .18, .07);
  }
  keyReturn(m, g);
  bench(m, g.bw / 2 - .78, g.front + .39);
  plant(m, -g.bw / 2 + .34, g.front + .42, 1.05);
  bin(m, -g.bw / 2 + .93, g.front + .3);
  box(m.canopy, 0, 2.36, g.D / 2 - .028, 2.45, .18, .04);
  label(m, 'rentalService', 0, 2.36, g.D / 2 - .004, 2.35, .16);
}

function terminal(m, g, side) {
  const x = side * g.bw * .426667, z = g.front + 1.05;
  box(m.stone, x, .05, z, .39, .1, .34);
  roundedBox(m.trim, x, .575, z, .35, .95, .3, .018, soft);
  box(m.door, x, .77, z + .157, .275, .25, .025);
  label(m, 'screen', x, .77, z + .173, .245, .205);
  for (let i = 0; i < 2; i++) {
    box(m.metal, x, .35 + i * .145, z + .155, .25, .092, .018);
    box(g.B ? m.sky : m.canopy, x, .35 + i * .145, z + .168, .18, .058, .012);
    box(m.brass, x + .085, .35 + i * .145, z + .179, .018, .03, .012);
  }
  label(m, side < 0 ? 'slotA' : 'slotB', x, 1.005, z + .156, .28, .09);
  box(m.metal, x, .14, z + .157, .23, .035, .015);
}

function battery(m, g) {
  // Width, depth, slab thickness, post thickness and variant-specific canopy height match the originals.
  box(m.canopy, 0, g.H - .065, g.D / 2 - 1.35, g.W, .13, 2.7);
  for (const s of [-1, 1]) box(m.post, s * (g.W / 2 - .1), (g.H - .13) / 2, g.D / 2 - .1, .1, g.H - .13, .1);
  const deck = g.wallTop + .13, underside = g.H - .13;
  for (const s of [-1, 1]) {
    const x = s * (g.bw / 2 - .15), z = g.front - .1;
    box(m.post, x, (deck + underside) / 2, z, .06, underside - deck, .06);
    box(m.metal, x, deck + .012, z, .12, .024, .13);
  }
  signboard(m, 'battery', 1.975, g.front + .12);
  terminal(m, g, -1); terminal(m, g, 1);
  bench(m, g.bw / 2 + .61, g.front + .7, .87);
  plant(m, -g.bw / 2 - .48, g.front + .61, .95);
  bin(m, -g.bw / 2 - .48, g.front + 1.25);
  if (g.B) bin(m, -g.bw / 2 - .48, g.front + 1.63, true);
  box(m.canopy, 0, g.H - .265, g.D / 2 - .035, 2.52, .31, .05);
  label(m, 'batteryService', 0, g.H - .265, g.D / 2 - .004, 2.4, .25);
}

export default async function make(row) {
  const batteryType = /-11-/.test(row.short || row.id), B = /-b-v1$/.test(row.short || row.id);
  const { w: W, d: D, h: H } = row;
  const g = { W, D, H, B, battery: batteryType, cz: batteryType ? -1.125 : -.35,
    bw: batteryType ? .75 * (W - 1.5) : W - .5,
    bd: D - (batteryType ? 2.75 : 1.2), wallTop: batteryType ? 2.48 : B ? 4.08 : 3.18 };
  g.front = g.cz + g.bd / 2; g.back = g.cz - g.bd / 2;
  if (row.entrance && (row.entrance.x !== 0 || row.entrance.nx !== 0 || row.entrance.nz !== 1)) {
    throw Error('T08 catalog approach must be centred and face +z');
  }
  // entrance.z is an approach marker beyond the complete canopy bounding box in these four catalog rows.
  // Preserve the measured doorway and open canopy instead of stretching the footprint or enclosing a forecourt.
  const materials = [], m = {};
  const mat = (key, name, color, extra = {}) => { m[key] = materials.length; materials.push({ name, color, ...extra }); };
  mat('wall', 'Original clear jade / warm cream render', batteryType ? (B ? [.84, .73, .535, 1] : [.8632, .7758, .6038, 1]) : (B ? [.286, .592, .478, 1] : [.3467, .624, .5583, 1]));
  mat('trim', 'Original cream painted joinery', [.9473, .8714, .7084, 1]);
  mat('parapet', 'Original cream parapet', [.8632, .7758, .6038, 1]);
  mat('stone', 'Golden stone plinth and steps', [.5776, .521, .4125, 1]);
  mat('roof', 'Original dark slate roof', [.1221, .1779, .2016, 1]);
  mat('canopy', 'Solid olive green canopy', B ? [.244, .352, .141, 1] : [.2831, .3663, .1812, 1]);
  mat('door', 'Dark saturated entrance and sign casing', B ? [.09, .193, .252, 1] : [.1384, .2623, .227, 1]);
  mat('post', 'Original slender timber canopy posts', [.6172, .402, .1651, 1]);
  mat('brass', 'Original warm brass fittings', [.6584, .4397, .147, 1]);
  mat('glass', 'Single clean flat original opaque jade glass pane', [.3467, .624, .5583, 1]);
  mat('inside', 'Warm interior recesses', srgb(PALETTE.cream));
  mat('curtain', 'Pale linen behind upper glazing', srgb(PALETTE.butter));
  mat('metal', 'Dark painted brackets, drainpipes and grilles', srgb(PALETTE.charcoal));
  mat('steel', 'Dull grey condenser and ventilators', srgb(PALETTE.steel));
  mat('wood', 'Shared oiled oak', [1, 1, 1, 1], { texture: 2 });
  mat('sign', 'Shared Korean neighbourhood sign atlas', [1, 1, 1, 1], { texture: 0 });
  mat('display', 'Maps, key racks and battery equipment behind glass', [1, 1, 1, 1], { texture: 1 });
  mat('pot', 'Terracotta plant pots', srgb(B ? PALETTE.clay : PALETTE.peach));
  mat('soil', 'Potting soil', srgb(WOODS.walnut.base.map(v => v * .42)));
  mat('leaf', 'Full green shrub foliage', srgb(PALETTE.sage.map((v, i) => v * [ .6, .73, .5 ][i])));
  mat('light', 'Warm doorway lamp', srgb(PALETTE.butter));
  mat('sky', 'Blue brochure and recycling details', srgb(PALETTE.sky));
  mat('butter', 'Yellow brochure and battery details', srgb(PALETTE.butter));
  mat('mat', 'Dark woven doormat and equipment slots', srgb(PALETTE.charcoal.map(v => v * .65)));

  const windows = batteryType
    ? [-1, 1].map((s, i) => ({ x: s * g.bw * .293333, z: g.front, y: 1.165, w: .88, h: 1.13, display: 2 + i }))
    : [-.36, -.18, .18, .36].map((v, i) => ({ x: v * g.bw, z: g.front, y: 1.38, w: g.bw * .12, h: 1.22, display: i % 2 }));
  if (!batteryType && B) for (const v of [-.29, 0, .29]) {
    windows.push({ x: v * g.bw, z: g.front, y: 3.52, w: 1.2, h: .46, clerestory: true });
  }
  const sideWindows = batteryType ? [] : [-.23, .23].map((v, i) => ({
    x: g.bw / 2, z: g.cz + v * g.bd, y: 1.5, w: .98, h: 1.1, angle: 90, display: i,
  }));
  const holes = windows.map(v => ({ lo: v.x - v.w / 2 + .065, hi: v.x + v.w / 2 - .065,
    y0: v.y - v.h / 2 + .065, y1: v.y + v.h / 2 - .065 }));
  holes.push({ lo: -.36, hi: .36, y0: .18, y1: 1.58 });
  const rearX = -g.bw * .25;
  box(m.stone, 0, .09, g.cz, g.bw + .15, .18, g.bd + .15);
  wall(m, 'z', g.front - .07, -g.bw / 2, g.bw / 2, g.wallTop, holes);
  wall(m, 'z', g.back + .07, -g.bw / 2, g.bw / 2, g.wallTop,
    [{ lo: rearX - .325, hi: rearX + .325, y0: .18, y1: 1.63 }]);
  for (const s of [-1, 1]) wall(m, 'x', s * (g.bw / 2 - .07), g.back + .14, g.front - .14, g.wallTop,
    s < 0 ? [] : sideWindows.map(v => ({ lo: v.z - v.w / 2 + .065, hi: v.z + v.w / 2 - .065,
      y0: v.y - v.h / 2 + .065, y1: v.y + v.h / 2 - .065 })));
  box(m.inside, 0, g.wallTop - .04, g.cz, g.bw - .28, .08, g.bd - .28);
  for (const win of [...windows, ...sideWindows]) window(m, win);
  door(m, 0, g.front, { original: !B });
  door(m, rearX, g.back, { rear: true });
  if (batteryType || B) flatRoof(m, g); else hipRoof(m, g);
  if (batteryType) battery(m, g); else rental(m, g);
  acUnit(m, g); drainpipes(m, g); roofServices(m, g);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
