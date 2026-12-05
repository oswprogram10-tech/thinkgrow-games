import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { textures } from './_bundle-bld430-art.mjs';
import { local, atlas, roof, leaf, ring, exactBounds } from './_bundle-bld430-geometry.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 20 };
const tube = (m, x, y, z, r, h, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, h, { axis, seg, res: 20 });

function palette(kind) {
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => M[key] = materials.push({ name, color, ...extra }) - 1;
  add('wall', 'Original clear terracotta or golden ochre masonry', kind === 1 || kind === 3 ? [.65837, .43966, .14703, 1] : [.50888, .28744, .20156, 1]);
  add('trim', 'Original warm cream frames and thin masonry belts', [.94731, .87137, .70838, 1]);
  add('parapet', 'Original cream eaves parapet', [.86316, .77582, .60383, 1]);
  add('stone', 'Original warm taupe foundation and steps', [.57758, .521, .41254, 1]);
  add('slate', 'Original smooth dark slate roof, ridge and gable ends', [.12214, .17789, .20156, 1]);
  add('hoist', 'Original dark wood projecting hoist beam', [.31399, .13563, .06301, 1]);
  add('glass', 'Original clean flat opaque jade glass', [.34670, .62396, .55834, 1]);
  add('door', 'Original dark saturated green door and solid jambs', [.13843, .26225, .22697, 1]);
  add('brass', 'Original fine brass door inlays and fittings', [.61721, .40198, .16513, 1]);
  add('accent', 'Individual household painted accents', [[.10, .29, .23, 1], [.43, .19, .10, 1], [.12, .25, .36, 1], [.27, .33, .12, 1]][kind]);
  add('iron', 'Dark matte iron brackets and lanterns', rgba(P.charcoal, .38));
  add('steel', 'Soft grey service fittings', rgba(P.steel, .50));
  add('pipe', 'Blue grey rainwater pipes', rgba(P.teal, .46));
  add('linen', 'Ivory curtains inside the window frames', rgba(P.cream, .94));
  add('cloth', 'Individual household towels and books', rgba([P.peach, P.mint, P.blush, P.sky][kind], .9));
  add('lamp', 'Warm door lantern glass', rgba(P.butter));
  add('pot', 'Natural terracotta planters', rgba(P.clay, .66));
  add('soil', 'Potting soil and ventilation recesses', rgba(WOODS.walnut.base, .19));
  add('leaf', 'Fresh green foliage', [.14, .34, .10, 1]);
  add('leafLight', 'Sunlit sage foliage', [.29, .46, .15, 1]);
  add('flower', 'Warm individual household flowers', rgba(kind % 2 ? P.peach : P.blush));
  add('sign', 'Shared Korean canal house name atlas', [1, 1, 1, 1], { texture: 0 });
  add('labels', 'Shared Korean address and household labels', [1, 1, 1, 1], { texture: 1 });
  add('wood', 'Shared warm oak bench timber', [1, .92, .77, 1], { texture: 2 });
  return { materials, M };
}

function form(row, kind) {
  const w = row.w - .50, half = w / 2, twin = kind === 3;
  const gables = twin ? [-1.17, 1.17].map(x => ({ x, w: 2.25, roofW: 2.15 })) : [{ x: 0, w, roofW: w - .10 }];
  const profile = kind === 1 ? [[1, 4.77], [.86, 5.13], [.60, 5.49], [.42, 5.85], [.27, 6.21]]
    : kind === 2 ? [[1, 5.01], [.55, 5.61], [.42, 6.21]]
      : [[1, 4.86], [.80, 5.31], [.58, 5.76], [.35, 6.21]];
  return { w, half, twin, gables, profile, front: 1.775, back: -2.125, z: -.175,
    windowX: w * .28, frontPaneW: Math.min(.64, w * .19), marker: row.entrance.z,
    doorFront: Math.min(row.entrance.z, row.d / 2) - .065 };
}

function structure(M, row, f) {
  box(M.stone, 0, .10, f.z, f.w + .15, .16, 4.05);
  // Four solid walls are retained, including the originally unfenestrated rear
  // upper storeys. No new cutaway or large pavement plate is introduced.
  box(M.wall, 0, 2.38, f.z, f.w, 4.40, 3.90);
  box(M.slate, 0, 4.645, f.z, f.w + .40, .13, 4.30);
  for (const s of [-1, 1]) {
    box(M.parapet, s * (row.w / 2 - .05), 4.72, f.z, .10, .28, 4.30);
    box(M.parapet, 0, 4.72, f.z + s * 2.15, row.w - .10, .28, .10);
  }
  for (const g of f.gables) {
    roof(M.slate, g.x, g.roofW);
    tube(M.slate, g.x, 5.775, f.z, .05, 4.05, 'z', 6);
    for (const s of [-1, 1]) box(M.slate, g.x + s * g.roofW / 2, 4.50, f.z, .09, .12, 4.05);
    let bottom = 4.40;
    for (const [scale, top] of f.profile) {
      const width = g.w * scale;
      // Adjacent bands meet at their edges, avoiding nested coplanar fronts.
      box(M.wall, g.x, (bottom + top) / 2, 1.865, width, top - bottom, .19);
      box(M.trim, g.x, bottom + .0275, 1.975, width + .06, .055, .12);
      bottom = top;
    }
    const beamY = row.h - .06 * Math.sin(Math.PI / 3);
    tube(M.hoist, g.x, beamY, 2.125, .06, .50, 'z', 6);
    box(M.iron, g.x, beamY - .09, 2.29, .018, .13, .018);
    ring(M.iron, g.x, beamY - .16, 2.29);
  }
  for (const y of [1.485, 2.985, 4.385]) box(M.trim, 0, y, 1.885, f.w, .07, .09);
}

function window(M, x, y, z, angle, paneW, paneH, scene = 0) {
  local(x, y, z, angle, () => {
    const edge = .065, w = paneW + edge * 2, h = paneH + edge * 2;
    for (const s of [-1, 1]) {
      box(M.trim, s * (paneW / 2 + edge / 2), 0, .030, edge, h, .075);
      box(M.trim, 0, s * (paneH / 2 + edge / 2), .030, paneW, edge, .075);
    }
    decal(M.glass, 0, 0, .095, paneW, paneH, '+z');
    // Small curtain edges and silhouettes sit apart from the clean flat pane;
    // the central jade glass remains in the source colour and fully opaque.
    for (const s of [-1, 1]) decal(M.linen, s * (paneW / 2 - .025), .015, .099, .034, paneH - .04, '+z');
    if (scene === 1) {
      decal(M.wood, 0, -paneH / 2 + .035, .100, paneW - .07, .024, '+z');
      for (let i = 0; i < 3; i++) decal(i === 1 ? M.cloth : M.accent, -.13 + i * .10, -paneH / 2 + .115, .104,
        .048, .13 + i % 2 * .04, '+z');
    } else if (scene === 2) {
      decal(M.pot, paneW * .22, -paneH / 2 + .06, .100, .08, .10, '+z');
      decal(M.leaf, paneW * .22, -paneH / 2 + .15, .104, .13, .12, '+z');
    }
    box(M.trim, 0, 0, .103, .035, paneH, .024);
    box(M.trim, 0, -.0475, .103, paneW, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .090, w + .09, .07, .19);
  });
}

function windows(M, f) {
  for (let level = 0; level < 3; level++) {
    const y = 1.1616666667 + level * 1.4666666667;
    for (const s of [-1, 1]) {
      window(M, s * f.windowX, y, f.front, 0, f.frontPaneW, .7333333333, level === 1 ? (s < 0 ? 1 : 2) : 0);
      for (const z of [-1.228, .878]) window(M, s * f.half, y - .0166666667, z, s * 90, .60, .70, level === 0 ? 2 : 0);
    }
  }
  for (const s of [-1, 1]) window(M, s * f.w * .25, 1.22, f.back, 180, f.frontPaneW, .65, s < 0 ? 1 : 2);
  for (const g of f.gables) window(M, g.x, 4.98, 1.95, 0, .40, .53);
}

function entrance(M, row, f, kind) {
  const x = row.entrance.x, front = f.doorFront, depth = front - f.front;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected canal house entrance normal');
  // The catalog marker is 0.10 m beyond its own footprint. The leaf and solid
  // dark passage are moved towards it as far as the exact footprint permits.
  for (const s of [-1, 1]) {
    box(M.door, x + s * .395, .89, f.front + depth / 2, .07, 1.42, depth);
    box(M.trim, x + s * .40, .94, front - .0275, .08, 1.52, .08);
  }
  box(M.door, x, 1.62, f.front + depth / 2, .72, .08, depth);
  box(M.door, x, .88, front - .03, .72, 1.40, .06);
  box(M.trim, x, 1.66, front - .0275, .72, .08, .08);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * .216, .88, front + .009, .018, 1.20, .012);
  box(M.brass, x + .216, .90, front + .036, .028, .15, .025);
  box(M.brass, x + .216, .90, front + .018, .028, .028, .043);
  box(M.brass, x, .30, front + .009, .64, .045, .012);
  box(M.stone, x, .045, 2.075, 1.04, .09, .60);
  box(M.trim, x, .135, 2.075, .90, .09, .48);
  box(M.iron, x, .183, front - .10, .58, .006, .16);
  box(M.slate, x, 1.785, 2.075, 1.14, .07, .60);
  for (const s of [-1, 1]) box(M.iron, x + s * .42, 1.735, 1.98, .035, .08, .41);
  roundedBox(M.accent, x, 2.035, f.front + .033, 1.49, .31, .066, .010, soft);
  atlas(M.sign, [0, kind * 48, 256, 48], x, 2.035, f.front + .070, 1.43, .268);
  box(M.accent, x - .61, 1.73, f.front + .028, .41, .16, .056);
  atlas(M.labels, [0, kind * 28, 256, 28], x - .61, 1.73, f.front + .060, .38, .125);
  lantern(M, x + .60, 1.68, f.front);
  roundedBox(M.accent, x - .59, .52, f.front + .065, .27, .26, .13, .012, soft);
  box(M.brass, x - .59, .595, f.front + .138, .21, .018, .012);
  atlas(M.labels, [0, 156, 256, 43], x - .59, .51, f.front + .135, .23, .08);
  box(M.steel, x + .52, 1.10, front - .025, .07, .15, .05);
  tube(M.brass, x + .52, 1.08, front + .007, .017, .015, 'z');
}

function lantern(M, x, y, wall) {
  box(M.iron, x, y + .05, wall + .027, .08, .20, .054);
  box(M.iron, x, y + .12, wall + .075, .03, .03, .12);
  box(M.lamp, x, y, wall + .108, .085, .13, .075);
  for (const s of [-1, 1]) box(M.iron, x, y + s * .077, wall + .108, .13, .024, .11);
}

function planter(M, x, y, wall, w = .56) {
  for (const s of [-1, 1]) box(M.iron, x + s * w * .33, y - .045, wall + .09, .025, .14, .18);
  box(M.pot, x, y, wall + .15, w, .13, .22);
  box(M.soil, x, y + .069, wall + .15, w - .05, .008, .17);
  for (let i = 0; i < 3; i++) {
    const xx = x - w * .32 + i * w * .32;
    leaf(i % 2 ? M.leafLight : M.leaf, xx, y + .14, wall + .15, .12, .10, .12);
    if (i !== 1) leaf(M.flower, xx, y + .225, wall + .17, .037, .03, .035);
  }
}

function pot(M, x, z, scale = 1) {
  tube(M.pot, x, .11 * scale, z, .12 * scale, .22 * scale);
  tube(M.pot, x, .225 * scale, z, .135 * scale, .03 * scale);
  tube(M.soil, x, .243 * scale, z, .11 * scale, .008 * scale);
  box(M.wood, x, .34 * scale, z, .018, .22 * scale, .018);
  leaf(M.leaf, x, .42 * scale, z, .17 * scale, .17 * scale, .14 * scale);
  leaf(M.leafLight, x + .055 * scale, .54 * scale, z, .12 * scale, .12 * scale, .11 * scale);
}

function bench(M, x, back, w = .76) {
  const z = back - .12;
  for (const s of [-1, 1]) {
    box(M.iron, x + s * w * .34, .18, z, .035, .36, .20);
    box(M.iron, x + s * w * .34, .44, z + .075, .03, .36, .03);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .375, z - .075 + i * .075, w, .045, .055, { uv: .8 });
  for (const y of [.48, .59]) box(M.wood, x, y, z + .075, w, .075, .03, { uv: .8 });
}

function bins(M, x, back) {
  local(x, 0, back, 180, () => {
    for (let i = 0; i < 2; i++) {
      const xx = i * .25;
      roundedBox(i ? M.slate : M.accent, xx, .205, .115, .22, .41, .22, .012, soft);
      box(M.iron, xx, .43, .115, .24, .04, .24);
      box(M.steel, xx, .36, .235, .10, .024, .014);
      atlas(M.labels, [i * 128, 116, 128, 32], xx, .235, .230, .19, .065);
    }
  });
}

function rack(M, x, z) {
  for (const dx of [-.19, .19]) {
    for (const dz of [-.12, .12]) box(M.iron, x + dx, .24, z + dz, .025, .48, .025);
    box(M.iron, x + dx, .49, z, .025, .025, .265);
    box(M.steel, x + dx, .014, z, .07, .028, .29);
  }
}

function aircon(M, x, y, back) {
  local(x, y, back, 180, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * .21, -.19, .105, .03, .03, .21);
      box(M.iron, s * .21, -.09, .015, .03, .22, .03);
    }
    roundedBox(M.trim, 0, 0, .11, .64, .30, .20, .012, soft);
    tube(M.soil, -.13, 0, .218, .105, .012, 'z', 10);
    for (let i = -2; i <= 2; i++) box(M.steel, -.13, i * .034, .230, .19, .011, .012);
    for (let i = 0; i < 3; i++) box(M.pipe, .20, -.075 + i * .072, .216, .10, .014, .012);
    box(M.pipe, .35, -.24, .025, .028, .42, .05);
  });
}

function drainpipe(M, x, back) {
  tube(M.pipe, x, 2.38, back - .07, .027, 4.36);
  tube(M.pipe, x, 4.56, back - .125, .027, .25, 'z');
  for (const y of [.36, 1.95, 3.70]) box(M.steel, x, y, back - .035, .075, .025, .095);
  box(M.pipe, x, .20, back - .105, .054, .054, .11);
}

function awning(M, x, y, wall) {
  local(x, y, wall, 0, () => {
    const slab = box(M.accent, 0, 0, .14, .87, .032, .30);
    transform(slab, { rotX: 12, about: [0, 0, .14] });
    for (const dx of [-.28, 0, .28]) {
      const stripe = box(M.linen, dx, .020, .14, .10, .005, .30);
      transform(stripe, { rotX: 12, about: [0, 0, .14] });
    }
    for (const s of [-1, 1]) box(M.iron, s * .30, -.06, .075, .025, .12, .15);
    box(M.accent, 0, -.031, .288, .87, .047, .025);
  });
}

function laundry(M, x, back, kind) {
  local(x, 2.62, back, 180, () => {
    for (const s of [-1, 1]) box(M.iron, s * .26, 0, .0675, .025, .035, .135);
    box(M.steel, 0, 0, .12, .64, .025, .025);
    for (const s of [-1, 1]) {
      const xx = s * .135, m = s < 0 ? M.linen : M.cloth;
      box(m, xx, -.125, .151, .19, .24, .014);
      box(m, xx, -.0125, .12, .19, .025, .075);
      for (const dx of [-.055, .055]) box(M.wood, xx + dx, .004, .125, .014, .035, .065);
      decal(s < 0 ? M.cloth : M.linen, xx, -.22, .162, .17, .015, '+z');
    }
  });
}

function details(M, row, f, kind) {
  planter(M, -f.windowX, 3.55, f.front, Math.min(.70, f.frontPaneW + .08));
  planter(M, f.windowX, 3.55, f.front, Math.min(.70, f.frontPaneW + .08));
  awning(M, kind % 2 ? -f.windowX : f.windowX, 3.22, f.front);
  pot(M, -f.half + .18, 2.15, .80);
  pot(M, f.half - .18, 2.12, .75);
  bench(M, 0, f.back, f.twin ? 1.10 : .73);
  bins(M, f.twin ? -1.82 : -.94, f.back);
  rack(M, f.twin ? 1.90 : 1.00, 2.17);
  for (const s of [-1, 1]) drainpipe(M, s * (f.half - .14), f.back);
  aircon(M, -f.w * .22, 2.48, f.back);
  if (f.twin) aircon(M, f.w * .22, 3.42, f.back);
  laundry(M, f.twin ? .28 : .54, f.back, kind);
  // Low vents stand directly on the unchanged rear roof slopes.
  for (const g of f.gables) {
    const x = g.x - g.roofW * .22, y = 5.75 - .44 * 1.20;
    tube(M.steel, x, y + .03, -1.62, .065, .27);
    tube(M.iron, x, y + .16, -1.62, .095, .024);
  }
  local(f.half, 2.18, -.175, 90, () => {
    box(M.accent, 0, 0, .028, .50, .30, .056);
    atlas(M.sign, [0, 198, 256, 56], 0, 0, .060, .46, .26);
    box(M.steel, 0, .178, .065, .55, .026, .16);
  });
}

export default async function make(row) {
  const match = row.short.match(/^model:glb-regional-canal-00([1-4])$/);
  if (!match) throw Error(`Unexpected canal-house row: ${row.short}`);
  const kind = +match[1] - 1, f = form(row, kind), { materials, M } = palette(kind);
  structure(M, row, f);
  windows(M, f);
  entrance(M, row, f, kind);
  details(M, row, f, kind);
  exactBounds(row);
  return { materials, textures: await textures(), bake: { strength: .15 } };
}
