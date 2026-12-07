// Jewellery shops: measured original hip roof (A), terrace and gabled penthouse
// (B), 10 cm canopy posts, 65 mm window frames and 35 mm mullions.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import sharedTextures from './_bundle-bld077-art.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = c => [...c.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }), 1];
const soft = (m, x, y, z, w, h, d, r = .012) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10 });
const cyl = (m, x, y, z, r, h, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, h, { axis, seg, res: 10 });

function atlas(p, column, row, columns, rows) {
  p.uvs = p.uvs.map((v, i) => i % 2 ? (v + row) / rows : (v + column) / columns);
  return p;
}

function polygon(material, points, uv = 1.2) {
  const sub = (a, b) => a.map((v, k) => v - b[k]);
  const a = sub(points[1], points[0]), b = sub(points[2], points[0]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n) || 1; n = n.map(v => v / len);
  const indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: points.flat(), normals: points.flatMap(() => n), indices,
    uvs: points.flatMap(([x, y, z]) => [x / uv, (z + y * .3) / uv]),
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } };
  allParts().push(p);
  return p;
}

// A flat annulus gives tiny gold rings and necklace chains a readable open centre.
function ring(m, x, y, z, r, thickness, stretch = 1) {
  const positions = [], normals = [], uvs = [], indices = [], seg = 12;
  for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2;
    for (const radius of [r, r - thickness]) {
      positions.push(x + Math.cos(a) * radius, y + Math.sin(a) * radius * stretch, z);
      normals.push(0, 0, 1); uvs.push(i / seg, radius / r);
    }
    if (i < seg) { const k = i * 2; indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  allParts().push({ material: m, positions, normals, uvs, indices, decal: true,
    box: { min: [x - r, y - r * stretch, z - .001], max: [x + r, y + r * stretch, z + .001] } });
}

function jewel(m, x, y, z, r = .04) {
  const top = [x, y + r * 1.2, z], bottom = [x, y - r * 1.2, z];
  const rim = [[x - r, y, z], [x, y, z + r * .65], [x + r, y, z], [x, y, z - r * .65]];
  for (let i = 0; i < 4; i++) {
    polygon(m, [top, rim[i], rim[(i + 1) % 4]]);
    polygon(m, [bottom, rim[(i + 1) % 4], rim[i]]);
  }
}

export default async function make(row) {
  const tall = row.h > 4, cx = tall ? -.1375 : 0;
  const front = tall ? 1.1458 : 1.495, back = tall ? -2.2208 : -2.125;
  const wallW = tall ? 6.16 : 5.5, left = cx - wallW / 2, right = cx + wallW / 2;
  const wallD = front - back, cz = (front + back) / 2, top = tall ? 4.13 : 2.63;
  const ex = row.entrance.x, ez = row.entrance.z, canopyBottom = tall ? 2.15 : 1.95;
  const materials = [];
  const solid = (name, color) => materials.push({ name, color: linear(color) }) - 1;
  const textured = (name, texture, color) => materials.push({ name, texture, ...(color ? { color } : {}) }) - 1;
  const M = {
    wall: solid('Clear warm painted render', tall ? P.peach : P.butter),
    trim: solid('Ivory limestone surrounds', P.ivory),
    paint: solid('Jewellery shop painted joinery', tall ? P.navy : P.teal),
    awning: solid('Original canopy colour', tall ? P.clay : P.sage),
    brass: solid('Matte gold fittings and jewellery', P.brass),
    dark: solid('Charcoal fan grilles and lamp mounts', P.charcoal),
    metal: solid('Warm grey rainwater pipes', P.warmGrey),
    leaf: solid('Sage and teal foliage', mix(P.sage, P.teal, .4).map(v => v * .72)),
    pot: solid('Terracotta plant pots', P.clay),
    gem: solid('Turquoise jewellery', P.teal),
    rose: solid('Rose gemstones', P.blush),
    light: solid('Warm shop lamps', P.butter),
    soil: solid('Potting earth', P.charcoal.map(v => v * .65)),
    roofEdge: solid('Original slate gutters and ridge', P.navy.map(v => v * .75)),
    wood: textured('Oak bench and display shelves', 0),
    roof: textured('Slate roof tiles', 1),
    sign: textured('Shared Korean jewellery signs', 2),
    label: textured('Shared neighbourhood labels', 3),
    brick: textured('Warm brick foundation', 4),
    glass: materials.push({ name: 'Original clean flat jade glass', color: [.347, .624, .558, 1] }) - 1,
    clear: materials.push({ name: 'Clear protective jewellery display glazing', color: [.347, .624, .558, .12], alpha: 'blend' }) - 1,
  };
  const label = (cell, x, y, z, w, h, facing = '+z') => atlas(decal(M.label, x, y, z, w, h, facing), cell % 2, Math.floor(cell / 2), 2, 4);

  // Original masonry block and narrow foundation, with no surrounding paving.
  box(M.brick, cx, .1, cz, wallW + .15, .16, wallD + .15);
  box(M.wall, cx, (.18 + top) / 2, cz, wallW, top - .18, wallD);
  for (const z of [front + .014, back - .014]) box(M.trim, cx, .235, z, wallW, .09, .028);
  for (const x of [left + .05, right - .05]) for (const z of [front + .02, back - .02]) {
    box(M.trim, x, (.18 + top) / 2, z, .075, top - .18, .04);
  }

  if (!tall) {
    // The original four hip slopes and half-width ridge, not a full gable.
    const a = [-2.95, 2.63, 1.695], b = [2.95, 2.63, 1.695];
    const c = [2.95, 2.63, -2.325], d = [-2.95, 2.63, -2.325];
    const l = [-1.475, row.h, -.315], r = [1.475, row.h, -.315];
    polygon(M.roof, [a, b, r, l]); polygon(M.roof, [c, d, l, r]);
    polygon(M.roof, [b, c, r]); polygon(M.roof, [d, a, l]);
    for (const z of [-2.325, 1.695]) box(M.roofEdge, 0, 2.63, z, 5.9, .12, .1);
    for (const x of [-2.95, 2.95]) box(M.roofEdge, x, 2.63, -.315, .1, .12, 4.02);
    // Small flashed vent lies on the back slope below the measured ridge.
    const vx = 1.45, vz = -1.65, vy = 2.63 + .7 * (1 - Math.abs(vz + .315) / 2.01);
    cyl(M.roofEdge, vx, vy + .02, vz, .13, .07);
    cyl(M.metal, vx, vy + .14, vz, .065, .24);
    cyl(M.roofEdge, vx, vy + .27, vz, .12, .035);
  } else {
    // Exact original terrace footprint, four parapets and offset rooftop room.
    box(M.roofEdge, cx, 4.195, cz, 6.56, .13, 3.7666);
    for (const x of [-3.4175, 3.1425]) box(M.wall, x, 4.27, cz, .1, .28, 3.7666);
    for (const z of [-2.4208, 1.3458]) box(M.wall, cx, 4.27, z, 6.56, .28, .1);
    for (const x of [-3.4175, 3.1425]) box(M.trim, x, 4.402, cz, .1, .016, 3.7666);
    for (const z of [-2.4208, 1.3458]) box(M.trim, cx, 4.402, z, 6.56, .016, .1);
    const px = -1.6775, pz = -1.21082, pw = 2.2176, pd = 1.8516;
    box(M.brick, px, 4.22, pz, pw + .15, .16, pd + .15);
    box(M.wall, px, 4.625, pz, pw, .65, pd);
    const x0 = -2.9863, x1 = -.3687, z0 = -2.33664, z1 = -.08501;
    const a = [x0, 4.95, z0], b = [x1, 4.95, z0], c = [x1, 4.95, z1], d = [x0, 4.95, z1];
    const l = [x0, 5.65, pz], r = [x1, 5.65, pz];
    polygon(M.roof, [a, l, r, b]); polygon(M.roof, [d, c, r, l]);
    polygon(M.roofEdge, [[x0, 4.85, z0], [x0, 4.85, z1], d, l, a]);
    polygon(M.roofEdge, [[x1, 4.85, z1], [x1, 4.85, z0], b, r, c]);
    for (const z of [z0, z1]) box(M.roofEdge, px, 4.9, z, 2.6176, .12, .09);
    // Six-sided original ridge cap reaches the exact catalog maximum y.
    cyl(M.roofEdge, px, row.h - .05, pz, .05, 2.6176, 'x', 6);
    box(M.trim, px, 4.63, -.264, .54, .35, .042);
    box(M.glass, px, 4.63, -.234, .41, .23, .018);
    box(M.paint, px, 4.63, -.219, .025, .23, .012);
    // Modest tank and vents stay lower than the existing rooftop landmark.
    const tx = 1.65, tz = -1.48;
    for (const dx of [-.19, .19]) box(M.metal, tx + dx, 4.34, tz, .045, .16, .38);
    cyl(M.metal, tx, 4.65, tz, .27, .48, 'y', 10);
    for (const y of [4.47, 4.81]) cyl(M.trim, tx, y, tz, .275, .03, 'y', 10);
    cyl(M.paint, tx, 4.91, tz, .29, .05, 'y', 10);
    for (const x of [.70, 2.40]) {
      cyl(M.metal, x, 4.45, -.42, .065, .38);
      cyl(M.roofEdge, x, 4.66, -.42, .12, .045);
    }
    box(M.trim, cx, 2.97, front + .019, wallW, .065, .038);
    box(M.trim, right - .48, 2.70, front + .035, .68, .28, .07);
    label(3, right - .48, 2.70, front + .076, .63, .235);
  }

  // Canopy slabs, including B's original side return and 10 cm square posts.
  const canopyW = tall ? 6.61 : 5.7, canopyDepth = tall ? 1.35 : .9;
  const canopyFront = row.d / 2, canopyZ = canopyFront - canopyDepth / 2;
  box(M.awning, cx, canopyBottom + .065, canopyZ, canopyW, .13, canopyDepth);
  const stripeCount = tall ? 20 : 18;
  for (let i = 0; i < stripeCount; i++) {
    const x = cx - canopyW / 2 + (i + .5) * canopyW / stripeCount;
    box(M.trim, x, canopyBottom + .133, canopyZ, .115, .006, canopyDepth - .018);
  }
  if (tall) {
    box(M.awning, 3.1425, 2.215, cz, .65, .13, 3.6166);
    for (const x of [-3.3425, 3.0675]) {
      box(M.wood, x, 1.075, 2.3708, .1, 2.15, .1);
      box(M.paint, x, .10, 2.3708, .108, .20, .108);
      box(M.brass, x, 2.105, 2.3708, .21, .08, .12);
    }
    box(M.wood, cx, 2.108, 2.3708, 6.51, .084, .065);
  } else {
    for (const x of [-2.35, 2.35]) {
      box(M.paint, x, 1.91, front + .07, .04, .16, .14);
      transform(box(M.paint, x, 1.82, front + .27, .04, .04, .5), { rotX: -24, about: [x, 1.82, front + .27] });
    }
  }

  // Sign in its original place, with brackets back to the wall and canopy.
  const sy = tall ? 2.705 : 2.545, sz = tall ? 1.5408 : 1.89;
  soft(M.paint, cx, sy, sz, 1.65, .75, .09, .016);
  atlas(decal(M.sign, cx, sy, sz + .049, 1.58, .68, '+z'), tall ? 1 : 0, 0, 2, 1);
  for (const dx of [-.56, .56]) {
    box(M.paint, cx + dx, sy - .20, (front + sz) / 2, .04, .04, sz - front);
    box(M.paint, cx + dx, (canopyBottom + .13 + sy - .375) / 2, sz, .04, sy - .375 - canopyBottom - .13, .04);
  }

  function display(x, y, z, type) {
    box(M.wood, x, y, z, .37, .045, .09);
    if (type === 0) {
      soft(M.roofEdge, x, y + .135, z, .22, .24, .055, .012);
      box(M.roofEdge, x, y + .275, z, .095, .075, .045);
      ring(M.brass, x, y + .17, z + .032, .079, .012, 1.12);
      jewel(tall ? M.rose : M.gem, x, y + .08, z + .044, .029);
    } else {
      soft(M.trim, x, y + .09, z, .25, .14, .06, .01);
      ring(M.brass, x - .045, y + .13, z + .035, .046, .012);
      ring(M.brass, x + .061, y + .087, z + .035, .038, .011);
      jewel(M.gem, x - .045, y + .174, z + .045, .021);
    }
  }

  function windowAt(x, y, z, w, h, facing = '+z', goods = false, curtains = false) {
    const start = allParts().length, b = y - h / 2;
    // Keep the original full opaque jade pane as the clean, flat backdrop.
    box(M.glass, 0, y, .073, w, h, .036);
    for (const dx of [-1, 1]) box(M.trim, dx * (w / 2 + .0325), y, .041, .065, h + .13, .075);
    for (const dy of [-1, 1]) box(M.trim, 0, y + dy * (h / 2 + .0325), .041, w, .065, .075);
    box(M.trim, 0, b - .07, .105, w + .22, .07, .19);
    if (goods) {
      // Recessed jewellery relief is enclosed by an additional complete clear
      // pane; nothing is painted on the original glass or coplanar with it.
      box(M.wood, 0, b + .055, .137, w - .04, .05, .09);
      display(-w * .24, b + .09, .138, 0);
      display(w * .24, b + .09, .138, 1);
      decal(M.clear, 0, y, .204, w, h, '+z');
      box(M.trim, 0, y, .221, .035, h, .024);
      box(M.trim, 0, y - h * .045, .221, w, .035, .024);
      box(M.paint, 0, y + h / 2 + .105, .075, w + .15, .10, .12);
      box(M.light, 0, y + h / 2 - .02, .17, w * .70, .024, .028);
    } else {
      box(M.trim, 0, y, .118, .035, h, .024);
      box(M.trim, 0, y - h * .045, .118, w, .035, .024);
      if (curtains) {
        for (const dx of [-1, 1]) box(M.trim, dx * (w / 2 - .045), y, .103, .055, h, .012);
        box(M.light, 0, y + h / 2 - .025, .105, w * .38, .035, .016);
      }
    }
    const rotY = facing === '+x' ? 90 : facing === '-z' ? 180 : 0;
    for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, 0, z] });
  }
  const windowXs = tall ? [-2.0471, 1.7105] : [-1.705, 1.65];
  for (const x of windowXs) windowAt(x, 1.155, front, tall ? 1.4784 : 1.32, 1.08, '+z', true);
  for (const z of tall ? [-1.4465, .2032] : [-1.2924, .4814]) windowAt(right, 1.14, z, .65, .85, '+x', false, true);
  if (tall) for (const x of [-2.0471, cx, 1.7105]) windowAt(x, 3.555, front, 1.232, .62, '+z', false, true);

  // Comparison pass 2: B's workshop has side and rear details distinct from A.
  if (tall) {
    for (const x of windowXs) {
      box(M.pot, x, 3.125, front + .19, .70, .13, .20);
      box(M.trim, x, 3.19, front + .19, .74, .035, .22);
      for (const dx of [-.25, .25]) box(M.paint, x + dx, 3.09, front + .10, .035, .08, .20);
      for (const [i, dx] of [-.24, 0, .24].entries()) {
        box(M.leaf, x + dx, 3.275, front + .18, .024, .20, .024);
        box(M.leaf, x + dx, 3.28, front + .18, .13, .09, .10);
        cyl(i % 2 ? M.light : M.rose, x + dx, 3.36, front + .18, .054, .055);
      }
    }
    for (const x of [.30, 1.78]) windowAt(x, 3.35, back, .76, .60, '-z', false, true);
    box(M.trim, cx, 2.97, back - .019, wallW, .065, .038);
    for (const x of [left - .019, right + .019]) box(M.trim, x, 2.97, cz, .038, .065, wallD);
    box(M.trim, left - .03, 3.24, .28, .06, .30, .73);
    label(3, left - .066, 3.24, .28, .68, .25, '-x');
  } else {
    box(M.trim, -.78, 1.71, back - .027, .50, .31, .054);
    label(2, -.78, 1.71, back - .060, .45, .26, '-z');
  }
  // Small louvred service vent on the otherwise plain left wall.
  const ventY = tall ? 1.76 : 1.88, ventZ = -.65;
  box(M.trim, left - .025, ventY, ventZ, .05, .30, .52);
  box(M.dark, left - .055, ventY, ventZ, .018, .22, .43);
  for (let i = -2; i <= 2; i++) box(M.metal, left - .072, ventY + i * .042, ventZ, .018, .022, .42);

  // A narrow entry vestibule links the measured wall to the exact catalog door.
  const porchD = ez - front, porchZ = (ez + front) / 2;
  box(M.brick, ex, .09, porchZ, .88, .18, porchD);
  for (const side of [-1, 1]) {
    const x = ex + side * .4075;
    box(M.glass, x, .985, porchZ, .025, 1.43, porchD - .10);
    for (const y of [.215, 1.735]) box(M.paint, x, y, porchZ, .065, .065, porchD);
    for (const z of [front + .035, ez - .04]) box(M.trim, x, .985, z, .065, 1.61, .065);
  }
  box(M.trim, ex, 1.79, porchZ, .88, .09, porchD);
  // Door leaf's outside surface is precisely entrance.z, normal +z.
  box(M.paint, ex, .97, ez - .03, .72, 1.58, .06);
  box(M.glass, ex, 1.32, ez + .006, .56, .51, .012);
  for (const dx of [-.216, 0, .216]) box(M.brass, ex + dx, .59, ez + .009, .018, .63, .012);
  for (const dx of [-.19, .19]) box(M.brass, ex + dx, .98, ez + .038, .025, .10, .076);
  box(M.brass, ex, .99, ez + .083, .41, .025, .025);
  label(1, ex, 1.34, ez + .021, .29, .15);
  const stepEnd = row.d / 2 - .025;
  box(M.trim, ex, .04, (ez + stepEnd) / 2, 1.04, .08, stepEnd - ez);
  box(M.trim, ex, .11, ez + .015, .90, .06, .10);
  // Door lamp, mailbox and number plate connect directly to the entry jambs.
  box(M.dark, ex + .48, 1.61, ez - .035, .12, .23, .10);
  soft(M.light, ex + .48, 1.61, ez + .033, .09, .15, .045, .008);
  box(M.paint, ex + .48, 1.73, ez, .18, .035, .17);
  box(M.trim, ex - .49, 1.52, ez - .035, .26, .17, .08);
  label(tall ? 7 : 0, ex - .49, 1.52, ez + .011, .245, .15);
  box(M.paint, ex - .49, 1.10, ez - .035, .21, .26, .12);
  box(M.dark, ex - .49, 1.18, ez + .029, .15, .018, .008);

  // The original hanging rail and its three long panels become necklace cards.
  const railX = tall ? -2.1087 : -1.76, railZ = tall ? 1.7258 : 2.075;
  cyl(M.wood, railX, 1.45, railZ, .035, 1, 'x', 6);
  for (const dx of [-.43, .43]) box(M.paint, railX + dx, 1.45, (front + railZ) / 2, .035, .035, railZ - front);
  for (const dx of [-.3, 0, .3]) {
    box(M.brass, railX + dx, 1.385, railZ, .024, .135, .024);
    soft(M.trim, railX + dx, .97, railZ, .2, .7, .10, .01);
    ring(M.brass, railX + dx, 1.10, railZ + .056, .065, .009, 1.75);
    jewel(dx === 0 ? M.rose : M.gem, railX + dx, .98, railZ + .067, .035);
  }

  function plant(x, z, h = .26) {
    cyl(M.pot, x, h / 2, z, .13, h);
    cyl(M.trim, x, h - .022, z, .143, .04);
    cyl(M.soil, x, h + .004, z, .118, .016);
    box(M.leaf, x, h + .12, z, .022, .26, .022);
    for (const [dx, angle] of [[-.075, -28], [0, 4], [.075, 28]]) {
      transform(box(M.leaf, x + dx, h + .15, z, .10, .23, .08), { rotZ: angle, about: [x + dx, h + .15, z] });
    }
    cyl(M.rose, x, h + .29, z, .045, .045);
  }
  plant(left + .24, front + .58, .24);
  plant(right - .22, front + .58, .29);

  // A compact street bench sits beneath the right shop window.
  const bx = windowXs[1], bz = front + .56;
  for (const dx of [-.37, .37]) {
    box(M.paint, bx + dx, .19, bz, .055, .38, .28);
    box(M.paint, bx + dx, .52, bz - .10, .035, .36, .035);
  }
  for (const dz of [-.075, .075]) box(M.wood, bx, .405, bz + dz, 1.02, .055, .12);
  for (const y of [.57, .69]) box(M.wood, bx, y, bz - .10, 1.02, .075, .04);
  const binX = right - .65, binZ = front + .55;
  soft(M.paint, binX, .235, binZ, .26, .47, .24, .012);
  box(M.trim, binX, .48, binZ, .28, .045, .26);
  box(M.dark, binX, .413, binZ + .128, .16, .025, .012);
  label(4, binX, .28, binZ + .127, .21, .13);

  // Original rear service door, refined without changing its size or position.
  const rearX = tall ? -1.9239 : -1.595;
  box(M.trim, rearX, .965, back - .04, .81, 1.57, .08);
  box(M.paint, rearX, .905, back - .105, .65, 1.45, .06);
  for (const dx of [-.195, 0, .195]) box(M.brass, rearX + dx, .905, back - .144, .018, 1.25, .012);
  cyl(M.brass, rearX - .18, .92, back - .18, .025, .04, 'z');
  label(5, rearX, 1.47, back - .141, .43, .19, '-z');
  box(M.dark, rearX, 1.94, back - .035, .15, .22, .07);
  soft(M.light, rearX, 1.94, back - .084, .11, .15, .035, .008);
  box(M.paint, rearX, 2.06, back - .075, .22, .035, .15);

  // Rear-mounted AC with supporting brackets, a fan grille and pipework.
  const acX = cx + wallW * .32, acY = tall ? 2.08 : 1.55;
  soft(M.trim, acX, acY, back - .09, .65, .43, .18, .012);
  cyl(M.dark, acX - .12, acY, back - .188, .145, .018, 'z', 10);
  cyl(M.metal, acX - .12, acY, back - .202, .118, .018, 'z', 10);
  for (const dx of [-.073, 0, .073]) box(M.trim, acX - .12 + dx, acY, back - .216, .014, .25, .012);
  for (const dy of [-.12, -.04, .04, .12]) box(M.metal, acX + .19, acY + dy, back - .186, .16, .02, .012);
  for (const dx of [-.23, .23]) box(M.metal, acX + dx, acY - .25, back - .08, .045, .07, .18);
  cyl(M.trim, acX + .35, acY - .30, back - .055, .022, .60);
  cyl(M.trim, acX + .22, acY - .57, back - .055, .022, .26, 'x');
  // Drainpipe joins the back gutter. Its clamps touch the masonry.
  const pipeX = left + .11, pipeZ = back - .07;
  cyl(M.metal, pipeX, (top + .10) / 2, pipeZ, .032, top - .10);
  for (const y of [.35, 1.4, top - .25]) box(M.paint, pipeX, y, back - .04, .09, .045, .08);
  cyl(M.metal, pipeX, top - .08, pipeZ + .055, .032, .17, 'z');
  cyl(M.metal, pipeX, .12, pipeZ - .015, .032, .10, 'z');

  // Comparison pass 1: the original solid wall block and attached trim make
  // the default 0.55 bake too dark. Keep the colours and use the requested bake.
  return { materials, textures: await sharedTextures(), bake: { strength: .15 } };
}
