// Thai / Vietnamese corner restaurants: original A hip, B roof room and L canopy.
import { allParts, box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';
import { SIGNS, LABELS, DISPLAYS, bundleTextures } from './_bundle-bld218-art.mjs';

const soft = { seg: 1, res: 10 };
const linear = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const rgba = (c, k = 1) => [...c.map(v => linear(v * k / 255)), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);

function atlas(mat, rect, size, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing);
  p.uvs = p.uvs.map((v, i) => i % 2 ? (rect[1] + v * rect[3]) / size[1] : (rect[0] + v * rect[2]) / size[0]);
  return p;
}

function local(x, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, 0, z] });
}

// Cut genuine window and doorway openings; keep the surrounding plaster flat.
function wall(mat, fixed, lo, hi, top, openings, side = false) {
  const levels = [...new Set([.18, top, ...openings.flatMap(o => [o.y - o.h / 2, o.y + o.h / 2])])].sort((a, b) => a - b);
  for (let i = 1; i < levels.length; i++) {
    const bottom = levels[i - 1], upper = levels[i];
    if (bottom < .179 || upper > top + .001) continue;
    const holes = openings.filter(o => o.y - o.h / 2 < upper && o.y + o.h / 2 > bottom).sort((a, b) => a.x - b.x);
    let cursor = lo;
    for (const o of [...holes, { x: hi, w: 0 }]) {
      const end = Math.min(hi, o.x - o.w / 2);
      if (end > cursor + .0001) {
        const c = (cursor + end) / 2, span = end - cursor;
        if (side) box(mat, fixed, (bottom + upper) / 2, c, .16, upper - bottom, span);
        else box(mat, c, (bottom + upper) / 2, fixed, span, upper - bottom, .16);
      }
      cursor = Math.max(cursor, o.x + o.w / 2);
    }
  }
}

function roofFace(material, points) {
  const a = points[1].map((v, i) => v - points[0][i]), b = points[2].map((v, i) => v - points[0][i]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const flip = n[1] < 0, length = Math.hypot(...n);
  n = n.map(v => v / length * (flip ? -1 : 1));
  const indices = points.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
  if (flip) for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  allParts().push({ material, positions: points.flat(), normals: points.flatMap(() => n),
    uvs: points.flatMap(p => [p[0] / 1.8, p[2] / 1.8]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } });
}

function hipRoof(g, m) {
  const x = g.W / 2 - .05, half = (g.bd + .4) / 2, ridge = 3.33;
  const fl = [-x, 2.63, g.cz + half], fr = [x, 2.63, g.cz + half];
  const bl = [-x, 2.63, g.cz - half], br = [x, 2.63, g.cz - half];
  const rl = [-x / 2, ridge, g.cz], rr = [x / 2, ridge, g.cz];
  for (const points of [[fl, fr, rr, rl], [br, bl, rl, rr], [bl, fl, rl], [fr, br, rr]]) roofFace(m.roof, points);
  for (const s of [-1, 1]) {
    box(m.slate, 0, 2.63, g.cz + s * half, 2 * x, .12, .10);
    box(m.slate, s * x, 2.63, g.cz, .10, .12, 2 * half);
  }
  // The chimney, rather than a taller replacement hip, defines A's catalog height.
  const cx = -.30 * g.bw, cz = g.cz - .20 * g.bd;
  box(m.chimney, cx, 3.075, cz, .25, .75, .30);
  box(m.trim, cx, g.H - .04, cz, .36, .08, .40);
  box(m.metal, cx, 3.40, cz + .155, .17, .055, .012);
  // A low kitchen exhaust hood follows the back slope without changing the hip or ridge.
  const vx = .96, vz = g.cz - .65, vy = 3.22;
  box(m.metal, vx, vy - .065, vz, .36, .035, .29);
  box(m.steel, vx, vy + .025, vz, .29, .15, .22);
  box(m.slate, vx, vy + .115, vz, .35, .03, .28);
  for (let i = 0; i < 4; i++) box(m.metal, vx, vy - .005 + i * .027, vz + .117, .21, .012, .014);
}

function terrace(g, m) {
  box(m.slate, g.cx, 4.195, g.cz, g.bw + .4, .13, g.bd + .4);
  for (const s of [-1, 1]) {
    box(m.wall, g.cx + s * (g.bw / 2 + .2), 4.27, g.cz, .1, .28, g.bd + .4);
    box(m.wall, g.cx, 4.27, g.cz + s * (g.bd / 2 + .2), g.bw + .3, .28, .1);
  }
  const x = g.cx - g.bw * .25, z = g.cz - g.bd * .20, w = g.bw * .36, d = g.bd * .55;
  box(m.stone, x, 4.22, z, w + .15, .16, d + .15);
  box(m.wall, x, 4.625, z, w, .65, d);
  prism(m.roof, m.slate, x, 4.95, z, w + .4, d + .4, .70, { ridge: 'x', slab: .06, uv: 1.8, res: 0 });
  for (const s of [-1, 1]) box(m.slate, x, 4.90, z + s * (d / 2 + .2), w + .4, .12, .09);
  roundedBox(m.slate, x, g.H - .0433, z, w + .4, .0866, .10, .015, soft);
  const f = z + d / 2;
  box(m.door, x + .24, 4.59, f + .018, .43, .56, .036);
  for (const s of [-1, 1]) box(m.trim, x + .24 + s * .24, 4.59, f + .03, .05, .62, .05);
  box(m.trim, x + .24, 4.895, f + .03, .53, .05, .05);
  box(m.brass, x + .38, 4.59, f + .055, .025, .09, .028);
  for (let i = 0; i < 4; i++) box(m.metal, x - .43, 4.48 + i * .08, f + .016, .30, .024, .032);
  // A low tank and a low, broad kitchen extract unit sit on the deck.
  const tx = g.right - .65, tz = g.back + .75;
  for (const s of [-1, 1]) box(m.metal, tx + s * .16, 4.31, tz, .055, .10, .32);
  cylinder(m.steel, tx, 4.57, tz, .24, .42, { seg: 10, res: 10 });
  for (const y of [4.39, 4.75]) cylinder(m.metal, tx, y, tz, .246, .025, { seg: 10, caps: false, res: 10 });
  cylinder(m.slate, tx, 4.815, tz, .255, .055, { seg: 10, res: 10 });
  box(m.steel, tx + .23, 4.40, tz, .075, .05, .05);
  box(m.steel, tx + .26, 4.34, tz, .035, .12, .035);
  box(m.steel, g.cx + .35, 4.36, g.cz + .35, .63, .20, .43);
  box(m.slate, g.cx + .35, 4.48, g.cz + .35, .70, .04, .50);
  for (let i = 0; i < 4; i++) box(m.metal, g.cx + .35, 4.30 + i * .04, g.cz + .575, .49, .014, .02);
}

function window(g, m, o, side = false) {
  const fixed = side ? g.right : g.front;
  local(side ? fixed : o.x, side ? o.x : fixed, side ? 90 : 0, () => {
    const t = .065;
    box(m.inside, 0, o.y, -.085, o.w, o.h, .025);
    box(m.glass, 0, o.y, .09, o.w, o.h, .016);
    atlas(m.display, DISPLAYS[o.upper ? 'curtain' : side ? 'dining' : g.thai ? 'thai' : 'viet'], [256, 256], 0, o.y, .103, o.w, o.h);
    for (const s of [-1, 1]) {
      box(m.trim, s * (o.w + t) / 2, o.y, .0975, t, o.h + 2 * t, .075);
      box(m.trim, 0, o.y + s * (o.h + t) / 2, .0975, o.w, t, .075);
    }
    box(m.trim, 0, o.y, .142, .035, o.h, .024);
    box(m.trim, 0, o.y - .0475, .142, o.w, .035, .024);
    box(m.trim, 0, o.y - o.h / 2 - .075, .105, o.w + .22, .07, .19);
  });
}

function canopy(g, m) {
  const y = g.B ? 2.215 : 2.015;
  if (g.B) {
    // Split the L without overlapping horizontal surfaces at its corner.
    box(m.canopy, g.cx, y, g.front + .725, g.bw + .45, .13, 1.20);
    box(m.canopy, g.cx - .175, y, g.front + .05, g.bw + .10, .13, .15);
    box(m.canopy, g.right + .20, y, g.cz, .65, .13, g.bd + .25);
    for (const x of [g.left - .125, g.right + .125]) box(m.wood, x, 1.075, g.front + 1.225, .10, 2.15, .10);
  } else box(m.canopy, 0, y, g.front + .43, g.bw + .20, .13, .90);
  const w = g.bw + (g.B ? .45 : .20), zf = g.front + (g.B ? 1.325 : .88);
  // A narrow striped apron supplements the unchanged solid canopy slab.
  box(m.canopy, g.cx, y - .083, zf - .018, w, .036, .028);
  for (let i = 0, n = Math.floor(w / .32); i < n; i += 2) decal(m.trim, g.cx - w / 2 + (i + .5) * w / n, y - .083, zf - .002, w / n, .035, '+z');
  const sy = g.B ? 2.705 : 2.545, sz = g.front + .395, bottom = sy - .375, canopyTop = y + .065;
  for (const s of [-1, 1]) {
    box(m.metal, g.cx + s * .55, (bottom + canopyTop) / 2, sz, .04, bottom - canopyTop, .04);
  }
  roundedBox(m.signBase, g.cx, sy, sz, 1.65, .75, .09, .012, soft);
  atlas(m.sign, SIGNS[(g.thai ? 'thai' : 'viet') + (g.B ? 'B' : 'A')], [512, 256], g.cx, sy, sz + .051, 1.60, .70);
}

function frontDoor(g, m, entrance, label) {
  const x = entrance.x, z = entrance.z, depth = z - g.front;
  for (const s of [-1, 1]) {
    box(m.wall, x + s * .405, .94, (z + g.front) / 2, .09, 1.52, depth);
    box(m.trim, x + s * .405, .94, z - .025, .09, 1.52, .09);
  }
  box(m.trim, x, 1.66, (z + g.front) / 2, .90, .08, depth);
  box(m.door, x, .88, z - .03, .72, 1.40, .06);
  box(m.glass, x, 1.60, z - .03, .72, .04, .06);
  for (const dx of [-.21, 0, .21]) box(m.brass, x + dx, .88, z + .009, .015, 1.20, .018);
  box(m.brass, x + .23, .95, z + .045, .032, .21, .055);
  box(m.brass, x, .30, z + .012, .62, .08, .018);
  label('open', x, 1.32, z + .025, .34, .128);
  const frontExtent = Math.min(g.D / 2 - .015, z + .21);
  box(m.stone, x, .04, (z - .13 + frontExtent) / 2, .96, .08, frontExtent - z + .13);
  box(m.stone, x, .115, z - .06, .90, .07, .28);
  box(m.stone, x, .165, (g.front + z) / 2, .80, .03, depth);
  box(m.mat, x, .156, z - .04, .64, .012, .22);
  box(m.metal, x, 1.755, z - .045, .22, .15, .14);
  box(m.light, x, 1.755, z + .032, .14, .09, .015);
  box(m.metal, x + .60, 1.70, g.front + .035, .29, .20, .07);
  label(g.B ? 'numberB' : 'numberA', x + .60, 1.70, g.front + .077, .265, .17);
  label('hours', x - .61, 1.82, g.front + .022, .35, .13);
}

function rearDoor(g, m, label) {
  const x = g.cx - g.bw * .29;
  local(x, g.back, 180, () => {
    box(m.door, 0, .905, .105, .65, 1.45, .06);
    for (const s of [-1, 1]) box(m.trim, s * .365, .965, .045, .08, 1.57, .08);
    box(m.trim, 0, 1.71, .045, .81, .08, .08);
    for (const dx of [-.19, 0, .19]) box(m.brass, dx, .905, .145, .015, 1.23, .014);
    box(m.brass, .22, .93, .165, .028, .18, .05);
    box(m.stone, 0, .05, .10, .87, .10, .22);
    box(m.trim, 0, .14, .055, .75, .08, .17);
    box(m.metal, 0, 1.84, .045, .24, .12, .09);
    box(m.light, 0, 1.83, .097, .16, .055, .014);
    label('rear', .77, 1.27, .018, .48, .18);
  });
}

function streetTable(g, m) {
  const x = g.cx - .32 * g.bw, z = g.front + .58;
  cylinder(m.wood, x, .06, z, .25, .12, { seg: 12, res: 10 });
  cylinder(m.wood, x, .38, z, .29, .58, { seg: 12, res: 10 });
  cylinder(m.wood, x, .675, z, .32, .05, { seg: 12, res: 10 });
  for (const y of [.18, .60]) cylinder(m.brass, x, y, z, .295, .02, { seg: 12, caps: false, res: 10 });
  for (const s of [-1, 1]) {
    const sx = x + s * .53;
    roundedBox(m.trim, sx, .375, z, .25, .09, .28, .018, soft);
    for (const dx of [-.085, .085]) for (const dz of [-.10, .10]) box(m.wood, sx + dx, .165, z + dz, .035, .33, .035);
    cylinder(m.trim, x + s * .13, .717, z + .02, .08, .025, { seg: 8, res: 10 });
    cylinder(g.thai ? m.clay : m.signBase, x + s * .13, .77, z + .02, .045, .08, { seg: 8, caps: false, res: 10 });
  }
  cylinder(m.brass, x, .76, z - .13, .06, .12, { seg: 8, res: 10 });
  box(m.wood, x, .84, z - .13, .065, .10, .02);
}

function plant(m, x, z, radius = .14, y = 0) {
  cylinder(m.clay, x, y + .12, z, radius, .24, { seg: 8, res: 10 });
  cylinder(m.clay, x, y + .245, z, radius * 1.07, .035, { seg: 8, caps: false, res: 10 });
  cylinder(m.soil, x, y + .258, z, radius * .9, .012, { seg: 8, res: 10 });
  box(m.leaf, x, y + .36, z, .023, .20, .023);
  for (const [dx, yy, dz, angle] of [[-.065, .37, 0, -30], [.065, .42, .02, 30], [0, .49, -.02, -12]]) {
    const center = [x + dx, y + yy, z + dz];
    transform(box(yy > .45 ? m.leafLight : m.leaf, ...center, .18, .07, .11), { rotZ: angle, about: center });
  }
}

function street(g, m, label) {
  const x = g.right - .54, z = g.front + .42;
  box(m.wood, x, .52, z, .51, .76, .07);
  label(g.thai ? 'thaiMenu' : 'vietMenu', x, .52, z + .042, .45, .69);
  for (const s of [-1, 1]) {
    box(m.wood, x + s * .19, .23, z + .04, .04, .46, .04);
    const leg = box(m.wood, x + s * .19, .23, z - .12, .04, .46, .04);
    transform(leg, { rotX: 16, about: [x + s * .19, .46, z - .12] });
    transform(leg, { move: [0, -leg.box.min[1], 0] });
  }
  plant(m, g.right - .12, g.front + .65);
  // Narrow bench along the blind left wall, inside the original overhang.
  const bx = g.left - .115, bz = g.cz + .25;
  for (const dx of [-.055, .055]) box(m.wood, bx + dx, .355, bz, .095, .05, .94);
  for (const y of [.53, .64]) box(m.wood, g.left - .025, y, bz, .045, .075, .94);
  for (const s of [-1, 1]) {
    box(m.metal, bx, .165, bz + s * .34, .17, .33, .055);
    box(m.metal, g.left - .025, .47, bz + s * .34, .035, .40, .04);
  }
  for (let i = 0; i < 2; i++) {
    const xx = g.cx + .56 + i * .39, zz = g.back - .10;
    box(i ? m.clay : m.signBase, xx, .24, zz, .30, .48, .18);
    box(m.metal, xx, .50, zz, .32, .04, .20);
    box(m.soil, xx, .43, zz - .098, .16, .045, .012);
    label('recycle', xx, .25, zz - .098, .24, .12, '-z');
  }
}

function services(g, m) {
  const x = g.right + .105, z = g.cz - .04 * g.bd, y = g.B ? 2.92 : 2.12;
  roundedBox(m.trim, x, y, z, .22, .40, .66, .022, soft);
  cylinder(m.metal, g.right + .223, y, z, .135, .016, { axis: 'x', seg: 10, res: 10 });
  cylinder(m.steel, g.right + .234, y, z, .05, .012, { axis: 'x', seg: 8, res: 10 });
  for (let i = -2; i <= 2; i++) box(m.steel, g.right + .239, y + i * .045, z, .012, .012, .25);
  for (const s of [-1, 1]) box(m.metal, g.right + .09, y - .225, z + s * .24, .25, .05, .05);
  box(m.trim, g.right + .018, y - .43, z - .25, .036, .55, .036);
  for (const xx of [g.left + .10, g.right - .10]) {
    const top = g.B ? 4.23 : 2.63, zz = g.back - .045;
    cylinder(m.metal, xx, (top + .10) / 2, zz, .027, top - .10, { seg: 8, res: 10 });
    box(m.metal, xx, .10, zz - .035, .054, .06, .12);
    box(m.metal, xx, top - .025, g.back - .125, .054, .05, .21);
    for (const yy of [.40, 1.55, ...(g.B ? [3.15] : [])]) box(m.steel, xx, yy, g.back - .025, .08, .035, .07);
  }
  box(m.metal, g.cx, g.B ? 4.22 : 2.62, g.back - .19, g.bw + .36, .055, .07);
}

function herbBoxes(g, m, windows) {
  for (const o of [windows[0], windows[2]]) {
    const z = g.front + .18;
    // The box sits directly beneath the original sill, on wall-fastened brackets.
    box(m.clay, o.x, 3.07, z, .68, .14, .23);
    box(m.soil, o.x, 3.145, z, .62, .012, .18);
    for (const s of [-1, 1]) box(m.metal, o.x + s * .23, 2.985, g.front + .09, .04, .03, .22);
    for (let i = -1; i <= 1; i++) {
      const x = o.x + i * .21;
      box(m.leaf, x, 3.205, z, .02, .12, .02);
      for (const s of [-1, 1]) {
        const c = [x + s * .04, 3.23 + s * .018, z];
        transform(box(s < 0 ? m.leaf : m.leafLight, ...c, .11, .05, .09), { rotZ: s * 24, about: c });
      }
      if (g.thai) box(m.chimney, x + .045, 3.205, z + .05, .035, .07, .035);
    }
  }
}

export default async function make(row) {
  const B = row.h > 4, thai = row.name.includes('태국');
  const g = { B, thai, W: row.w, D: row.d, H: row.h, cx: B ? -.1375 : 0,
    cz: B ? -.5375 : -.325, bw: row.w - (B ? .775 : .50), bd: row.d - (B ? 1.575 : 1.15) };
  g.front = g.cz + g.bd / 2; g.back = g.cz - g.bd / 2;
  g.left = g.cx - g.bw / 2; g.right = g.cx + g.bw / 2;
  const materials = [], m = {};
  const mat = (key, name, color, texture) => { m[key] = materials.length; materials.push({ name, color, ...(texture === undefined ? {} : { texture }) }); };
  mat('wall', 'Clear cream restaurant plaster', thai ? (B ? [.86, .735, .52, 1] : [.86316, .77582, .60383, 1]) : (B ? [.85, .755, .54, 1] : [.85, .78, .59, 1]));
  mat('trim', 'Original cream painted joinery', [.94731, .87137, .70838, 1]);
  mat('stone', 'Warm sandstone plinth and steps', [.57758, .521, .41254, 1]);
  mat('slate', 'Original dark slate roof edges and terrace', [.12214, .17789, .20156, 1]);
  mat('roof', 'Dark slate roof tiles', [1, 1, 1, 1], 3);
  mat('canopy', B ? 'Original deep terracotta canopy' : 'Original solid olive green canopy', B ? [.48515, .15896, .08866, 1] : [.28315, .36625, .18116, 1]);
  mat('door', 'Dark saturated restaurant doors', thai ? (B ? [.09, .235, .19, 1] : [.13843, .26225, .22697, 1]) : (B ? [.075, .20, .245, 1] : [.09, .25, .21, 1]));
  mat('glass', 'Original clean flat opaque jade glazing', [.34670, .62396, .55834, 1]);
  mat('wood', 'Oiled oak tables, stools and canopy posts', [1, 1, 1, 1], 2);
  mat('brass', 'Warm brass handles and table bands', [.65837, .43966, .14703, 1]);
  mat('metal', 'Charcoal brackets, rainwater pipes and fan grilles', rgba(PALETTE.charcoal, .85));
  mat('steel', 'Dull grey condenser and water tank', rgba(PALETTE.steel, .68));
  mat('clay', 'Terracotta pots and tea cups', rgba(PALETTE.clay, .92));
  mat('leaf', 'Fresh green culinary herbs', rgba(mix(PALETTE.sage, PALETTE.teal, .30), .69));
  mat('leafLight', 'Mint green herb tips', rgba(PALETTE.mint, .80));
  mat('soil', 'Potting soil and deep ventilation openings', rgba(WOODS.walnut.base, .37));
  mat('inside', 'Warm restaurant window reveals', rgba(PALETTE.butter));
  mat('light', 'Warm door lamp diffuser', rgba(PALETTE.butter));
  mat('mat', 'Woven dark entrance mat', rgba(PALETTE.charcoal));
  mat('chimney', 'Original terracotta chimney', [.50888, .28744, .20156, 1]);
  mat('signBase', 'Dark restaurant sign casing', thai && B ? rgba(WOODS.walnut.base, .72) : [.13843, .26225, .22697, 1]);
  mat('sign', 'Shared Korean restaurant signboard atlas', [1, 1, 1, 1], 0);
  mat('labels', 'Shared menu, hours and neighbourhood labels', [1, 1, 1, 1], 1);
  mat('display', 'Flat jade glazing with restaurant dishes and curtains behind it', [1, 1, 1, 1], 4);
  const label = (key, x, y, z, w, h, face = '+z') => atlas(m.labels, LABELS[key], [256, 256], x, y, z, w, h, face);
  const entrance = row.entrance;
  if (!entrance || entrance.nx !== 0 || entrance.nz !== 1) throw Error('C04 restaurant entrance must face +z');
  const top = B ? 4.13 : 2.63;
  const lower = [-.31, .30].map(v => ({ x: g.cx + g.bw * v, y: 1.155, w: g.bw * .24, h: 1.08 }));
  const upper = B ? [-.31, 0, .30].map(v => ({ x: g.cx + g.bw * v, y: 3.555, w: g.bw * .20, h: .62, upper: true })) : [];
  const side = [-.27, .22].map(v => ({ x: g.cz + g.bd * v, y: 1.14, w: .65, h: .85 }));
  box(m.stone, g.cx, .10, g.cz, g.bw + .15, .16, g.bd + .15);
  box(m.inside, g.cx, .19, g.cz, g.bw - .32, .02, g.bd - .32);
  wall(m.wall, g.front - .08, g.left, g.right, top, [...lower, ...upper, { x: entrance.x, y: .94, w: .72, h: 1.52 }]);
  wall(m.wall, g.back + .08, g.left, g.right, top, [{ x: g.cx - .29 * g.bw, y: .965, w: .67, h: 1.57 }]);
  wall(m.wall, g.right - .08, g.back + .16, g.front - .16, top, side, true);
  wall(m.wall, g.left + .08, g.back + .16, g.front - .16, top, [], true);
  box(m.wall, g.cx, top - .045, g.cz, g.bw - .32, .09, g.bd - .32);
  if (B) terrace(g, m); else hipRoof(g, m);
  for (const o of [...lower, ...upper]) window(g, m, o);
  for (const o of side) window(g, m, o, true);
  canopy(g, m); frontDoor(g, m, entrance, label); rearDoor(g, m, label);
  streetTable(g, m); street(g, m, label); services(g, m);
  if (B) herbBoxes(g, m, upper);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
