import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { original, components, planes, bounds } from './_bundle-bld437-source.mjs';
import { nordicTextures } from './_bundle-bld437-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const middle = p => p.box.min.map((v, k) => (v + p.box.max[k]) / 2);
const size = p => p.box.max.map((v, k) => v - p.box.min[k]);
const soft = { seg: 1, res: 20 };
const tube = (m, x, y, z, r, length, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, length, { axis, seg, res: 20 });

function local(x, y, z, angle, fn) {
  const first = allParts().length;
  fn();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(m, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(m, x, y, z, w, h, facing), [u, v, a, b] = rect;
  p.uvs = p.uvs.map((q, i) => ((i % 2 ? v : u) + q * (i % 2 ? b : a)) / 256);
  return p;
}

function foliage(m, x, y, z, w, h, d) {
  const points = [[0, h / 2, 0], [0, -h / 2, 0], [-w / 2, 0, 0], [0, 0, d / 2], [w / 2, 0, 0], [0, 0, -d / 2]];
  const positions = points.flatMap(p => [x + p[0], y + p[1], z + p[2]]);
  const normals = [[0, 1, 0], [0, -1, 0], [-1, 0, 0], [0, 0, 1], [1, 0, 0], [0, 0, -1]].flat();
  const indices = [0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 2, 5, 1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 2];
  allParts().push({ material: m, positions, normals, uvs: Array(12).fill(0), indices, box: bounds(positions) });
}

function palette(kind) {
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => M[key] = materials.push({ name, color, ...extra }) - 1;
  const accents = [[.075, .255, .18, 1], [.055, .15, .29, 1], [.055, .245, .225, 1], [.055, .205, .25, 1]];
  const walls = [[.385, .094, .061, 1], [.94, .86, .68, 1], [.65, .422, .165, 1], [.68, .455, .155, 1]];
  add('wall', 'Clear original red, cream, or ochre timber wall colour', walls[kind - 1]);
  add('trim', 'Original warm cream frames and sills', [.94731, .87137, .70838, 1]);
  add('stone', 'Original warm taupe foundations and steps', [.57758, .521, .41254, 1]);
  add('roof', 'Original smooth dark slate roofs and slate gable ends', [.12214, .17789, .20156, 1]);
  add('clayRoof', 'Original terracotta coastal wing roof and gable ends', [.48515, .15896, .08866, 1]);
  add('glass', 'Original clean flat opaque jade glazing', [.3467, .62396, .55834, 1]);
  add('batten', 'Original narrow golden timber battens and deck', [.61721, .40198, .16513, 1]);
  add('post', 'Original walnut porch and deck posts', [.31399, .13563, .06301, 1]);
  add('door', 'Individual saturated painted timber door and accents', accents[kind - 1]);
  add('brass', 'Original warm brass door fittings', [.65837, .43966, .14703, 1]);
  add('iron', 'Dark matte service brackets and lantern frames', rgba(P.charcoal, .34));
  add('steel', 'Grey fan grille and hardware', rgba(P.steel, .48));
  add('pipe', 'Muted copper wall drainpipes', rgba(P.clay, .48));
  add('cloth', 'Individual household curtains and soft furnishings', rgba([P.butter, P.lilac, P.peach, P.sky][kind - 1], .94));
  add('linen', 'Warm cream awning stripes and household linen', rgba(P.cream));
  add('lamp', 'Warm porch lantern panes', rgba(P.butter));
  add('pot', 'Warm terracotta planting containers', [.48515, .15896, .08866, 1]);
  add('soil', 'Deep brown potting soil', rgba(WOODS.walnut.base, .20));
  add('leaf', 'Saturated green household planting', rgba(P.sage, .40));
  add('leafLight', 'Fresh mint leaf tips', rgba(P.mint, .55));
  add('flower', 'Individual small garden flowers', rgba([P.blush, P.sky, P.butter, P.peach][kind - 1]));
  add('names', 'Shared Korean house-name atlas', [1, 1, 1, 1], { texture: 0 });
  add('labels', 'Shared Korean address and service-label atlas', [1, 1, 1, 1], { texture: 1 });
  add('wood', 'Shared fine natural pine grain on furniture', [1, 1, 1, 1], { texture: 2 });
  return { materials, M };
}

export function form(row, kind) {
  const cx = row.entrance.x, cz = kind === 4 ? -.4975 : kind === 3 ? -.44 : -.3775;
  return { cx, cz, front: cz + 1.6, back: cz - 1.6, left: cx - 1.8, right: cx + 1.8,
    eave: kind === 2 ? 3.18 : 2.23, porch: kind <= 2, deck: kind === 3,
    frontWindows: [cx - 1.008, cx + 1.008] };
}

function sourceStructure(M, source) {
  const panes = [], doors = [];
  for (const g of source) {
    let m;
    const c = g.color;
    if (g.sourceMaterial === 0) {
      m = c[0] > .94 ? M.trim : c[0] > .57 && c[0] < .59 ? M.stone : M.wall;
    } else if (g.sourceMaterial === 2) m = M.glass;
    else if (Math.abs(c[0] - .65837) < .0001) continue; // Replace isolated source knobs with attached handles.
    else if (Math.abs(c[0] - .61721) < .0001) m = M.batten;
    else if (Math.abs(c[0] - .31399) < .0001) m = M.post;
    else if (Math.abs(c[0] - .13843) < .0001) m = M.door;
    else if (c[0] > .4) m = M.clayRoof;
    else m = M.roof;

    for (const p of components(g)) {
      // Both original roof shades become one smooth flat colour, without a new tile texture.
      const split = [M.roof, M.clayRoof, M.wall].includes(m);
      for (const q of split ? planes(p) : [p]) allParts().push({ ...q, material: m });
      if (m === M.glass) panes.push(p);
      if (m === M.door) doors.push(p);
    }
  }
  return { panes, doors };
}

function windowDetails(M, pane, f, index, kind) {
  const c = middle(pane), d = size(pane), axis = d[0] < d[2] ? 0 : 2, across = axis === 0 ? 2 : 0;
  // Hidden source windows in the snow-house roof room and buried coastal
  // cross-wing remain present, without decorating surfaces inside another wall.
  if (c[1] > 3.2 || (kind === 4 && (axis === 0 && c[0] > .25 && c[0] < 1.6 || axis === 2 && c[2] > -1.3 && c[2] < 0))) return;
  const s = axis === 0 ? Math.sign(c[0] - f.cx) : c[2] > f.cz ? 1 : -1;
  const angle = axis === 0 ? s * 90 : s > 0 ? 0 : 180;
  c[axis] += s * d[axis] / 2;
  local(...c, angle, () => {
    // Thin illustrated silhouettes read as room contents behind unchanged,
    // clean flat glass; every layer has a separate depth below the source rails.
    for (const side of [-1, 1]) decal(M.cloth, side * (d[across] / 2 - .028), .01, .003, .044, d[1] - .025, '+z');
    if (index % 3 === 0) {
      decal(M.wood, 0, -d[1] / 2 + .12, .005, d[across] - .09, .026, '+z');
      for (let j = 0; j < 3; j++) decal(j % 2 ? M.cloth : M.door, -.17 + j * .075, -d[1] / 2 + .205, .008, .047, .13 + j % 2 * .03, '+z');
    } else {
      const x = d[across] * .21, y = -d[1] / 2;
      decal(M.pot, x, y + .075, .005, .075, .09, '+z');
      decal(M.leaf, x, y + .17, .008, .018, .12, '+z');
      foliage(M.leafLight, x + .025, y + .21, .009, .12, .11, .004);
    }
  });
}

function lantern(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.iron, 0, .025, .019, .07, .19, .038);
    box(M.iron, 0, .09, .075, .025, .025, .15);
    box(M.lamp, 0, -.025, .115, .10, .145, .09);
    for (const s of [-1, 1]) box(M.iron, 0, -.025 + s * .085, .115, .15, .025, .14);
    for (const s of [-1, 1]) box(M.iron, s * .05, -.025, .166, .012, .145, .012);
  });
}

function entrance(M, row, f, kind, doors) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected Nordic door direction');
  for (const door of doors) {
    const c = middle(door), d = size(door), z = door.box.max[2];
    if (c[1] > 2) continue; // The buried source roof-room door remains untouched.
    const hx = c[0] + d[0] * .29;
    box(M.brass, hx, c[1] + .02, z + .009, .043, .15, .018);
    box(M.brass, hx + .03, c[1] + .035, z + .025, .09, .025, .027);
    for (const yy of [c[1] - d[1] * .30, c[1] + d[1] * .30]) {
      box(M.brass, c[0] - d[0] / 2 + .028, yy, z + .008, .045, .032, .016);
    }
    lantern(M, c[0] + d[0] / 2 + .15, 1.43, z - .155);
    box(M.iron, c[0], .187, z + .10, d[0] - .06, .012, .18);
  }

  const signZ = f.porch ? row.d / 2 - .025 : f.front + .044;
  const signY = f.porch ? 1.59 : 2.07, signX = f.cx - (kind === 4 ? .15 : 0);
  const signW = f.porch ? 1.48 : kind === 4 ? 1.30 : 1.40;
  roundedBox(M.door, signX, signY, signZ, signW, f.porch ? .20 : .27, .034, .008, soft);
  atlas(M.names, [0, (kind - 1) * 64, 256, 64], signX, signY, signZ + .019,
    signW - .05, f.porch ? .168 : .228);
  if (!f.porch) {
    for (const x of [-.54, .54]) box(M.brass, signX + x, signY, signZ + .021, .016, .016, .008);
  }

  const plateX = f.cx - .57, plateZ = f.front + .058;
  roundedBox(M.door, plateX, 1.43, plateZ, .27, .14, .042, .008, soft);
  atlas(M.labels, [0, (kind - 1) * 32, 128, 32], plateX, 1.43, plateZ + .024, .25, .115);
  roundedBox(M.door, plateX, .88, f.front + .093, .25, .28, .15, .012, soft);
  box(M.brass, plateX, .95, f.front + .174, .18, .013, .013);
  atlas(M.labels, [128, (kind - 1) * 32, 128, 32], plateX, .82, f.front + .172, .21, .062);

  // Markers are 100 mm outside the catalog box. Keep the original doors and
  // porches, with a threshold/approach on the same x axis inside that box.
  if (f.porch) {
    box(M.stone, row.entrance.x, .035, row.d / 2 - .10, .87, .07, .20);
    box(M.trim, row.entrance.x, .112, row.d / 2 - .19, .84, .016, .15);
  } else if (kind === 4) {
    for (let j = 0; j < 2; j++) box(M.stone, row.entrance.x, .026, f.front + .66 + j * .35, .63, .052, .24);
  }
}

function pot(M, x, z, scale = 1, floor = 0, flowers = false) {
  tube(M.pot, x, floor + .12 * scale, z, .12 * scale, .24 * scale, 'y', 8);
  tube(M.pot, x, floor + .232 * scale, z, .135 * scale, .03 * scale, 'y', 8);
  tube(M.soil, x, floor + .25 * scale, z, .113 * scale, .008, 'y', 8);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4, xx = x + Math.cos(a) * .045 * scale, zz = z + Math.sin(a) * .045 * scale;
    foliage(i % 2 ? M.leafLight : M.leaf, xx, floor + (.37 + i % 2 * .045) * scale, zz, .20 * scale, .23 * scale, .18 * scale);
    if (flowers && i !== 1) foliage(M.flower, xx, floor + .50 * scale, zz, .06 * scale, .055 * scale, .055 * scale);
  }
}

function bench(M, x, z, width = .78, floor = 0) {
  for (const s of [-1, 1]) {
    box(M.iron, x + s * width * .34, floor + .18, z, .035, .36, .24);
    box(M.iron, x + s * width * .34, floor + .44, z - .10, .025, .36, .025);
  }
  for (const dz of [-.08, 0, .08]) box(M.wood, x, floor + .38, z + dz, width, .045, .067, { uv: .7 });
  for (const y of [.48, .59]) box(M.wood, x, floor + y, z - .11, width, .075, .03, { uv: .7 });
}

function flowerBox(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) box(M.iron, s * .22, -.04, .072, .027, .16, .144);
    box(M.door, 0, .025, .155, .59, .15, .17);
    box(M.brass, 0, .098, .155, .61, .025, .19);
    box(M.soil, 0, .108, .155, .54, .012, .13);
    for (const s of [-1, 0, 1]) {
      foliage(M.leaf, s * .17, .18, .155, .15, .16, .13);
      foliage(M.flower, s * .17, .26, .155, .055, .05, .06);
    }
  });
}

function slimHerbBox(M, x, y, z, angle = 0) {
  // Compact side-wall boxes stay inside the original 200 mm roof overhang.
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) box(M.iron, s * .17, -.025, .045, .025, .13, .09);
    box(M.door, 0, .025, .085, .48, .13, .10);
    box(M.brass, 0, .09, .085, .50, .02, .12);
    box(M.soil, 0, .103, .085, .44, .008, .075);
    for (const s of [-1, 0, 1]) {
      foliage(s ? M.leaf : M.leafLight, s * .14, .16, .085, .13, .15, .09);
      if (s !== 0) foliage(M.flower, s * .14, .23, .085, .047, .05, .04);
    }
  });
}

function awning(M, x, y, z, w = .97) {
  const angle = 13, pivot = [x, y, z];
  transform(box(M.door, x, y, z + .14, w, .032, .28), { rotX: angle, about: pivot });
  for (const dx of [-.32, 0, .32]) {
    transform(decal(M.linen, x + dx, y + .018, z + .14, .11, .275, 'up'), { rotX: angle, about: pivot });
  }
  for (const s of [-1, 1]) box(M.iron, x + s * .34, y - .075, z + .075, .025, .15, .15);
}

function aircon(M, f) {
  local(f.cx, 1.92, f.back, 180, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * .20, -.185, .08, .03, .035, .16);
      box(M.iron, s * .20, -.10, .015, .03, .20, .03);
    }
    roundedBox(M.trim, 0, 0, .09, .60, .33, .17, .012, soft);
    tube(M.iron, -.12, 0, .181, .11, .012, 'z', 12);
    tube(M.steel, -.12, 0, .191, .032, .008, 'z', 8);
    for (let j = -2; j <= 2; j++) decal(M.steel, -.12, j * .035, .198, .18, .010, '+z');
    for (let j = 0; j < 4; j++) decal(M.pipe, .18, -.09 + j * .06, .179, .13, .012, '+z');
    box(M.trim, .32, -.21, .023, .025, .42, .046);
  });
}

function services(M, f, row, kind) {
  aircon(M, f);
  const top = f.eave - .035;
  for (const s of [-1, 1]) {
    const x = f.cx + s * 1.63;
    tube(M.pipe, x, (top + .12) / 2, f.back - .055, .025, top - .12, 'y', 8);
    tube(M.pipe, x, top, f.back - .105, .025, .15, 'z', 8);
    for (const y of [.45, 1.65]) box(M.iron, x, y, f.back - .025, .063, .026, .05);
    tube(M.pipe, x, .12, f.back - .09, .025, .12, 'z', 8);
  }
  // All service pipes stop below the original eave; there are no rooftop additions.
  tube(M.roof, f.cx, top + .01, f.back - .17, .031, 3.48, 'x', 8);
  for (let j = 0; j < 2; j++) {
    const x = f.cx + .36 + j * .30, z = f.back - .12;
    roundedBox(j ? M.roof : M.door, x, .19, z, .23, .38, .18, .012, soft);
    box(M.iron, x, .395, z, .25, .03, .20);
    atlas(M.labels, [j * 128, 128, 128, 32], x, .25, z - .103, .20, .063, '-z');
  }
  if (kind === 4) {
    // The wing's original second door remains a real framed leaf with two steps.
    box(M.trim, 1.3, .144, 2.21, .64, .014, .12);
  }
}

function household(M, f, row, kind) {
  const floor = f.deck ? .20 : 0;
  bench(M, f.cx + (kind === 4 ? -1 : 1.18), f.front + .49, f.deck ? 1.02 : .78, floor);
  pot(M, f.left + (kind === 4 ? .10 : .27), f.front + (kind === 4 ? .67 : .46), kind === 2 ? .98 : .82, floor, true);
  if (kind === 3) {
    pot(M, 1.79, f.front + .68, .72, .20);
    awning(M, f.frontWindows[0], 1.88, f.front + .025);
    flowerBox(M, f.frontWindows[1], .55, f.front + .015);
  } else if (kind === 4) {
    awning(M, f.frontWindows[0], 1.88, f.front + .025);
    pot(M, .62, 2.13, .71);
  } else {
    flowerBox(M, f.frontWindows[1], .55, f.front + .015);
  }
  if (kind <= 2) slimHerbBox(M, f.right, kind === 2 ? 2.05 : .50, f.cz + .864, 90);
  if (kind === 4) slimHerbBox(M, 2.2, .50, 1.2125, 90);
  if (f.deck) {
    for (let j = 0; j < 7; j++) {
      decal(M.post, 0, .203, f.front + .12 + j * .145, 4.20, .008, 'up');
    }
    // The existing centre railing panel reads as a small hinged garden gate;
    // its original 40 mm balusters and 50 mm top rail remain intact.
    for (const y of [.43, .82]) tube(M.iron, -.35, y, row.d / 2 - .035, .016, .065, 'y', 8);
    box(M.brass, .25, .966, row.d / 2 - .035, .12, .022, .04);
    for (const x of [-2.05, 2.05]) for (const y of [1.14, 1.76]) {
      tube(M.brass, x, y, 2.255, .012, .01, 'z', 8);
    }
    slimHerbBox(M, f.right, .50, f.cz + .864, 90);
  }
}

function exactBounds(row) {
  const actual = bounds(allParts().flatMap(p => p.positions)), wanted = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    const min = k === 1 ? 0 : -wanted[k] / 2, max = k === 1 ? wanted[k] : wanted[k] / 2;
    if (Math.abs(actual.min[k] - min) > .0001 || Math.abs(actual.max[k] - max) > .0001) {
      throw Error(`Nordic exact bounds axis ${k}: ${actual.min[k]} .. ${actual.max[k]}, expected ${min} .. ${max}`);
    }
  }
  // Snap only source float round-off, never resize a footprint to hide a protrusion.
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i++) {
      const k = i % 3, min = k === 1 ? 0 : -wanted[k] / 2, max = k === 1 ? wanted[k] : wanted[k] / 2;
      if (Math.abs(p.positions[i] - min) < .00001) p.positions[i] = min;
      if (Math.abs(p.positions[i] - max) < .00001) p.positions[i] = max;
    }
    p.box = bounds(p.positions);
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`Nordic point budget exceeded: ${points}`);
}

export default async function make(row) {
  const kind = Number(row.short.match(/nordic-00([1-4])$/)?.[1]);
  if (!kind) throw Error('Unknown bld437 Nordic house');
  const f = form(row, kind), { materials, M } = palette(kind);
  const { panes, doors } = sourceStructure(M, original(row.short));
  panes.forEach((pane, i) => windowDetails(M, pane, f, i, kind));
  entrance(M, row, f, kind, doors);
  household(M, f, row, kind);
  services(M, f, row, kind);
  exactBounds(row);
  // First comparison: .55 noticeably darkened the smooth roof and full walls.
  return { materials, textures: await nordicTextures(), bake: { strength: .15 } };
}
